"use client";

import { useApolloClient, useMutation } from "@apollo/client/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import {
  CancelActionDocument,
  CartDocument,
  ChatDocument,
  ConfirmActionDocument,
  type ActionKind,
} from "@/graphql/generated";
import { useAuth } from "@/lib/auth";
import { errorCode, errorMessage } from "@/lib/errors";
import { formatPrice } from "@/lib/format";

import { ChatIcon, SendIcon } from "./Icons";
import { RichText } from "./RichText";

type ActionState = "pending" | "working" | "done" | "cancelled" | "expired" | "failed";

interface ChatAction {
  actionId: string;
  kind: ActionKind;
  summary: string;
  expiresAt: string;
  state: ActionState;
  note?: string;
  orderId?: string;
  productId?: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "error";
  text: string;
  actions?: ChatAction[];
}

interface Stored {
  conversationId: string | null;
  messages: ChatMessage[];
}

const SUGGESTIONS = [
  "Busca cartas de tipo agua bajo 30 dólares",
  "¿Qué producto sellado tienen con stock?",
  "Quiero comprar lo que tengo en el carrito",
];

// Cómo se presenta cada acción que prepara el asistente (ActionKind del BFF).
const ACTION_TEXT: Record<ActionKind, { title: string; confirm: string }> = {
  CHECKOUT: { title: "Compra preparada", confirm: "Confirmar compra" },
  SET_STOCK: { title: "Cambio de stock preparado", confirm: "Confirmar cambio" },
  SET_PRODUCT_PRICE: { title: "Cambio de precio preparado", confirm: "Confirmar precio" },
  UPDATE_PRODUCT: { title: "Edición de producto preparada", confirm: "Confirmar cambios" },
  CREATE_PRODUCT: { title: "Producto nuevo preparado", confirm: "Crear producto" },
};

const storageKey = (userId: string) => `tcg.chat.${userId}`;
const newId = () => Math.random().toString(36).slice(2);

