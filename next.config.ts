import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Permite abrir el servidor de desarrollo desde otros dispositivos de la red local (celular, tablet).
  // Sin esto Next bloquea la conexión de recarga en vivo y la página se recarga sola cada tanto.
  // Solo afecta a `npm run dev`; si la IP de la Mac cambia, actualízala aquí.
  allowedDevOrigins: ["192.168.1.238"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
