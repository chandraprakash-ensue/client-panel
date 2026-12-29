import { Link } from "react-router-dom";
import type { SessionUser } from "../../lib/mockAuth";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

type Props = {
  user: SessionUser;
};

export function TenantWorkspace({ user }: Props) {
  return (
    <div className="app-glass rounded-[20px] p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6b7280]">
        Calling workspace
      </p>
      <h2 className="mt-1 text-xl font-semibold text-[#1f2933]">
        {greeting()}, {user.name.split(" ")[0]}
      </h2>
      <p className="mt-1 text-sm text-[#4b5563]">
        <span className="font-medium text-[#1f2933]">{user.tenantName}</span>
        {user.useCase ? ` — ${user.useCase}` : null}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link to="/call-logs" className="app-button inline-flex px-4 py-2 text-sm">
          View call logs
        </Link>
        <Link to="/recordings" className="app-button--ghost inline-flex px-4 py-2 text-sm">
          Recordings
        </Link>
      </div>
    </div>
  );
}