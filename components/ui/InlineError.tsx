import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";

/** Mensagem de erro curta (DESIGN.md §2.3): red-deep, sempre com ícone e texto, anunciada pelo leitor de tela. */
export function InlineError({ id, children, className = "" }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <p id={id} role="alert" className={`flex items-start gap-2 text-body-sm text-red-deep ${className}`}>
      <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
