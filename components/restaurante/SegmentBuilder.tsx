"use client";

import { CircleCheck } from "lucide-react";
import { ChipGroup } from "@/components/ui/ChipGroup";
import { InfoCallout } from "@/components/ui/InfoCallout";
import { RangeField } from "@/components/ui/RangeField";
import type { SegmentFilters } from "@/lib/db/types";
import { formatKm, plural } from "@/lib/format";
import { SEGMENT_LIMITS } from "@/lib/rules/segment";

/**
 * Montagem do segmento (DESIGN.md §4.3, SPEC.md R1, R2, R4): filtros com contador ao vivo
 * e aviso de quem ficou de fora por já estar em outra campanha ativa.
 */

const SHIFT_OPTIONS = [
  { value: "any", label: "Qualquer" },
  { value: "almoco", label: "Almoço" },
  { value: "jantar", label: "Jantar" },
] as const;

type SegmentBuilderProps = {
  filters: SegmentFilters;
  onChange: (filters: SegmentFilters) => void;
  eligibleCount: number;
  excludedCount: number;
};

export function SegmentBuilder({ filters, onChange, eligibleCount, excludedCount }: SegmentBuilderProps) {
  const { distanceKm, ordersPerMonth } = SEGMENT_LIMITS;

  return (
    <div className="flex flex-col gap-6">
      <RangeField
        label="Distância máxima do restaurante"
        value={filters.maxDistanceKm}
        min={distanceKm.min}
        max={distanceKm.max}
        step={distanceKm.step}
        format={formatKm}
        onChange={(maxDistanceKm) => onChange({ ...filters, maxDistanceKm })}
      />

      <RangeField
        label="Pedidos de delivery por mês, no mínimo"
        value={filters.minOrdersPerMonth}
        min={ordersPerMonth.min}
        max={ordersPerMonth.max}
        step={ordersPerMonth.step}
        format={(n) => (n === 1 ? "1 por mês" : `${n} por mês`)}
        hint="Média dos últimos 12 meses."
        onChange={(minOrdersPerMonth) => onChange({ ...filters, minOrdersPerMonth })}
      />

      <ChipGroup
        name="shift"
        legend="Turno em que costuma pedir"
        options={SHIFT_OPTIONS}
        value={filters.shift}
        onChange={(shift) => onChange({ ...filters, shift })}
      />

      <p className="flex items-start gap-2 text-body-sm text-grey-800">
        <CircleCheck size={20} aria-hidden="true" className="shrink-0 text-success-700" />
        Só entra quem ainda não conhece o salão. Essa regra vale sempre.
      </p>

      <div className="rounded-sm bg-cream-50 p-4">
        <p aria-live="polite" aria-atomic="true" className="text-body text-grey-800">
          <span key={eligibleCount} className="inline-block animate-fade-in text-kpi tabular-nums">
            {eligibleCount}
          </span>{" "}
          {eligibleCount === 1 ? "cliente neste segmento" : "clientes neste segmento"}
        </p>
      </div>

      {excludedCount > 0 && (
        <InfoCallout tone="warning" title={`${plural(excludedCount, "cliente ficou", "clientes ficaram")} de fora`}>
          {excludedCount === 1 ? "Ele já está" : "Eles já estão"} em outra campanha ativa. Cada cliente participa de
          uma campanha por vez, pra comparação não misturar convites.
        </InfoCallout>
      )}
    </div>
  );
}
