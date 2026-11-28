"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import Link from "next/link";
import { useState } from "react";

import { Pagination } from "@/components/Pagination";
import { RequireAuth } from "@/components/RequireAuth";
import { useToast } from "@/components/Toaster";
import {
  MarkNotificationsReadDocument,
  NotificationsDocument,
  UnreadNotificationCountDocument,
} from "@/graphql/generated";
import { errorMessage } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";

const PAGE_SIZE = 20;

export default function NotificationsPage() {
  return (
    <RequireAuth>
      <Notifications />
    </RequireAuth>
  );
}

function Notifications() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const { data, previousData, loading, error } = useQuery(NotificationsDocument, {
    variables: { unreadOnly, page, pageSize: PAGE_SIZE },
    fetchPolicy: "cache-and-network",
  });
  const result = data ?? previousData;

  const [markRead, { loading: marking }] = useMutation(MarkNotificationsReadDocument, {
    refetchQueries: [NotificationsDocument, UnreadNotificationCountDocument],
  });

  async function mark(ids?: string[]) {
    try {
      await markRead({ variables: { ids } });
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  }

  const items = result?.notifications.items ?? [];
  const anyUnread = items.some((n) => !n.read);

  return (
    <div className="page page-narrow">
      <div className="page-head">
        <h1>Notificaciones</h1>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <label className="filter-option">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => {
                setUnreadOnly(e.target.checked);
                setPage(1);
              }}
            />
            Solo sin leer
          </label>
          <button type="button" className="btn btn-secondary btn-small" disabled={marking || !anyUnread} onClick={() => mark()}>
            Marcar todas como leídas
          </button>
        </div>
      </div>

      {error && !result ? <div className="alert alert-error">{errorMessage(error)}</div> : null}
      {loading && !result ? <div className="skeleton" style={{ height: 200 }} /> : null}

      {result && items.length === 0 ? (
        <div className="empty">
          <h2>{unreadOnly ? "Estás al día" : "Sin notificaciones"}</h2>
          <p>Aquí aparecen los avisos de tus pedidos: cuando se crean, se confirman o se cancelan.</p>
        </div>
      ) : null}

      {items.length > 0 ? (
        <ul className="panel notif-list">
          {items.map((n) => (
            <li key={n.id} className="notif" data-read={n.read}>
              <span className="notif-dot" aria-hidden="true" />
              <div>
                <div className="notif-title">
                  {n.title}
                  {!n.read ? <span className="visually-hidden"> (sin leer)</span> : null}
                </div>
                <p className="muted">{n.message}</p>
                <div style={{ display: "flex", gap: 12, marginTop: 4 }}>
                  {n.orderId ? <Link href={`/pedidos/${encodeURIComponent(n.orderId)}`}>Ver pedido</Link> : null}
                  {n.productId ? <Link href={`/producto/${encodeURIComponent(n.productId)}`}>Ver producto</Link> : null}
                  {!n.read ? (
                    <button type="button" className="btn btn-quiet btn-small" style={{ padding: 0 }} onClick={() => mark([n.id])}>
                      Marcar como leída
                    </button>
                  ) : null}
                </div>
              </div>
              <time className="notif-time" dateTime={n.createdAt}>
                {formatDateTime(n.createdAt)}
              </time>
            </li>
          ))}
        </ul>
      ) : null}

      {result ? (
        <Pagination page={page} pageSize={PAGE_SIZE} totalCount={result.notifications.totalCount} onChange={setPage} />
      ) : null}
    </div>
  );
}
