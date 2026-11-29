"use client";

import { useQuery } from "@apollo/client/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { AddToCartButton } from "@/components/AddToCartButton";
import { AdminProductPanel } from "@/components/AdminProductPanel";
import { HoloCard } from "@/components/HoloCard";
import { ProductChips } from "@/components/ProductChips";
import { ProductImage } from "@/components/ProductImage";
import { QuantityInput } from "@/components/QuantityInput";
import { canBuy, StockLabel } from "@/components/StockLabel";
import { ProductDocument } from "@/graphql/generated";
import { useAuth } from "@/lib/auth";
import {
  conditionLabel,
  energy,
  languageLabel,
  PRODUCT_TYPES,
  productTypeLabel,
  supertypeLabel,
} from "@/lib/catalog";
import { errorMessage } from "@/lib/errors";
import { formatPrice } from "@/lib/format";

export default function ProductPage() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(params.id);
  const { isAdmin } = useAuth();
  const [quantity, setQuantity] = useState(1);
  const { data, loading, error } = useQuery(ProductDocument, { variables: { id }, errorPolicy: "all" });

  if (loading && !data) {
    return (
      <div className="page">
        <div className="product-detail" aria-busy="true">
          <div className="skeleton" style={{ aspectRatio: "63 / 88", maxWidth: 420 }} />
          <div style={{ display: "grid", gap: 12 }}>
            <div className="skeleton" style={{ height: 18, width: "30%" }} />
            <div className="skeleton" style={{ height: 40, width: "70%" }} />
            <div className="skeleton" style={{ height: 160 }} />
          </div>
        </div>
      </div>
    );
  }

  if (error && !data?.product) {
    return (
      <div className="page page-narrow">
        <div className="alert alert-error">{errorMessage(error)}</div>
      </div>
    );
  }

  const product = data?.product;
  if (!product) {
    return (
      <div className="page page-narrow">
        <div className="empty">
          <h1>Este producto no está a la venta</h1>
          <p>Puede que se haya retirado del catálogo o que todavía no tenga precio.</p>
          <Link href="/catalogo" className="btn">
            Volver al catálogo
          </Link>
        </div>
      </div>
    );
  }

  const { card, sealed, stock } = product;
  const set = card ?? sealed;
  const typeHref = `/catalogo?type=${product.type}`;
  const maxQty = stock ? Math.max(1, stock.available) : 99;
  const purchasable = product.priceCents != null && canBuy(stock);

  return (
    <div className="page">
      <nav className="crumbs" aria-label="Ruta">
        <Link href="/catalogo">Catálogo</Link>
        <span aria-hidden="true">/</span>
        <Link href={typeHref}>{PRODUCT_TYPES.find((t) => t.value === product.type)?.plural}</Link>
        {set ? (
          <>
            <span aria-hidden="true">/</span>
            <Link href={`/catalogo?setCode=${encodeURIComponent(set.setCode)}`}>{set.setName}</Link>
          </>
        ) : null}
      </nav>

      <div className="product-detail">
        <div className="product-stage">
          <HoloCard sealed={!card}>
            <ProductImage
              name={product.name}
              type={product.type}
              imageUrl={product.imageUrl}
              setName={set?.setName}
              setCode={set?.setCode}
              sizes="(max-width: 820px) 80vw, 340px"
              priority
            />
          </HoloCard>
        </div>

        <div className="product-info">
          <div>
            {set ? (
              <p className="set-line">
                {set.setName}
                {card ? `, carta ${card.number}` : ""}
              </p>
            ) : null}
            <h1>{product.name}</h1>
          </div>

          <ProductChips product={product} />

          <div className="buy-box">
            <div className="price">{formatPrice(product.priceCents)}</div>
            <StockLabel stock={stock} />
            {product.priceCents != null ? (
              <div className="buy-row">
                <QuantityInput
                  label="Cantidad a comprar"
                  value={Math.min(quantity, maxQty)}
                  onChange={setQuantity}
                  max={maxQty}
                  disabled={!purchasable}
                />
                <AddToCartButton
                  productId={product.id}
                  productName={product.name}
                  quantity={Math.min(quantity, maxQty)}
                  disabled={!purchasable}
                  variant="full"
                />
              </div>
            ) : (
              <p className="muted">Sin precio: los clientes no ven este producto hasta que se publique.</p>
            )}
          </div>

          {product.description ? <p>{product.description}</p> : null}

          <dl className="spec">
            <dt>Producto</dt>
            <dd>{productTypeLabel(product.type)}</dd>
            {set ? (
              <>
                <dt>Set</dt>
                <dd>
                  {set.setName} ({set.setCode})
                </dd>
                <dt>Idioma</dt>
                <dd>{languageLabel(set.language)}</dd>
              </>
            ) : null}
            {card ? (
              <>
                <dt>Número</dt>
                <dd>{card.number}</dd>
                <dt>Rareza</dt>
                <dd>{card.rarity || "Sin dato"}</dd>
                <dt>Tipo</dt>
                <dd>{supertypeLabel(card.supertype)}</dd>
                {card.types.length ? (
                  <>
                    <dt>Energía</dt>
                    <dd className="chips">
                      {card.types.map((t) => (
                        <Link key={t} href={`/catalogo?type=CARD&energyType=${t}`} className="chip">
                          <span className="energy-dot" style={{ background: energy(t).color }} />
                          {energy(t).label}
                        </Link>
                      ))}
                    </dd>
                  </>
                ) : null}
                <dt>Condición</dt>
                <dd>{conditionLabel(card.condition)}</dd>
                {card.grading ? (
                  <>
                    <dt>Gradeo</dt>
                    <dd>
                      {card.grading.company} {card.grading.grade}
                    </dd>
                  </>
                ) : null}
              </>
            ) : null}
          </dl>

          {isAdmin ? (
            <AdminProductPanel
              key={`${product.id}-${product.priceCents}-${stock?.available}`}
              productId={product.id}
              type={product.type}
              priceCents={product.priceCents}
              stock={stock ? { available: stock.available, reserved: stock.reserved } : null}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