export function ChatWidget() {
  const { loggedIn, user } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [store, setStore] = useState<Stored>({ conversationId: null, messages: [] });
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const [sendChat, { loading: sending }] = useMutation(ChatDocument);
  const client = useApolloClient();
  const [confirmAction] = useMutation(ConfirmActionDocument, { refetchQueries: [CartDocument] });
  const [cancelAction] = useMutation(CancelActionDocument);

  // La conversación se guarda por usuario en sessionStorage: sobrevive a recargar la
  // página, pero no se comparte entre cuentas ni queda al cerrar el navegador.
  const userId = user?.id ?? null;
  if (userId !== loadedFor) {
    setLoadedFor(userId);
    let next: Stored = { conversationId: null, messages: [] };
    if (userId && typeof window !== "undefined") {
      try {
        const raw = window.sessionStorage.getItem(storageKey(userId));
        if (raw) next = JSON.parse(raw) as Stored;
      } catch {
        // dato corrupto: se parte de cero
      }
    }
    setStore(next);
  }

  useEffect(() => {
    if (!userId) return;
    try {
      window.sessionStorage.setItem(storageKey(userId), JSON.stringify(store));
    } catch {
      // sessionStorage lleno o bloqueado: la conversación sigue en memoria
    }
  }, [store, userId]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [store.messages, sending, open]);

  // En el checkout la tarjeta flotante tapa el botón de pago en pantallas chicas.
  if (pathname === "/checkout" && !open) return null;

  function push(message: ChatMessage) {
    setStore((s) => ({ ...s, messages: [...s.messages, message] }));
  }

  function updateAction(actionId: string, patch: Partial<ChatAction>) {
    setStore((s) => ({
      ...s,
      messages: s.messages.map((m) =>
        m.actions
          ? { ...m, actions: m.actions.map((a) => (a.actionId === actionId ? { ...a, ...patch } : a)) }
          : m,
      ),
    }));
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || sending) return;
    if (message.length > 2000) {
      push({ id: newId(), role: "error", text: "El mensaje puede tener hasta 2000 caracteres." });
      return;
    }
    setDraft("");
    push({ id: newId(), role: "user", text: message });
    try {
      const { data } = await sendChat({
        variables: { message, conversationId: store.conversationId },
      });
      if (!data) throw new Error("Respuesta vacía");
      const reply = data.chat;
      setStore((s) => ({
        conversationId: reply.conversationId,
        messages: [
          ...s.messages,
          {
            id: newId(),
            role: "assistant",
            text: reply.reply,
            actions: reply.actions.map((a) => ({
              actionId: a.actionId,
              kind: a.kind,
              summary: a.summary,
              expiresAt: a.expiresAt,
              state: "pending" as const,
            })),
          },
        ],
      }));
    } catch (error) {
      push({
        id: newId(),
        role: "error",
        text: errorMessage(error, {
          SERVICE_UNAVAILABLE:
            "El asistente no está disponible ahora. Revisa que el mcp-server tenga ANTHROPIC_API_KEY.",
          FAILED_PRECONDITION: "El asistente todavía está respondiendo tu mensaje anterior.",
        }),
      });
    }
  }

  async function confirm(action: ChatAction) {
    if (Date.parse(action.expiresAt) <= Date.now()) {
      updateAction(action.actionId, { state: "expired", note: "Venció. Pídele al asistente que la prepare de nuevo." });
      return;
    }
    updateAction(action.actionId, { state: "working" });
    try {
      const { data } = await confirmAction({ variables: { actionId: action.actionId } });
      const result = data?.confirmAction;
      if (result?.kind === "CHECKOUT" && result.order) {
        updateAction(action.actionId, {
          state: "done",
          note: "Pedido creado. Se confirma en unos segundos.",
          orderId: result.order.id,
        });
      } else if (result?.kind === "SET_STOCK" && result.stock) {
        updateAction(action.actionId, {
          state: "done",
          note: `Stock actualizado: ${result.stock.available} disponibles.`,
          productId: result.stock.productId,
        });
      } else if (result?.product) {
        const p = result.product;
        const hidden = p.priceCents == null ? " Queda oculto para los clientes hasta que tenga precio." : "";
        const note =
          result.kind === "CREATE_PRODUCT"
            ? `Producto creado: ${p.name}.${hidden}`
            : result.kind === "SET_PRODUCT_PRICE"
              ? p.priceCents == null
                ? `Se quitó el precio de ${p.name}.${hidden}`
                : `Precio publicado: ${formatPrice(p.priceCents)}.`
              : `${p.name} quedó actualizado.`;
        updateAction(action.actionId, { state: "done", note, productId: p.id });
        // Un producto nuevo o con otro precio entra o sale de las listas: se vuelven a pedir.
        void client.refetchQueries({ include: "active" });
      } else {
        updateAction(action.actionId, { state: "done", note: "Listo." });
      }
    } catch (error) {
      const code = errorCode(error);
      if (code === "NOT_FOUND") {
        updateAction(action.actionId, {
          state: "expired",
          note: "Esta acción ya se usó o venció. Pídele al asistente que la prepare de nuevo.",
        });
      } else if (code === "FAILED_PRECONDITION") {
        updateAction(action.actionId, {
          state: "failed",
          note:
            action.kind === "CHECKOUT"
              ? "Tu carrito cambió desde que se preparó la compra. Pídele al asistente que la prepare de nuevo."
              : "No se pudo aplicar: el producto cambió o es una carta importada, que no se edita a mano.",
        });
      } else if (code === "ALREADY_EXISTS") {
        updateAction(action.actionId, {
          state: "failed",
          note: "Ya existe un producto con ese set, número, idioma y condición. Edita ese en vez de crear otro.",
        });
      } else {
        updateAction(action.actionId, { state: "pending", note: errorMessage(error) });
      }
    }
  }

  async function cancel(action: ChatAction) {
    updateAction(action.actionId, { state: "working" });
    try {
      await cancelAction({ variables: { actionId: action.actionId } });
      updateAction(action.actionId, { state: "cancelled", note: "Descartada." });
    } catch (error) {
      if (errorCode(error) === "NOT_FOUND") {
        updateAction(action.actionId, { state: "expired", note: "Ya se había usado o vencido." });
      } else {
        updateAction(action.actionId, { state: "pending", note: errorMessage(error) });
      }
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(draft);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send(draft);
    }
  }

  if (!open) {
    return (
      <button type="button" className="chat-launcher" onClick={() => setOpen(true)} aria-label="Abrir asistente">
        <ChatIcon />
        <span className="label">Asistente</span>
      </button>
    );
  }

  return (
    <section className="chat-panel" aria-label="Asistente de la tienda">
      <div className="chat-head">
        <div>
          <h2>Asistente</h2>
          <p>Busca productos, revisa pedidos o prepara una compra</p>
        </div>
        <div className="chat-head-actions">
          {store.messages.length > 0 ? (
            <button type="button" onClick={() => setStore({ conversationId: null, messages: [] })}>
              Nueva conversación
            </button>
          ) : null}
          <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar asistente">
            ✕
          </button>
        </div>
      </div>

      {!loggedIn ? (
        <div className="chat-log">
          <div className="msg msg-assistant">
            <p>Ingresa con tu cuenta para conversar con el asistente. Puede buscar en el catálogo y preparar compras por ti.</p>
          </div>
          <Link href={`/ingresar?next=${encodeURIComponent(pathname)}`} className="btn" onClick={() => setOpen(false)}>
            Ingresar
          </Link>
        </div>
      ) : (
        <>
          <div className="chat-log" ref={logRef} aria-live="polite">
            {store.messages.length === 0 ? (
              <>
                <div className="msg msg-assistant">
                  <p>Hola{user ? `, ${user.name.split(" ")[0]}` : ""}. ¿Qué estás buscando?</p>
                </div>
                <div className="chat-suggestions">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} type="button" onClick={() => void send(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </>
            ) : null}

            {store.messages.map((m) => (
              <MessageView key={m.id} message={m} onConfirm={confirm} onCancel={cancel} />
            ))}

            {sending ? (
              <div className="msg msg-assistant typing" aria-label="El asistente está escribiendo">
                <span />
                <span />
                <span />
              </div>
            ) : null}
          </div>

          <form className="chat-form" onSubmit={onSubmit}>
            <label htmlFor="chat-input" className="visually-hidden">
              Mensaje para el asistente
            </label>
            <textarea
              id="chat-input"
              rows={1}
              value={draft}
              maxLength={2000}
              placeholder="Escribe tu mensaje"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
            />
            <button type="submit" className="btn" disabled={sending || !draft.trim()} aria-label="Enviar">
              <SendIcon width={20} height={20} />
            </button>
          </form>
        </>
      )}
    </section>
  );
}

