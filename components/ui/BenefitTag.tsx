import { Coins, Gift, Ticket, Utensils, type LucideIcon } from "lucide-react";
import type { BenefitType } from "@/lib/db/types";

/**
 * Selo do benefício (DESIGN.md §4.1): pill success-50, texto success-700 14/600, ícone 16px.
 * O verde é exclusivo deste componente.
 */

const ICONS: Record<BenefitType, LucideIcon> = {
  leve2pague1: Utensils,
  cortesia: Gift,
  desconto_local: Ticket,
  cashback: Coins,
};

export function BenefitTag({ type, label, className = "" }: { type: BenefitType; label: string; className?: string }) {
  const Icon = ICONS[type];
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1 rounded-full bg-success-50 px-3 py-1 text-body-sm font-semibold text-success-700 ${className}`}
    >
      <Icon size={16} aria-hidden="true" className="shrink-0" />
      {label}
    </span>
  );
}

export const BENEFIT_ICONS = ICONS;
