import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomersPageFrame } from "@/components/restaurante/CustomersPageFrame";
import { CustomersTable } from "@/components/restaurante/CustomersTable";
import { CustomersTableSkeleton } from "@/components/restaurante/CustomersTableSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { listCustomers } from "@/lib/data/customers";

export const metadata: Metadata = {
  title: "Clientes de delivery · Portal do Parceiro · Ponte Delivery → Salão",
};

export default function CustomersPage() {
  return (
    <CustomersPageFrame>
      <Suspense fallback={<CustomersTableSkeleton />}>
        <CustomersList />
      </Suspense>
    </CustomersPageFrame>
  );
}

async function CustomersList() {
  const customers = await listCustomers();

  if (customers.length === 0) {
    return (
      <EmptyState
        title="Ainda não há clientes de delivery"
        description="Os dados fictícios da demo ainda não foram carregados. Avise quem enviou o link e recarregue a página depois."
      />
    );
  }

  const number = new Intl.NumberFormat("pt-BR");
  const neverVisited = customers.filter((c) => !c.hasVisitedSalon).length;
  const visited = customers.length - neverVisited;

  return (
    <>
      <p className="mb-4 text-body text-grey-800">
        <strong className="font-semibold tabular-nums">{number.format(customers.length)}</strong> clientes de
        delivery.{" "}
        <strong className="font-semibold tabular-nums">{number.format(neverVisited)}</strong> ainda não conhecem o salão, e é
        deles que saem os convites. <span className="text-grey-600">{number.format(visited)} já visitaram.</span>
      </p>
      <CustomersTable customers={customers} />
    </>
  );
}
