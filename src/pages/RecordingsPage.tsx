import { useScopedCalls } from "../context/ServerScopeContext";
import { RecordingButton } from "../components/RecordingButton";
import { formatDateTime, formatDuration } from "../lib/format";
import { displayAgentName, displayCallPhone, isInboundCall } from "../lib/servers";

export function RecordingsPage() {
  const { calls } = useScopedCalls(30);
  const withRec = calls.filter((c) => c.recording_storage_path);

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Recordings for the server selected in the navbar.
      </p>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 text-left">Time</th>
              <th className="px-4 py-3 text-left">Phone</th>
              <th className="px-4 py-3 text-left">Server</th>
              <th className="px-4 py-3 text-left">Duration</th>
              <th className="px-4 py-3 text-left">Play</th>
            </tr>
          </thead>
          <tbody>
            {withRec.map((c) => (
              <tr key={c.id} className="border-t border-slate-100 dark:border-slate-800">
                <td className="px-4 py-3">{formatDateTime(c.started_at)}</td>
                <td className="px-4 py-3 font-mono text-xs">
                  <span>{displayCallPhone(c)}</span>
                  {isInboundCall(c) ? (
                    <span className="ml-1.5 rounded bg-blue-100 px-1.5 py-0.5 font-sans text-[10px] font-medium text-blue-800 dark:bg-blue-900/50 dark:text-blue-200">
                      Inbound
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-xs">{displayAgentName(c)}</td>
                <td className="px-4 py-3">
                  {formatDuration(c.recording_duration_seconds ?? c.duration_seconds)}
                </td>
                <td className="px-4 py-3">
                  <RecordingButton
                    path={c.recording_storage_path}
                    durationSec={c.recording_duration_seconds ?? c.duration_seconds}
                    agentSlug={c.voice_agents?.slug}
                  />
                </td>
              </tr>
            ))}
            {!withRec.length ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-500 dark:text-slate-400">
                  No recordings in this server view yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}