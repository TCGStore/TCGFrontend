"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";

import { Pagination } from "@/components/Pagination";
import { ProductImage } from "@/components/ProductImage";
import { RequireAuth } from "@/components/RequireAuth";
import { StockLabel } from "@/components/StockLabel";
import { useToast } from "@/components/Toaster";
import {
  ProductsDocument,
  SetProductPriceDocument,
  SetStockDocument,
  type ProductCardFieldsFragment,
  type ProductFilter,
} from "@/graphql/generated";
import { errorMessage } from "@/lib/errors";
import { dollarsToCents, formatPrice } from "@/lib/format";

const PAGE_SIZE = 25;

type Tab = "pricing" | "stock";

export default function AdminPage() {
  return (
    <RequireAuth admin>
      <Admin />
    </RequireAuth>
  );
}

function Admin() {
  const [tab, setTab] = useState<Tab>("pricing");
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Panel de administración</h1>
          <p className="muted">Publica el producto sellado y ajusta el stock disponible para la venta.</p>
        </div>
        <Link href="/notificaciones">Alertas de stock bajo</Link>
      </div>

      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "pricing"} onClick={() => setTab("pricing")}>
          Esperando precio
        </button>
        <button type="button" role="tab" aria-selected={tab === "stock"} onClick={() => setTab("stock")}>
          Stock
        </button>
      </div>

      {tab === "pricing" ? <PricingTab /> : <StockTab />}
    </div>
  );
}

function PricingTab() {
  const [page, setPage] = useState(1);
  const { data, previousData, loading, error } = useQuery(ProductsDocument, {
    variables: { filter: { unpricedOnly: true }, page, pageSize: PAGE_SIZE },
    fetchPolicy: "cache-and-network",
  });
  const result = data ?? previousData;
  // Aparecen el sellado, las cartas creadas por el staff y las importadas sin precio de
  // mercado. Estas últimas no aceptan precio manual: el BFF lo rechaza y se avisa.
  const items = result?.products.items ?? [];

  return (
    <>
      {error && !result ? <div className="alert alert-error">{errorMessage(error)}</div> : null}
      {loading && !result ? <div className="skeleton" style={{ height: 200 }} /> : null}
      {result && items.length === 0 ? (
        <div className="empty">
          <h2>Todo tiene precio</h2>
          <p>
            No hay productos esperando precio. Aquí aparece el sellado del seed y lo que el staff crea con el
            asistente.
          </p>
        </div>
      ) : null}
      {items.length ? (
        <div className="panel">
          {items.map((p) => (
            <AdminRow key={p.id} product={p}>
              <PriceForm productId={p.id} />
            </AdminRow>
          ))}
        </div>
      ) : null}
      {result ? <Pagination page={page} pageSize={PAGE_SIZE} totalCount={result.products.totalCount} onChange={setPage} /> : null}
    </>
  );
}

function StockTab() {
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [page, setPage] = useState(1);
  const filter: ProductFilter = submitted ? { query: submitted } : {};
  const { data, previousData, loading, error } = useQuery(ProductsDocument, {
    variables: { filter, page, pageSize: PAGE_SIZE },
    fetchPolicy: "cache-and-network",
  });
  const result = data ?? previousData;
  const items = result?.products.items ?? [];

  return (
    <>
      <form
        className="inline-form"
        style={{ marginBottom: 16, maxWidth: 520 }}
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(query.trim());
          setPage(1);
        }}
      >
        <div className="field">
          <label htmlFor="admin-search">Buscar producto</label>
          <input id="admin-search" className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Charizard, Obsidian Flames…" />
        </div>
        <button type="submit" className="btn btn-secondary">
          Buscar
        </button>
      </form>
      {error && !result ? <div className="alert alert-error">{errorMessage(error)}</div> : null}
      {loading && !result ? <div className="skeleton" style={{ height: 200 }} /> : null}
      {result && items.length === 0 ? <p className="muted">No hay productos con ese nombre.</p> : null}
      {items.length ? (
        <div className="panel">
          {items.map((p) => (
            <AdminRow key={p.id} product={p}>
              <StockForm productId={p.id} current={p.stock?.available ?? null} />
            </AdminRow>
          ))}
        </div>
      ) : null}
      {result ? <Pagination page={page} pageSize={PAGE_SIZE} totalCount={result.products.totalCount} onChange={setPage} /> : null}
    </>
  );
}

function AdminRow({ product, children }: { product: ProductCardFieldsFragment; children: ReactNode }) {
  const set = product.card ?? product.sealed;
  return (
    <div className="admin-row">
      <ProductImage name={product.name} type={product.type} imageUrl={product.imageUrl} setName={set?.setName} sizes="48px" />
      <div>
        <Link href={`/producto/${encodeURIComponent(product.id)}`} className="line-item-name">
          {product.name}
        </Link>
        <div className="line-item-sub">
          {set ? `${set.setName}. ` : ""}
          {formatPrice(product.priceCents)}
        </div>
        <StockLabel stock={product.stock} />
      </div>
      {children}
    </div>
  );
}

function PriceForm({ productId }: { productId: string }) {
  const toast = useToast();
  const [value, setValue] = useState("");
  const [setPrice, { loading }] = useMutation(SetProductPriceDocument, { refetchQueries: [ProductsDocument] });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const cents = dollarsToCents(value);
    if (cents == null || cents <= 0) {
      toast("Ingresa un precio mayor que 0, por ejemplo 149.99.", "error");
      return;
    }
    try {
      await setPrice({ variables: { productId, priceCents: cents } });
      toast(`Publicado a ${formatPrice(cents)}.`, "ok");
    } catch (err) {
      toast(
        errorMessage(err, {
          FAILED_PRECONDITION: "Es una carta importada: su precio viene del import y no se edita a mano.",
        }),
        "error",
      );
    }
  }

  return (
    <form className="inline-form" onSubmit={submit}>
      <label htmlFor={`price-${productId}`} className="visually-hidden">
        Precio en USD
      </label>
      <input
        id={`price-${productId}`}
        className="input"
        inputMode="decimal"
        placeholder="USD"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <button type="submit" className="btn btn-small" disabled={loading}>
        Publicar
      </button>
    </form>
  );
}

function StockForm({ productId, current }: { productId: string; current: number | null }) {
  const toast = useToast();
  const [value, setValue] = useState(current == null ? "" : String(current));
  const [setStock, { loading }] = useMutation(SetStockDocument);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const units = Number.parseInt(value, 10);
    if (!Number.isFinite(units) || units < 0) {
      toast("El stock tiene que ser un número entero desde 0.", "error");
      return;
    }
    try {
      await setStock({ variables: { productId, available: units } });
      toast("Stock actualizado.", "ok");
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  }

  return (
    <form className="inline-form" onSubmit={submit}>
      <label htmlFor={`stock-${productId}`} className="visually-hidden">
        Unidades disponibles
      </label>
      <input
        id={`stock-${productId}`}
        className="input"
        type="number"
        min={0}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <button type="submit" className="btn btn-small btn-secondary" disabled={loading}>
        Guardar
      </button>
    </form>
  );
}
