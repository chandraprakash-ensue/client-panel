import { useEffect, useMemo, useRef, useState } from "react";
import { Radio } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { callingAllowed, getWorkspaceAccess } from "../lib/workspaceAccess";
import { TranscriptMessage } from "../components/TranscriptMessage";
import { transcriptLinesForUi } from "../lib/transcriptDisplay";
import { formatClockElapsed } from "../lib/format";
import { supabase, type TranscriptLine, type VoiceCall } from "../lib/supabase";
import { authServiceConfigured } from "../lib/authApiConfig";
import { cn } from "../lib/utils";
import { VpSelect } from "./VpSelect";
import { useGetCallTranscriptLinesQuery } from "../store/callsApi";
import { mapApiLineToTranscript } from "./VpStoredTranscript";
import type { Call } from "../lib/voiceDemo";
import { muted, panel } from "./ui";

const MAX_RINGING_AGE_MS = 3 * 60 * 1000;
const MAX_CONNECTED_AGE_MS = 8 * 60 * 1000;

function isActiveLiveCall(call: VoiceCall, nowMs: number): boolean {
  if (call.ended_at) return false;
  if (call.status !== "in_progress" && call.status !== "connected") return false;
  const startedMs = new Date(call.started_at).getTime();
  if (Number.isNaN(startedMs)) return false;
  const ageMs = nowMs - startedMs;
  if (ageMs < 0) return true;
  if (call.status === "in_progress") return ageMs <= MAX_RINGING_AGE_MS;
  return ageMs <= MAX_CONNECTED_AGE_MS;
}

function displayPhone(call: VoiceCall): string {
  if (call.direction === "inbound") {
    return call.from_number?.trim() || call.to_number?.trim() || "—";
  }
  return call.to_number?.trim() || call.from_number?.trim() || "—";
}

