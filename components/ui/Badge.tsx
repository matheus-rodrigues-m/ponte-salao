import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Selo curto de novidade ou status (DESIGN.md §4.1).
 * "new": pill brand-red, texto branco 12/700. Status: fundo claro semântico com texto escuro do mesmo tom.
 * Verde fica reservado ao BenefitTag; aqui não há tom "success".
 */

export type BadgeTone = "new" | "neutral" | "info" | "warning";

const TONES: Record<BadgeTone, string> = {
  new: "bg-brand-red text-white font-bold",
  neutral: "bg-grey-100 text-grey-800 font-semibold",
  info: "bg-info-50 text-info-700 font-semibold",
  warning: "bg-warning-50 text-warning-700 font-semibold",
};

type BadgeProps = {
  tone?: BadgeTone;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
};

export function Badge({ tone = "neutral", icon: Icon, children, className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-caption ${TONES[tone]} ${className}`}
    >
      {Icon && <Icon size={14} aria-hidden="true" />}
      {children}
    </span>
  );
}
