/** Solo rutas internas, para que ?next= no pueda mandar a otro sitio. */
export function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}
