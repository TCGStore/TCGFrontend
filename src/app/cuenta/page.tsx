"use client";

import { useMutation } from "@apollo/client/react";
import { useState, type FormEvent } from "react";

import { AddressForm, toAddressInput } from "@/components/AddressForm";
import { RequireAuth } from "@/components/RequireAuth";
import { useToast } from "@/components/Toaster";
import { UpdateProfileDocument, type AddressInput, type UserFieldsFragment } from "@/graphql/generated";
import { useAuth } from "@/lib/auth";
import { errorMessage } from "@/lib/errors";
import { formatDate } from "@/lib/format";

export default function AccountPage() {
  return (
    <RequireAuth>
      <Account />
    </RequireAuth>
  );
}

function Account() {
  const { user } = useAuth();
  if (!user) return <div className="page" aria-busy="true" />;
  return <ProfileForm key={user.id} user={user} />;
}

function ProfileForm({ user }: { user: UserFieldsFragment }) {
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [address, setAddress] = useState<AddressInput>(toAddressInput(user.shippingAddress));
  const [error, setError] = useState<string | null>(null);
  const [updateProfile, { loading }] = useMutation(UpdateProfileDocument);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await updateProfile({ variables: { input: { name: name.trim(), shippingAddress: address } } });
      toast("Datos guardados.", "ok");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="page page-narrow">
      <div className="page-head">
        <div>
          <h1>Datos y dirección</h1>
          <p className="muted">
            {user.email}. Cliente desde el {formatDate(user.createdAt)}.
          </p>
        </div>
        {user.role === "ADMIN" ? <span className="chip chip-graded">Staff</span> : null}
      </div>

      <form className="panel panel-pad" style={{ display: "grid", gap: 20 }} onSubmit={submit}>
        <div className="field">
          <label htmlFor="profile-name">Nombre</label>
          <input id="profile-name" className="input" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div style={{ display: "grid", gap: 12 }}>
          <h2 style={{ fontSize: "var(--step-1)" }}>Dirección de envío</h2>
          <p className="muted">Se usa por defecto al pagar y cuando el asistente prepara una compra.</p>
          <AddressForm idPrefix="profile" value={address} onChange={setAddress} disabled={loading} />
        </div>
        {error ? <div className="alert alert-error">{error}</div> : null}
        <div>
          <button type="submit" className="btn" disabled={loading}>
            {loading ? "Guardando…" : "Guardar cambios"}
          </button>
        </div>
      </form>
    </div>
  );
}
