import { getTenantWorkspace, usagePercent, type TenantWorkspace } from "../../lib/mockTenantWorkspace";

export function UsageBar({
  used,
  included,
  compact,
}: {
  used: number;
  included: number;
  compact?: boolean;
}) {
  const pct = usagePercent(used, included);
  const tone =
    pct >= 90 ? "bg-rose-500" : pct >= 70 ? "bg-amber-500" : "bg-emerald-500";
  return (
    <div>
      <div className={`flex items-baseline justify-between gap-2 ${compact ? "text-xs" : "text-sm"}`}>
        <span className="font-medium text-[#1f2933]">
          {used.toLocaleString()} / {included.toLocaleString()} min
        </span>
        <span className="text-[#6b7280]">{pct}% used</span>
      </div>
      <div className={`overflow-hidden rounded-sm bg-[#eef1f5] ${compact ? "mt-1.5 h-1.5" : "mt-2 h-2"}`}>
        <div className={`h-full rounded-sm transition-all ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function TenantPlanDetails({
  workspace,
  variant = "full",
}: {
  workspace: TenantWorkspace;
  variant?: "full" | "sidebar";
}) {
  const compact = variant === "sidebar";
  return (
    <div className={compact ? "" : "app-subtle rounded-lg p-4"}>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6b7280]">
        Current plan
      </p>
      <p className={`font-semibold text-[#1f2933] ${compact ? "mt-0.5 text-sm" : "mt-1 text-lg"}`}>
        {workspace.planName}
      </p>
      <p className={`text-[#4b5563] ${compact ? "text-xs" : "text-sm"}`}>
        {workspace.planPrice}
        <span className="text-[#6b7280]"> · {workspace.planCadence}</span>
      </p>
      <div className={compact ? "mt-2" : "mt-3"}>
        <UsageBar used={workspace.minutesUsed} included={workspace.minutesIncluded} compact={compact} />
      </div>
      <p className={`text-[#6b7280] ${compact ? "mt-2 text-[10px]" : "mt-3 text-xs"}`}>
        {workspace.agentsActive} voice agent{workspace.agentsActive === 1 ? "" : "s"} active
      </p>
    </div>
  );
}

export function resolveTenantWorkspace(tenantId: string | null | undefined) {
  return getTenantWorkspace(tenantId);
}