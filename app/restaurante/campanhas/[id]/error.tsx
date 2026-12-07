"use client";

import { RotateCw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function CampaignError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <EmptyState
      tone="error"
      title="Não foi possível carregar a campanha"
      description="Pode ser uma falha passageira na conexão com o banco. Tente de novo em instantes."
      action={
        <Button variant="primary" icon={RotateCw} onClick={() => retry()}>
          Tentar de novo
        </Button>
      }
    />
  );
}
