import type { Call } from "../lib/voiceDemo";
import { VPBadge, muted } from "./ui";
import { VpStoredTranscript } from "./VpStoredTranscript";

type Props = {
  call: Call;
  agentName?: string;
  dateLabel: string;
  timeLabel: string;
  transcriptSource?: "legacy" | "api";
  adminTenantId?: string;
};

export function VpTranscriptPanel({
  call,
  agentName,
  dateLabel,
  timeLabel,
  transcriptSource = call.callDataSource === "api" ? "api" : "legacy",
  adminTenantId,
}: Props) {
  return (
    <div className="vp-transcript-drawer flex min-h-0 flex-1 flex-col">
      <header className="shrink-0 space-y-3 border-b border-[#e6ebef] px-5 pb-4">
        <div className="space-y-2">
          <p className="text-xl font-semibold tracking-tight text-[#1f2933]">{call.phone}</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <VPBadge value={call.status} />
            <span className={muted}>
              {dateLabel} · {timeLabel}
            </span>
          </div>
          {agentName ? (
            <p className="text-sm font-medium text-[#3d5c52]">
              Agent <span className="font-normal text-[#526371]">· {agentName}</span>
            </p>
          ) : null}
        </div>
      </header>
      <VpStoredTranscript
        callId={call.id}
        fillHeight
        variant="voice"
        source={transcriptSource}
        adminTenantId={adminTenantId}
      />
    </div>
  );
}