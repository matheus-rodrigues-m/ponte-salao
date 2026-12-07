import type { ReactNode } from "react";

/** Cabeçalho de /restaurante/clientes. A moldura (sidebar, fundo cream-50) vem do PartnerShell. */
export function CustomersPageFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="mb-6">
        <h1 className="text-headline text-grey-800">Clientes de delivery</h1>
        <p className="mt-2 max-w-2xl text-body text-grey-600">
          Quem pede delivery do seu restaurante. Quem mora perto e ainda não conhece o salão pode receber um
          convite pra primeira visita.
        </p>
      </header>

      {children}
    </>
  );
}
