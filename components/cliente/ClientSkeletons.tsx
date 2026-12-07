import { Skeleton } from "@/components/ui/Skeleton";

/** Esqueletos das telas do cliente (DESIGN.md §4.1, Skeleton). */

function Status({ label }: { label: string }) {
  return <span className="sr-only">{label}</span>;
}

export function HomeSkeleton() {
  return (
    <div role="status" className="flex flex-col">
      <Status label="Carregando o Comer Fora…" />
      <Skeleton className="h-52 w-full rounded-t-none rounded-b-xl" />
      <div className="flex flex-col gap-6 px-5 pt-6">
        <Skeleton className="h-12 w-full rounded-md" />
        <div className="flex gap-3">
          <Skeleton className="h-45 w-35 shrink-0 rounded-lg" />
          <Skeleton className="h-45 w-35 shrink-0 rounded-lg" />
          <Skeleton className="h-45 w-35 shrink-0 rounded-lg" />
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function PageSkeleton({ label }: { label: string }) {
  return (
    <div role="status" className="flex flex-col gap-4 px-5 pt-6">
      <Status label={label} />
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-5 w-1/2" />
      <Skeleton className="mt-2 h-40 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
    </div>
  );
}
