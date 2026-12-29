import { Loader2, Play } from "lucide-react";
import { formatDuration } from "../lib/format";
import { useRecordingPlayback } from "../voice-platform/useRecordingPlayback";
import { cn } from "../lib/utils";

export function RecordingButton({
  path,
  durationSec,
  agentSlug,
  onPlayRequest,
  className,
}: {
  path: string | null | undefined;
  durationSec?: number | null;
  agentSlug?: string | null;
  onPlayRequest?: () => void;
  className?: string;
}) {
  const { url, loading, error, load, ready } = useRecordingPlayback(path, agentSlug, { autoLoad: false });

  if (!path) {
    return <span className="text-xs text-slate-400">—</span>;
  }

  if (onPlayRequest) {
    return (
      <button
        type="button"
        className={cn(
          "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[#d9e3e8] bg-white px-2 text-[#316655] transition-colors hover:bg-[#f4f7f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6b56]/45",
          className,
        )}
        aria-label="Play recording"
        title="Play recording"
        onClick={onPlayRequest}
      >
        <Play size={16} aria-hidden />
      </button>
    );
  }

  return (
    <div className={cn("flex min-w-[10rem] flex-col gap-1.5", className)}>
      <button
        type="button"
        onClick={() => void load()}
        disabled={loading || ready}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#245949] hover:underline disabled:opacity-60"
      >
        {loading ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden /> : null}
        {loading ? "Loading…" : ready ? "Ready" : "Load"}
      </button>
      {url ? (
        <audio controls preload="metadata" className="vp-audio-player h-9 w-full max-w-[200px]" src={url}>
          <track kind="captions" />
        </audio>
      ) : null}
      {error ? <span className="text-[10px] text-[#8d2935]">{error}</span> : null}
      {durationSec != null ? (
        <span className="text-[10px] text-[#526371]">{formatDuration(durationSec)}</span>
      ) : null}
    </div>
  );
}