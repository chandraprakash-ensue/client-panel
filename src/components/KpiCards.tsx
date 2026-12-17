import { formatDuration, formatMs } from "../lib/format";
import { IconDashboard, IconPhone } from "../lib/icons";
import { StatCard } from "./StatCard";

type Props = {
  total: number;
  connected: number;
  rate: number;
  avgDur: number;
  avgResp: number;
  avgRoute: number;
  loading?: boolean;
};

export function KpiCards({
  total,
  connected,
  rate,
  avgDur,
  avgResp,
  avgRoute,
  loading,
}: Props) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      <StatCard
        label="Total Calls"
        value={String(total)}
        icon={<IconPhone className="h-4 w-4" />}
        loading={loading}
      />
      <StatCard
        label="Connected"
        value={String(connected)}
        hint={`${rate.toFixed(1)}% success`}
        loading={loading}
      />
      <StatCard
        label="Avg. Duration"
        value={formatDuration(avgDur)}
        loading={loading}
      />
      <StatCard
        label="Avg. Response"
        value={formatMs(avgResp)}
        loading={loading}
      />
      <StatCard
        label="Avg. Route Latency"
        value={avgRoute > 0 ? `${Math.round(avgRoute)} ms` : "—"}
        loading={loading}
      />
      <StatCard
        label="Successful"
        value={String(connected)}
        icon={<IconDashboard className="h-4 w-4" />}
        loading={loading}
      />
    </div>
  );
}