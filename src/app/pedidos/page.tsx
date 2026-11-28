"use client";

import { useQuery } from "@apollo/client/react";
import Link from "next/link";
import { useState } from "react";

import { OrderStatusBadge } from "@/components/OrderStatus";
import { Pagination } from "@/components/Pagination";
import { RequireAuth } from "@/components/RequireAuth";
import { OrdersDocument } from "@/graphql/generated";
import { errorMessage } from "@/lib/errors";
import { formatDateTime, formatPrice, shortId } from "@/lib/format";

const PAGE_SIZE = 20;

export default function OrdersPage() {
  return (
    <RequireAuth>
      <Orders />
    </RequireAuth>
  );
}

function Orders() {
  const [page, setPage] = useState(1);
  const { data, previousData, loading, error } = useQuery(OrdersDocument, {
    variables: { page, pageSize: PAGE_SIZE },
    fetchPolicy: "cache-and-network",
  });
  const result = data ?? previousData;

  return (
    <div className="page">
      <div className="page-head">
        <h1>Mis pedidos</h1>
        {result ? <p>{result.orders.totalCount} en total</p> : null}
      </div>

      {error && !result ? <div className="alert alert-error">{errorMessage(error)}</div> : null}
      {loading && !result ? <div className="skeleton" style={{ height: 240 }} /> : null}

      {result && result.orders.items.length === 0 ? (
        <div className="empty">
          <h2>Todavía no tienes pedidos</h2>
          <p>Cuando compres, aquí vas a ver el estado de cada pedido.</p>
          <Link href="/catalogo" className="btn">
            Ir al catálogo
          </Link>
        </div>
      ) : null}

      {result && result.orders.items.length > 0 ? (
        <div className="panel table-scroll">
          <table className="orders-table">
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Fecha</th>
                <th>Productos</th>
                <th>Estado</th>
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {result.orders.items.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link href={`/pedidos/${encodeURIComponent(o.id)}`}>#{shortId(o.id)}</Link>
                  </td>
                  <td>{formatDateTime(o.createdAt)}</td>
                  <td>{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                  <td>
                    <OrderStatusBadge status={o.status} />
                  </td>
                  <td className="num price">{formatPrice(o.totalCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {result ? (
        <Pagination page={page} pageSize={PAGE_SIZE} totalCount={result.orders.totalCount} onChange={setPage} />
      ) : null}
    </div>
  );
}
