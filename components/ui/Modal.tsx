"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

/**
 * Sheet / Modal (DESIGN.md §4.1). Usa o <dialog> nativo com showModal():
 * o foco fica preso dentro, Esc fecha e o fundo fica inerte.
 * placement="responsive" (padrão): abaixo de lg vira bottom sheet (raio 24 no topo); a partir de lg, dialog centralizado.
 * placement="sheet": sempre bottom sheet, com a largura do app do cliente (430px), subindo da base.
 */

const PLACEMENTS = {
  responsive: "mx-0 max-w-none rounded-t-xl lg:m-auto lg:max-w-lg lg:rounded-xl",
  sheet: "mx-auto max-w-phone animate-sheet-up rounded-t-xl",
} as const;

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  /** Botões de ação, à direita no desktop e empilhados no mobile. */
  actions?: ReactNode;
  children?: ReactNode;
  placement?: keyof typeof PLACEMENTS;
};

export function Modal({ open, onClose, title, description, actions, children, placement = "responsive" }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={`mt-auto mb-0 w-full bg-white p-0 text-grey-800 shadow-lg backdrop:bg-grey-800/60 ${PLACEMENTS[placement]}`}
    >
      <div className="flex flex-col gap-4 p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-title">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="-mt-2 -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-grey-800 hover:bg-grey-100"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {description && (
          <div id={descriptionId} className="text-body text-grey-600">
            {description}
          </div>
        )}
        {children}
        {actions && <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">{actions}</div>}
      </div>
    </dialog>
  );
}
