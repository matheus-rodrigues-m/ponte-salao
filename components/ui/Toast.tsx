"use client";

import { CircleCheck } from "lucide-react";
import { useEffect } from "react";

/**
 * Retorno rápido (DESIGN.md §4.1): fundo grey-800, texto branco, some em 4 segundos.
 * A região aria-live fica sempre montada, para o leitor de tela anunciar a mensagem.
 */

export const TOAST_DURATION_MS = 4000;

type ToastProps = {
  message: string | null;
  onDismiss: () => void;
  /** "aboveNav" no app do cliente, para não cobrir a BottomNav. */
  position?: "bottom" | "aboveNav";
};

export function Toast({ message, onDismiss, position = "bottom" }: ToastProps) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDismiss, TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 z-400 flex justify-center px-4 ${position === "aboveNav" ? "bottom-20" : "bottom-6"}`}
    >
      {message && (
        <p className="flex animate-fade-in items-center gap-2 rounded-full bg-grey-800 px-5 py-3 text-body-sm font-medium text-white shadow-md">
          <CircleCheck size={20} aria-hidden="true" />
          {message}
        </p>
      )}
    </div>
  );
}
