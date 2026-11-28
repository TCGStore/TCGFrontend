import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Imagen de Docker liviana: copia solo lo necesario para `node server.js`.
  output: "standalone",
  images: {
    // Las imágenes de las cartas vienen del import de pokemontcg.io (catalog-service).
    remotePatterns: [{ protocol: "https", hostname: "images.pokemontcg.io" }],
  },
};

export default nextConfig;
