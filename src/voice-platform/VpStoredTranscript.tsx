import { MessageSquareText } from "lucide-react";
import { TranscriptLinesSkeleton } from "../components/loading-skeletons";
import { useEffect, useMemo, useState } from "react";
import { TranscriptMessage } from "../components/TranscriptMessage";
import { transcriptLinesForUi } from "../lib/transcriptDisplay";
import type { TranscriptLineResponse } from "../lib/callHistoryTypes";
import { getCallApiErrorMessage } from "../lib/callHistoryErrors";
import { supabase, type TranscriptLine } from "../lib/supabase";
import { cn } from "../lib/utils";
import { useGetAdminTenantCallTranscriptLinesQuery } from "../store/adminCallsApi";
import { useGetCallTranscriptLinesQuery } from "../store/callsApi";
import { muted } from "./ui";

type Props = {
  callId: string;
  fillHeight?: boolean;
  variant?: "default" | "voice";
  source?: "legacy" | "api";
  /** Super-admin read-only tenant scope. */
  adminTenantId?: string;
};

export function mapApiLineToTranscript(line: TranscriptLineResponse): TranscriptLine {
  return {
    id: line.id,
    call_id: line.callId,
    seq: line.seq,
    role: line.role === "USER" ? "user" : "agent",
    content: line.content,
    created_at: line.createdAt ?? new Date(0).toISOString(),
  };
}

export function VpStoredTranscript({
  callId,
  fillHeight = false,
  variant = "default",
  source = "legacy",
  adminTenantId,
}: Props) {
  if (source === "api") {
    return (
      <VpStoredTranscriptApi
        callId={callId}
        fillHeight={fillHeight}
        variant={variant}
        adminTenantId={adminTenantId}
      />
    );
  }
  return (
    <VpStoredTranscriptLegacy callId={callId} fillHeight={fillHeight} variant={variant} />
  );
}

function VpStoredTranscriptApi({
  callId,
  fillHeight,
  variant,
  adminTenantId,
}: {
  callId: string;
  fillHeight: boolean;
  variant: "default" | "voice";
  adminTenantId?: string;
}) {
  const tenantResult = useGetCallTranscriptLinesQuery(
    { callId, afterSeq: 0, limit: 100 },
    { skip: Boolean(adminTenantId), pollingInterval: 5000, refetchOnMountOrArgChange: true },
  );
  const adminResult = useGetAdminTenantCallTranscriptLinesQuery(
    { tenantId: adminTenantId ?? "", callId, afterSeq: 0, limit: 100 },
    { skip: !adminTenantId, pollingInterval: 5000, refetchOnMountOrArgChange: true },
  );
  const apiResult = adminTenantId ? adminResult : tenantResult;
  const voice = variant === "voice";
  const shellClass = cn(
    "transcript-scroll overflow-y-auto",
    fillHeight
      ? "vp-transcript-thread min-h-0 flex-1 px-4 py-4 sm:px-5"
      : "max-h-[min(60vh,28rem)] space-y-2 pr-1",
    !fillHeight && "space-y-2",
    voice && fillHeight && "space-y-4 bg-[#f4f7f8]",
  );

  const lines = useMemo(
    () => (apiResult.currentData ?? []).map(mapApiLineToTranscript),
    [apiResult.currentData],
  );
  const display = transcriptLinesForUi(lines);

  if (apiResult.isLoading) {
    return (
      <div className={cn(shellClass, fillHeight ? "min-h-[12rem]" : "")}>
        <TranscriptLinesSkeleton lines={fillHeight ? 6 : 4} />
      </div>
    );
  }

  if (apiResult.isError) {
    return (
      <div className={cn(shellClass, "grid place-items-center text-center")}>
        <p className="text-sm text-[#8d2935]">{getCallApiErrorMessage(apiResult.error)}</p>
      </div>
    );
  }

  if (!display.length) {
    return (
      <div className={cn(shellClass, "grid place-items-center p-6 text-center")}>
        <div className="max-w-xs">
          <span className="mx-auto mb-3 grid size-11 place-items-center rounded-xl bg-[#eaf4ef] text-[#316655]">
            <MessageSquareText size={20} aria-hidden />
          </span>
          <p className="font-medium text-[#1f2933]">No transcript yet</p>
          <p className={`${muted} mt-1 text-sm`}>
            Lines appear here after the conversation is saved to your account.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={shellClass} role="log" aria-label="Call transcript">
      {display.map((line) => (
        <TranscriptMessage key={line.id} line={line} variant={variant} />
      ))}
    </div>
  );
}

function VpStoredTranscriptLegacy({
  callId,
  fillHeight,
  variant,
}: {
  callId: string;
  fillHeight: boolean;
  variant: "default" | "voice";
}) {
  const [lines, setLines] = useState<TranscriptLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!supabase) {
        setError("Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.");
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      const { data, error: err } = await supabase
        .from("voice_transcript_lines")
        .select("*")
        .eq("call_id", callId)
        .order("seq");
      if (cancelled) return;
      if (err) {
        setError(err.message);
        setLines([]);
      } else {
        setLines((data as TranscriptLine[]) ?? []);
      }
      setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [callId]);

  const display = transcriptLinesForUi(lines);
  const voice = variant === "voice";

  const shellClass = cn(
    "transcript-scroll overflow-y-auto",
    fillHeight
      ? "vp-transcript-thread min-h-0 flex-1 px-4 py-4 sm:px-5"
      : "max-h-[min(60vh,28rem)] space-y-2 pr-1",
    !fillHeight && "space-y-2",
    voice && fillHeight && "space-y-4 bg-[#f4f7f8]",
  );

  if (loading) {
    return (
      <div className={cn(shellClass, fillHeight ? "min-h-[12rem]" : "")}>
        <TranscriptLinesSkeleton lines={fillHeight ? 6 : 4} />
      </div>
    );
  }

  if (error) {
    return (
      <div className={cn(shellClass, "grid place-items-center text-center")}>
        <p className="text-sm text-[#8d2935]">{error}</p>
      </div>
    );
  }

  if (!display.length) {
    return (
      <div className={cn(shellClass, "grid place-items-center p-6 text-center")}>
        <div className="max-w-xs">
          <span className="mx-auto mb-3 grid size-11 place-items-center rounded-xl bg-[#eaf4ef] text-[#316655]">
            <MessageSquareText size={20} aria-hidden />
          </span>
          <p className="font-medium text-[#1f2933]">No transcript yet</p>
          <p className={`${muted} mt-1 text-sm`}>
            Lines appear here after the call is processed on your voice server.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={shellClass} role="log" aria-label="Call transcript">
      {display.map((line) => (
        <TranscriptMessage key={line.id} line={line} variant={variant} />
      ))}
    </div>
  );
}