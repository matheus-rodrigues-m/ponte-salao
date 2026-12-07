import type { Metadata } from "next";
import { ArrowRight, Mail, MapPin } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BenefitCategoryCards } from "@/components/cliente/BenefitCategoryCards";
import { HomeSkeleton } from "@/components/cliente/ClientSkeletons";
import { DemoNote } from "@/components/cliente/DemoNote";
import { HeroComerFora } from "@/components/cliente/HeroComerFora";
import { InviteCard } from "@/components/cliente/InviteCard";
import { JourneyStrip } from "@/components/cliente/JourneyStrip";
import { RestaurantCard } from "@/components/cliente/RestaurantCard";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { getClientProfile, getDemoRestaurant, listClientInvites, type ClientProfile } from "@/lib/data/client";
import { SHOWCASE_RESTAURANTS } from "@/lib/data/nearby";
import { isInviteUsable } from "@/lib/rules/customerView";

export const metadata: Metadata = {
  title: "Comer Fora · Ponte Delivery → Salão",
};

export default function ClientHomePage({ params }: PageProps<"/cliente/[customerId]">) {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <Home params={params} />
    </Suspense>
  );
}

const DEMO_NOTES: Record<ClientProfile["label"], (nickname: string) => string> = {
  invited: (n) =>
    `${n} recebeu o convite da campanha. Abra o convite, salve o benefício e faça check-in com a palavra do dia.`,
  control: (n) =>
    `${n} está no grupo de comparação: não recebe convite. É assim que o restaurante mede quantos iriam ao salão por conta própria.`,
  outside: (n) =>
    `${n} não está numa campanha enviada. Dá pra fazer check-in sem convite na página da Cantina Nonna Lia, em "Perto de você".`,
  old_invite: (n) =>
    `${n} tem convite de uma campanha anterior, não da atual. Usar esse convite não conta no guia da demo: para o passo de check-in, escolha um perfil com "Tem convite".`,
};

async function Home({ params }: { params: Promise<{ customerId: string }> }) {
  const { customerId } = await params;
  const [profile, invites, restaurant] = await Promise.all([
    getClientProfile(customerId),
    listClientInvites(customerId),
    getDemoRestaurant(),
  ]);
  if (!profile) notFound();

  const usable = invites.filter((invite) => isInviteUsable(invite.state));
  const base = `/cliente/${profile.id}`;
  const restaurantInvite = usable.find((invite) => invite.restaurant.id === restaurant?.id);

  return (
    <>
      <HeroComerFora customerId={profile.id} nickname={profile.nickname} />

      <div className="flex flex-col gap-8 px-5 pt-6 pb-8">
        <DemoNote>{DEMO_NOTES[profile.label](profile.nickname)}</DemoNote>

        <JourneyStrip href={`${base}/perfil`} />

        <section aria-labelledby="benefits-title">
          <h2 id="benefits-title" className="mb-3 text-title text-grey-800">
            Benefícios no salão
          </h2>
          <BenefitCategoryCards href={`${base}#perto`} />
        </section>

        <section aria-labelledby="invites-title">
          <h2 id="invites-title" className="mb-3 text-title text-grey-800">
            Convites pra você
          </h2>
          {usable.length === 0 ? (
            <EmptyState
              icon={Mail}
              title="Nenhum convite por enquanto"
              description="Quando um restaurante perto de você te convidar pro salão, o convite aparece aqui."
              action={
                <ButtonLink href={`${base}#perto`} variant="secondary" icon={MapPin}>
                  Ver restaurantes perto
                </ButtonLink>
              }
            />
          ) : (
            <ul className="flex flex-col gap-4">
              {usable.map((invite, i) => (
                <li key={invite.id}>
                  <InviteCard invite={invite}>
                    <ButtonLink
                      href={`${base}/convites/${invite.id}`}
                      variant={i === 0 ? "primary" : "secondary"}
                      icon={ArrowRight}
                      className="w-full"
                    >
                      Ver convite
                    </ButtonLink>
                  </InviteCard>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section id="perto" aria-labelledby="near-title" className="scroll-mt-16">
          <h2 id="near-title" className="text-title text-grey-800">
            Perto de você
          </h2>
          <DemoNote className="mt-3 mb-4">Só a Cantina Nonna Lia abre nesta demo. Os outros restaurantes são vitrine.</DemoNote>
          <ul className="grid grid-cols-2 gap-3">
            {restaurant && (
              <li>
                <RestaurantCard
                  name={restaurant.name}
                  cuisine={restaurant.cuisine}
                  distanceKm={profile.distanceKm}
                  status={{ text: "Aberto", tone: "open" }}
                  benefit={
                    restaurantInvite
                      ? { type: restaurantInvite.benefitType, label: restaurantInvite.benefitLabel }
                      : undefined
                  }
                  tone="peach"
                  href={`${base}/restaurante/${restaurant.id}`}
                />
              </li>
            )}
            {SHOWCASE_RESTAURANTS.map((r) => (
              <li key={r.key}>
                <RestaurantCard
                  name={r.name}
                  cuisine={r.cuisine}
                  distanceKm={r.distanceKm}
                  status={r.status}
                  benefit={r.benefit}
                  tone={r.tone}
                />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
