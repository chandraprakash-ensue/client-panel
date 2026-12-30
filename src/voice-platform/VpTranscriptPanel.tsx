import type { Call } from "../lib/voiceDemo";
import { VPBadge, VPButton, muted } from "./ui";
import { VpStoredTranscript } from "./VpStoredTranscript";
import { useLazyDownloadCallTranscriptQuery } from "../store/callsApi";
import { useLazyDownloadAdminTenantCallTranscriptQuery } from "../store/adminCallsApi";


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
  const [download, tenant] = useLazyDownloadCallTranscriptQuery();
  const [downloadAdmin, admin] = useLazyDownloadAdminTenantCallTranscriptQuery();
  const result = adminTenantId ? admin : tenant;

  async function saveTranscript() {
    const request = adminTenantId
      ? downloadAdmin({tenantId: adminTenantId, callId: call.id})
      : download({callId: call.id});
    const {data} = await request;
    if (data === undefined) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([data], {type: "text/plain;charset=UTF-8"}));
    link.download = `transcript-${call.id}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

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
        {transcriptSource === "api" && <div className="space-y-1 text-sm">
          <p className="font-medium">Call cost {call.cost ?? "—"}</p>
          {call.billingDetail && <p className={muted}>{call.billingDetail}</p>}
          <p className={muted + " break-all"}>Call {call.id}</p>
        </div>}
        {transcriptSource === "api" && <VPButton variant="secondary" disabled={result.isFetching} onClick={saveTranscript}>
          {result.isFetching ? "Downloading…" : "Download transcript"}
        </VPButton>}
        {result.isError && <p role="alert">Transcript download unavailable.</p>}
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