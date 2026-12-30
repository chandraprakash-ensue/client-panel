import { useEffect, useRef, useState } from "react";
import { computeKpis, useScopedCalls } from "../context/ServerScopeContext";
import { PlatformOverview } from "../components/dashboard/PlatformOverview";
import { TenantWorkspace } from "../components/dashboard/TenantWorkspace";
import { InitiateCallCard } from "../voice-platform/InitiateCallCard";
import { useAuth } from "../context/AuthContext";
import { KpiCards } from "../components/KpiCards";
import { LiveTranscript } from "../components/LiveTranscript";
import { CallLogsTable } from "../components/CallLogsTable";

export function DashboardPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";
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
        <p className="auth-alert" role="status">
          {error}
        </p>
      ) : null}

      {!isSuperAdmin && user ? <TenantWorkspace user={user} /> : null}

      <KpiCards {...kpi} loading={loading} />

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div ref={initiateRef} className="lg:col-span-1">
          {isSuperAdmin ? (
            <PlatformOverview />
          ) : (
            <InitiateCallCard notify={() => {}} onSuccess={() => refresh()} />
          )}
        </div>
        <div
          className="flex min-h-0 w-full lg:col-span-2"
          style={pairHeight != null ? { height: pairHeight } : undefined}
        >
          <LiveTranscript calls={calls} />
        </div>
      </div>

      <CallLogsTable
        calls={calls}
        variant="recent"
        title="Recent call logs"
        showViewAll
        loading={loading}
        onRefresh={refresh}
      />
    </div>
  );
}