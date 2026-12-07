"use client";

import { RotateCw } from "lucide-react";
import { useEffect } from "react";
import { CustomersPageFrame } from "@/components/restaurante/CustomersPageFrame";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function CustomersError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <CustomersPageFrame>
      <EmptyState
        tone="error"
        title="Não foi possível carregar os clientes"
        description="Pode ser uma falha passageira na conexão com o banco. Tente de novo em instantes."
        action={
          <Button variant="primary" icon={RotateCw} onClick={() => retry()}>
            Tentar de novo
          </Button>
        }
      />
    </CustomersPageFrame>
  );
}
