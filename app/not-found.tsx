import type { Metadata } from "next";
import { House, SearchX, Smartphone, Store } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = {
  title: "Página não encontrada · Ponte Delivery → Salão",
};

/** 404 geral, em português, com caminhos de volta para a demo. */
export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 py-10">
      <EmptyState
        icon={SearchX}
        headingLevel="h1"
        title="Não achamos esta página"
        description="O link pode estar errado ou a página saiu da demo ao reiniciar. Escolha por onde continuar."
        action={
          <div className="flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/" variant="secondary" icon={House}>
              Início da demo
            </ButtonLink>
            <ButtonLink href="/restaurante" variant="secondary" icon={Store}>
              Sou o restaurante
            </ButtonLink>
            <ButtonLink href="/cliente" variant="secondary" icon={Smartphone}>
              Sou o cliente
            </ButtonLink>
          </div>
        }
      />
    </main>
  );
}
