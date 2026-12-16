import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    // La primera pestaña de Análisis y las rutas de la versión anterior.
    const r = (source: string, destination: string) => ({ source, destination, permanent: false });
    return [
      r("/analisis", "/analisis/riesgo"),
      r("/simulacion", "/"),
      r("/riesgo", "/analisis/riesgo"),
      r("/proyecto", "/analisis/van-tir"),
      r("/conviene", "/analisis/que-conviene"),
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
