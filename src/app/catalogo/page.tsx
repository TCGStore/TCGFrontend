"use client";

import { useQuery } from "@apollo/client/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent, type ReactNode } from "react";

import { FilterIcon } from "@/components/Icons";
import { Pagination } from "@/components/Pagination";
import { ProductCard, ProductGridSkeleton } from "@/components/ProductCard";
import {
  ProductsDocument,
  type CardCondition,
  type CardSupertype,
  type ProductFilter,
  type ProductType,
} from "@/graphql/generated";
import { useAuth } from "@/lib/auth";
import {
  CONDITIONS,
  conditionShort,
  energy,
  ENERGY_TYPES,
  LANGUAGES,
  languageLabel,
  PRODUCT_TYPES,
  productTypeLabel,
  setName,
  SETS,
  SUPERTYPES,
  supertypeLabel,
} from "@/lib/catalog";
import { errorMessage } from "@/lib/errors";
import { centsToDollars, dollarsToCents, formatPrice } from "@/lib/format";

const PAGE_SIZE = 24;

type Params = URLSearchParams | Readonly<URLSearchParams>;

/** La URL es la fuente de verdad de los filtros: se pueden compartir y el "atrás" funciona. */
function filterFromParams(params: Params): ProductFilter {
  const filter: ProductFilter = {};
  const q = params.get("q");
  if (q) filter.query = q;
  const type = params.get("type");
  if (type) filter.type = type as ProductType;
  const setCode = params.get("setCode");
  if (setCode) filter.setCode = setCode;
  const language = params.get("language");
  if (language) filter.language = language;
  const supertype = params.get("supertype");
  if (supertype) filter.supertype = supertype as CardSupertype;
  const energyType = params.get("energyType");
  if (energyType) filter.energyType = energyType;
  const condition = params.get("condition");
  if (condition) filter.condition = condition as CardCondition;
  const min = Number(params.get("minPriceCents"));
  if (params.get("minPriceCents") && Number.isFinite(min)) filter.minPriceCents = min;
  const max = Number(params.get("maxPriceCents"));
  if (params.get("maxPriceCents") && Number.isFinite(max)) filter.maxPriceCents = max;
  if (params.get("gradedOnly")) filter.gradedOnly = true;
  if (params.get("unpricedOnly")) filter.unpricedOnly = true;
  return filter;
}

export default function CatalogPage() {
  return (
    <Suspense fallback={<div className="page"><ProductGridSkeleton /></div>}>
      <Catalog />
    </Suspense>
  );
}

