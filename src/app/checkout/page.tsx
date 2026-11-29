"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { AddressForm, toAddressInput } from "@/components/AddressForm";
import { RequireAuth } from "@/components/RequireAuth";
import {
  CartDocument,
  CheckoutDocument,
  UpdateProfileDocument,
  type AddressInput,
  type CartFieldsFragment,
} from "@/graphql/generated";
import { useAuth } from "@/lib/auth";
import { errorMessage } from "@/lib/errors";
import { formatPrice } from "@/lib/format";

export default function CheckoutPage() {
  return (
    <RequireAuth>
      <Checkout />
    </RequireAuth>
  );
}

function Checkout() {
  const { user } = useAuth();
  const { data, loading } = useQuery(CartDocument, { fetchPolicy: "cache-and-network" });

  if ((loading && !data) || !user) return <div className="page" aria-busy="true" />;

  const cart = data?.cart;
  if (!cart || cart.items.length === 0) {
    return (
      <div className="page page-narrow">
        <div className="empty">
          <h1>No hay nada que pagar</h1>
          <p>Tu carrito está vacío.</p>
          <Link href="/catalogo" className="btn">
            Ir al catálogo
          </Link>
        </div>
      </div>
    );
  }

  return (
    <CheckoutForm
      // Si el perfil carga después, el formulario parte con su dirección.
      key={user.id}
      initialAddress={toAddressInput(user.shippingAddress)}
      hasProfileAddress={Boolean(user.shippingAddress)}
      cart={cart}
    />
  );
}

function CheckoutForm({
  initialAddress,
  hasProfileAddress,
  cart,
}: {
  initialAddress: AddressInput;
  hasProfileAddress: boolean;
  cart: CartFieldsFragment;
}) {
  const router = useRouter();
  const [address, setAddress] = useState<AddressInput>(initialAddress);
  const [saveToProfile, setSaveToProfile] = useState(!hasProfileAddress);
  const [error, setError] = useState<string | null>(null);

  const [checkout, { loading }] = useMutation(CheckoutDocument, { refetchQueries: [CartDocument] });
  const [updateProfile] = useMutation(UpdateProfileDocument);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      if (saveToProfile) {
        // Si falla guardar la dirección igual se intenta la compra.
        await updateProfile({ variables: { input: { shippingAddress: address } } }).catch(() => undefined);
      }
      const { data } = await checkout({ variables: { shippingAddress: address } });
      if (data) router.push(`/pedidos/${encodeURIComponent(data.checkout.id)}?nuevo=1`);
    } catch (err) {
      setError(
        errorMessage(err, {
          FAILED_PRECONDITION: "Tu carrito cambió o quedó vacío. Revísalo antes de pagar.",
        }),
      );
    }
  }

  const units = cart.items.reduce((n, i) => n + i.quantity, 0);

  return (
    <div className="page">
      <div className="page-head">
        <h1>Confirmar compra</h1>
        <Link href="/carrito">Volver al carrito</Link>
      </div>

      <form className="split" onSubmit={submit}>
        <div className="panel panel-pad" style={{ display: "grid", gap: 18 }}>
          <h2>Dirección de envío</h2>
          <AddressForm idPrefix="ship" value={address} onChange={setAddress} disabled={loading} />
          <label className="filter-option" style={{ padding: 0 }}>
            <input type="checkbox" checked={saveToProfile} onChange={(e) => setSaveToProfile(e.target.checked)} />
            Guardar como mi dirección para las próximas compras
          </label>
        </div>

        <aside className="panel summary" aria-label="Resumen del pedido">
          <h2 style={{ fontSize: "var(--step-1)" }}>Tu pedido</h2>
          {cart.items.map((i) => (
            <div key={i.productId} className="summary-row">
              <span>
                {i.quantity} × {i.name}
              </span>
              <span className="price">{formatPrice(i.subtotalCents)}</span>
            </div>
          ))}
          <div className="summary-row summary-total">
            <strong>Total ({units})</strong>
            <strong className="price">{formatPrice(cart.totalCents)}</strong>
          </div>
          {error ? <div className="alert alert-error">{error}</div> : null}
          <button type="submit" className="btn btn-block" disabled={loading}>
            {loading ? "Creando pedido…" : `Pagar ${formatPrice(cart.totalCents)}`}
          </button>
          <p className="muted" style={{ fontSize: "var(--step--1)" }}>
            El pago es simulado. Reservamos el stock y en unos segundos el pedido queda confirmado o cancelado.
          </p>
        </aside>
      </form>
    </div>
  );
}
