/**
 * Formatação de valores no padrão brasileiro (DESIGN.md §7): "R$ 10", "0,3 km", "10%", "dd/mm".
 * Funções puras, usadas no servidor e no navegador.
 */

const integer = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const twoDecimals = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const upToOneDecimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** 1500 → "R$ 15"; 2310 → "R$ 23,10". */
export function formatReais(cents: number): string {
  const value = cents / 100;
  return `R$ ${cents % 100 === 0 ? integer.format(value) : twoDecimals.format(value)}`;
}

/** 2.5 → "2,5 km"; 3 → "3 km". */
export function formatKm(km: number): string {
  return `${upToOneDecimal.format(km)} km`;
}

/** Data ISO → "dd/mm" no horário de Brasília. */
export function formatDayMonth(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" }).format(
    new Date(iso),
  );
}

/** "dezembro" para a data dada, no horário de Brasília. */
export function monthName(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "America/Sao_Paulo" }).format(date);
}

/** 1 → "1 cliente"; 2 → "2 clientes". */
export function plural(n: number, singular: string, pluralForm: string): string {
  return `${integer.format(n)} ${n === 1 ? singular : pluralForm}`;
}

/** Resumo da geração dos convites, por grupo: "5 escritos pela IA e 2 pelo modelo padrão." */
export function generationSummary(ai: number, fallback: number): string {
  return `${plural(ai, "escrito", "escritos")} pela IA e ${integer.format(fallback)} pelo modelo padrão.`;
}

/** 0.17708 → "17,7%"; 0 → "0%". Recebe uma fração de 0 a 1. */
export function formatPercent(fraction: number): string {
  return `${upToOneDecimal.format(fraction * 100)}%`;
}

/** 9.375 → "+9,4 p.p."; −2 → "−2 p.p."; 0 → "0 p.p." (pontos percentuais). */
export function formatPoints(points: number): string {
  const rounded = Math.round(points * 10) / 10;
  if (rounded === 0) return "0 p.p.";
  const sign = rounded > 0 ? "+" : "−";
  return `${sign}${upToOneDecimal.format(Math.abs(rounded))} p.p.`;
}
