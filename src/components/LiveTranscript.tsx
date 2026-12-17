import { useEffect, useRef, useState, type ReactNode } from "react";
import { transcriptLinesForUi } from "../lib/transcriptDisplay";
import { supabase, type TranscriptLine, type VoiceCall } from "../lib/supabase";
import { TranscriptMessage } from "./TranscriptMessage";
import { formatClockElapsed, formatDateTime } from "../lib/format";
import { displayCallPhone, isInboundCall } from "../lib/servers";

function TranscriptSystemMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-center px-2 py-1">
      <p className="max-w-[92%] rounded-lg bg-slate-200/90 px-3 py-1.5 text-center text-[11px] leading-snug text-slate-600 shadow-sm dark:bg-slate-700/90 dark:text-slate-300">
        {children}
      </p>
    </div>
  );
}

import { useServerScope } from "../context/ServerScopeContext";
import { useServerHealth } from "../hooks/useServerHealth";
import type { VoiceServerId } from "../lib/servers";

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
  const serverOffline =
    scope !== "all" && health[scope as VoiceServerId] === "offline";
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
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines, live?.id]);

  const displayLines = transcriptLinesForUi(lines);

  const statusLabel = !live ? "Idle" : ringing ? "Ringing" : "On call";
  const statusClass = !live
    ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
    : ringing
      ? "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200"
      : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200";

  const livePhone = live ? displayCallPhone(live) : null;
  const liveIntro = live
    ? ringing
      ? `Call initiated · Ringing ${livePhone ?? "contact"}`
      : `${isInboundCall(live) ? "Inbound call" : "Call"} connected · ${formatDateTime(live.started_at)}${
          livePhone && livePhone !== "—" ? ` · ${livePhone}` : ""
        }`
    : null;

  return (
    <div className="flex h-full w-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Live transcript</h2>
        <div className="flex items-center gap-2">
          {live ? (
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{elapsed}</span>
          ) : null}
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
        className="transcript-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-y-contain rounded-lg border border-slate-100 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950/50"
        aria-live="polite"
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