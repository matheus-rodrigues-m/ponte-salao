import type { ReactNode } from "react";

/**
 * Número-chave do painel (DESIGN.md §4.3): card branco, raio 16, shadow-sm,
 * valor em text-kpi e uma frase que diz o que o número significa.
 */

type KpiTileProps = {
  label: string;
  value: ReactNode;
  /** Frase curta que explica o número (DESIGN.md §11). */
  description?: ReactNode;
  className?: string;
};

export function KpiTile({ label, value, description, className = "" }: KpiTileProps) {
  return (
    <div className={`flex flex-col gap-1 rounded-md bg-white p-4 shadow-sm sm:p-5 ${className}`}>
      <dt className="order-2 text-body-sm text-grey-600">{label}</dt>
      <dd className="order-1 text-kpi tabular-nums text-grey-800">{value}</dd>
      {description && <dd className="order-3 mt-1 text-caption text-grey-600">{description}</dd>}
    </div>
  );
}
