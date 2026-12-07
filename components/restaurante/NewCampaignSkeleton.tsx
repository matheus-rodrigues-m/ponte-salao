import { Skeleton } from "@/components/ui/Skeleton";

/** Carregamento de /restaurante/campanhas/nova: três seções do formulário e o resumo. */
export function NewCampaignSkeleton() {
  return (
    <div role="status" aria-live="polite" className="grid items-start gap-6 lg:grid-cols-12">
      <span className="sr-only">Carregando o formulário…</span>
      <div className="flex flex-col gap-6 lg:col-span-7 xl:col-span-8">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-md bg-white p-6 shadow-sm">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="mt-2 h-5 w-2/3" />
            <Skeleton className="mt-6 h-11 w-full" />
            <Skeleton className="mt-4 h-11 w-full" />
          </div>
        ))}
      </div>
      <div className="rounded-md bg-white p-6 shadow-sm lg:col-span-5 xl:col-span-4">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="mt-4 h-9 w-40" />
        <Skeleton className="mt-4 h-4 w-full" />
        <Skeleton className="mt-6 h-24 w-full" />
        <Skeleton className="mt-6 h-12 w-full" />
      </div>
    </div>
  );
}
