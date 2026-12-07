import { Skeleton } from "@/components/ui/Skeleton";

const ROWS = Array.from({ length: 8 }, (_, i) => i);

/** Carregamento de /restaurante/clientes: resumo, tabela (md+) e cards (mobile). */
export function CustomersTableSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Carregando clientes…</span>

      <Skeleton className="mb-4 h-6 w-full max-w-md" />

      <div className="hidden rounded-md border border-grey-200 bg-white p-4 shadow-sm md:block">
        <Skeleton className="mb-4 h-5 w-full" />
        <div className="flex flex-col gap-3">
          {ROWS.map((i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3 md:hidden">
        {ROWS.slice(0, 4).map((i) => (
          <div key={i} className="rounded-md border border-grey-200 bg-white p-4 shadow-sm">
            <Skeleton className="h-5 w-1/3" />
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Skeleton className="h-9" />
              <Skeleton className="h-9" />
              <Skeleton className="h-9" />
              <Skeleton className="h-9" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
