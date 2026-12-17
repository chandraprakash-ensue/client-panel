import { useEffect, useRef, useState } from "react";
import { apiBaseForAgentSlug } from "../lib/servers";
import { formatDuration } from "../lib/format";
import { dialoutHeaders, voiceApiHeaders } from "../lib/voiceApi";

function needsAuthorizedFetch(signedUrl: string, apiBase: string): boolean {
  if (!apiBase) return false;
  return signedUrl.startsWith(apiBase) || signedUrl.includes("/api/recordings/play");
}

export function RecordingButton({
  path,
  durationSec,
  agentSlug,
}: {
  path: string | null | undefined;
  durationSec?: number | null;
  agentSlug?: string | null;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setUrl(null);
    setError(null);
  }, [path, agentSlug]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  if (!path) {
    return <span className="text-xs text-slate-400">—</span>;
  }

  const recordingPath = path;
  const apiBase = apiBaseForAgentSlug(agentSlug);

  async function load() {
    if (url) return;
    if (!apiBase) {
      setError("Server API URL not configured");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${apiBase}/api/recordings/signed-url?path=${encodeURIComponent(recordingPath)}`,
        { headers: dialoutHeaders() }
      );
      const data = (await res.json().catch(() => ({}))) as { url?: string; detail?: string };
      if (!res.ok || !data.url) {
        setError(data.detail ?? `HTTP ${res.status}`);
        return;
      }
      if (needsAuthorizedFetch(data.url, apiBase)) {
        const audioRes = await fetch(data.url, { headers: voiceApiHeaders() });
        if (!audioRes.ok) {
          setError(`Audio HTTP ${audioRes.status}`);
          return;
        }
        const blob = await audioRes.blob();
        const blobUrl = URL.createObjectURL(blob);
        if (objectUrlRef.current) {
          URL.revokeObjectURL(objectUrlRef.current);
        }
        objectUrlRef.current = blobUrl;
        setUrl(blobUrl);
      } else {
        setUrl(data.url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load recording");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-w-[140px] flex-col gap-1">
      <button
        type="button"
        onClick={() => void load()}
        disabled={loading}
        className="text-left text-xs font-medium text-blue-600 hover:underline disabled:opacity-50"
      >
        {loading ? "Loading…" : url ? "Ready" : "Load"}
      </button>
      {url ? (
        <audio controls preload="none" className="h-8 w-full max-w-[160px]" src={url}>
          <track kind="captions" />
        </audio>
      ) : null}
      {error ? <span className="text-[10px] text-rose-600 dark:text-rose-400">{error}</span> : null}
      {durationSec != null ? (
        <span className="text-[10px] text-slate-500">{formatDuration(durationSec)}</span>
      ) : null}
    </div>
  );
}