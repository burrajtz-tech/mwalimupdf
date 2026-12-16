import { Skeleton } from "@/components/ui/skeleton";
export function PageSkeleton() {
  return (
    <main
      aria-label="Loading page"
      aria-busy="true"
      className="mx-auto grid max-w-4xl gap-6 px-4 py-8"
    >
      <Skeleton className="h-7 w-36" />
      <Skeleton className="h-10 w-3/4" />
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
      <Skeleton className="h-10 w-32 justify-self-end" />
    </main>
  );
}
