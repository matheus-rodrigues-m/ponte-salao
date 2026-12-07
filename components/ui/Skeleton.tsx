/**
 * Bloco de carregamento (DESIGN.md §4.1): grey-100 com pulso suave.
 * Decorativo: quem usa deve envolver os blocos num role="status" com texto para leitores de tela.
 */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-xs bg-grey-100 ${className}`} />;
}
