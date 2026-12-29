import { Link } from "react-router-dom";
import { listPlatformUsers } from "../../lib/mockAuth";

export function PlatformOverview() {
  const users = listPlatformUsers().filter((u) => u.role === "tenant_admin");
  const pending = users.filter((u) => u.status === "pending").length;
  const active = users.filter((u) => u.status === "active").length;
  const paused = users.filter((u) => u.status === "suspended").length;

  return (
    <div className="app-glass h-full rounded-[20px] p-5">
      <h2 className="text-lg font-semibold text-[#1f2933]">Platform overview</h2>
      <p className="mt-1 text-sm text-[#4b5563]">
        Monitor businesses on the calling platform and approve new signups.
      </p>
      <dl className="mt-5 grid grid-cols-3 gap-3">
        <div className="app-subtle rounded-xl p-3">
          <dt className="text-xs uppercase tracking-wide text-[#6b7280]">Active</dt>
          <dd className="mt-1 text-2xl font-semibold text-[#1f2933]">{active}</dd>
        </div>
        <div className="app-subtle rounded-xl p-3">
          <dt className="text-xs uppercase tracking-wide text-[#6b7280]">Pending</dt>
          <dd className="mt-1 text-2xl font-semibold text-[#1f2933]">{pending}</dd>
        </div>
        <div className="app-subtle rounded-xl p-3">
          <dt className="text-xs uppercase tracking-wide text-[#6b7280]">Paused</dt>
          <dd className="mt-1 text-2xl font-semibold text-[#1f2933]">{paused}</dd>
        </div>
      </dl>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link to="/accounts" className="app-button inline-flex px-4 py-2 text-sm">
          Review accounts
        </Link>
        <Link to="/plans" className="app-button--ghost inline-flex px-4 py-2 text-sm">
          Manage plans
        </Link>
      </div>
    </div>
  );
}