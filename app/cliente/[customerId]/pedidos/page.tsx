import type { Metadata } from "next";
import { ArrowRight, Receipt } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/cliente/ClientSkeletons";
import { InviteCard } from "@/components/cliente/InviteCard";
import { OrderHistoryItem } from "@/components/cliente/OrderHistoryItem";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { getClientProfile, listClientInvites, listClientOrders } from "@/lib/data/client";
import { isInviteUsable } from "@/lib/rules/customerView";

export const metadata: Metadata = {
  title: "Pedidos · Comer Fora · Ponte Delivery → Salão",
};

export default function OrdersPage({ params }: PageProps<"/cliente/[customerId]/pedidos">) {
  return (
    <div className="flex flex-col gap-6 px-5 pt-6 pb-8">
      <h1 className="text-headline text-grey-800">Pedidos</h1>
      <Suspense fallback={<PageSkeleton label="Carregando pedidos…" />}>
        <Orders params={params} />
      </Suspense>
    </div>
  );
}

async function Orders({ params }: { params: Promise<{ customerId: string }> }) {
  const { customerId } = await params;
  const [profile, orders, invites] = await Promise.all([
    getClientProfile(customerId),
    listClientOrders(customerId),
    listClientInvites(customerId),
  ]);
  if (!profile) notFound();

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={Receipt}
        title="Nenhum pedido ainda"
        description="Seus pedidos de delivery aparecem aqui."
        action={
          <ButtonLink href={`/cliente/${profile.id}`} variant="secondary">
            Voltar ao início
          </ButtonLink>
        }
      />
    );
  }

  // PostOrderInvite: abaixo do pedido mais recente de cada restaurante que tem convite ativo.
  const usable = invites.filter((invite) => isInviteUsable(invite.state));
  const latestByRestaurant = new Set<string>();
  const seen = new Set<string>();
  for (const order of orders) {
    if (!seen.has(order.restaurant.id)) {
      seen.add(order.restaurant.id);
      latestByRestaurant.add(order.id);
    }
  }

  const inviteFor = (order: (typeof orders)[number]) =>
    latestByRestaurant.has(order.id) ? usable.find((i) => i.restaurant.id === order.restaurant.id) : undefined;
  // Um único primário por tela: só o primeiro convite da lista.
  const firstInviteOrderId = orders.find((order) => inviteFor(order))?.id;

  return (
    <section aria-labelledby="orders-title">
      <h2 id="orders-title" className="mb-3 text-title text-grey-800">
        Anteriores
      </h2>
      <ul className="flex flex-col gap-3">
        {orders.map((order) => {
          const invite = inviteFor(order);
          return (
            <li key={order.id} className="flex flex-col gap-2">
              <OrderHistoryItem order={order} />
              {invite && (
                <InviteCard invite={invite} compact>
                  <ButtonLink
                    href={`/cliente/${profile.id}/convites/${invite.id}`}
                    variant={order.id === firstInviteOrderId ? "primary" : "secondary"}
                    icon={ArrowRight}
                    className="w-full"
                  >
                    Ver convite
                  </ButtonLink>
                </InviteCard>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
