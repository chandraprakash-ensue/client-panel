import { Link } from "react-router-dom";
import { countActiveAgents } from "../../lib/mockAgents";
import { TenantPlanDetails, resolveTenantWorkspace } from "../plan/TenantPlanUsage";
import type { SessionUser } from "../../lib/mockAuth";

export function SidebarPlanWidget({ user, collapsed }: { user: SessionUser; collapsed: boolean }) {
  if (user.role !== "tenant_admin" || collapsed) return null;

  const workspace = {
    ...resolveTenantWorkspace(user.tenantId),
    agentsActive: user.tenantId ? countActiveAgents(user.tenantId) : 0,
  };

  return (
    <div className="mb-3 rounded-lg border border-[#e8ecf0] bg-[#f8fafc] p-3">
      <TenantPlanDetails workspace={workspace} variant="sidebar" />
      <Link
        to="/plan"
        className="app-button--ghost mt-3 flex w-full items-center justify-center px-2 py-1.5 text-xs font-semibold"
      >
        Manage plan
      </Link>
    </div>
  );
}