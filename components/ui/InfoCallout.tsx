import { Info, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Caixa que explica um conceito (DESIGN.md §4.3): fundo info-50, texto info-700, ícone de informação.
 * tone="warning" (warning-50 / warning-700) para avisos suaves, como clientes excluídos do segmento.
 */

type InfoCalloutProps = {
  title?: string;
  children: ReactNode;
  tone?: "info" | "warning";
  icon?: LucideIcon;
  className?: string;
};

const TONES = {
  info: { box: "bg-info-50 text-info-700", icon: Info },
  warning: { box: "bg-warning-50 text-warning-700", icon: TriangleAlert },
} as const;

export function InfoCallout({ title, children, tone = "info", icon, className = "" }: InfoCalloutProps) {
  const Icon = icon ?? TONES[tone].icon;
  return (
    <div className={`flex gap-3 rounded-sm p-4 ${TONES[tone].box} ${className}`}>
      <Icon size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
      <div className="text-body-sm">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? "mt-1" : ""}>{children}</div>
      </div>
    </div>
  );
}
