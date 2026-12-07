"use client";

import { ArrowLeft, BookmarkPlus, CalendarX, CircleCheck, Store, ThumbsDown } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { declineInvite, markInviteOpened, saveInvite } from "@/app/cliente/actions";
import { CheckinSheet } from "@/components/cliente/CheckinSheet";
import { Button, ButtonLink } from "@/components/ui/Button";
import { InlineError } from "@/components/ui/InlineError";
import { Modal } from "@/components/ui/Modal";
import { Toast } from "@/components/ui/Toast";
import type { ClientInvite } from "@/lib/data/client";
import { formatDayMonth } from "@/lib/format";
import { shouldMarkOpened } from "@/lib/rules/customerView";

/**
 * Ações do convite (SPEC.md R13–R15). Um único botão primário por vez:
 * "Salvar benefício" enquanto não salvo; depois, "Estou no restaurante", que abre o CheckinSheet.
 * O sheet fica sempre montado: depois do check-in a página atualiza (convite usado)
 * e a mensagem de sucesso continua na tela.
 */

type InviteActionsProps = {
  customerId: string;
  invite: ClientInvite;
  dailyWord: string;
};

export function InviteActions({ customerId, invite, dailyWord }: InviteActionsProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const dismissToast = useCallback(() => setToast(null), []);
  const openedRef = useRef(false);
  const actionsRef = useRef<HTMLDivElement>(null);
  const previousState = useRef(invite.state);

  // Ao salvar ou dispensar, o botão que tinha o foco some: o foco vai pra primeira ação do novo estado.
  useEffect(() => {
    if (previousState.current === invite.state) return;
    previousState.current = invite.state;
    actionsRef.current?.querySelector<HTMLElement>("button, a")?.focus();
  }, [invite.state]);

  // R13: abrir o convite muda sent → opened. Roda no navegador, ao exibir; o prefetch não conta.
  useEffect(() => {
    if (openedRef.current || !shouldMarkOpened(invite.status)) return;
    openedRef.current = true;
    void markInviteOpened(customerId, invite.id);
  }, [customerId, invite.id, invite.status]);

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await saveInvite(customerId, invite.id);
      if (result.ok) setToast(result.message ?? "Benefício salvo.");
      else setError(result.error);
    });
  }

  function decline() {
    setError(null);
    startTransition(async () => {
      const result = await declineInvite(customerId, invite.id);
      setDeclineOpen(false);
      if (result.ok) setToast(result.message ?? "Convite dispensado.");
      else setError(result.error);
    });
  }

  const home = `/cliente/${customerId}`;
  const restaurantPage = `${home}/restaurante/${invite.restaurant.id}`;

  return (
    <div ref={actionsRef} className="flex flex-col gap-3">
      {invite.state === "active" && (
        <>
          <Button variant="primary" icon={BookmarkPlus} loading={pending} onClick={save} className="w-full">
            Salvar benefício
          </Button>
          <Button variant="ghost" icon={ThumbsDown} disabled={pending} onClick={() => setDeclineOpen(true)}>
            Não tenho interesse
          </Button>
        </>
      )}

      {invite.state === "saved" && (
        <>
          <p className="text-body-sm text-grey-600">
            Chegou no salão? Faça check-in com a palavra do dia pra usar o benefício.
          </p>
          <Button variant="primary" icon={Store} onClick={() => setSheetOpen(true)} className="w-full">
            Estou no restaurante
          </Button>
          <Button variant="ghost" icon={ThumbsDown} disabled={pending} onClick={() => setDeclineOpen(true)}>
            Não tenho interesse
          </Button>
        </>
      )}

      {invite.state === "redeemed" && (
        <>
          <p className="flex items-start gap-2 text-body text-grey-800">
            <CircleCheck size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-red-deep" />
            Você já usou este benefício. Ele vale uma vez só.
          </p>
          <ButtonLink href={`${home}/perfil`} variant="secondary" className="w-full">
            Ver minhas visitas
          </ButtonLink>
        </>
      )}

      {invite.state === "expired" && (
        <>
          <p className="flex items-start gap-2 text-body text-grey-800">
            <CalendarX size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-grey-600" />
            {invite.expiresAt
              ? `Este convite venceu em ${formatDayMonth(invite.expiresAt)}.`
              : "Este convite venceu."}{" "}
            Você ainda pode visitar o salão sem o benefício.
          </p>
          <ButtonLink href={restaurantPage} variant="secondary" className="w-full">
            Ver o restaurante
          </ButtonLink>
        </>
      )}

      {invite.state === "declined" && (
        <>
          <p className="text-body text-grey-800">Você dispensou este convite. Ele não aparece mais no início.</p>
          <ButtonLink href={home} variant="secondary" icon={ArrowLeft} className="w-full">
            Voltar ao início
          </ButtonLink>
        </>
      )}

      {error && <InlineError>{error}</InlineError>}

      <Modal
        open={declineOpen}
        onClose={() => !pending && setDeclineOpen(false)}
        placement="sheet"
        title="Dispensar este convite?"
        description="O benefício deixa de valer e o convite some do seu início."
        actions={
          <>
            <Button variant="secondary" disabled={pending} onClick={() => setDeclineOpen(false)}>
              Manter convite
            </Button>
            <Button variant="destructive" loading={pending} onClick={decline}>
              Dispensar
            </Button>
          </>
        }
      />

      <CheckinSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        customerId={customerId}
        restaurantId={invite.restaurant.id}
        restaurantName={invite.restaurant.name}
        inviteId={invite.id}
        benefit={{ type: invite.benefitType, label: invite.benefitLabel }}
        dailyWord={dailyWord}
      />

      <Toast message={toast} onDismiss={dismissToast} position="aboveNav" />
    </div>
  );
}
