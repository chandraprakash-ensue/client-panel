import { Headphones } from "lucide-react";
import { Skeleton } from "../components/ui/skeleton";
import { formatDuration } from "../lib/format";
import { cn } from "../lib/utils";
import { muted } from "./ui";
import { useRecordingPlayback } from "./useRecordingPlayback";

type Props = {
  path?: string | null | undefined;
  durationSec?: number | null;
  agentSlug?: string | null;
  phone: string;
  dateLabel: string;
  agentName?: string;
  /** Auth API signed URL (when set, skips Supabase/voice-server playback hook). */
  playbackUrl?: string | null;
  playbackLoading?: boolean;
  playbackError?: string | null;
  onRetryPlayback?: () => void;
};

export function VpRecordingPanel({
  path,
  durationSec,
  agentSlug,
  phone,
  dateLabel,
  agentName,
  playbackUrl,
  playbackLoading = false,
  playbackError,
  onRetryPlayback,
}: Props) {
  const useApiPlayback = playbackUrl != null || playbackLoading || playbackError != null;
  const { url, loading, error, load } = useRecordingPlayback(
    useApiPlayback ? null : (path ?? null),
    agentSlug,
    { autoLoad: !useApiPlayback },
  );

  const resolvedUrl = useApiPlayback ? playbackUrl : url;
  const resolvedLoading = useApiPlayback ? playbackLoading : loading;
  const resolvedError = useApiPlayback ? playbackError : error;
  const retry = useApiPlayback ? onRetryPlayback : () => void load();

  if (!useApiPlayback && !path) {
    return (
      <p className={cn(muted, "text-sm")}>No recording file is attached to this call.</p>
    );
  }

  const metaParts = [dateLabel];
  if (durationSec != null && durationSec > 0) metaParts.push(formatDuration(durationSec));
  if (agentName) metaParts.push(agentName);

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <p className="text-lg font-semibold tracking-tight text-[#1f2933]">{phone}</p>
        <p className={muted}>{metaParts.join(" · ")}</p>
      </div>

      <span className="sr-only" role="status" aria-live="polite">
        {resolvedLoading ? "Loading recording" : resolvedUrl ? "Recording ready to play" : resolvedError ?? ""}
      </span>

      <div className="rounded-xl border border-[#e6ebef] bg-[#f4f7f8] p-4 sm:p-5">
        {resolvedLoading ? (
          <div className="flex min-h-[4.5rem] flex-col justify-center gap-2 py-1" aria-busy="true">
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-3 w-24" />
          </div>
        ) : resolvedError ? (
          <div className="space-y-3 text-center">
            <p className="text-sm text-[#8d2935]">{resolvedError}</p>
            <button
              type="button"
              onClick={() => retry?.()}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-[#245949] underline-offset-2 ring-[#2e6b56]/40 hover:underline focus-visible:outline-none focus-visible:ring-2"
            >
              Try again
            </button>
          </div>
        ) : resolvedUrl ? (
          <audio
            controls
            preload="metadata"
            className="vp-audio-player w-full"
            src={resolvedUrl}
            aria-label={`Recording for ${phone}`}
          >
            <track kind="captions" />
          </audio>
        ) : (
          <p className={`${muted} flex min-h-[4.5rem] flex-col items-center justify-center gap-2 text-center text-sm`}>
            <Headphones size={22} className="text-[#94a8a0]" aria-hidden />
            Recording unavailable
          </p>
        )}
      </div>

      {!resolvedError && !resolvedLoading && resolvedUrl ? (
        <p className="flex items-center gap-2 text-sm text-[#526371]">
          <Headphones size={16} className="shrink-0 text-[#2e6b56]" aria-hidden />
          Dual-channel call audio from your voice server.
        </p>
      ) : null}
    </div>
  );
}