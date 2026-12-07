import { FlaskConical, Smartphone, Store } from "lucide-react";
import { Suspense } from "react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ButtonLink } from "@/components/ui/Button";
import { DemoGuide, DemoGuideSkeleton } from "@/components/ui/DemoGuide";
import { InfoCallout } from "@/components/ui/InfoCallout";

/**
 * Página inicial da demo (SPEC.md §3): o que é o protótipo, o DemoGuide com os 5 passos e links diretos,
 * e o aviso de dados fictícios. O único primário da tela é o link do próximo passo, dentro do guia.
 */
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-5 py-10 sm:py-14">
      <header>
        <BrandLogo variant="logo" tone="red" height={40} className="-ml-2.5" />
        <p className="mt-4 text-label text-grey-600">Protótipo para o iFood Comer Fora</p>
        <h1 className="mt-1 text-headline text-grey-800">Ponte Delivery → Salão</h1>
        <p className="mt-3 text-body text-grey-600">
          Muita gente pede delivery de um restaurante perto de casa e nunca foi conhecer o salão. Aqui, o
          restaurante convida esses clientes pra primeira visita com um benefício, e a IA escreve os convites. Uma
          parte fica sem convite, como grupo de comparação, pra mostrar quantas visitas o convite trouxe a mais.
        </p>
      </header>

      <Suspense fallback={<DemoGuideSkeleton />}>
        <DemoGuide />
      </Suspense>

      <InfoCallout icon={FlaskConical} title="Tudo aqui é fictício">
        O restaurante, os clientes, os pedidos e o resultado da campanha anterior foram criados pra demo. O
        resultado da campanha anterior é simulado. Nenhum dado é de pessoa ou restaurante real.
      </InfoCallout>

      <nav aria-label="Ir direto pra um dos lados">
        <p className="text-label text-grey-600">Prefere explorar sozinho?</p>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/restaurante" variant="secondary" icon={Store}>
            Sou o restaurante
          </ButtonLink>
          <ButtonLink href="/cliente" variant="secondary" icon={Smartphone}>
            Sou o cliente
          </ButtonLink>
        </div>
      </nav>
    </main>
  );
}
