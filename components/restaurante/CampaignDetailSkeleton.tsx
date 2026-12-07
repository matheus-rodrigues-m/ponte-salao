import { Skeleton } from "@/components/ui/Skeleton";

/** Carregamento de /restaurante/campanhas/[id]. */
export function CampaignDetailSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Carregando a campanha…</span>
      <div className="mt-4 mb-6">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="mt-3 h-8 w-80 max-w-full" />
        <Skeleton className="mt-2 h-5 w-32" />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="rounded-md bg-white p-6 shadow-sm lg:col-span-7">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="mt-3 h-12 w-full" />
          <Skeleton className="mt-4 h-9 w-48" />
          <Skeleton className="mt-4 h-4 w-full" />
          <Skeleton className="mt-3 h-14 w-full" />
        </div>
        <div className="rounded-md bg-white p-6 shadow-sm lg:col-span-5">
          <Skeleton className="h-7 w-28" />
          <Skeleton className="mt-3 h-8 w-40" />
          <Skeleton className="mt-4 h-16 w-full" />
        </div>
      </div>
    </div>
  );
}
