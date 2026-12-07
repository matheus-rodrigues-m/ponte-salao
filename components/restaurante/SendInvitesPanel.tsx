"use client";

import { Send, Users } from "lucide-react";
import { useCallback, useState, useTransition } from "react";
import { sendInvites } from "@/app/restaurante/campanhas/[id]/actions";
import { Button, ButtonLink } from "@/components/ui/Button";
import { InlineError } from "@/components/ui/InlineError";
import { Modal } from "@/components/ui/Modal";
import { Toast } from "@/components/ui/Toast";
import { formatDayMonth, plural } from "@/lib/format";

/**
 * Envio da campanha (R11): "Aprovar e enviar" com confirmação.
 * Continua montado depois do envio (mostra as datas), para o toast de sucesso não sumir com a troca de status.
 */

type SendInvitesPanelProps = {
  campaignId: string;
  inviteCount: number;
  controlCount: number;
  sentAt: string | null;
  validDays: number;
};

export function SendInvitesPanel({ campaignId, inviteCount, controlCount, sentAt, validDays }: SendInvitesPanelProps) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const dismiss = useCallback(() => setToast(null), []);

  function close() {
    if (pending) return;
    setOpen(false);
    setError(null);
  }

  function confirm() {
    setError(null);
    startTransition(async () => {
      const result = await sendInvites(campaignId);
      if (result.ok) {
        setOpen(false);
        setToast(result.message ?? "Convites enviados.");
      } else {
        setError(result.error);
      }
    });
  }

  const invites = plural(inviteCount, "convite", "convites");

  return (
    <section aria-labelledby="send-title" className="rounded-md bg-white p-5 shadow-sm sm:p-6">
      <h2 id="send-title" className="text-title text-grey-800">
        Envio
      </h2>

      {sentAt ? (
        <>
          <dl className="mt-4 flex flex-col gap-3 text-body-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-grey-600">Convites enviados</dt>
              <dd className="font-semibold tabular-nums text-grey-800">{inviteCount}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-grey-600">Enviados em</dt>
              <dd className="font-semibold text-grey-800">{formatDayMonth(sentAt)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-grey-600">Valem até</dt>
              <dd className="font-semibold text-grey-800">
                {formatDayMonth(new Date(new Date(sentAt).getTime() + validDays * 86_400_000).toISOString())}
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-body-sm text-grey-600">
            Agora entre como cliente, abra um convite e faça check-in com a palavra do dia.
          </p>
          <ButtonLink href="/cliente" variant="secondary" icon={Users} className="mt-4 w-full">
            Ver como cliente
          </ButtonLink>
        </>
      ) : (
        <>
          <p className="mt-2 text-body text-grey-800">
            Revise a amostra. Ao aprovar, os {invites} chegam no app de quem está no grupo convidado.
          </p>
          <Button variant="primary" icon={Send} onClick={() => setOpen(true)} className="mt-4 w-full">
            Aprovar e enviar
          </Button>
        </>
      )}

      <Modal
        open={open}
        onClose={close}
        title={`Enviar ${invites}?`}
        description={
          <p>
            Essa ação não pode ser desfeita. Os {plural(controlCount, "cliente", "clientes")} do grupo de comparação
            não recebem nada: são eles que mostram quantas visitas o convite gerou a mais.
          </p>
        }
        actions={
          <>
            <Button variant="secondary" onClick={close} disabled={pending}>
              Cancelar
            </Button>
            <Button variant="primary" icon={Send} loading={pending} onClick={confirm}>
              Enviar convites
            </Button>
          </>
        }
      >
        {error && <InlineError>{error}</InlineError>}
      </Modal>

      <Toast message={toast} onDismiss={dismiss} />
    </section>
  );
}
