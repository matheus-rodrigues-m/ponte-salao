import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/cliente/ClientSkeletons";
import { RestaurantCheckin } from "@/components/cliente/RestaurantCheckin";
import { RestaurantHeader } from "@/components/cliente/RestaurantHeader";
import { InfoCallout } from "@/components/ui/InfoCallout";
import { getClientProfile, getClientRestaurant, listClientInvites } from "@/lib/data/client";
import { formatReais } from "@/lib/format";

export const metadata: Metadata = {
  title: "Restaurante · Comer Fora · Ponte Delivery → Salão",
};

const HIGHLIGHTS = 4;

export default function RestaurantPage({ params }: PageProps<"/cliente/[customerId]/restaurante/[restaurantId]">) {
  return (
    <Suspense fallback={<PageSkeleton label="Carregando o restaurante…" />}>
      <Restaurant params={params} />
    </Suspense>
  );
}

async function Restaurant({ params }: { params: Promise<{ customerId: string; restaurantId: string }> }) {
  const { customerId, restaurantId } = await params;
  const [profile, restaurant, invites] = await Promise.all([
    getClientProfile(customerId),
    getClientRestaurant(restaurantId),
    listClientInvites(customerId),
  ]);
  if (!profile || !restaurant) notFound();

  const here = invites.filter((i) => i.restaurant.id === restaurant.id);
  const saved = here.find((i) => i.state === "saved");
  const notSaved = here.find((i) => i.state === "active");
  const mains = restaurant.menu
    .filter((m) => m.category === "principal")
    .sort((a, b) => a.price_cents - b.price_cents)
    .slice(0, HIGHLIGHTS);

  return (
    <div className="flex flex-col gap-6 pb-8">
      <RestaurantHeader
        name={restaurant.name}
        cuisine={restaurant.cuisine}
        neighborhood={restaurant.neighborhood}
        distanceKm={profile.distanceKm}
      />

      <div className="flex flex-col gap-6 px-5">
        {saved && (
          <InfoCallout title="Seu benefício vale no check-in">
            {saved.benefitLabel} na sua primeira visita. É só fazer check-in com a palavra do dia.
          </InfoCallout>
        )}
        {!saved && notSaved && (
          <div className="flex flex-col gap-3">
            <InfoCallout title="Você tem um convite daqui">
              Salve o benefício ({notSaved.benefitLabel}) antes do check-in, pra ele valer na sua primeira visita.
            </InfoCallout>
            <ButtonLink
              href={`/cliente/${profile.id}/convites/${notSaved.id}`}
              variant="primary"
              icon={ArrowRight}
              className="w-full"
            >
              Ver convite
            </ButtonLink>
          </div>
        )}

        {mains.length > 0 && (
        <section aria-labelledby="menu-title">
          <h2 id="menu-title" className="mb-3 text-title text-grey-800">
            Destaques do cardápio
          </h2>
          <ul className="divide-y divide-grey-200 rounded-xl border border-grey-200">
            {mains.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-body text-grey-800">{item.name}</span>
                <span className="text-body-sm tabular-nums text-grey-600">{formatReais(item.price_cents)}</span>
              </li>
            ))}
          </ul>
        </section>
        )}

        <section aria-labelledby="checkin-title" className="flex flex-col gap-3">
          <h2 id="checkin-title" className="text-title text-grey-800">
            Tá no salão?
          </h2>
          <p className="text-body-sm text-grey-600">
            Faça check-in com a palavra do dia. Suas visitas ficam registradas no seu perfil.
          </p>
          <RestaurantCheckin
            customerId={profile.id}
            restaurantId={restaurant.id}
            restaurantName={restaurant.name}
            dailyWord={restaurant.daily_word}
            savedBenefit={saved ? { type: saved.benefitType, label: saved.benefitLabel } : undefined}
            variant={!saved && notSaved ? "secondary" : "primary"}
          />
        </section>
      </div>
    </div>
  );
}
