import { useCallback, useEffect, useState } from "react";
import { useServerScope } from "../context/ServerScopeContext";
import { browserVoiceApiBase } from "../lib/servers";
import { voiceApiHeaders } from "../lib/voiceApi";

export type HealthStatus = "online" | "offline" | "checking";

export type ServerDetails = {
  version: string;
  code_hash?: string | null;
  git_commit?: string | null;
  updated_at?: string | null;
  started_at?: string | null;
  uptime_seconds?: number | null;
  identity?: {
    server?: string;
    name?: string;
    slug?: string;
    direction?: string;
    app_env?: string;
    environment?: string;
  };
  voice_agent?: {
    provider?: string;
    agent_id?: string | null;
    agent_version?: string | null;
    play_recordings?: boolean;
    sarvam_preconnect?: boolean;
    handoff_max_wait_s?: number;
  };
  models?: {
    stt?: string;
    llm?: string;
    tts?: string;
    tts_speaker?: string;
    intent_llm_mode?: string;
    intent_llm_model?: string | null;
    line_router_mode?: string;
    line_router_max?: number;
  };
  dialog?: {
    script_flow?: string;
    script_voice?: string;
    default_language?: string;
    language_lock?: string;
    clip_delivery?: string;
    clip_pacing?: string;
    fragment_merge_ms?: number;
    silence_reprompt_secs?: number;
  };
  audio_noise?: {
    audio_noise_filter?: boolean;
    noise_gate_rms?: number;
    noise_highpass_hz?: number;
    noise_gate_hangover_ms?: number;
    vad_stt_gate?: boolean;
    stt_gate_mode?: string;
    vad_confidence?: number;
    vad_min_volume?: number;
    vad_start_secs?: number;
    vad_stop_secs?: number;
    barge_in_min_speech_secs?: number;
  };
  integrations?: {
    supabase_configured?: boolean;
    s3_recordings_configured?: boolean;
    n8n_webhook_configured?: boolean;
    twilio_configured?: boolean;
  };
};

export type ServerHealthEntry = {
  status: HealthStatus;
  version: string | null;
  updatedAt: string | null;
  startedAt: string | null;
  dashboardSync: boolean | null;
  details: ServerDetails | null;
};

type HealthPayload = {
  version?: string;
  updated_at?: string;
  started_at?: string;
  dashboard_sync?: boolean;
  details?: ServerDetails;
};

function emptyEntry(): ServerHealthEntry {
  return {
    status: "checking",
    version: null,
    updatedAt: null,
    startedAt: null,
    dashboardSync: null,
    details: null,
  };
}

export function useServerHealthInfo() {
  const { servers } = useServerScope();
  const [entries, setEntries] = useState<Record<string, ServerHealthEntry>>({});
  const [refreshing, setRefreshing] = useState(false);

  const checkAll = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all(
        servers.map(async (server) => {
          const fetchBase = browserVoiceApiBase(server.apiUrl);
          if (fetchBase === null) {
            setEntries((prev) => ({
              ...prev,
              [server.id]: {
                ...prev[server.id],
                status: "offline",
              },
            }));
            return;
          }
          try {
            const res = await fetch(`${fetchBase}/health`, {
              headers: voiceApiHeaders(),
              signal: AbortSignal.timeout(4000),
            });
            if (!res.ok) {
              setEntries((prev) => ({
                ...prev,
                [server.id]: {
                  ...prev[server.id],
                  status: "offline",
                },
              }));
              return;
            }
            const data = (await res.json().catch(() => ({}))) as HealthPayload;
            setEntries((prev) => ({
              ...prev,
              [server.id]: {
                status: "online",
                version: data.version ?? data.details?.version ?? null,
                updatedAt: data.updated_at ?? data.details?.updated_at ?? null,
                startedAt: data.started_at ?? data.details?.started_at ?? null,
                dashboardSync:
                  typeof data.dashboard_sync === "boolean" ? data.dashboard_sync : null,
                details: data.details ?? null,
              },
            }));
          } catch {
            setEntries((prev) => ({
              ...prev,
              [server.id]: {
                ...prev[server.id],
                status: "offline",
              },
            }));
          }
        })
      );
    } finally {
      setRefreshing(false);
    }
  }, [servers]);

  useEffect(() => {
    setEntries((prev) => {
      const next: Record<string, ServerHealthEntry> = {};
      for (const server of servers) {
        next[server.id] = prev[server.id] ?? emptyEntry();
      }
      return next;
    });
  }, [servers]);

  useEffect(() => {
    void checkAll();
    const id = window.setInterval(() => void checkAll(), 30_000);
    return () => window.clearInterval(id);
  }, [checkAll]);

  return { entries, refresh: checkAll, refreshing };
}

export function useServerHealth(): Record<string, HealthStatus> {
  const { servers } = useServerScope();
  const { entries } = useServerHealthInfo();
  return Object.fromEntries(
    servers.map((s) => [s.id, entries[s.id]?.status ?? "checking"])
  );
}
