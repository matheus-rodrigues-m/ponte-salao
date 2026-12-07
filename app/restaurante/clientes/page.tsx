import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomersPageFrame } from "@/components/restaurante/CustomersPageFrame";
import { CustomersTable } from "@/components/restaurante/CustomersTable";
import { CustomersTableSkeleton } from "@/components/restaurante/CustomersTableSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { listCustomers } from "@/lib/data/customers";

export const metadata: Metadata = {
  title: "Clientes de delivery · Ponte Delivery → Salão",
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
        title="A base de clientes está vazia"
        description="Rode o seed pra criar os clientes fictícios de delivery. Depois, recarregue esta página."
      />
    );
  }

  const neverVisited = customers.filter((c) => !c.hasVisitedSalon).length;
  const visited = customers.length - neverVisited;

  return (
    <>
      <p className="mb-4 text-body text-grey-800">
        <strong className="font-semibold tabular-nums">{customers.length}</strong> clientes na base.{" "}
        <strong className="font-semibold tabular-nums">{neverVisited}</strong> ainda não conhecem o salão, e é
        deles que saem os convites. <span className="text-grey-600">{visited} já visitaram.</span>
      </p>
      <CustomersTable customers={customers} />
    </>
  );
}
