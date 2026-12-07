/**
 * Barra de progresso (DESIGN.md §4.1): trilho grey-100, preenchimento brand-red.
 * Sem total conhecido (`max` = 0), pulsa como indeterminada. O texto do progresso
 * fica fora da barra, numa região aria-live de quem usa.
 */

type ProgressBarProps = {
  value: number;
  max: number;
  /** Nome acessível da barra, ex.: "Progresso da geração dos convites". */
  label: string;
  className?: string;
};

export function ProgressBar({ value, max, label, className = "" }: ProgressBarProps) {
  const indeterminate = max <= 0;
  const pct = indeterminate ? 100 : Math.min(100, Math.round((value / max) * 100));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={indeterminate ? undefined : max}
      aria-valuenow={indeterminate ? undefined : value}
      className={`h-2 overflow-hidden rounded-full bg-grey-100 ${className}`}
    >
      <div
        className={`h-full rounded-full bg-brand-red transition-[width] duration-200 ease-standard ${
          indeterminate ? "animate-pulse opacity-40" : ""
        }`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
