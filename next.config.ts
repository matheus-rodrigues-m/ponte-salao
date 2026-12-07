import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Só em desenvolvimento: permite abrir o `next dev` pelo celular na rede local (ex.: http://192.168.1.8:3000, hotspot 172.20.10.x).
  // Sem isso, o Next bloqueia /_next/hmr para outros hosts e a página não hidrata (nada responde ao toque).
  allowedDevOrigins: ["192.168.*.*", "172.*.*.*", "10.*.*.*"],
  // Só em desenvolvimento: o botão flutuante do Next ficava sobre o item "Início" da BottomNav no celular.
  // Erros de compilação e de execução continuam aparecendo.
  devIndicators: false,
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
