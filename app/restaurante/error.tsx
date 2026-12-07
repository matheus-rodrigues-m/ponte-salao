"use client";

import { RotateCw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function OverviewError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <EmptyState
      tone="error"
      headingLevel="h1"
      title="Não foi possível carregar o painel"
      description="Pode ser uma falha passageira de conexão. Tente de novo em instantes."
      action={
        <Button variant="primary" icon={RotateCw} onClick={() => retry()}>
          Tentar de novo
        </Button>
      }
    />
  );
}
