"use client";

import { RefreshCw } from "lucide-react";
import { useCallback, useState, useTransition } from "react";
import { generateDailyWord } from "@/app/restaurante/actions";
import { Button } from "@/components/ui/Button";
import { InlineError } from "@/components/ui/InlineError";
import { Toast } from "@/components/ui/Toast";

/**
 * Palavra do dia (SPEC.md R20): em destaque no painel, como se a equipe a informasse no salão.
 * O cliente digita essa palavra no check-in. A palavra é o único elemento promocional da tela.
 */
export function DailyWordCard({ word }: { word: string }) {
  const [pending, startTransition] = useTransition();
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dismiss = useCallback(() => setToast(null), []);

  function regenerate() {
    setError(null);
    startTransition(async () => {
      const result = await generateDailyWord();
      if (result.ok) setToast(result.message ?? "Palavra trocada.");
      else setError(result.error);
    });
  }

  return (
    <section aria-labelledby="daily-word-title" className="rounded-md bg-white p-5 shadow-sm">
      <h2 id="daily-word-title" className="text-title-sm text-grey-800">
        Palavra do dia
      </h2>
      <p className="mt-3 rounded-sm bg-cream-100 px-4 py-3 text-center font-promo text-promo text-grey-800 uppercase">
        {word}
      </p>
      <p className="mt-3 text-body-sm text-grey-600">
        Sua equipe informa essa palavra no salão, e o cliente digita no check-in. É assim que a visita é
        confirmada.
      </p>
      <Button variant="secondary" icon={RefreshCw} loading={pending} onClick={regenerate} className="mt-4 w-full">
        Gerar nova palavra
      </Button>
      {error && <InlineError className="mt-3">{error}</InlineError>}
      <Toast message={toast} onDismiss={dismiss} />
    </section>
  );
}
