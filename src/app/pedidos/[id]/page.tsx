"use client";

import { useQuery } from "@apollo/client/react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

import { cancellationText, OrderStatusBadge } from "@/components/OrderStatus";
import { ProductImage } from "@/components/ProductImage";
import { RequireAuth } from "@/components/RequireAuth";
import { OrderDocument, UnreadNotificationCountDocument } from "@/graphql/generated";
import { errorMessage } from "@/lib/errors";
import { formatDateTime, formatPrice, shortId } from "@/lib/format";

export default function OrderPage() {
  return (
    <RequireAuth>
      <Suspense fallback={<div className="page" aria-busy="true" />}>
        <OrderDetail />
      </Suspense>
    </RequireAuth>
  );
}

function OrderDetail() {
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const id = decodeURIComponent(params.id);
  const justCreated = search.get("nuevo") === "1";

  const { data, loading, error, startPolling, stopPolling, refetch } = useQuery(OrderDocument, {
    variables: { id },
    fetchPolicy: "cache-and-network",
  });
  // Para que la campana muestre el aviso de confirmación apenas llegue.
  const { refetch: refetchUnread } = useQuery(UnreadNotificationCountDocument);

  const status = data?.order?.status;

  // El pedido nace PENDING y la saga (orders, inventory, pago) lo resuelve en segundos.
  useEffect(() => {
    if (status !== "PENDING") return;
    startPolling(1500);
    return () => stopPolling();
  }, [status, startPolling, stopPolling]);

  useEffect(() => {
    if (status && status !== "PENDING") void refetchUnread();
  }, [status, refetchUnread]);

  if (loading && !data) return <div className="page" aria-busy="true" />;
  if (error && !data?.order) {
    return (
      <div className="page page-narrow">
        <div className="alert alert-error">{errorMessage(error)}</div>
        <button type="button" className="btn btn-secondary" style={{ marginTop: 12 }} onClick={() => refetch()}>
          Reintentar
        </button>
      </div>
    );
  }

  const order = data?.order;
  if (!order) {
    return (
      <div className="page page-narrow">
        <div className="empty">
          <h1>No encontramos este pedido</h1>
          <p>Revisa el enlace o busca el pedido en tu historial.</p>
          <Link href="/pedidos" className="btn">
            Ver mis pedidos
          </Link>
        </div>
      </div>
    );
  }

  const a = order.shippingAddress;
  const steps = [
    { label: "Pedido recibido", state: "done" },
    {
      label: "Stock y pago",
      state: order.status === "PENDING" ? "current" : order.status === "CANCELLED" ? "failed" : "done",
    },
    {
      label: order.status === "CANCELLED" ? "Cancelado" : "Confirmado",
      state: order.status === "CONFIRMED" ? "done" : order.status === "CANCELLED" ? "failed" : "todo",
    },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Pedido #{shortId(order.id)}</h1>
          <p className="muted">Creado el {formatDateTime(order.createdAt)}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      {justCreated && order.status === "PENDING" ? (
        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          Recibimos tu pedido. Estamos reservando el stock y procesando el pago; esta página se actualiza sola.
        </div>
      ) : null}
      {order.status === "CONFIRMED" && justCreated ? (
        <div className="alert alert-ok" style={{ marginBottom: 16 }}>
          Pedido confirmado. Te enviamos el detalle por correo.
        </div>
      ) : null}
      {order.status === "CANCELLED" ? (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          {cancellationText(order.cancellationReason)}
        </div>
      ) : null}

      <ol className="order-steps" style={{ marginBottom: 24 }}>
        {steps.map((s) => (
          <li key={s.label} data-state={s.state}>
            {s.label}
          </li>
        ))}
      </ol>

      <div className="split">
        <div className="panel">
          <ul className="line-items">
            {order.items.map((item) => (
              <li key={item.productId} className="line-item">
                <div style={{ width: 64 }}>
                  {item.product ? (
                    <ProductImage name={item.name} type={item.product.type} imageUrl={item.product.imageUrl} sizes="64px" />
                  ) : null}
                </div>
                <div>
                  {item.product ? (
                    <Link href={`/producto/${encodeURIComponent(item.productId)}`} className="line-item-name">
                      {item.name}
                    </Link>
                  ) : (
                    <span className="line-item-name">{item.name}</span>
                  )}
                  <div className="line-item-sub">
                    {item.quantity} × {formatPrice(item.unitPriceCents)}
                  </div>
                </div>
                <div className="line-item-actions">
                  <span className="price">{formatPrice(item.subtotalCents)}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <aside className="panel summary">
          <div className="summary-row summary-total" style={{ borderTop: 0, paddingTop: 0 }}>
            <strong>Total</strong>
            <strong className="price">{formatPrice(order.totalCents)}</strong>
          </div>
          <div>
            <h2 style={{ fontSize: "var(--step-0)", marginBottom: 6 }}>Envío a</h2>
            <p>
              {a.recipientName}
              <br />
              {a.street}
              <br />
              {a.city}, {a.region} {a.postalCode}
              <br />
              {a.country}
            </p>
          </div>
          <p className="muted" style={{ fontSize: "var(--step--1)" }}>
            Última actualización: {formatDateTime(order.updatedAt)}
          </p>
          <Link href="/pedidos">Ver todos mis pedidos</Link>
        </aside>
      </div>
    </div>
  );
}
