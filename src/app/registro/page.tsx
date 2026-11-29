"use client";

import { useMutation } from "@apollo/client/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";

import { RegisterDocument } from "@/graphql/generated";
import { useAuth } from "@/lib/auth";
import { errorMessage } from "@/lib/errors";
import { safeNext } from "@/lib/navigation";

// Mismos límites que users-service (Grpc/Validation.cs): bcrypt ignora lo que pasa de 72 bytes.
const MIN_PASSWORD = 8;
const MAX_PASSWORD_BYTES = 72;

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="auth-wrap" />}>
      <RegisterForm />
    </Suspense>
  );
}

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { signIn } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [register, { loading }] = useMutation(RegisterDocument);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < MIN_PASSWORD) {
      setError(`La contraseña necesita al menos ${MIN_PASSWORD} caracteres.`);
      return;
    }
    if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
      setError("La contraseña es demasiado larga: usa hasta 72 caracteres.");
      return;
    }
    try {
      const { data } = await register({
        variables: { input: { name: name.trim(), email: email.trim(), password } },
      });
      if (!data) return;
      await signIn(data.register);
      router.replace(next);
    } catch (err) {
      setError(
        errorMessage(err, {
          ALREADY_EXISTS: "Ya hay una cuenta con ese correo. Ingresa con ella.",
          BAD_USER_INPUT: "Revisa el nombre, que el correo sea válido y que la contraseña tenga entre 8 y 72 caracteres.",
        }),
      );
    }
  }

  return (
    <div className="auth-wrap">
      <form className="panel auth-card" onSubmit={submit}>
        <h1>Crear cuenta</h1>
        <div className="field">
          <label htmlFor="name">Nombre</label>
          <input id="name" className="input" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="email">Correo</label>
          <input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            className="input"
            type="password"
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <span className="muted" style={{ fontSize: "var(--step--1)" }}>
            Mínimo {MIN_PASSWORD} caracteres.
          </span>
        </div>
        {error ? <div className="alert alert-error">{error}</div> : null}
        <button type="submit" className="btn btn-block" disabled={loading}>
          {loading ? "Creando cuenta…" : "Crear cuenta"}
        </button>
        <p className="auth-alt">
          ¿Ya tienes cuenta? <Link href={`/ingresar?next=${encodeURIComponent(next)}`}>Ingresar</Link>
        </p>
      </form>
    </div>
  );
}
