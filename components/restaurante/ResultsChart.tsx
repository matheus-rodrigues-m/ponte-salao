import { formatPercent } from "@/lib/format";

/**
 * Resultado da campanha (DESIGN.md §4.3): barras lado a lado com a taxa de primeira visita do
 * grupo convidado (brand-red) e do grupo de comparação (grey-400 com hachura, nunca só cor).
 * Cada barra tem o valor escrito em cima e o nome do grupo embaixo, em tinta de texto.
 * As barras são decorativas (aria-hidden); os números estão no texto. Crescem da base (slow).
 */

type ResultsChartProps = {
  testRate: number;
  controlRate: number;
  testVisitors: number;
  nTest: number;
  controlVisitors: number;
  nControl: number;
  /** Campanha do seed: janela de 30 dias. Ao vivo: desde o envio. */
  isSeed: boolean;
  className?: string;
};

/** O topo da escala ocupa 85% da área, para o rótulo de valor caber em cima. */
const MAX_BAR = 85;

export function ResultsChart({
  testRate,
  controlRate,
  testVisitors,
  nTest,
  controlVisitors,
  nControl,
  isSeed,
  className = "",
}: ResultsChartProps) {
  // Escala fixa (no mínimo 20%, depois de 10 em 10), para 1,7% não parecer uma barra cheia.
  const scale = Math.max(0.2, Math.ceil(Math.max(testRate, controlRate) * 10) / 10);
  const height = (r: number) => (r === 0 ? 0 : Math.max(2, (r / scale) * MAX_BAR));

  const bars = [
    {
      key: "test",
      label: "Recebeu convite",
      detail: `${testVisitors} de ${nTest} clientes`,
      rate: testRate,
      fill: "bg-brand-red",
    },
    {
      key: "control",
      label: "Grupo de comparação",
      detail: `${controlVisitors} de ${nControl} clientes`,
      rate: controlRate,
      fill: "hatch-control",
    },
  ];

  return (
    <figure aria-labelledby="results-chart-title" className={`rounded-md bg-white p-5 shadow-sm sm:p-6 ${className}`}>
      <figcaption>
        <h3 id="results-chart-title" className="text-title-sm text-grey-800">
          Taxa de primeira visita
        </h3>
        <p className="mt-1 text-body-sm text-grey-600">
          {isSeed
            ? "Quantos de cada grupo foram ao salão pela primeira vez nos 30 dias depois do envio."
            : "Quantos de cada grupo foram ao salão pela primeira vez desde o envio."}
        </p>
      </figcaption>

      <ul className="mt-6 grid grid-cols-2 gap-4 sm:gap-8">
        {bars.map((bar, i) => (
          <li key={bar.key} className="flex flex-col items-center text-center">
            <div className="flex h-48 w-full flex-col items-center justify-end border-b border-grey-400">
              <span className="mb-2 text-title tabular-nums text-grey-800">{formatPercent(bar.rate)}</span>
              <div
                aria-hidden="true"
                className={`w-full max-w-24 origin-bottom animate-grow-y rounded-t-xs ${bar.fill}`}
                style={{ height: `${height(bar.rate)}%`, animationDelay: `${i * 80}ms` }}
              />
            </div>
            <span className="mt-3 text-body-sm font-semibold text-grey-800">
              <span aria-hidden="true" className={`mr-2 inline-block size-3 rounded-full align-middle ${bar.fill}`} />
              {bar.label}
            </span>
            <span className="text-caption text-grey-600">{bar.detail}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
