"use client";

import { RefreshCw } from "lucide-react";
import { useCallback, useState, useTransition } from "react";
import { regenerateGroupTemplate } from "@/app/restaurante/campanhas/[id]/actions";
import { Button } from "@/components/ui/Button";
import { InlineError } from "@/components/ui/InlineError";
import { Toast } from "@/components/ui/Toast";

/** "Regenerar" o convite de um grupo (R10). A amostra se atualiza sozinha depois. */
export function RegenerateGroupButton({
  campaignId,
  groupKey,
  groupLabel,
}: {
  campaignId: string;
  groupKey: string;
  /** Ex.: "Lasanha à bolonhesa, jantar", para o nome acessível do botão. */
  groupLabel: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const dismiss = useCallback(() => setToast(null), []);

  function regenerate() {
    setError(null);
    startTransition(async () => {
      const result = await regenerateGroupTemplate(campaignId, groupKey);
      if (result.ok) setToast(result.message ?? "Convite atualizado.");
      else setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="secondary"
        icon={RefreshCw}
        loading={pending}
        onClick={regenerate}
        aria-label={`Regenerar o convite do grupo ${groupLabel}`}
        className="self-start"
      >
        {pending ? "Reescrevendo…" : "Regenerar"}
      </Button>
      {error && <InlineError>{error}</InlineError>}
      <Toast message={toast} onDismiss={dismiss} />
    </div>
  );
}
