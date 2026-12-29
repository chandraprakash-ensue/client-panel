import { useScopedCalls } from "../context/ServerScopeContext";
import { RecordingButton } from "../components/RecordingButton";
import { PageIntro } from "../components/PageIntro";
import { formatDateTime, formatDuration } from "../lib/format";
import { RecordingsTableSkeleton } from "../components/loading-skeletons";
import { displayAgentName, displayCallPhone, isInboundCall } from "../lib/servers";

export function RecordingsPage() {
  const { calls, loading } = useScopedCalls(30);
  const withRec = calls.filter((c) => c.recording_storage_path);

  return (
    <div className="space-y-6">
      <PageIntro
        title="Recordings"
        description="Play back stored call audio from your voice server. Only calls with a saved recording appear here."
      />

      <div className="app-glass overflow-hidden rounded-[20px]">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-[#e5e9ef] bg-[#f8fafc] text-xs uppercase tracking-wide text-[#6b7280]">
              <tr>
                <th className="px-4 py-3 font-semibold">Time</th>
                <th className="px-4 py-3 font-semibold">Phone</th>
                <th className="px-4 py-3 font-semibold">Agent</th>
                <th className="px-4 py-3 font-semibold">Duration</th>
                <th className="px-4 py-3 font-semibold">Play</th>
              </tr>
            </thead>
            <tbody>
              {loading ? <RecordingsTableSkeleton /> : null}
              {!loading && withRec.map((c) => (
                <tr key={c.id} className="border-t border-[#eef1f5]">
                  <td className="px-4 py-3 text-[#1f2933]">{formatDateTime(c.started_at)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[#374151]">
                    <span>{displayCallPhone(c)}</span>
                    {isInboundCall(c) ? (
                      <span className="ml-1.5 rounded bg-blue-100 px-1.5 py-0.5 font-sans text-[10px] font-medium text-blue-800">
                        Inbound
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#4b5563]">{displayAgentName(c)}</td>
                  <td className="px-4 py-3 text-[#4b5563]">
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
              {!loading && !withRec.length ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-sm text-[#6b7280]">
                    No recordings yet. Completed calls with audio will show up here.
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