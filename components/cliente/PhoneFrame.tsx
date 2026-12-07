import type { ReactNode } from "react";

/**
 * Moldura do app do cliente (DESIGN.md §0 e §8). Abaixo de md: tela cheia, branca.
 * A partir de md: celular de 430px centralizado sobre cream-50, raio 24 e shadow-lg.
 * Sem rolagem interna (overflow-clip), para a BottomNav grudar na base da janela.
 */
export function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-white md:items-center md:bg-cream-50 md:px-4 md:py-8">
      <div className="flex w-full flex-1 flex-col bg-white md:max-w-phone md:min-h-200 md:flex-none md:overflow-clip md:rounded-xl md:shadow-lg">
        {children}
      </div>
    </div>
  );
}
