"use client";

import { ArrowLeftRight, RotateCw } from "lucide-react";
import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

/** Erro dentro do app do cliente: fica abaixo do layout do perfil, então a BottomNav continua na tela. */
export default function CustomerScreenError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="px-5 py-8">
      <EmptyState
        tone="error"
        headingLevel="h1"
        title="Não deu pra carregar esta tela"
        description="Pode ser uma falha passageira de conexão. Tente de novo em instantes."
        action={
          <div className="flex flex-col gap-3">
            <Button variant="primary" icon={RotateCw} onClick={() => retry()}>
              Tentar de novo
            </Button>
            <ButtonLink href="/cliente" variant="secondary" icon={ArrowLeftRight}>
              Escolher outro perfil
            </ButtonLink>
          </div>
        }
      />
    </div>
  );
}
