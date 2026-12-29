import { useEffect, useRef, useState, type ReactNode } from "react";
import { transcriptLinesForUi } from "../lib/transcriptDisplay";
import { supabase, type TranscriptLine, type VoiceCall } from "../lib/supabase";
import { TranscriptMessage } from "./TranscriptMessage";
import { formatClockElapsed, formatDateTime } from "../lib/format";
import { displayCallPhone, isInboundCall } from "../lib/servers";

function TranscriptSystemMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-center px-2 py-1">
      <p className="max-w-[92%] rounded-md border border-[#e8ecf0] bg-[#eef1f5] px-3 py-1.5 text-center text-[11px] leading-snug text-[#4b5563]">
        {children}
      </p>
    </div>
  );
}

import { useServerScope } from "../context/ServerScopeContext";
import { useServerHealth } from "../hooks/useServerHealth";

const MAX_RINGING_AGE_MS = 3 * 60 * 1000; // 3 minutes
const MAX_CONNECTED_AGE_MS = 8 * 60 * 1000; // drop abandoned "connected" rows

function isActiveLiveCall(call: VoiceCall, nowMs: number): boolean {
  if (call.ended_at) return false;
  if (call.status !== "in_progress" && call.status !== "connected") return false;
  const startedMs = new Date(call.started_at).getTime();
  if (Number.isNaN(startedMs)) return false;
  const ageMs = nowMs - startedMs;
  // Ignore negative ageMs caused by Docker/server clock skew ahead of browser clock.
  if (ageMs < 0) return true;
  if (call.status === "in_progress") return ageMs <= MAX_RINGING_AGE_MS;
  return ageMs <= MAX_CONNECTED_AGE_MS;
}

export function LiveTranscript({ calls }: { calls: VoiceCall[] }) {
  const { scope } = useServerScope();
  const health = useServerHealth();
  const serverOffline = scope !== "all" && health[scope] === "offline";
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 10_000);
    return () => window.clearInterval(id);
  }, []);
  const live = serverOffline
    ? undefined
    : calls.find((c) => isActiveLiveCall(c, nowMs));
  const ringing = live?.status === "in_progress";
  const [lines, setLines] = useState<TranscriptLine[]>([]);
  const [elapsed, setElapsed] = useState("0:00");
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!live) {
      setLines([]);
      return;
    }
    const load = async () => {
      if (!supabase) return;
      const { data } = await supabase
        .from("voice_transcript_lines")
        .select("*")
        .eq("call_id", live.id)
        .order("seq");
      setLines((data as TranscriptLine[]) ?? []);
    };
    void load();
    const client = supabase;
    if (!client) return;
    const ch = client
      .channel(`transcript_${live.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "voice_transcript_lines",
          filter: `call_id=eq.${live.id}`,
        },
        (payload) => {
          setLines((prev) => [...prev, payload.new as TranscriptLine]);
        }
      )
      .subscribe();
    return () => {
      void client.removeChannel(ch);
    };
  }, [live?.id]);

  useEffect(() => {
    if (!live) return;
    const tick = () => setElapsed(formatClockElapsed(live.started_at));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [live?.id, live?.started_at]);

  useEffect(() => {
    const scrollToLatest = () => {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
      bottomRef.current?.scrollIntoView({ block: "end", behavior: "auto" });
    };
    requestAnimationFrame(() => requestAnimationFrame(scrollToLatest));
  }, [lines, live?.id]);

  const displayLines = transcriptLinesForUi(lines);

  const statusLabel = !live ? "Idle" : ringing ? "Ringing" : "On call";
  const statusClass = !live
    ? "bg-[#eef1f5] text-[#4b5563]"
    : ringing
      ? "bg-amber-100 text-amber-900"
      : "bg-emerald-100 text-emerald-800";

  const livePhone = live ? displayCallPhone(live) : null;
  const liveIntro = live
    ? ringing
      ? `Call initiated · Ringing ${livePhone ?? "contact"}`
      : `${isInboundCall(live) ? "Inbound call" : "Call"} connected · ${formatDateTime(live.started_at)}${
          livePhone && livePhone !== "—" ? ` · ${livePhone}` : ""
        }`
    : null;

  return (
    <div className="app-glass flex h-full w-full flex-col rounded-[20px] p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-[#1f2933]">Live transcript</h2>
        <div className="flex items-center gap-2">
          {live ? <span className="font-mono text-xs text-[#6b7280]">{elapsed}</span> : null}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass}`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                live && !ringing ? "animate-pulse bg-emerald-500" : live ? "bg-amber-500" : "bg-slate-400"
              }`}
            />
            {statusLabel}
          </span>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="vp-live-transcript-scroll app-transcript-pane flex min-h-0 flex-1 flex-col gap-2 p-3"
        aria-live="polite"
        role="log"
        aria-label="Live call transcript"
      >
        {live ? (
          <>
            {liveIntro ? <TranscriptSystemMessage>{liveIntro}</TranscriptSystemMessage> : null}
            {displayLines.map((line) => (
              <TranscriptMessage key={line.id} line={line} />
            ))}
            {!displayLines.length ? (
              <TranscriptSystemMessage>Waiting for speech…</TranscriptSystemMessage>
            ) : null}
            <div ref={bottomRef} className="h-px w-full shrink-0" aria-hidden />
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center">
            <TranscriptSystemMessage>
              Live transcript will appear here when a call is active. Start one from Initiate Call.
            </TranscriptSystemMessage>
          </div>
        )}
      </div>
    </div>
  );
}