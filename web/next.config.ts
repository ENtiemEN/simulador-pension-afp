import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    // Rutas de versiones anteriores: el análisis ahora está dentro del simulador.
    const r = (source: string, destination: string) => ({ source, destination, permanent: false });
    return [
      r("/analisis/:pestana*", "/"),
      r("/simulacion", "/"),
      r("/riesgo", "/"),
      r("/proyecto", "/"),
      r("/conviene", "/"),
      r("/supuestos", "/metodologia"),
    ];
  },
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