function MessageView({
  message,
  onConfirm,
  onCancel,
}: {
  message: ChatMessage;
  onConfirm: (a: ChatAction) => void;
  onCancel: (a: ChatAction) => void;
}) {
  return (
    <>
      <div className={`msg msg-${message.role}`}>
        {message.role === "assistant" ? <RichText text={message.text} /> : <p>{message.text}</p>}
      </div>
      {message.actions?.map((a) => (
        <div key={a.actionId} className="action-card" data-state={a.state}>
          <span className="action-kind">{ACTION_TEXT[a.kind]?.title ?? "Acción preparada"}</span>
          <p>{a.summary}</p>
          {a.note ? <p className="muted">{a.note}</p> : null}
          {a.orderId ? <Link href={`/pedidos/${encodeURIComponent(a.orderId)}`}>Ver el pedido</Link> : null}
          {a.productId ? <Link href={`/producto/${encodeURIComponent(a.productId)}`}>Ver el producto</Link> : null}
          {a.state === "pending" || a.state === "working" ? (
            <div className="action-buttons">
              <button type="button" className="btn btn-small" disabled={a.state === "working"} onClick={() => onConfirm(a)}>
                {ACTION_TEXT[a.kind]?.confirm ?? "Confirmar"}
              </button>
              <button
                type="button"
                className="btn btn-small btn-secondary"
                disabled={a.state === "working"}
                onClick={() => onCancel(a)}
              >
                Cancelar
              </button>
            </div>
          ) : null}
        </div>
      ))}
    </>
  );
}
