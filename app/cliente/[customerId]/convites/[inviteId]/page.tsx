import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/cliente/ClientSkeletons";
import { InviteActions } from "@/components/cliente/InviteActions";
import { InviteCard } from "@/components/cliente/InviteCard";
import { ButtonLink } from "@/components/ui/Button";
import { getClientInvite, getClientProfile, getClientRestaurant } from "@/lib/data/client";

export const metadata: Metadata = {
  title: "Convite · Comer Fora · Ponte Delivery → Salão",
};

export default function InvitePage({ params }: PageProps<"/cliente/[customerId]/convites/[inviteId]">) {
  return (
    <Suspense fallback={<PageSkeleton label="Carregando o convite…" />}>
      <InviteDetail params={params} />
    </Suspense>
  );
}

async function InviteDetail({ params }: { params: Promise<{ customerId: string; inviteId: string }> }) {
  const { customerId, inviteId } = await params;
  const [profile, invite] = await Promise.all([getClientProfile(customerId), getClientInvite(customerId, inviteId)]);
  // R12: convite de outro cliente, de campanha não enviada ou do grupo de comparação → 404.
  if (!profile || !invite) notFound();

  const restaurant = await getClientRestaurant(invite.restaurant.id);
  if (!restaurant) notFound();

  return (
    <div className="flex flex-col gap-4 px-5 pt-4 pb-8">
      <ButtonLink href={`/cliente/${profile.id}`} variant="ghost" icon={ArrowLeft} className="-ml-3 self-start px-3">
        Início
      </ButtonLink>
      <InviteCard invite={invite} headingLevel="h1">
        <InviteActions customerId={profile.id} invite={invite} dailyWord={restaurant.daily_word} />
      </InviteCard>
    </div>
  );
}
