"use client";

import { RotateCcw } from "lucide-react";
import { useCallback, useState, useTransition } from "react";
import { resetDemo } from "@/app/restaurante/actions";
import { Button } from "@/components/ui/Button";
import { InlineError } from "@/components/ui/InlineError";
import { Modal } from "@/components/ui/Modal";
import { Toast } from "@/components/ui/Toast";

/** "Reiniciar demo" (SPEC.md R19), com confirmação antes de apagar. */
export function ResetDemoButton() {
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
      const result = await resetDemo();
      if (result.ok) {
        setOpen(false);
        setToast(result.message ?? "Demo reiniciada.");
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <>
      <Button variant="destructive" icon={RotateCcw} onClick={() => setOpen(true)} className="w-full">
        Reiniciar demo
      </Button>

      <Modal
        open={open}
        onClose={close}
        title="Reiniciar a demo?"
        description={
          <p>
            Isso apaga as campanhas, os convites e os check-ins criados nesta demo. Os clientes de delivery e
            a campanha anterior continuam. Essa ação não pode ser desfeita.
          </p>
        }
        actions={
          <>
            <Button variant="secondary" onClick={close} disabled={pending}>
              Cancelar
            </Button>
            <Button variant="destructive" icon={RotateCcw} loading={pending} onClick={confirm}>
              Reiniciar demo
            </Button>
          </>
        }
      >
        {error && <InlineError>{error}</InlineError>}
      </Modal>

      <Toast message={toast} onDismiss={dismiss} />
    </>
  );
}
