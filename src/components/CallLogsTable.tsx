import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { VoiceCall } from "../lib/supabase";
import { deleteVoiceCall } from "../hooks/useCalls";
import { formatDateTime, formatDuration, formatMs, statusClass } from "../lib/format";
import { displayAgentName, displayCallPhone, isInboundCall } from "../lib/servers";
import { IconTrash } from "../lib/icons";
import { ConfirmDialog } from "./ConfirmDialog";
import { TranscriptDrawer } from "./TranscriptDrawer";
import { RecordingButton } from "./RecordingButton";

const PAGE_SIZE = 10;

type Props = {
  calls: VoiceCall[];
  variant?: "full" | "recent";
  title?: string;
  showViewAll?: boolean;
  onRefresh?: () => void;
};

export function CallLogsTable({
  calls,
  variant = "full",
  title = "Call Logs",
  showViewAll,
  onRefresh,
}: Props) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [viewCall, setViewCall] = useState<VoiceCall | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VoiceCall | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return calls;
    return calls.filter(
      (c) =>
        (c.to_number ?? "").toLowerCase().includes(needle) ||
        (c.from_number ?? "").toLowerCase().includes(needle) ||
        (c.call_sid ?? "").toLowerCase().includes(needle)
    );
  }, [calls, q]);

  const displayed =
    variant === "recent" ? filtered.slice(0, 10) : filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const pageCount = variant === "full" ? Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)) : 1;

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    const err = await deleteVoiceCall(deleteTarget.id, deleteTarget.voice_agents?.slug);
    setDeleting(false);
    if (err) {
      setDeleteError(err);
      return;
    }
    if (viewCall?.id === deleteTarget.id) setViewCall(null);
    setDeleteTarget(null);
    onRefresh?.();
  }

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h2>
            {showViewAll ? (
              <Link to="/call-logs" className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
                View all
              </Link>
            ) : null}
          </div>
          {variant === "full" ? (
            <input
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-800"
              placeholder="Search phone or call SID…"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
              aria-label="Search call logs"
            />
          ) : null}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Agent</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Response</th>
                <th className="px-4 py-3">Latency</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Recording</th>
                <th className="px-4 py-3">Transcript</th>
                <th className="px-4 py-3 w-20">Actions</th>
              </tr>
            </thead>
            <tbody>
              {displayed.map((c) => (
                <tr
                  key={c.id}
                  className="border-t border-slate-100 transition hover:bg-slate-50/80 dark:border-slate-800 dark:hover:bg-slate-800/50"
                >
                  <td className="whitespace-nowrap px-4 py-3">{formatDateTime(c.started_at)}</td>
                  <td className="px-4 py-3 font-mono text-xs">
                    <span>{displayCallPhone(c)}</span>
                    {isInboundCall(c) ? (
                      <span className="ml-1.5 rounded bg-blue-100 px-1.5 py-0.5 font-sans text-[10px] font-medium text-blue-800 dark:bg-blue-900/50 dark:text-blue-200">
                        Inbound
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">{displayAgentName(c)}</td>
                  <td className="px-4 py-3">{formatDuration(c.duration_seconds)}</td>
                  <td className="px-4 py-3">{formatMs(c.avg_response_seconds)}</td>
                  <td className="px-4 py-3">
                    {c.avg_route_ms != null && c.avg_route_ms > 0
                      ? `${Math.round(c.avg_route_ms)} ms`
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusClass(c.status)}`}
                    >
                      {c.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <RecordingButton
                      path={c.recording_storage_path}
                      durationSec={c.recording_duration_seconds ?? c.duration_seconds}
                      agentSlug={c.voice_agents?.slug}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                      onClick={() => setViewCall(c)}
                    >
                      View
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={deleting && deleteTarget?.id === c.id}
                      title="Delete call"
                      aria-label="Delete call"
                      className="rounded-md p-1.5 text-rose-600 transition hover:bg-rose-50 disabled:opacity-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(c);
                      }}
                    >
                      {deleting && deleteTarget?.id === c.id ? (
                        <span className="inline-block h-4 w-4 animate-pulse text-xs leading-4">…</span>
                      ) : (
                        <IconTrash className="h-4 w-4" />
                      )}
                    </button>
                  </td>
                </tr>
              ))}
              {!displayed.length ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-slate-500 dark:text-slate-400">
                    No calls in this view yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        {variant === "full" && filtered.length > PAGE_SIZE ? (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2 text-xs dark:border-slate-800">
            <span className="text-slate-500">
              Page {page + 1} of {pageCount} · {filtered.length} calls
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-slate-200 px-2 py-1 disabled:opacity-40 dark:border-slate-600"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= pageCount - 1}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-200 px-2 py-1 disabled:opacity-40 dark:border-slate-600"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </div>
      {viewCall ? <TranscriptDrawer call={viewCall} onClose={() => setViewCall(null)} /> : null}
      <ConfirmDialog
        open={deleteTarget != null}
        title="Delete call?"
        message={
          deleteTarget
            ? `Remove the call to ${deleteTarget.to_number ?? deleteTarget.call_sid}? Logs, transcript, and turn metrics in the dashboard will be removed. This cannot be undone.`
            : ""
        }
        error={deleteError}
        confirmLabel="Delete"
        busy={deleting}
        onCancel={() => {
          if (!deleting) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}