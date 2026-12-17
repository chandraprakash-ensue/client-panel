import { useEffect, useRef, useState } from "react";
import { computeKpis, useScopedCalls } from "../context/ServerScopeContext";
import { InitiateCall } from "../components/InitiateCall";
import { KpiCards } from "../components/KpiCards";
import { LiveTranscript } from "../components/LiveTranscript";
import { CallLogsTable } from "../components/CallLogsTable";

export function DashboardPage() {
  const { calls, loading, error, refresh } = useScopedCalls(7);
  const kpi = computeKpis(calls);
  const initiateRef = useRef<HTMLDivElement>(null);
  const [pairHeight, setPairHeight] = useState<number | undefined>();

  useEffect(() => {
    const el = initiateRef.current;
    if (!el) return;
    const sync = () => setPairHeight(el.getBoundingClientRect().height);
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    window.addEventListener("resize", sync);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", sync);
    };
  }, []);

  return (
    <div className="space-y-6">
      {error ? (
        <div
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100"
          role="status"
        >
          Supabase: {error}. Set <code className="text-xs">VITE_SUPABASE_ANON_KEY</code> in{" "}
          <code className="text-xs">dashboard/.env</code>.
        </div>
      ) : null}

      <KpiCards {...kpi} loading={loading} />

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div ref={initiateRef} className="lg:col-span-1">
          <InitiateCall onStarted={refresh} />
        </div>
        <div
          className="flex min-h-0 w-full lg:col-span-2"
          style={pairHeight != null ? { height: pairHeight } : undefined}
        >
          <LiveTranscript calls={calls} />
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Loading calls…</p>
      ) : (
        <CallLogsTable
          calls={calls}
          variant="recent"
          title="Recent call logs"
          showViewAll
          onRefresh={refresh}
        />
      )}
    </div>
  );
}