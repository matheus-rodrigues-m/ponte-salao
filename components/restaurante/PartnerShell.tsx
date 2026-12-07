import { Suspense, type ReactNode } from "react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { PartnerNav, PartnerNavLinks } from "./PartnerNav";

/**
 * Estrutura do painel do restaurante (DESIGN.md §4.3): sidebar branca de 240px com o
 * BrandLogo vermelho de 28px + "Portal do Parceiro"; conteúdo sobre cream-50, até 1200px.
 * Abaixo de lg, a sidebar vira um cabeçalho com abas roláveis.
 */
export function PartnerShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-cream-50 lg:flex-row">
      <aside className="shrink-0 border-b border-grey-200 bg-white lg:w-60 lg:border-r lg:border-b-0">
        <div className="flex items-center px-2 pt-1 lg:px-3 lg:pt-4 lg:pb-4">
          <BrandLogo variant="logo" tone="red" height={28} />
          <span className="text-label font-semibold text-grey-800">Portal do Parceiro</span>
        </div>
        <Suspense fallback={<PartnerNavLinks />}>
          <PartnerNav />
        </Suspense>
      </aside>

      <main className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-300 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">{children}</div>
      </main>
    </div>
  );
}
