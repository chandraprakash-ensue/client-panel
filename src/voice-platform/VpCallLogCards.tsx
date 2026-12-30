import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Play,
  Trash2,
} from "lucide-react";
import { RecordingButton } from "../components/RecordingButton";
import type { VoiceCall } from "../lib/supabase";
import { date, duration, time, type Agent, type Call } from "../lib/voiceDemo";
import { callCanPlayRecording, callDisplayAgentLabel } from "../lib/callHistoryMappers";
import { agentLabelFor } from "./voiceBindings";
import { VPBadge } from "./ui";

export type VpCallLogCardsVariant = "compact" | "full" | "recordings";

type Props = {
  variant: VpCallLogCardsVariant;
  rows: Call[];
  voiceCalls: VoiceCall[];
  agents: Agent[];
  onOpenTranscript: (call: Call) => void;
  onPlay?: (call: Call) => void;
  onDelete?: (call: Call) => void;
  liveCalls?: boolean;
  className?: string;
};

const btnGhost =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium text-[#425563] hover:bg-[#edf4f3]";
const btnSecondary =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-[#d5dde4] bg-white px-2 text-sm font-medium text-[#263745] hover:bg-[#f3f7f7] disabled:cursor-not-allowed disabled:opacity-50";
const btnDanger =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-2 text-sm font-medium text-[#a32732] hover:bg-[#fff1f1]";

export function VpCallLogCards({
  variant,
  rows,
  voiceCalls,
  agents,
  onOpenTranscript,
  onPlay,
  onDelete,
  liveCalls = false,
  className,
}: Props) {
  const label = variant === "recordings" ? "Recordings" : "Call logs";

  return (
    <ul className={className ?? "divide-y divide-[#e9eef1] md:hidden"} aria-label={label}>
      {rows.map((call) => {
        const Icon = call.direction === "Outbound" ? ArrowUpRight : ArrowDownLeft;
        const name = liveCalls
          ? callDisplayAgentLabel(call, voiceCalls, agents)
          : agentLabelFor(call, voiceCalls, agents);
        const canPlay = callCanPlayRecording(call);
        const itemKey = call.recordingId ? `${call.id}-${call.recordingId}` : call.id;

        if (variant === "compact") {
          return (
            <li key={itemKey}>
              <button type="button" className="vp-recent-call-card" onClick={() => onOpenTranscript(call)}>
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#edf3f3] text-[#426561]">
                  <Icon size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="vp-break-anywhere block font-semibold text-[#1f2933]">{call.phone}</span>
                  <span className="mt-0.5 block text-xs text-[#526371]">
                    {time(call.time)} · {name}
                  </span>
                  <span className="mt-2 flex flex-wrap items-center gap-2">
                    <VPBadge value={call.status} />
                    <span className="text-xs tabular-nums text-[#526371]">
                      {call.duration ? duration(call.duration) : "—"}{call.cost && " · " + call.cost}
                    </span>
                  </span>
                </span>
                <ChevronRight size={18} className="mt-2 shrink-0 text-[#94a3af]" aria-hidden />
              </button>
            </li>
          );
        }

        if (variant === "recordings") {
          return (
            <li key={itemKey} className="px-4 py-3">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#edf3f3] text-[#426561]">
                  <Icon size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="vp-break-anywhere font-semibold text-[#1f2933]">{call.phone}</p>
                  <p className="mt-0.5 text-xs text-[#526371]">
                    {date(call.time)} {time(call.time)} · {name}
                  </p>
                  <p className="mt-1 text-xs tabular-nums text-[#526371]">
                    {call.duration ? duration(call.duration) : "—"}{call.cost && " · " + call.cost}
                  </p>
                </div>
                {liveCalls && call.recordingId && onPlay ? (
                  <button
                    type="button"
                    className={btnSecondary}
                    aria-label={`Play recording for ${call.phone}`}
                    onClick={() => onPlay(call)}
                  >
                    <Play size={16} aria-hidden />
                  </button>
                ) : (
                  <RecordingButton
                    path={call.recordingPath}
                    agentSlug={call.agentSlug}
                    onPlayRequest={onPlay ? () => onPlay(call) : undefined}
                  />
                )}
              </div>
            </li>
          );
        }

        return (
          <li key={itemKey} className="px-4 py-3">
            <button
              type="button"
              className="flex w-full min-w-0 items-start gap-3 text-left"
              onClick={() => onOpenTranscript(call)}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#edf3f3] text-[#426561]">
                <Icon size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="vp-break-anywhere font-semibold text-[#1f2933]">{call.phone}</span>
                {call.customer ? (
                  <span className="mt-0.5 block text-xs text-[#526371]">
                    {call.customer}
                    {call.company ? ` · ${call.company}` : ""}
                  </span>
                ) : null}
                <span className="mt-0.5 block text-xs text-[#526371]">
                  {date(call.time)} {time(call.time)} · {call.direction} · {name}
                </span>
                <span className="mt-2 flex flex-wrap items-center gap-2">
                  <VPBadge value={call.status} />
                  <span className="text-xs tabular-nums text-[#526371]">
                    {call.duration ? duration(call.duration) : "—"}{call.cost && " · " + call.cost}
                  </span>
                </span>
              </span>
              <ChevronRight size={18} className="mt-2 shrink-0 text-[#94a3af]" aria-hidden />
            </button>
            {!onPlay && !onDelete ? null : (
              <div className="mt-2 flex flex-wrap gap-2 pl-[3.25rem]">
                <button type="button" className={btnGhost} onClick={() => onOpenTranscript(call)}>
                  Transcript
                </button>
                {onPlay ? (
                  <button
                    type="button"
                    className={btnSecondary}
                    disabled={!canPlay}
                    aria-label={`Play recording for ${call.phone}`}
                    onClick={() => onPlay(call)}
                  >
                    <Play size={16} aria-hidden />
                  </button>
                ) : null}
                {onDelete ? (
                  <button
                    type="button"
                    className={btnDanger}
                    aria-label={`Delete call to ${call.phone}`}
                    onClick={() => onDelete(call)}
                  >
                    <Trash2 size={16} aria-hidden />
                  </button>
                ) : null}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}