import { Skeleton } from "../components/ui/skeleton";
import { panel } from "./ui";
import { cn } from "../lib/utils";
import { td } from "./ui";

type TableSkeletonProps = {
  columns: number;
  rows?: number;
  compact?: boolean;
  recordings?: boolean;
};

export function VpMetricCardsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-4 xl:grid-cols-6"
      aria-busy="true"
      aria-label="Loading call metrics"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={cn(panel, "min-w-0 p-3.5 sm:p-4")} aria-hidden>
          <Skeleton className="mb-2.5 size-9 rounded-lg" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="mt-3 h-8 w-16" />
          <Skeleton className="mt-2 h-3 w-28" />
        </div>
      ))}
    </div>
  );
}

export function VpCallTableRowsSkeleton({
  columns,
  rows = 6,
  compact = false,
}: TableSkeletonProps) {
  return (
    <>
      {Array.from({ length: rows }).map((_, row) => (
        <tr key={row} className="hover:bg-transparent" aria-hidden>
          {Array.from({ length: columns }).map((__, col) => (
            <td key={col} className={td}>
              {compact && col === 0 ? (
                <CompactCallCellSkeleton />
              ) : (
                <Skeleton
                  className={cn(
                    "h-4",
                    col === columns - 1 && !compact ? "size-9 rounded-lg" : "w-24",
                    compact && col === 3 ? "w-12" : "",
                  )}
                />
              )}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

function CompactCallCellSkeleton() {
  return (
    <div className="flex items-center gap-2">
      <Skeleton className="size-8 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-40" />
      </div>
    </div>
  );
}

export function VpCallLogCardsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <ul className="divide-y divide-[#e9eef1] md:hidden" aria-busy="true" aria-label="Loading call logs">
      {Array.from({ length: rows }).map((_, i) => (
        <li key={i} className="flex items-start gap-3 px-4 py-3" aria-hidden>
          <Skeleton className="size-10 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-48" />
            <div className="flex gap-2 pt-1">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-4 w-12" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
