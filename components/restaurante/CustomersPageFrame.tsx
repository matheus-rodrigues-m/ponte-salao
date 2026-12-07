import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/Button";

/**
 * Moldura provisória de /restaurante/clientes (cream-50, até 1200px).
 * O PartnerShell entra na Fase 2 e substitui o link "Voltar ao início".
 */
export function CustomersPageFrame({ children }: { children: ReactNode }) {
  return (
    <main className="flex-1 bg-cream-50">
      <div className="mx-auto w-full max-w-300 px-4 py-6 sm:px-6 lg:py-10">
        <ButtonLink href="/" variant="ghost" icon={ArrowLeft} className="-ml-3 px-3">
          Voltar ao início
        </ButtonLink>

        <header className="mt-4 mb-6">
          <h1 className="text-headline text-grey-800">Clientes de delivery</h1>
          <p className="mt-2 max-w-2xl text-body text-grey-600">
            Quem pede delivery do seu restaurante. Quem mora perto e ainda não conhece o salão pode receber
            um convite pra primeira visita.
          </p>
        </header>

        {children}
      </div>
    </main>
  );
}
