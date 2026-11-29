"use client";

import { useQuery } from "@apollo/client/react";
import Image from "next/image";
import Link from "next/link";

import { ProductCard, ProductGridSkeleton } from "@/components/ProductCard";
import { HomeShelvesDocument, type ProductCardFieldsFragment } from "@/graphql/generated";
import { ENERGY_TYPES, SETS } from "@/lib/catalog";
import { errorMessage } from "@/lib/errors";
import { productImage } from "@/lib/images";

const COMMON = new Set(["Common", "Uncommon", "Rare"]);

/** Para el abanico de la portada: primero las rarezas altas, solo cartas con imagen. */
function fanCards(cards: ProductCardFieldsFragment[]) {
  const withImage = cards.filter((c) => productImage(c.imageUrl));
  const special = withImage.filter((c) => c.card && !COMMON.has(c.card.rarity));
  return [...special, ...withImage.filter((c) => !special.includes(c))].slice(0, 5);
}

const FAN_POSE = [
  { r: -18, x: -150, y: 26 },
  { r: -9, x: -78, y: 8 },
  { r: 0, x: 0, y: 0 },
  { r: 9, x: 78, y: 8 },
  { r: 18, x: 150, y: 26 },
];

export default function HomePage() {
  const { data, loading, error } = useQuery(HomeShelvesDocument, { errorPolicy: "all" });

  const cards = data?.cards.items ?? [];
  const sealed = [...(data?.boxes.items ?? []), ...(data?.etbs.items ?? []), ...(data?.packs.items ?? [])];
  const fan = fanCards(cards);

  return (
    <>
      <section className="home-hero">
        <div className="home-hero-inner">
          <div>
            <h1>Cartas sueltas y producto sellado Pokémon</h1>
            <p>
              Busca por set, tipo o condición. Los precios de las cartas siguen el mercado de TCGplayer, en
              dólares.
            </p>
            <div className="hero-links">
              <Link href="/catalogo?type=CARD" className="btn">
                Ver cartas
              </Link>
              <Link href="/catalogo?type=BOOSTER_BOX" className="btn btn-secondary">
                Ver producto sellado
              </Link>
            </div>
          </div>
          <div className="fan" aria-hidden="true">
            {fan.map((card, i) => {
              const pose = FAN_POSE[i + Math.floor((5 - fan.length) / 2)] ?? FAN_POSE[2];
              return (
                <div
                  key={card.id}
                  className="fan-card"
                  style={{
                    transform: `translateX(calc(-50% + ${pose.x}px)) translateY(${pose.y}px) rotate(${pose.r}deg)`,
                    zIndex: 20 - Math.abs(pose.r),
                  }}
                >
                  <Image
                    src={card.imageUrl!}
                    unoptimized={productImage(card.imageUrl)?.unoptimized}
                    alt=""
                    fill
                    sizes="170px"
                    priority={i === 2}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <div className="page">
        {error && !data ? <div className="alert alert-error">{errorMessage(error)}</div> : null}

        <section className="shelf" style={{ marginTop: 8 }}>
          <div className="shelf-head">
            <h2>Explora por set</h2>
          </div>
          <div className="tiles">
            {SETS.map((set) => (
              <Link key={set.code} href={`/catalogo?setCode=${encodeURIComponent(set.code)}`} className="tile">
                <span className="tile-code">{set.code}</span>
                <div>
                  <strong>{set.name}</strong>
                  <br />
                  <span>{set.era}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="shelf">
          <div className="shelf-head">
            <h2>Busca por tipo</h2>
          </div>
          <div className="chips" style={{ gap: 8 }}>
            {ENERGY_TYPES.map((e) => (
              <Link
                key={e.value}
                href={`/catalogo?type=CARD&energyType=${e.value}`}
                className="filter-pill"
                style={{ paddingRight: 12 }}
              >
                <span className="energy-dot" style={{ background: e.color }} />
                {e.label}
              </Link>
            ))}
          </div>
        </section>

        <section className="shelf">
          <div className="shelf-head">
            <h2>Cartas</h2>
            {data ? (
              <Link href="/catalogo?type=CARD">Ver las {data.cards.totalCount.toLocaleString("es-CL")} cartas</Link>
            ) : null}
          </div>
          {loading && !data ? (
            <ProductGridSkeleton count={12} />
          ) : cards.length ? (
            <div className="product-grid">
              {cards.slice(0, 12).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <EmptyCatalog />
          )}
        </section>

        <section className="shelf">
          <div className="shelf-head">
            <h2>Producto sellado</h2>
            <Link href="/catalogo?type=BOOSTER_BOX">Ver cajas y sobres</Link>
          </div>
          {loading && !data ? (
            <ProductGridSkeleton count={6} />
          ) : sealed.length ? (
            <div className="product-grid">
              {sealed.slice(0, 12).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <p className="muted">
              Todavía no hay producto sellado a la venta. Aparece aquí cuando el staff le pone precio.
            </p>
          )}
        </section>
      </div>
    </>
  );
}

function EmptyCatalog() {
  return (
    <div className="empty">
      <h3>El catálogo está vacío</h3>
      <p>
        Carga los datos desde TCGBackend: el seed de catalog-service, el import de cartas de pokemontcg.io y el stock
        inicial de inventory-service.
      </p>
    </div>
  );
}
