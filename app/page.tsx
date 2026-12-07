import { Smartphone, Store } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ButtonLink } from "@/components/ui/Button";

// Página inicial provisória (Fase 0). O DemoGuide entra numa fase futura (SPEC.md §3).
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-5 py-16 text-center">
      <BrandLogo variant="logo" tone="red" height={40} />

      <h1 className="mt-4 text-headline">Ponte Delivery → Salão</h1>
      <p className="mt-3 max-w-md text-body text-grey-600">
        O restaurante convida quem pede delivery e mora perto pra conhecer o salão. A IA escreve os
        convites, e um grupo de comparação mostra quantas visitas o convite trouxe a mais.
      </p>

      <div className="mt-10 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <ButtonLink href="/restaurante" variant="primary" icon={Store}>
          Sou o restaurante
        </ButtonLink>
        <ButtonLink href="/cliente" variant="secondary" icon={Smartphone}>
          Sou o cliente
        </ButtonLink>
      </div>
    </main>
  );
}
