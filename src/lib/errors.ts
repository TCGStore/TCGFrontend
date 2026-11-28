import { CombinedGraphQLErrors } from "@apollo/client/errors";

// Códigos que manda el BFF en extensions.code (ver bff/schema.graphql).
export type ErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "BAD_USER_INPUT"
  | "NOT_FOUND"
  | "ALREADY_EXISTS"
  | "FAILED_PRECONDITION"
  | "SERVICE_UNAVAILABLE"
  | "INTERNAL_SERVER_ERROR";

export function errorCode(error: unknown): ErrorCode | null {
  if (CombinedGraphQLErrors.is(error)) {
    const code = error.errors[0]?.extensions?.code;
    return typeof code === "string" ? (code as ErrorCode) : null;
  }
  return null;
}

const MESSAGES: Record<ErrorCode, string> = {
  UNAUTHENTICATED: "Tu sesión expiró. Vuelve a ingresar para continuar.",
  FORBIDDEN: "Tu cuenta no tiene permiso para hacer esto.",
  BAD_USER_INPUT: "Revisa los datos ingresados.",
  NOT_FOUND: "No encontramos lo que buscabas.",
  ALREADY_EXISTS: "Ya existe una cuenta con ese correo.",
  FAILED_PRECONDITION: "La operación no se puede hacer en este momento.",
  SERVICE_UNAVAILABLE: "Un servicio de la tienda no responde. Intenta de nuevo en unos segundos.",
  INTERNAL_SERVER_ERROR: "Ocurrió un error en el servidor. Intenta de nuevo.",
};

/**
 * Mensaje para mostrar al usuario. `overrides` cambia el texto de un código en un
 * contexto puntual (por ejemplo, UNAUTHENTICATED en el login es "contraseña incorrecta").
 */
export function errorMessage(error: unknown, overrides: Partial<Record<ErrorCode, string>> = {}): string {
  const code = errorCode(error);
  if (code) {
    if (overrides[code]) return overrides[code];
    // BAD_USER_INPUT trae un mensaje útil del servidor (qué campo falló).
    if (code === "BAD_USER_INPUT" && CombinedGraphQLErrors.is(error)) {
      return error.errors[0]?.message ?? MESSAGES.BAD_USER_INPUT;
    }
    return MESSAGES[code];
  }
  return "No pudimos conectar con la tienda. Revisa que el BFF esté corriendo.";
}
