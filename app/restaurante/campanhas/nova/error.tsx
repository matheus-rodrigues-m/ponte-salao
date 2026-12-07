"use client";

import { ArrowLeft, RotateCw } from "lucide-react";
import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NewCampaignError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <EmptyState
      tone="error"
      headingLevel="h1"
      title="Não foi possível abrir o formulário"
      description="Pode ser uma falha passageira de conexão. Tente de novo em instantes."
      action={
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button variant="primary" icon={RotateCw} onClick={() => retry()}>
            Tentar de novo
          </Button>
          <ButtonLink href="/restaurante" variant="secondary" icon={ArrowLeft}>
            Voltar à visão geral
          </ButtonLink>
        </div>
      }
    />
  );
}
