"use client";

import { useMutation } from "@apollo/client/react";
import { useState, type FormEvent } from "react";

import {
  RemoveProductPriceDocument,
  SetProductPriceDocument,
  SetStockDocument,
  type ProductType,
} from "@/graphql/generated";
import { errorMessage } from "@/lib/errors";
import { centsToDollars, dollarsToCents, formatPrice } from "@/lib/format";

import { useToast } from "./Toaster";

interface Props {
  productId: string;
  type: ProductType;
  priceCents: number | null;
  stock: { available: number; reserved: number } | null;
}

// Las cartas del import de pokemontcg.io no aceptan precio manual (el import lo pisaría);
// el BFF responde FAILED_PRECONDITION. Sí lo aceptan el sellado y las cartas que creó el
// staff con el asistente. El GraphQL no distingue unas de otras, así que decide el BFF.
const IMPORTED_CARD = "Esta carta viene del import de pokemontcg.io: su precio se actualiza solo y no se edita a mano.";

/** Visible solo para admins en la ficha: stock y precio. */
export function AdminProductPanel({ productId, type, priceCents, stock }: Props) {
  const toast = useToast();
  const [available, setAvailable] = useState(String(stock?.available ?? 0));
  const [price, setPrice] = useState(centsToDollars(priceCents));

  const [setStock, stockState] = useMutation(SetStockDocument);
  const [setPriceMutation, priceState] = useMutation(SetProductPriceDocument);
  const [removePrice, removeState] = useMutation(RemoveProductPriceDocument);

  const isCard = type === "CARD";

  async function saveStock(e: FormEvent) {
    e.preventDefault();
    const units = Number.parseInt(available, 10);
    if (!Number.isFinite(units) || units < 0) {
      toast("El stock tiene que ser un número entero desde 0.", "error");
      return;
    }
    try {
      const { data } = await setStock({ variables: { productId, available: units } });
      toast(`Stock actualizado: ${data?.setStock.available ?? units} disponibles.`, "ok");
    } catch (error) {
      toast(errorMessage(error), "error");
    }
  }

  async function savePrice(e: FormEvent) {
    e.preventDefault();
    const cents = dollarsToCents(price);
    if (cents == null || cents <= 0) {
      toast("El precio tiene que ser mayor que 0.", "error");
      return;
    }
    try {
      await setPriceMutation({ variables: { productId, priceCents: cents } });
      toast(`Precio publicado: ${formatPrice(cents)}. Ya lo ven los clientes.`, "ok");
    } catch (error) {
      toast(errorMessage(error, { FAILED_PRECONDITION: IMPORTED_CARD }), "error");
    }
  }

  async function unpublish() {
    try {
      await removePrice({ variables: { productId } });
      setPrice("");
      toast("Se quitó el precio. Los clientes ya no ven este producto.", "ok");
    } catch (error) {
      toast(errorMessage(error, { FAILED_PRECONDITION: IMPORTED_CARD }), "error");
    }
  }

  return (
    <section className="admin-panel" aria-labelledby="admin-panel-title">
      <h2 id="admin-panel-title">Administración</h2>

      <form className="inline-form" onSubmit={saveStock}>
        <div className="field">
          <label htmlFor="admin-stock">Unidades disponibles</label>
          <input
            id="admin-stock"
            className="input"
            type="number"
            min={0}
            value={available}
            onChange={(e) => setAvailable(e.target.value)}
          />
        </div>
        <button type="submit" className="btn" disabled={stockState.loading}>
          Guardar stock
        </button>
      </form>
      {stock ? <p className="muted">{stock.reserved} unidades reservadas por pedidos esperando pago.</p> : null}

      <form className="inline-form" onSubmit={savePrice}>
        <div className="field">
          <label htmlFor="admin-price">Precio en USD</label>
          <input
            id="admin-price"
            className="input"
            inputMode="decimal"
            placeholder="149.99"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </div>
        <button type="submit" className="btn" disabled={priceState.loading}>
          {priceCents == null ? "Publicar con este precio" : "Cambiar precio"}
        </button>
        {priceCents != null ? (
          <button type="button" className="btn btn-danger" onClick={unpublish} disabled={removeState.loading}>
            Quitar precio
          </button>
        ) : null}
      </form>
      {isCard ? (
        <p className="muted">
          Solo las cartas creadas por el staff aceptan precio manual. Las importadas toman el precio de
          mercado del import.
        </p>
      ) : null}
    </section>
  );
}
