import { CallLogsTable } from "../components/CallLogsTable";
import { PageIntro } from "../components/PageIntro";
import { useScopedCalls } from "../context/ServerScopeContext";

export function CallLogsPage() {
  const { calls, loading, refresh } = useScopedCalls(30);
  return (
    <div className="space-y-6">
      <PageIntro
        title="Call logs"
        description="Search and filter outbound and inbound calls for your workspace. Data syncs from your connected voice server when configured."
      />
      <CallLogsTable calls={calls} variant="full" title="All calls" loading={loading} onRefresh={refresh} />
    </div>
  );
}