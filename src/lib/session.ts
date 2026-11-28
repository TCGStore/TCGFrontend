// El JWT del BFF vive en localStorage (el BFF autentica por header, no por cookie).

const TOKEN_KEY = "tcg.token";
const EXPIRES_KEY = "tcg.tokenExpiresAt";
export const SESSION_EVENT = "tcg:session";

export function readToken(): string | null {
  if (typeof window === "undefined") return null;
  const token = window.localStorage.getItem(TOKEN_KEY);
  const expiresAt = window.localStorage.getItem(EXPIRES_KEY);
  if (!token) return null;
  // Vencido: se trata como visitante. Se borra en el próximo login o logout.
  if (expiresAt && Date.parse(expiresAt) <= Date.now()) return null;
  return token;
}

export function saveToken(token: string, expiresAt: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(EXPIRES_KEY, expiresAt);
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function clearToken() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(EXPIRES_KEY);
  window.dispatchEvent(new Event(SESSION_EVENT));
}

/** Para useSyncExternalStore: avisa cuando la sesión cambia en esta pestaña o en otra. */
export function subscribeToSession(onChange: () => void): () => void {
  window.addEventListener(SESSION_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(SESSION_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
