import { useEffect, useState } from "react";
import { supabase, type TranscriptLine, type VoiceCall, type VoiceCallTurn } from "../lib/supabase";
import { TranscriptMessage } from "./TranscriptMessage";
import { formatMs } from "../lib/format";
import { displayCallPhone } from "../lib/servers";
import { transcriptLinesForUi } from "../lib/transcriptDisplay";
import { TranscriptLinesSkeleton } from "./loading-skeletons";

export function TranscriptDrawer({
  call,
  onClose,
}: {
  call: VoiceCall;
  onClose: () => void;
}) {
  const [lines, setLines] = useState<TranscriptLine[]>([]);
  const [turns, setTurns] = useState<VoiceCallTurn[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void (async () => {
      const [{ data: t1 }, { data: t2 }] = await Promise.all([
        client
          .from("voice_transcript_lines")
          .select("*")
          .eq("call_id", call.id)
          .order("seq"),
        client
          .from("voice_call_turns")
          .select("*")
          .eq("call_id", call.id)
          .order("turn_index"),
      ]);
      setLines((t1 as TranscriptLine[]) ?? []);
      setTurns((t2 as VoiceCallTurn[]) ?? []);
      setLoading(false);
    })();
  }, [call.id]);

  const displayLines = transcriptLinesForUi(lines);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-xl dark:border-l dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">Transcript</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{displayCallPhone(call)}</p>
          </div>
          <button
            type="button"
            className="rounded-lg px-2.5 py-1 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            onClick={onClose}
          >
            Close
          </button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/50 p-4 dark:bg-slate-950/60">
          {loading ? <TranscriptLinesSkeleton lines={5} /> : null}
          {!loading && displayLines.map((line) => (
            <TranscriptMessage key={line.id} line={line} />
          ))}
          {!loading && !displayLines.length ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No transcript lines stored for this call.</p>
          ) : null}
        </div>
        {turns.length ? (
          <div className="border-t border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Turn latency
            </p>
            <div className="max-h-44 space-y-2 overflow-y-auto text-xs">
              {turns.map((t) => (
                <div
                  key={t.id}
                  className="rounded-lg border border-slate-200/70 bg-slate-50 p-2.5 dark:border-slate-700/80 dark:bg-slate-800/80"
                >
                  <p className="font-medium text-slate-800 dark:text-slate-100">Turn {t.turn_index}</p>
                  <p className="text-slate-600 dark:text-slate-300">
                    User → agent: {formatMs(t.response_seconds)} · route {Math.round(t.route_ms ?? 0)} ms
                  </p>
                  {t.intent ? (
                    <p className="text-slate-500 dark:text-slate-400">Intent: {t.intent}</p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}