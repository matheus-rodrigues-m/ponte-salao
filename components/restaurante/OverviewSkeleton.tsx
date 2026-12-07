import { Skeleton } from "@/components/ui/Skeleton";

/** Carregamento de /restaurante: KPIs, lista de campanhas e a coluna da palavra do dia. */
export function OverviewSkeleton() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-8">
      <span className="sr-only">Carregando o painel…</span>

      <div>
        <Skeleton className="h-7 w-56" />
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-md bg-white p-5 shadow-sm">
              <Skeleton className="h-9 w-16" />
              <Skeleton className="mt-2 h-5 w-full" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="flex flex-col gap-3 lg:col-span-8">
          <Skeleton className="mb-1 h-7 w-40" />
          {[0, 1].map((i) => (
            <div key={i} className="rounded-md border border-grey-200 bg-white p-5 shadow-sm">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="mt-3 h-6 w-2/3" />
              <Skeleton className="mt-2 h-5 w-full" />
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-4 lg:col-span-4">
          <div className="rounded-md bg-white p-5 shadow-sm">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="mt-3 h-16 w-full" />
            <Skeleton className="mt-4 h-12 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