export function VpLiveTranscript({
  voiceCalls,
  apiCalls,
  selectedId,
  onSelectId,
  agentLabel,
  initiateCallOnPage = false,
  canLinkToInitiate = false,
}: {
  voiceCalls: VoiceCall[];
  apiCalls?: Call[];
  selectedId: string;
  onSelectId: (id: string) => void;
  agentLabel: (call: VoiceCall) => string;
  /** Initiate call card is rendered beside this panel (hide redundant deep link). */
  initiateCallOnPage?: boolean;
  /** Tenant workspaces only — super admin does not place calls from this UI. */
  canLinkToInitiate?: boolean;
}) {
  const { user } = useAuth();
  const workspaceAccess = getWorkspaceAccess(user);
  const canPlaceCall = callingAllowed(user);
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  const liveCalls = apiCalls
    ? apiCalls.map(c => ({
        id: c.id, status: c.status, phone: c.phone, name: c.agentDisplayName,
        started_at: new Date(c.time).toISOString(),
      }))
    : voiceCalls.filter(c => isActiveLiveCall(c, nowMs)).map(c => ({
        id: c.id, status: c.status === "connected" ? "Connected" : "Ringing",
        phone: displayPhone(c), name: agentLabel(c), started_at: c.started_at,
      }));
  const call = liveCalls.find((c) => c.id === selectedId) ?? liveCalls[0];
  const [legacyLines, setLines] = useState<TranscriptLine[]>([]);
  const transcript = useGetCallTranscriptLinesQuery(
    {callId: call?.id ?? "", limit: 100},
    {skip: !apiCalls || !call, pollingInterval: 2000, skipPollingIfUnfocused: true},
  );
  const javaMode = apiCalls !== undefined;
  const lines = useMemo(
    () => javaMode ? transcript.currentData?.map(mapApiLineToTranscript) ?? [] : legacyLines,
    [javaMode, transcript.currentData, legacyLines],
  );
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (authServiceConfigured()) return;
    if (!call) {
      setLines([]);
      return;
    }
    const load = async () => {
      if (!supabase) return;
      const { data } = await supabase
        .from("voice_transcript_lines")
        .select("*")
        .eq("call_id", call.id)
        .order("seq");
      setLines((data as TranscriptLine[]) ?? []);
    };
    void load();
    const client = supabase;
    if (!client) return;
    const ch = client
      .channel(`vp_live_${call.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "voice_transcript_lines",
          filter: `call_id=eq.${call.id}`,
        },
        (payload) => setLines((prev) => [...prev, payload.new as TranscriptLine]),
      )
      .subscribe();
    return () => {
      void client.removeChannel(ch);
    };
  }, [call?.id]);

  useEffect(() => {
    const scrollToLatest = () => {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
      bottomRef.current?.scrollIntoView({ block: "end", behavior: "auto" });
    };
    requestAnimationFrame(() => requestAnimationFrame(scrollToLatest));
  }, [lines, call?.id]);

  const displayLines = transcriptLinesForUi(lines);

  const showInitiateLink = canPlaceCall && canLinkToInitiate && !initiateCallOnPage;


  return (
    <section
      className={cn(
        panel,
        "vp-live-transcript-panel flex h-full min-h-[14rem] min-w-0 flex-col sm:min-h-[18rem]",
      )}
    >
      <div className="flex shrink-0 flex-col gap-3 border-b border-[#e6ebef] px-4 py-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5 sm:py-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#eaf4ef] text-[#29604f]">
            <Radio size={19} />
          </span>
          <div className="min-w-0">
            <h2 className="text-base leading-tight font-semibold tracking-tight sm:text-lg">Live transcript</h2>
            <p className={`${muted} mt-0.5 text-sm`}>Follow active conversations</p>
          </div>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 self-start rounded-full bg-[#e7f4ee] px-2.5 py-1 text-xs font-semibold text-[#22624b] sm:self-auto">
          <span className="size-1.5 rounded-full bg-current" />
          {liveCalls.length ? `${liveCalls.length} live` : "Offline"}
        </span>
      </div>
      <div className="vp-live-transcript-body flex min-h-0 flex-1 flex-col p-3 sm:p-4">
        {!liveCalls.length ? (
          <div className="grid flex-1 place-items-center gap-2 p-4 text-center">
            <p className={`${muted} max-w-xs`}>
              Live transcript appears when a call is ringing or connected.
            </p>

            {initiateCallOnPage && canPlaceCall ? (
              <p className="max-w-xs text-sm text-[#526371]">
                Start an outbound call in the panel beside this card to stream the transcript here.
              </p>
            ) : null}
            {showInitiateLink ? (
              <Link
                to="/#vp-initiate-call"
                className="text-sm font-semibold text-[#245949] underline-offset-2 hover:underline"
              >
                Go to Initiate call
              </Link>
            ) : !canPlaceCall && workspaceAccess.ctaTo ? (
              <Link
                to={workspaceAccess.ctaTo}
                className="text-sm font-semibold text-[#245949] underline-offset-2 hover:underline"
              >
                {workspaceAccess.ctaLabel ?? "View plan & usage"}
              </Link>
            ) : null}
          </div>
        ) : (
          <>
            {liveCalls.length > 1 ? (
              <VpSelect
                className="w-full"
                aria-label="Active call"
                value={call?.id ?? ""}
                onValueChange={onSelectId}
                options={liveCalls.map((c) => ({
                  value: c.id,
                  label: `${c.name} · ${c.phone}`,
                }))}
              />
            ) : null}
            {call ? (
              <>
                <div className="mt-3 flex shrink-0 flex-col gap-1 rounded-lg bg-[#f4f7f8] px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                  <span className="vp-break-anywhere text-sm font-medium">{call.name} · {call.phone}</span>
                  <span className="shrink-0 text-xs font-medium text-[#22624b]">
                    {call.status} · {formatClockElapsed(call.started_at)}
                  </span>
                </div>
                <div
                  ref={scrollRef}
                  className="vp-live-transcript-scroll mt-3 min-h-0 flex-1 space-y-2 py-1"
                  aria-live="polite"
                  role="log"
                  aria-label="Live call transcript"
                >
                  {transcript.isError ? <p role="alert">Live transcript unavailable.</p> : displayLines.length ? (
                    displayLines.map((line) => (
                      <TranscriptMessage key={line.id} line={line} variant="voice" />
                    ))
                  ) : (
                    <p className={`${muted} py-6 text-center text-sm`}>Waiting for speech…</p>
                  )}
                  <div ref={bottomRef} className="h-px w-full shrink-0" aria-hidden />
                </div>
              </>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}