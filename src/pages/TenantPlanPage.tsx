import { Navigate } from "react-router-dom";
import { PageIntro } from "../components/PageIntro";
import { TenantPlanDetails, resolveTenantWorkspace } from "../components/plan/TenantPlanUsage";
import { useAuth } from "../context/AuthContext";
import { listCallingPlans } from "../lib/mockPlans";

export function TenantPlanPage() {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "super_admin") return <Navigate to="/plans" replace />;

  const workspace = resolveTenantWorkspace(user.tenantId);
  const catalog = listCallingPlans();

  return (
    <div className="space-y-6">
      <PageIntro
        title="Plan & usage"
        description="Your calling allowance and billing tier. Upgrades are handled by the platform team for now."
      />

      <div className="app-glass rounded-[20px] p-5">
        <TenantPlanDetails workspace={workspace} variant="full" />
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold text-[#1f2933]">Available plans</h3>
        <div className="grid gap-4 md:grid-cols-3">
          {catalog.map((plan) => {
            const isCurrent = plan.name === workspace.planName;
            return (
              <div
                key={plan.id}
                className={`app-glass rounded-[20px] p-5 ${plan.featured ? "ring-2 ring-[#1f2933]/15" : ""}`}
              >
                {plan.featured ? (
                  <span className="mb-2 inline-block text-[10px] font-semibold uppercase tracking-wide text-[#6b7280]">
                    Popular
                  </span>
                ) : null}
                <p className="text-lg font-semibold text-[#1f2933]">{plan.name}</p>
                <p className="mt-1 text-2xl font-semibold text-[#1f2933]">{plan.price}</p>
                <p className="text-xs text-[#6b7280]">{plan.cadence}</p>
                <p className="mt-3 text-sm font-medium text-[#374151]">{plan.minutes}</p>
                <p className="mt-2 text-sm text-[#6b7280]">{plan.note}</p>
                {isCurrent ? (
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    Your current plan
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="app-button--ghost mt-4 w-full py-2 text-sm opacity-70"
                    title="Contact your platform admin to change plans"
                  >
                    Request upgrade
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}