function Catalog() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { isAdmin } = useAuth();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filter = filterFromParams(params);
  const page = Math.max(1, Number(params.get("page")) || 1);

  const { data, previousData, loading, error } = useQuery(ProductsDocument, {
    variables: { filter, page, pageSize: PAGE_SIZE },
    // Si inventory-service está caído, stock llega null con un error, pero el catálogo se muestra.
    errorPolicy: "all",
  });
  const result = data ?? previousData;

  function setParams(changes: Record<string, string | null>, keepPage = false) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value == null || value === "") next.delete(key);
      else next.set(key, value);
    }
    if (!keepPage) next.delete("page");
    // Filtros que solo aplican a cartas se limpian al elegir producto sellado.
    if (changes.type && changes.type !== "CARD") {
      ["supertype", "energyType", "condition", "gradedOnly"].forEach((k) => next.delete(k));
    }
    const qs = next.toString();
    // Cambiar de página sube al inicio; cambiar un filtro deja la vista donde está.
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: keepPage });
  }

  const showCardFilters = !filter.type || filter.type === "CARD";
  const active = activeFilters(filter);
  const title = filter.gradedOnly
    ? "Cartas gradeadas"
    : filter.type
      ? (PRODUCT_TYPES.find((t) => t.value === filter.type)?.plural ?? "Catálogo")
      : filter.setCode
        ? setName(filter.setCode)
        : "Catálogo";

  return (
    <div className="page">
      <div className="catalog">
        <aside className="filters" data-open={filtersOpen} aria-label="Filtros">
          <FilterGroup title="Categoría">
            <Radio name="type" value={filter.type ?? ""} options={[{ value: "", label: "Todo" }, ...PRODUCT_TYPES]} onPick={(v) => setParams({ type: v })} />
          </FilterGroup>

          <FilterGroup title="Set">
            <Radio
              name="setCode"
              value={filter.setCode ?? ""}
              options={[{ value: "", label: "Todos" }, ...SETS.map((s) => ({ value: s.code, label: s.name, hint: s.code }))]}
              onPick={(v) => setParams({ setCode: v })}
            />
          </FilterGroup>

          {showCardFilters ? (
            <>
              <FilterGroup title="Tipo de carta">
                <Radio
                  name="supertype"
                  value={filter.supertype ?? ""}
                  options={[{ value: "", label: "Todas" }, ...SUPERTYPES]}
                  onPick={(v) => setParams({ supertype: v })}
                />
              </FilterGroup>

              <FilterGroup title="Energía">
                <div className="energy-grid">
                  <Radio
                    name="energyType"
                    value={filter.energyType ?? ""}
                    options={[
                      { value: "", label: "Todas" },
                      ...ENERGY_TYPES.map((e) => ({ value: e.value, label: e.label, color: e.color })),
                    ]}
                    onPick={(v) => setParams({ energyType: v })}
                    bare
                  />
                </div>
              </FilterGroup>

              <FilterGroup title="Condición">
                <Radio
                  name="condition"
                  value={filter.condition ?? ""}
                  options={[
                    { value: "", label: "Todas" },
                    ...CONDITIONS.map((c) => ({ value: c.value, label: c.label, hint: c.short })),
                  ]}
                  onPick={(v) => setParams({ condition: v })}
                />
                <label className="filter-option" style={{ marginTop: 6 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(filter.gradedOnly)}
                    onChange={(e) => setParams({ gradedOnly: e.target.checked ? "1" : null })}
                  />
                  Solo gradeadas (PSA, BGS, CGC)
                </label>
              </FilterGroup>
            </>
          ) : null}

          <FilterGroup title="Idioma">
            <Radio
              name="language"
              value={filter.language ?? ""}
              options={[{ value: "", label: "Todos" }, ...LANGUAGES.map((l) => ({ value: l.value, label: l.label, hint: l.short }))]}
              onPick={(v) => setParams({ language: v })}
            />
          </FilterGroup>

          <FilterGroup title="Precio (USD)">
            <PriceRange
              key={`${filter.minPriceCents ?? ""}-${filter.maxPriceCents ?? ""}`}
              min={filter.minPriceCents ?? null}
              max={filter.maxPriceCents ?? null}
              onApply={(min, max) =>
                setParams({
                  minPriceCents: min == null ? null : String(min),
                  maxPriceCents: max == null ? null : String(max),
                })
              }
            />
          </FilterGroup>

          {isAdmin ? (
            <FilterGroup title="Staff">
              <label className="filter-option">
                <input
                  type="checkbox"
                  checked={Boolean(filter.unpricedOnly)}
                  onChange={(e) => setParams({ unpricedOnly: e.target.checked ? "1" : null })}
                />
                Solo los que esperan precio
              </label>
            </FilterGroup>
          ) : null}
        </aside>

        <section aria-labelledby="results-title">
          <div className="results-bar">
            <div>
              <h1 id="results-title">{filter.query ? `Resultados para “${filter.query}”` : title}</h1>
              <span className="results-count" aria-live="polite">
                {result ? `${result.products.totalCount.toLocaleString("es-CL")} productos` : "Buscando…"}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-secondary filters-toggle"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((o) => !o)}
            >
              <FilterIcon width={18} height={18} />
              {filtersOpen ? "Ocultar filtros" : "Filtros"}
            </button>
          </div>

          {active.length ? (
            <div className="active-filters">
              {active.map((f) => (
                <button key={f.key} type="button" className="filter-pill" onClick={() => setParams(f.clear)}>
                  {f.label}
                  <span aria-hidden="true">✕</span>
                  <span className="visually-hidden">Quitar filtro</span>
                </button>
              ))}
              <button type="button" className="btn btn-quiet" onClick={() => router.push(pathname)}>
                Limpiar todo
              </button>
            </div>
          ) : null}

          {error && !result ? <div className="alert alert-error">{errorMessage(error)}</div> : null}

          {!result && loading ? (
            <ProductGridSkeleton />
          ) : result && result.products.items.length ? (
            <div className="product-grid" style={{ opacity: loading ? 0.6 : 1 }}>
              {result.products.items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : result ? (
            <div className="empty">
              <h3>Nada coincide con estos filtros</h3>
              <p>Prueba quitando alguno de los filtros de arriba o busca por otro nombre.</p>
              <button type="button" className="btn btn-secondary" onClick={() => router.push(pathname)}>
                Ver todo el catálogo
              </button>
            </div>
          ) : null}

          {result ? (
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              totalCount={result.products.totalCount}
              onChange={(p) => {
                setParams({ page: p > 1 ? String(p) : null }, true);
              }}
            />
          ) : null}
        </section>
      </div>
    </div>
  );
}

function activeFilters(filter: ProductFilter) {
  const out: { key: string; label: string; clear: Record<string, null> }[] = [];
  if (filter.query) out.push({ key: "q", label: `“${filter.query}”`, clear: { q: null } });
  if (filter.type) out.push({ key: "type", label: productTypeLabel(filter.type), clear: { type: null } });
  if (filter.setCode) out.push({ key: "set", label: setName(filter.setCode), clear: { setCode: null } });
  if (filter.supertype) out.push({ key: "st", label: supertypeLabel(filter.supertype), clear: { supertype: null } });
  if (filter.energyType) out.push({ key: "en", label: energy(filter.energyType).label, clear: { energyType: null } });
  if (filter.condition) out.push({ key: "cond", label: conditionShort(filter.condition), clear: { condition: null } });
  if (filter.language) out.push({ key: "lang", label: languageLabel(filter.language), clear: { language: null } });
  if (filter.gradedOnly) out.push({ key: "graded", label: "Gradeadas", clear: { gradedOnly: null } });
  if (filter.unpricedOnly) out.push({ key: "unpriced", label: "Sin precio", clear: { unpricedOnly: null } });
  if (filter.minPriceCents != null || filter.maxPriceCents != null) {
    const min = filter.minPriceCents != null ? formatPrice(filter.minPriceCents) : null;
    const max = filter.maxPriceCents != null ? formatPrice(filter.maxPriceCents) : null;
    out.push({
      key: "price",
      label: min && max ? `${min} a ${max}` : min ? `Desde ${min}` : `Hasta ${max}`,
      clear: { minPriceCents: null, maxPriceCents: null },
    });
  }
  return out;
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="filter-group" style={{ border: 0, margin: 0, minWidth: 0 }}>
      <legend className="visually-hidden">{title}</legend>
      <h3 aria-hidden="true">{title}</h3>
      {children}
    </fieldset>
  );
}

interface Option {
  value: string;
  label: string;
  hint?: string;
  color?: string;
}

function Radio({
  name,
  value,
  options,
  onPick,
  bare,
}: {
  name: string;
  value: string;
  options: Option[];
  onPick: (value: string) => void;
  bare?: boolean;
}) {
  const items = options.map((o) => (
    <label key={o.value || "all"} className="filter-option">
      <input type="radio" name={name} checked={value === o.value} onChange={() => onPick(o.value)} />
      {o.color ? <span className="energy-dot" style={{ background: o.color }} /> : null}
      {o.label}
      {o.hint ? <small>{o.hint}</small> : null}
    </label>
  ));
  return bare ? <>{items}</> : <div className="filter-options">{items}</div>;
}

function PriceRange({
  min,
  max,
  onApply,
}: {
  min: number | null;
  max: number | null;
  onApply: (min: number | null, max: number | null) => void;
}) {
  const [from, setFrom] = useState(centsToDollars(min));
  const [to, setTo] = useState(centsToDollars(max));
  const [invalid, setInvalid] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    const a = from.trim() ? dollarsToCents(from) : null;
    const b = to.trim() ? dollarsToCents(to) : null;
    if ((from.trim() && a == null) || (to.trim() && b == null) || (a != null && b != null && a > b)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    onApply(a, b);
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 8 }}>
      <div className="price-range">
        <input className="input" inputMode="decimal" placeholder="Mín." aria-label="Precio mínimo en dólares" value={from} onChange={(e) => setFrom(e.target.value)} />
        <span aria-hidden="true">a</span>
        <input className="input" inputMode="decimal" placeholder="Máx." aria-label="Precio máximo en dólares" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      {invalid ? <span className="stock stock-out">Revisa el rango: el mínimo no puede superar al máximo.</span> : null}
      <button type="submit" className="btn btn-secondary btn-small">
        Aplicar precio
      </button>
    </form>
  );
}
