"use client";

import { Check, Minus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import type { CustomerListItem } from "@/lib/data/customers";

const oneDecimal = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const SHIFT_LABEL = { almoco: "Almoço", jantar: "Jantar" } as const;

const COLUMNS: DataTableColumn<CustomerListItem>[] = [
  {
    key: "nickname",
    header: "Cliente",
    cell: (c) => c.nickname,
    sortValue: (c) => c.nickname,
  },
  {
    key: "distance",
    header: "Distância",
    cell: (c) => `${oneDecimal.format(c.distanceKm)} km`,
    sortValue: (c) => c.distanceKm,
    align: "right",
  },
  {
    key: "ordersPerMonth",
    header: "Pedidos por mês",
    cell: (c) => oneDecimal.format(c.orders12m / 12),
    sortValue: (c) => c.orders12m,
    align: "right",
  },
  {
    key: "favorite",
    header: "Prato favorito",
    cell: (c) => c.favoriteItemName ?? "—",
    sortValue: (c) => c.favoriteItemName ?? "",
  },
  {
    key: "shift",
    header: "Turno",
    cell: (c) => SHIFT_LABEL[c.usualShift],
    sortValue: (c) => SHIFT_LABEL[c.usualShift],
  },
  {
    key: "visited",
    header: "Já visitou o salão",
    cell: (c) =>
      c.hasVisitedSalon ? (
        <Badge tone="info" icon={Check}>
          Sim
        </Badge>
      ) : (
        <Badge tone="neutral" icon={Minus}>
          Não
        </Badge>
      ),
    sortValue: (c) => c.hasVisitedSalon,
  },
];

export function CustomersTable({ customers }: { customers: CustomerListItem[] }) {
  return (
    <DataTable
      caption="Clientes de delivery do restaurante"
      columns={COLUMNS}
      rows={customers}
      getRowKey={(c) => c.id}
      initialSort={{ key: "distance", direction: "asc" }}
    />
  );
}
