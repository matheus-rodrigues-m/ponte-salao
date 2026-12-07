import type { Metadata } from "next";
import { ArrowLeftRight, ChevronRight, MapPin, UserRound } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/cliente/ClientSkeletons";
import { DemoNote } from "@/components/cliente/DemoNote";
import { ProfileLabelBadge } from "@/components/cliente/ProfilePicker";
import { ProfileStats } from "@/components/cliente/ProfileStats";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { RestaurantLogo } from "@/components/ui/RestaurantLogo";
import { getClientProfile, getProfileVisits } from "@/lib/data/client";
import { formatDayMonth, formatKm, plural } from "@/lib/format";

export const metadata: Metadata = {
  title: "Perfil · Comer Fora · Ponte Delivery → Salão",
};

export default function ProfilePage({ params }: PageProps<"/cliente/[customerId]/perfil">) {
  return (
    <Suspense fallback={<PageSkeleton label="Carregando o perfil…" />}>
      <Profile params={params} />
    </Suspense>
  );
}

async function Profile({ params }: { params: Promise<{ customerId: string }> }) {
  const { customerId } = await params;
  const [profile, visits] = await Promise.all([getClientProfile(customerId), getProfileVisits(customerId)]);
  if (!profile) notFound();

  return (
    <div className="flex flex-col gap-6 px-5 pt-6 pb-8">
      <header className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="inline-flex size-16 shrink-0 items-center justify-center rounded-full bg-grey-100 text-grey-800"
        >
          <UserRound size={32} />
        </span>
        <div className="min-w-0">
          <h1 className="text-headline text-grey-800">{profile.nickname}</h1>
          <p className="flex items-center gap-1 text-body-sm text-grey-600">
            <MapPin size={16} aria-hidden="true" />
            Mora a {formatKm(profile.distanceKm)} da Cantina Nonna Lia
          </p>
        </div>
      </header>

      <ProfileStats visits={visits.total} />

      <DemoNote>
        <span className="flex flex-col items-start gap-2">
          <span>Este perfil está assim na campanha:</span>
          <ProfileLabelBadge label={profile.label} />
        </span>
      </DemoNote>

      <section aria-labelledby="restaurants-title">
        <h2 id="restaurants-title" className="mb-3 text-title text-grey-800">
          Seus restaurantes
        </h2>
        {visits.restaurants.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="Nenhuma visita ainda"
            description="Ao fazer check-in, suas visitas serão registradas aqui."
            action={
              <ButtonLink href={`/cliente/${profile.id}#perto`} variant="secondary">
                Ver restaurantes perto
              </ButtonLink>
            }
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {visits.restaurants.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/cliente/${profile.id}/restaurante/${r.id}`}
                  className="flex min-h-12 items-center gap-3 rounded-xl border border-grey-200 p-4 transition-colors duration-120 ease-standard hover:bg-grey-100"
                >
                  <RestaurantLogo name={r.name} tone="peach" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-title-sm text-grey-800">{r.name}</span>
                    <span className="text-body-sm text-grey-600">
                      {plural(r.visits, "visita", "visitas")} · última em {formatDayMonth(r.lastVisitAt)}
                    </span>
                  </span>
                  <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-grey-600" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ButtonLink href="/cliente" variant="secondary" icon={ArrowLeftRight}>
        Trocar de perfil
      </ButtonLink>
    </div>
  );
}
