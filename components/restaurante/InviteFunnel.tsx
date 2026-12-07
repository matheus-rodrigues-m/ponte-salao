import type { InviteFunnel as Funnel } from "@/lib/metrics/campaign";
import { formatPercent } from "@/lib/format";

/**
 * Funil do convite (DESIGN.md §4.3): enviados → abertos → salvos → usados.
 * Cada etapa traz o número, a parcela dos enviados e uma barra brand-red proporcional
 * (decorativa; os números estão no texto). As barras crescem da esquerda (slow).
 */

const STEPS: { key: keyof Funnel; label: string }[] = [
  { key: "sent", label: "Enviados" },
  { key: "opened", label: "Abertos" },
  { key: "saved", label: "Benefício salvo" },
  { key: "redeemed", label: "Usados no salão" },
];

export function InviteFunnel({ funnel, className = "" }: { funnel: Funnel; className?: string }) {
  return (
    <section aria-labelledby="funnel-title" className={`rounded-md bg-white p-5 shadow-sm sm:p-6 ${className}`}>
      <h3 id="funnel-title" className="text-title-sm text-grey-800">
        Funil do convite
      </h3>
      <p className="mt-1 text-body-sm text-grey-600">O que aconteceu com os convites depois do envio.</p>

      <ol className="mt-5 flex flex-col gap-4">
        {STEPS.map(({ key, label }, i) => {
          const value = funnel[key];
          const share = funnel.sent === 0 ? 0 : value / funnel.sent;
          return (
            <li key={key}>
              <div className="flex items-baseline justify-between gap-2 text-body-sm">
                <span className="text-grey-800">{label}</span>
                <span className="tabular-nums">
                  <strong className="font-semibold text-grey-800">{value}</strong>
                  {key !== "sent" && <span className="text-grey-600"> · {formatPercent(share)}</span>}
                </span>
              </div>
              <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-grey-100">
                <div
                  className="h-full origin-left animate-grow-x rounded-full bg-brand-red"
                  style={{ width: `${share * 100}%`, animationDelay: `${i * 80}ms` }}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
