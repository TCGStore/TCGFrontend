"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import Link from "next/link";

import { ProductImage } from "@/components/ProductImage";
import { QuantityInput } from "@/components/QuantityInput";
import { RequireAuth } from "@/components/RequireAuth";
import { useToast } from "@/components/Toaster";
import { CartDocument, ClearCartDocument, UpdateCartItemDocument, type CartFieldsFragment } from "@/graphql/generated";
import { conditionShort, languageShort } from "@/lib/catalog";
import { errorMessage } from "@/lib/errors";
import { formatPrice } from "@/lib/format";

export default function CartPage() {
  return (
    <RequireAuth>
      <Cart />
    </RequireAuth>
  );
}

function Cart() {
  const toast = useToast();
  const { data, loading, error } = useQuery(CartDocument, { fetchPolicy: "cache-and-network" });
  const [updateItem, { loading: updating }] = useMutation(UpdateCartItemDocument);
  const [clearCart, { loading: clearing }] = useMutation(ClearCartDocument);

  async function setQuantity(productId: string, quantity: number) {
    try {
      await updateItem({ variables: { productId, quantity } });
    } catch (e) {
      toast(errorMessage(e, { FAILED_PRECONDITION: "No hay stock suficiente para esa cantidad." }), "error");
    }
  }

  if (loading && !data) return <div className="page" aria-busy="true" />;
  if (error && !data) {
    return (
      <div className="page page-narrow">
        <div className="alert alert-error">{errorMessage(error)}</div>
      </div>
    );
  }

  const cart = data?.cart;
  const units = cart?.items.reduce((n, i) => n + i.quantity, 0) ?? 0;

  if (!cart || cart.items.length === 0) {
    return (
      <div className="page page-narrow">
        <div className="empty">
          <h1>Tu carrito está vacío</h1>
          <p>Agrega cartas o producto sellado desde el catálogo, o pídeselo al asistente.</p>
          <Link href="/catalogo" className="btn">
            Ir al catálogo
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>Carrito</h1>
        <button
          type="button"
          className="btn btn-danger btn-small"
          disabled={clearing}
          onClick={async () => {
            if (!window.confirm("¿Vaciar el carrito?")) return;
            try {
              await clearCart();
            } catch (e) {
              toast(errorMessage(e), "error");
            }
          }}
        >
          Vaciar carrito
        </button>
      </div>

      <div className="split">
        <div className="panel">
          <ul className="line-items">
            {cart.items.map((item) => (
              <CartLine key={item.productId} item={item} busy={updating} onQuantity={setQuantity} />
            ))}
          </ul>
        </div>

        <aside className="panel summary" aria-label="Resumen">
          <div className="summary-row">
            <span>Productos ({units})</span>
            <span className="price">{formatPrice(cart.totalCents)}</span>
          </div>
          <div className="summary-row muted">
            <span>Envío</span>
            <span>Se calcula al confirmar</span>
          </div>
          <div className="summary-row summary-total">
            <strong>Total</strong>
            <strong className="price">{formatPrice(cart.totalCents)}</strong>
          </div>
          <Link href="/checkout" className="btn btn-block">
            Ir a pagar
          </Link>
          <p className="muted" style={{ fontSize: "var(--step--1)" }}>
            Los precios son los del catálogo en este momento y pueden cambiar hasta que confirmes.
          </p>
        </aside>
      </div>
    </div>
  );
}

type Item = CartFieldsFragment["items"][number];

function CartLine({
  item,
  busy,
  onQuantity,
}: {
  item: Item;
  busy: boolean;
  onQuantity: (productId: string, quantity: number) => void;
}) {
  const p = item.product;
  const set = p?.card ?? p?.sealed;
  const available = p?.stock?.available;
  const tooMany = available != null && item.quantity > available;
  const detail = p?.card
    ? `${p.card.setName}, ${p.card.number}. ${conditionShort(p.card.condition)}, ${languageShort(p.card.language)}`
    : set
      ? `${set.setName}. ${languageShort(set.language)}`
      : "Ya no está en el catálogo";

  return (
    <li className="line-item">
      <div style={{ width: 64 }}>
        {p ? (
          <ProductImage name={item.name} type={p.type} imageUrl={p.imageUrl} setName={set?.setName} sizes="64px" />
        ) : null}
      </div>
      <div>
        {p ? (
          <Link href={`/producto/${encodeURIComponent(item.productId)}`} className="line-item-name">
            {item.name}
          </Link>
        ) : (
          <span className="line-item-name">{item.name}</span>
        )}
        <div className="line-item-sub">{detail}</div>
        <div className="line-item-sub">{formatPrice(item.unitPriceCents)} c/u</div>
        {tooMany ? (
          <div className="stock stock-out">Solo quedan {available}. Baja la cantidad para poder pagar.</div>
        ) : null}
      </div>
      <div className="line-item-actions">
        <QuantityInput
          compact
          label={`Cantidad de ${item.name}`}
          value={item.quantity}
          max={Math.max(item.quantity, available ?? 99)}
          disabled={busy}
          onChange={(q) => onQuantity(item.productId, q)}
        />
        <span className="price">{formatPrice(item.subtotalCents)}</span>
        <button type="button" className="btn btn-quiet btn-small" disabled={busy} onClick={() => onQuantity(item.productId, 0)}>
          Quitar
        </button>
      </div>
    </li>
  );
}
