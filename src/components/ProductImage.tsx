import Image from "next/image";

import type { ProductType } from "@/graphql/generated";
import { productTypeLabel } from "@/lib/catalog";
import { productImage } from "@/lib/images";

interface Props {
  name: string;
  type: ProductType;
  imageUrl: string | null;
  setName?: string | null;
  setCode?: string | null;
  /** Ancho aproximado en pantalla, para que Next elija el tamaño de la imagen. */
  sizes?: string;
  priority?: boolean;
}

/**
 * Las cartas traen imagen de pokemontcg.io. El producto sellado no tiene imagen
 * (el seed no la carga), así que se dibuja un empaque genérico con el set.
 */
export function ProductImage({ name, type, imageUrl, setName, setCode, sizes = "200px", priority }: Props) {
  const isCard = type === "CARD";
  const image = productImage(imageUrl);

  return (
    <div className={`product-image ${isCard ? "is-card" : "is-sealed"}`}>
      {image ? (
        <Image
          src={image.src}
          unoptimized={image.unoptimized}
          alt={name}
          fill
          sizes={sizes}
          priority={priority}
        />
      ) : (
        <div className="sealed-art" role="img" aria-label={name}>
          <span className="sealed-kind">{productTypeLabel(type)}</span>
          <span className="sealed-set">{setName ?? name}</span>
          {setCode ? <span className="sealed-code">{setCode}</span> : null}
        </div>
      )}
    </div>
  );
}
