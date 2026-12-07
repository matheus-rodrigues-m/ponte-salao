"use client";

import { RotateCw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ClientError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="px-5 py-8">
      <EmptyState
        tone="error"
        headingLevel="h1"
        title="Não deu pra carregar esta tela"
        description="Pode ser uma falha passageira na conexão. Tente de novo em instantes."
        action={
          <Button variant="primary" icon={RotateCw} onClick={() => retry()}>
            Tentar de novo
          </Button>
        }
      />
    </div>
  );
}
