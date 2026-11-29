import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Imagen de Docker liviana: copia solo lo necesario para `node server.js`.
  output: "standalone",
  images: {
    // Las imágenes de las cartas vienen del import de pokemontcg.io (catalog-service).
    // Si agregas un host aquí, agrégalo también a OPTIMIZED_IMAGE_HOSTS (src/lib/images.ts);
    // las imágenes de otros hosts se muestran sin optimizar.
    remotePatterns: [{ protocol: "https", hostname: "images.pokemontcg.io" }],
  },
};

export default nextConfig;
