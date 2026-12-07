"use client";

import { BadgeCheck, Store } from "lucide-react";
import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { checkIn } from "@/app/cliente/actions";
import { DemoNote } from "@/components/cliente/DemoNote";
import { BenefitTag } from "@/components/ui/BenefitTag";
import { Button, ButtonLink } from "@/components/ui/Button";
import { InlineError } from "@/components/ui/InlineError";
import { Modal } from "@/components/ui/Modal";
import type { BenefitType } from "@/lib/db/types";
import { checkinSuccessMessage, type CheckinOutcome } from "@/lib/rules/customerView";

/**
 * Check-in no salão (DESIGN.md §4.2, SPEC.md R14–R18). Bottom sheet com o campo "Palavra do dia"
 * e o botão primário "Fazer check-in". A regra fica no servidor (operação atômica); aqui o botão
 * só trava enquanto a resposta não chega, para o toque duplo nem sair do navegador.
 */

type CheckinSheetProps = {
  open: boolean;
  onClose: () => void;
  customerId: string;
  restaurantId: string;
  restaurantName: string;
  /** Convite usado no check-in. Sem ele, o servidor usa o benefício salvo, se houver, ou registra visita orgânica. */
  inviteId?: string;
  benefit?: { type: BenefitType; label: string };
  /** Só para a nota da demo: no salão, quem informa a palavra é o atendente. */
  dailyWord: string;
};

export function CheckinSheet({
  open,
  onClose,
  customerId,
  restaurantId,
  restaurantName,
  inviteId,
  benefit,
  dailyWord,
}: CheckinSheetProps) {
  const [word, setWord] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<CheckinOutcome | null>(null);
  // Benefício no momento do check-in: depois dele, a página revalida e o `benefit` salvo deixa de existir.
  const [usedBenefit, setUsedBenefit] = useState<CheckinSheetProps["benefit"]>(undefined);
  const successRef = useRef<HTMLParagraphElement>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();

  // O Modal (filho) abre o <dialog> no efeito dele, que roda antes deste: aí o foco vai pro campo.
  useEffect(() => {
    if (open && !outcome) inputRef.current?.focus();
    // No sucesso o campo some: o foco vai pro título do resultado, que o leitor de tela anuncia.
    if (open && outcome) successRef.current?.focus();
  }, [open, outcome]);

  function close() {
    if (pending) return;
    onClose();
    // Volta ao formulário na próxima abertura, sem apagar o sucesso enquanto o sheet fecha.
    setTimeout(() => {
      setWord("");
      setError(null);
      setOutcome(null);
      setUsedBenefit(undefined);
    }, 0);
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    if (word.trim() === "") {
      setError("Digite a palavra do dia pra fazer check-in.");
      inputRef.current?.focus();
      return;
    }
    setError(null);
    const benefitAtSubmit = benefit;
    startTransition(async () => {
      const result = await checkIn({ customerId, restaurantId, word, inviteId });
      if (result.ok) {
        setUsedBenefit(benefitAtSubmit);
        setOutcome(result.outcome);
      } else {
        setError(result.error);
        inputRef.current?.focus();
      }
    });
  }

  const success = outcome ? checkinSuccessMessage(outcome) : null;

  return (
    <Modal
      open={open}
      onClose={close}
      placement="sheet"
      title={`Check-in · ${restaurantName}`}
      description={success ? undefined : "Digite a palavra do dia. Peça ao atendente, ela muda todo dia."}
    >
      <div aria-live="polite">
        {success && outcome ? (
          <div className="flex flex-col items-center gap-3 py-2 text-center">
            <span className="inline-flex size-20 animate-pop-in items-center justify-center rounded-full bg-pink-light text-red-deep">
              <BadgeCheck size={48} aria-hidden="true" />
            </span>
            <p ref={successRef} tabIndex={-1} className="text-headline text-grey-800">
              {success.title}
            </p>
            <p className="text-body text-grey-800">{success.detail}</p>
            {outcome.source === "invite" && usedBenefit && (
              <BenefitTag type={usedBenefit.type} label={usedBenefit.label} />
            )}
          </div>
        ) : null}
      </div>

      {success ? (
        <div className="mt-2 flex flex-col gap-3">
          <ButtonLink href={`/cliente/${customerId}/perfil`} variant="secondary" className="w-full">
            Ver minhas visitas
          </ButtonLink>
          <Button variant="secondary" onClick={close} className="w-full">
            Fechar
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label htmlFor={inputId} className="text-label text-grey-800">
              Palavra do dia
            </label>
            <input
              ref={inputRef}
              id={inputId}
              name="word"
              type="text"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={60}
              value={word}
              onChange={(e) => setWord(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${hintId} ${errorId}` : hintId}
              className={`min-h-12 rounded-sm border bg-white px-4 text-body text-grey-800 ${
                error ? "border-red-deep" : "border-grey-200"
              }`}
            />
            <p id={hintId} className="text-body-sm text-grey-600">
              Não diferencia maiúsculas nem acentos.
            </p>
            {error && <InlineError id={errorId}>{error}</InlineError>}
          </div>

          <DemoNote>
            A palavra de hoje é <strong>{dailyWord}</strong>. No salão de verdade, quem informa é o atendente.
          </DemoNote>

          <Button type="submit" variant="primary" icon={Store} loading={pending} className="w-full">
            {pending ? "Fazendo check-in…" : "Fazer check-in"}
          </Button>
        </form>
      )}
    </Modal>
  );
}
