import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PageIntro } from "../components/PageIntro";
import { useAuth } from "../context/AuthContext";
import {
  listVoiceAgents,
  setVoiceAgentStatus,
  type AgentStatus,
  type VoiceAgent,
} from "../lib/mockAgents";

const STATUS_LABEL: Record<AgentStatus, string> = {
  active: "Active",
  draft: "Draft",
  paused: "Paused",
};

function StatusBadge({ status }: { status: AgentStatus }) {
  const tone =
    status === "active"
      ? "bg-emerald-500/15 text-emerald-800"
      : status === "draft"
        ? "bg-slate-200 text-slate-700"
        : "bg-amber-500/15 text-amber-900";
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function AgentsPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";
  const [tick, setTick] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const agents = useMemo(() => {
    void tick;
    return isSuperAdmin ? listVoiceAgents() : listVoiceAgents(user?.tenantId);
  }, [isSuperAdmin, user?.tenantId, tick]);

  function refresh() {
    setTick((n) => n + 1);
  }

  function publish(id: string) {
    setError(null);
    try {
      setVoiceAgentStatus(id, "active");
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish agent.");
    }
  }

  function pause(id: string) {
    setError(null);
    try {
      setVoiceAgentStatus(id, "paused");
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not pause agent.");
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        title="Voice agents"
        description={
          isSuperAdmin
            ? "Create and manage AI voice agents for each business. Behavior is defined with prompts until your voice API is connected."
            : "Build AI agents with a system prompt and opening line. Publish when you are ready to place calls."
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#4b5563]">
          {agents.length} agent{agents.length === 1 ? "" : "s"}
          {isSuperAdmin ? " across all workspaces" : " in your workspace"}
        </p>
        <Link to="/agents/new" className="app-button inline-flex px-4 py-2 text-sm">
          New agent
        </Link>
      </div>

      {error ? (
        <p className="auth-alert" role="alert">
          {error}
        </p>
      ) : null}

      <div className="app-glass overflow-hidden rounded-[20px]">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-[#e5e9ef] bg-[#f8fafc] text-xs uppercase tracking-wide text-[#6b7280]">
              <tr>
                <th className="px-4 py-3 font-semibold">Agent</th>
                {isSuperAdmin ? (
                  <th className="px-4 py-3 font-semibold">Business</th>
                ) : null}
                <th className="px-4 py-3 font-semibold">Language</th>
                <th className="px-4 py-3 font-semibold">Purpose</th>
                <th className="px-4 py-3 font-semibold">Calls (7d)</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((row) => (
                <AgentRow
                  key={row.id}
                  row={row}
                  showTenant={isSuperAdmin}
                  onPublish={() => publish(row.id)}
                  onPause={() => pause(row.id)}
                />
              ))}
              {!agents.length ? (
                <tr>
                  <td
                    colSpan={isSuperAdmin ? 7 : 6}
                    className="px-4 py-12 text-center text-[#6b7280]"
                  >
                    No agents yet.{" "}
                    <Link to="/agents/new" className="font-medium text-[#1f2933] underline-offset-2 hover:underline">
                      Create one with prompts
                    </Link>
                    .
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function AgentRow({
  row,
  showTenant,
  onPublish,
  onPause,
}: {
  row: VoiceAgent;
  showTenant: boolean;
  onPublish: () => void;
  onPause: () => void;
}) {
  return (
    <tr className="border-t border-[#eef1f5]">
      <td className="px-4 py-3">
        <Link
          to={`/agents/${row.id}/edit`}
          className="font-medium text-[#1f2933] hover:underline"
        >
          {row.name}
        </Link>
        <p className="font-mono text-xs text-[#6b7280]">{row.slug}</p>
      </td>
      {showTenant ? (
        <td className="px-4 py-3 text-[#4b5563]">{row.tenantName}</td>
      ) : null}
      <td className="px-4 py-3 text-[#4b5563]">{row.language}</td>
      <td className="max-w-xs px-4 py-3 text-[#4b5563]">{row.purpose}</td>
      <td className="px-4 py-3 font-medium text-[#1f2933]">{row.callsThisWeek}</td>
      <td className="px-4 py-3">
        <StatusBadge status={row.status} />
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/agents/${row.id}/edit`}
            className="app-button--ghost app-button--sm inline-flex"
          >
            Edit
          </Link>
          <button
            type="button"
            className="app-button app-button--sm"
            disabled={row.status === "active"}
            onClick={onPublish}
          >
            Publish
          </button>
          <button
            type="button"
            className="app-button--danger-outline"
            disabled={row.status === "paused"}
            onClick={onPause}
          >
            Pause
          </button>
        </div>
      </td>
    </tr>
  );
}