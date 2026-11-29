"use client";

import { useMutation } from "@apollo/client/react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { AddToCartDocument } from "@/graphql/generated";
import { useAuth } from "@/lib/auth";
import { errorMessage } from "@/lib/errors";

import { CheckIcon, PlusIcon } from "./Icons";
import { useToast } from "./Toaster";

interface Props {
  productId: string;
  productName: string;
  quantity?: number;
  disabled?: boolean;
  /** "icon": botón cuadrado de las grillas. "full": botón grande de la ficha. */
  variant?: "icon" | "full";
}

export function AddToCartButton({ productId, productName, quantity = 1, disabled, variant = "icon" }: Props) {
  const { loggedIn } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const [added, setAdded] = useState(false);
  const [addToCart, { loading }] = useMutation(AddToCartDocument);

  useEffect(() => {
    if (!added) return;
    const t = window.setTimeout(() => setAdded(false), 1600);
    return () => window.clearTimeout(t);
  }, [added]);

  async function handleClick() {
    if (!loggedIn) {
      router.push(`/ingresar?next=${encodeURIComponent(pathname)}`);
      return;
    }
    try {
      await addToCart({ variables: { productId, quantity } });
      setAdded(true);
      toast(`${productName} quedó en tu carrito.`, "ok");
    } catch (error) {
      toast(
        errorMessage(error, {
          NOT_FOUND: "Este producto ya no está a la venta.",
          FAILED_PRECONDITION: "No hay stock suficiente para esa cantidad.",
        }),
        "error",
      );
    }
  }

  if (variant === "full") {
    return (
      <button type="button" className="btn" onClick={handleClick} disabled={disabled || loading}>
        {disabled ? "Agotado" : loading ? "Agregando…" : added ? "Agregado al carrito" : "Agregar al carrito"}
      </button>
    );
  }

  return (
    <button
      type="button"
      className="add-btn"
      onClick={handleClick}
      disabled={disabled || loading}
      data-state={added ? "done" : undefined}
      aria-label={disabled ? `${productName}: agotado` : `Agregar ${productName} al carrito`}
      title={disabled ? "Agotado" : "Agregar al carrito"}
    >
      {added ? <CheckIcon /> : <PlusIcon />}
    </button>
  );
}
