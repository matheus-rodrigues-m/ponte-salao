import type { Metadata } from "next";
import { House } from "lucide-react";
import { Suspense } from "react";
import { ProfilePicker } from "@/components/cliente/ProfilePicker";
import { Skeleton } from "@/components/ui/Skeleton";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { listProfiles } from "@/lib/data/client";

export const metadata: Metadata = {
  title: "Escolha um perfil · Comer Fora · Ponte Delivery → Salão",
};

export default function ChooseProfilePage() {
  return (
    <main className="flex flex-1 flex-col gap-6 px-5 pt-6 pb-10">
      <header>
        <BrandLogo variant="logo" tone="red" height={28} className="-ml-2" />
        <h1 className="mt-2 text-headline text-grey-800">Escolha um perfil pra testar</h1>
        <p className="mt-2 text-body text-grey-600">
          Cada perfil é um cliente fictício de delivery da Cantina Nonna Lia. Entre como um deles pra ver o app do
          jeito que ele vê.
        </p>
      </header>
      <Suspense fallback={<ProfilesSkeleton />}>
        <Profiles />
      </Suspense>
    </main>
  );
}

async function Profiles() {
  const profiles = await listProfiles();
  if (profiles.length === 0) {
    return (
      <EmptyState
        title="A demo ainda não tem clientes"
        description="Os dados fictícios da demo ainda não foram carregados. Avise quem enviou o link e recarregue a página depois."
        action={
          <ButtonLink href="/" variant="secondary" icon={House}>
            Voltar ao início da demo
          </ButtonLink>
        }
      />
    );
  }
  return <ProfilePicker profiles={profiles} />;
}

function ProfilesSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">Carregando perfis…</span>
      <Skeleton className="h-11 w-full rounded-full" />
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-24 w-full rounded-md" />
      ))}
    </div>
  );
}
