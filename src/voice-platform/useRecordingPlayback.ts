import { useCallback, useEffect, useRef, useState } from "react";
import { apiBaseForAgentSlug, browserVoiceApiUrl } from "../lib/servers";
import { dialoutHeaders, voiceApiHeaders } from "../lib/voiceApi";

function needsAuthorizedFetch(signedUrl: string, apiBase: string | null): boolean {
  if (signedUrl.includes("/api/recordings/play")) return true;
  if (!apiBase) return false;
  return signedUrl.startsWith(apiBase);
}

export function useRecordingPlayback(
  path: string | null | undefined,
  agentSlug?: string | null,
  options?: { autoLoad?: boolean },
) {
  const autoLoad = options?.autoLoad ?? false;
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const apiBase = apiBaseForAgentSlug(agentSlug);

  const revoke = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    revoke();
    setUrl(null);
    setError(null);
  }, [path, agentSlug, revoke]);

  useEffect(() => revoke, [revoke]);

  const load = useCallback(async () => {
    if (!path) return;
    if (apiBase === null) {
      setError("Voice API URL is not configured.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${apiBase}/api/recordings/signed-url?path=${encodeURIComponent(path)}`,
        { headers: dialoutHeaders() },
      );
      const data = (await res.json().catch(() => ({}))) as { url?: string; detail?: string };
      if (!res.ok || !data.url) {
        setError(data.detail ?? `Could not load recording (HTTP ${res.status}).`);
        return;
      }
      const playbackUrl = browserVoiceApiUrl(data.url);
      if (needsAuthorizedFetch(playbackUrl, apiBase)) {
        const audioRes = await fetch(playbackUrl, { headers: voiceApiHeaders() });
        if (!audioRes.ok) {
          setError(`Playback failed (HTTP ${audioRes.status}).`);
          return;
        }
        const blob = await audioRes.blob();
        revoke();
        const blobUrl = URL.createObjectURL(blob);
        objectUrlRef.current = blobUrl;
        setUrl(blobUrl);
      } else {
        setUrl(playbackUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load recording.");
    } finally {
      setLoading(false);
    }
  }, [apiBase, path, revoke]);

  useEffect(() => {
    if (autoLoad && path) void load();
  }, [autoLoad, path, load]);

  return { url, loading, error, load, ready: Boolean(url) };
}