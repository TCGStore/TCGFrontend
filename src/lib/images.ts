/**
 * Hosts que `next/image` puede optimizar. Debe coincidir con `images.remotePatterns`
 * de next.config.ts: si una URL de otro host pasa por el optimizador, Next lanza un
 * error en desarrollo (rompe la página) y responde 400 en producción.
 */
export const OPTIMIZED_IMAGE_HOSTS = ["images.pokemontcg.io"];

/**
 * Prepara la `imageUrl` de un producto para `next/image`. El staff puede crear productos
 * con imágenes de cualquier sitio (el agente acepta cualquier URL), así que solo las de
 * los hosts conocidos se optimizan; el resto se muestra tal cual (`unoptimized`).
 * Devuelve null si la URL no es http(s), para mostrar el dibujo genérico en su lugar.
 */
export function productImage(url: string | null | undefined): { src: string; unoptimized: boolean } | null {
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  const optimized = parsed.protocol === "https:" && OPTIMIZED_IMAGE_HOSTS.includes(parsed.hostname);
  return { src: url, unoptimized: !optimized };
}
