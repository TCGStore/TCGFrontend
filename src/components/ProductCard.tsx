import Link from "next/link";

import type { ProductCardFieldsFragment } from "@/graphql/generated";
import { formatPrice } from "@/lib/format";

import { AddToCartButton } from "./AddToCartButton";
import { ProductChips } from "./ProductChips";
import { ProductImage } from "./ProductImage";
import { canBuy, StockLabel } from "./StockLabel";

export function ProductCard({ product }: { product: ProductCardFieldsFragment }) {
  const href = `/producto/${encodeURIComponent(product.id)}`;
  const set = product.card ?? product.sealed;
  const meta = product.card ? `${product.card.setCode} ${product.card.number}` : (set?.setName ?? "");
  const metaTitle = product.card ? `${product.card.setName}, carta ${product.card.number}` : meta;

  return (
    <article className="product-card">
      <Link href={href} className="product-card-media" tabIndex={-1} aria-hidden="true">
        <ProductImage
          name={product.name}
          type={product.type}
          imageUrl={product.imageUrl}
          setName={set?.setName}
          setCode={set?.setCode}
          sizes="(max-width: 600px) 45vw, 200px"
        />
      </Link>
      <div className="product-card-body">
        <Link href={href} className="product-card-name">
          {product.name}
        </Link>
        <span className="product-card-meta" title={metaTitle}>
          {meta}
        </span>
        <ProductChips product={product} />
        <div className="product-card-foot">
          <div>
            <div className="price">{formatPrice(product.priceCents)}</div>
            <StockLabel stock={product.stock} />
          </div>
          {product.priceCents != null ? (
            <AddToCartButton productId={product.id} productName={product.name} disabled={!canBuy(product.stock)} />
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function ProductGridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div className="product-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="product-card">
          <div className="product-card-media">
            <div className="skeleton" style={{ aspectRatio: "63 / 88" }} />
          </div>
          <div className="product-card-body">
            <div className="skeleton" style={{ height: 16, width: "80%" }} />
            <div className="skeleton" style={{ height: 12, width: "60%" }} />
            <div className="skeleton" style={{ height: 22, width: "40%", marginTop: 12 }} />
          </div>
        </div>
      ))}
    </div>
  );
}
