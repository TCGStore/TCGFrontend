"use client";

import { ApolloProvider } from "@apollo/client/react";
import { useState, type ReactNode } from "react";

import { getApolloClient } from "@/lib/apollo";
import { AuthProvider } from "@/lib/auth";

import { Toaster } from "./Toaster";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(getApolloClient);
  return (
    <ApolloProvider client={client}>
      <AuthProvider>
        <Toaster>{children}</Toaster>
      </AuthProvider>
    </ApolloProvider>
  );
}
