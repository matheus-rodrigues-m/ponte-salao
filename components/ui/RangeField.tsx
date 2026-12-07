"use client";

import { useId, type ReactNode } from "react";

/**
 * Controle deslizante com rótulo e valor visíveis (novo, registrado no DESIGN.md §4.1).
 * Usa o input range nativo: teclado (setas, Home, End) e leitor de tela funcionam sem código extra.
 */

type RangeFieldProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  /** Valor formatado para mostrar e para o leitor de tela ("3 km"). */
  format: (value: number) => string;
  hint?: ReactNode;
};

export function RangeField({ label, value, min, max, step, onChange, format, hint }: RangeFieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-label text-grey-800">
          {label}
        </label>
        <output htmlFor={id} className="text-body-strong tabular-nums text-grey-800">
          {format(value)}
        </output>
      </div>
      {hint && (
        <p id={hintId} className="mt-1 text-body-sm text-grey-600">
          {hint}
        </p>
      )}
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={format(value)}
        aria-describedby={hintId}
        className="mt-1 h-11 w-full cursor-pointer accent-brand-red"
      />
      <div aria-hidden="true" className="flex justify-between text-caption text-grey-600">
        <span>{format(min)}</span>
        <span>{format(max)}</span>
      </div>
    </div>
  );
}
