import { CircleCheck } from "lucide-react";
import { RestaurantLogo } from "@/components/ui/RestaurantLogo";
import type { ClientOrder } from "@/lib/data/client";
import { formatDayMonth, formatReais } from "@/lib/format";

/** Pedido de delivery no histórico (DESIGN.md §4.2, OrderHistoryItem). */
export function OrderHistoryItem({ order }: { order: ClientOrder }) {
  return (
    <article className="flex gap-3 rounded-xl border border-grey-200 bg-white p-4">
      <RestaurantLogo name={order.restaurant.name} tone="peach" />
      <div className="min-w-0 flex-1">
        <h3 className="text-title-sm text-grey-800">{order.restaurant.name}</h3>
        <p className="text-body-sm text-grey-600">
          1 × {order.itemName} · {formatReais(order.priceCents)}
        </p>
        <p className="mt-1 flex items-center gap-1 text-caption text-grey-600">
          <CircleCheck size={16} aria-hidden="true" />
          Entregue em {formatDayMonth(order.orderedAt)}
        </p>
      </div>
    </article>
  );
}
