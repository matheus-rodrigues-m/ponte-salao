"use client";

import type { ReactNode } from "react";

/**
 * Grupo de chips de escolha única (DESIGN.md §4.1, Chip): pill com borda grey-200 e text-label;
 * selecionado com fundo grey-800 e texto branco. Por baixo são rádios nativos, então setas e Tab
 * funcionam como o leitor de tela espera. Alvo de toque de 44px.
 */

type Option<T extends string | number> = { value: T; label: ReactNode };

type ChipGroupProps<T extends string | number> = {
  name: string;
  legend: ReactNode;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Texto de ajuda abaixo da legenda. */
  hint?: ReactNode;
  className?: string;
};

export function ChipGroup<T extends string | number>({
  name,
  legend,
  options,
  value,
  onChange,
  hint,
  className = "",
}: ChipGroupProps<T>) {
  const hintId = hint ? `${name}-hint` : undefined;
  return (
    <fieldset className={className} aria-describedby={hintId}>
      <legend className="text-label text-grey-800">{legend}</legend>
      {hint && (
        <p id={hintId} className="mt-1 text-body-sm text-grey-600">
          {hint}
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={String(option.value)}
              className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-label transition-colors duration-120 ease-standard has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-grey-800 ${
                checked
                  ? "border-grey-800 bg-grey-800 font-semibold text-white"
                  : "border-grey-200 bg-white text-grey-800 hover:bg-grey-100"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={String(option.value)}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
