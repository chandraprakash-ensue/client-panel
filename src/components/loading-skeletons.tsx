import { Skeleton } from "./ui/skeleton";

export function CallLogsTableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i} className="border-t border-[#eef1f5]" aria-hidden>
          <td className="px-4 py-3">
            <Skeleton className="h-4 w-28" />
          </td>
          <td className="px-4 py-3">
            <Skeleton className="h-4 w-32" />
          </td>
          <td className="px-4 py-3">
            <Skeleton className="h-4 w-20" />
          </td>
          <td className="px-4 py-3">
            <Skeleton className="h-4 w-12" />
          </td>
          <td className="px-4 py-3">
            <Skeleton className="h-4 w-10" />
          </td>
          <td className="px-4 py-3">
            <Skeleton className="h-4 w-14" />
          </td>
          <td className="px-4 py-3">
            <Skeleton className="h-6 w-20 rounded-full" />
          </td>
          <td className="px-4 py-3">
            <Skeleton className="h-8 w-16" />
          </td>
          <td className="px-4 py-3">
            <Skeleton className="h-4 w-10" />
          </td>
          <td className="px-4 py-3">
            <Skeleton className="size-8 rounded-md" />
          </td>
        </tr>
      ))}
    </>
  );
}

export function TranscriptLinesSkeleton({ lines = 4 }: { lines?: number }) {
  return (
    <div className="space-y-4 p-1" aria-busy="true" aria-label="Loading transcript">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className={`flex flex-col gap-2 ${i % 2 === 0 ? "items-end" : "items-start"}`}
          aria-hidden
        >
          <Skeleton className="h-3 w-24" />
          <Skeleton className={`h-16 rounded-2xl ${i % 2 === 0 ? "w-[78%]" : "w-[85%]"}`} />
        </div>
      ))}
    </div>
  );
}

export function RecordingPanelSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading recording">
      <div className="space-y-2">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-56" />
      </div>
      <div className="rounded-xl border border-[#e6ebef] bg-[#f4f7f8] p-5">
        <Skeleton className="h-12 w-full rounded-lg" />
      </div>
    </div>
  );
}

export function RecordingsTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i} className="border-t border-[#eef1f5]" aria-hidden>
          <td className="px-4 py-3">
            <Skeleton className="h-4 w-28" />
          </td>
          <td className="px-4 py-3">
            <Skeleton className="h-4 w-32" />
          </td>
          <td className="px-4 py-3">
            <Skeleton className="h-4 w-20" />
          </td>
          <td className="px-4 py-3">
            <Skeleton className="h-4 w-12" />
          </td>
          <td className="px-4 py-3">
            <Skeleton className="h-8 w-24" />
          </td>
        </tr>
      ))}
    </>
  );
}

export function ChatThinkingSkeleton() {
  return (
    <article className="vp-doc-chat-bot" aria-busy="true" aria-label="Assistant is thinking">
      <Skeleton className="mb-2 h-3 w-16" />
      <Skeleton className="h-4 w-full max-w-md" />
      <Skeleton className="mt-2 h-4 w-[80%] max-w-sm" />
    </article>
  );
}