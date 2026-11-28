import { ApolloClient, ApolloLink, HttpLink, InMemoryCache } from "@apollo/client";
import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { SetContextLink } from "@apollo/client/link/context";
import { ErrorLink } from "@apollo/client/link/error";

import { clearToken, readToken } from "./session";

export const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL ?? "http://localhost:4000/graphql";

function makeClient() {
  const authLink = new SetContextLink(({ headers }) => {
    const token = readToken();
    return { headers: { ...headers, ...(token ? { authorization: `Bearer ${token}` } : {}) } };
  });

  // Un token vencido o inválido hace que el BFF responda UNAUTHENTICATED incluso en el
  // catálogo: se borra y la sesión pasa a visitante (ver bff/README.md).
  const errorLink = new ErrorLink(({ error }) => {
    if (!CombinedGraphQLErrors.is(error)) return;
    const unauthenticated = error.errors.some((e) => e.extensions?.code === "UNAUTHENTICATED");
    if (unauthenticated && readToken()) clearToken();
  });

  return new ApolloClient({
    link: ApolloLink.from([errorLink, authLink, new HttpLink({ uri: GRAPHQL_URL })]),
    cache: new InMemoryCache({
      typePolicies: {
        // Cada usuario tiene un solo carrito y no trae id: todas las mutaciones del
        // carrito escriben en la misma entrada, así el contador del header se actualiza solo.
        Cart: { keyFields: [], fields: { items: { merge: false } } },
        CartItem: { keyFields: false },
        Stock: { keyFields: ["productId"] },
        CardDetails: { keyFields: false, merge: true },
        SealedDetails: { keyFields: false, merge: true },
        Grading: { keyFields: false },
        Address: { keyFields: false },
        Query: {
          fields: {
            cart: { merge: true },
          },
        },
      },
    }),
  });
}

let browserClient: ApolloClient | undefined;

/** En el navegador, un solo cliente; en el servidor, uno por render (nunca compartido). */
export function getApolloClient(): ApolloClient {
  if (typeof window === "undefined") return makeClient();
  return (browserClient ??= makeClient());
}
