import { CallLogsTable } from "../components/CallLogsTable";
import { useScopedCalls } from "../context/ServerScopeContext";

export function CallLogsPage() {
  const { calls, loading, refresh } = useScopedCalls(30);
  return (
    <div className="space-y-4">
      {loading ? <p className="text-sm text-slate-500 dark:text-slate-400">Loading…</p> : null}
      <CallLogsTable calls={calls} variant="full" title="Call logs" onRefresh={refresh} />
    </div>
  );
}