import { useMemo, useState, type ReactNode } from "react";
import {
  listPlatformUsers,
  updatePlatformUserStatus,
  type AccountStatus,
  type SessionUser,
} from "../lib/mockAuth";

const STATUS_LABEL: Record<AccountStatus, string> = {
  pending: "Pending",
  active: "Active",
  suspended: "Paused",
};

function StatusBadge({ status }: { status: AccountStatus }) {
  const tone =
    status === "active"
      ? "bg-emerald-500/15 text-emerald-800"
      : status === "pending"
        ? "bg-amber-500/15 text-amber-900"
        : "bg-rose-500/15 text-rose-800";
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function AccountsPage() {
  const [users, setUsers] = useState<SessionUser[]>(() => listPlatformUsers());
  const [error, setError] = useState<string | null>(null);

  const tenants = useMemo(
    () => users.filter((u) => u.role === "tenant_admin"),
    [users],
  );

  function setStatus(userId: string, status: AccountStatus) {
    setError(null);
    try {
      updatePlatformUserStatus(userId, status);
      setUsers(listPlatformUsers());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update account.");
    }
  }

  return (
    <div className="space-y-6">
      <Metadata>
        <h2 className="text-lg font-semibold text-[#1f2933]">Business accounts</h2>
        <p className="mt-1 text-sm text-[#4b5563]">
          Review signups and turn calling on or off. Mock data until the backend is connected.
        </p>
      </Metadata>

      {error ? (
        <p className="auth-alert" role="alert">
          {error}
        </p>
      ) : null}

      <div className="app-glass overflow-hidden rounded-[20px]">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-[#e5e9ef] text-xs uppercase tracking-wide text-[#6b7280]">
              <tr>
                <th className="px-4 py-3 font-semibold">Business</th>
                <th className="px-4 py-3 font-semibold">Contact</th>
                <th className="px-4 py-3 font-semibold">Use case</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tenants.map((row) => (
                <tr key={row.id} className="border-t border-[#eef1f5]">
                  <td className="px-4 py-3 font-medium text-[#1f2933]">{row.tenantName}</td>
                  <td className="px-4 py-3 text-[#4b5563]">
                    {row.name}
                    <span className="block text-xs text-[#6b7280]">{row.email}</span>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-[#4b5563]">{row.useCase}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {row.status !== "active" ? (
                        <button
                          type="button"
                          className="app-button app-button--sm"
                          onClick={() => setStatus(row.id, "active")}
                        >
                          Activate
                        </button>
                      ) : null}
                      {row.status !== "suspended" ? (
                        <button
                          type="button"
                          className="app-button--danger-outline"
                          onClick={() => setStatus(row.id, "suspended")}
                        >
                          Deactivate
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Metadata({ children }: { children: ReactNode }) {
  return <div className="app-glass rounded-[20px] p-5">{children}</div>;
}