import type { ReactNode } from "react";
import { Skeleton } from "./ui/skeleton";

type Props = {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  loading?: boolean;
};

export function StatCard({ label, value, hint, icon, loading }: Props) {
  if (loading) {
    return (
      <div className="app-glass rounded-[16px] p-4" aria-busy="true" aria-label={`Loading ${label}`}>
        <Skeleton className="mb-3 size-8 rounded-lg" />
        <Skeleton className="h-3 w-20" />
        <Skeleton className="mt-3 h-8 w-16" />
      </div>
    );
  }

  return (
    <div className="app-glass rounded-[16px] p-4 transition hover:shadow-md">
      <div className="mb-2 flex items-start justify-between gap-2">
        {icon ? <span className="app-kpi-icon">{icon}</span> : null}
      </div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6b7280]">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-[#1f2933]">{value}</p>
      {hint ? <p className="mt-1 text-xs text-[#6b7280]">{hint}</p> : null}
    </div>
  );
}