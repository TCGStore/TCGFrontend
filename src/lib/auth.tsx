"use client";

import { useApolloClient, useQuery } from "@apollo/client/react";
import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";

import { MeDocument, type UserFieldsFragment } from "@/graphql/generated";

import { clearToken, readToken, saveToken, subscribeToSession } from "./session";

interface AuthState {
  /** false hasta leer localStorage en el navegador (evita parpadeos al hidratar). */
  ready: boolean;
  loggedIn: boolean;
  user: UserFieldsFragment | null;
  isAdmin: boolean;
  signIn: (payload: { token: string; expiresAt: string; user: UserFieldsFragment }) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

/**
 * resetStore cancela las queries en vuelo (por ejemplo el polling de la campana) y
 * rechaza con "The operation was aborted". Es esperado al cambiar de sesión.
 */
async function resetQuietly(client: ReturnType<typeof useApolloClient>) {
  try {
    await client.resetStore();
  } catch {
    // las queries activas se vuelven a pedir solas con la nueva sesión
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useApolloClient();
  // En el servidor (y al hidratar) no hay localStorage: se renderiza como visitante y
  // `ready` en false, y el navegador corrige apenas monta.
  const token = useSyncExternalStore(subscribeToSession, readToken, () => null);
  const ready = useSyncExternalStore(subscribeToSession, () => true, () => false);

  const { data } = useQuery(MeDocument, { skip: !token });

  const signIn = useCallback<AuthState["signIn"]>(
    async ({ token, expiresAt, user }) => {
      saveToken(token, expiresAt);
      // Lo que se pidió como visitante (precios ocultos, sin carrito) ya no sirve.
      await resetQuietly(client);
      client.writeQuery({ query: MeDocument, data: { me: user } });
    },
    [client],
  );

  const signOut = useCallback(async () => {
    clearToken();
    await resetQuietly(client);
  }, [client]);

  const value = useMemo<AuthState>(() => {
    const user = token ? (data?.me ?? null) : null;
    return {
      ready,
      loggedIn: Boolean(token),
      user,
      isAdmin: user?.role === "ADMIN",
      signIn,
      signOut,
    };
  }, [ready, token, data, signIn, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
