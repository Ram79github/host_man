import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading workspace"
      className="flex h-full min-h-0 bg-background"
    >
      <section className="flex min-w-0 flex-[1.8] flex-col border-r border-border p-4">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-8 w-24" />
          <Skeleton className="ml-auto h-8 w-20" />
        </div>
        <div className="mt-5 flex gap-2">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-20" />
        </div>
        <div className="mt-5 flex gap-5 border-b border-border pb-3">
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-5 w-16" />
        </div>
        <Skeleton className="mt-4 min-h-0 flex-1 rounded-lg" />
      </section>

      <aside className="hidden w-[34%] min-w-72 flex-col p-4 md:flex">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="size-8 rounded-md" />
        </div>
        <Skeleton className="mt-4 h-9 w-full" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      </aside>
    </div>
  );
}
