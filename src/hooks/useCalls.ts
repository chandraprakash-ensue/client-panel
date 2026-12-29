import { useCallback, useEffect, useState } from "react";
import { supabase, type VoiceCall } from "../lib/supabase";
import { apiBaseForAgentSlug } from "../lib/servers";
import { dialoutHeaders } from "../lib/voiceApi";

export function useCalls(days = 7, enabled = true) {
  const [calls, setCalls] = useState<VoiceCall[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    if (!supabase) {
      setError("Set VITE_SUPABASE_ANON_KEY in dashboard/.env");
      setCalls([]);
      setLoading(false);
      return;
    }
    const since = new Date();
    since.setDate(since.getDate() - days);
    const { data, error: err } = await supabase
      .from("voice_calls")
      .select("*, voice_agents(name, slug)")
      .gte("started_at", since.toISOString())
      .order("started_at", { ascending: false });
    if (err) {
      setError(err.message);
      setCalls([]);
    } else {
      setError(null);
      setCalls((data as VoiceCall[]) ?? []);
    }
    setLoading(false);
  }, [days]);

  useEffect(() => {
    if (!enabled) return;
    void load();
    const client = supabase;
    if (!client) return;
    let timer: number | undefined;
    const channel = client
      .channel("voice_calls_live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "voice_calls" },
        () => {
          window.clearTimeout(timer);
          timer = window.setTimeout(() => void load({ silent: true }), 400);
        }
      )
      .subscribe();
    return () => {
      window.clearTimeout(timer);
      void client.removeChannel(channel);
    };
  }, [load, enabled]);

  return { calls, loading: enabled && loading, error, refresh: load };
}

async function deleteViaServerApi(
  callId: string,
  agentSlug?: string | null
): Promise<string | null> {
  const base = apiBaseForAgentSlug(agentSlug);
  if (base === null) return "No API URL for this server";
  try {
    const res = await fetch(`${base}/api/calls/${encodeURIComponent(callId)}`, {
      method: "DELETE",
      headers: dialoutHeaders(),
    });
    if (res.ok) return null;
    const body = (await res.json().catch(() => ({}))) as { detail?: string };
    return body.detail ?? res.statusText;
  } catch (e) {
    return e instanceof Error ? e.message : "Delete request failed";
  }
}

async function deleteViaSupabase(callId: string): Promise<string | null> {
  const client = supabase;
  if (!client) return "Set VITE_SUPABASE_ANON_KEY in dashboard/.env";
  for (const table of ["voice_transcript_lines", "voice_call_turns"] as const) {
    const { error } = await client.from(table).delete().eq("call_id", callId);
    if (error) return error.message;
  }
  const { data, error } = await client.from("voice_calls").delete().eq("id", callId).select("id");
  if (error) return error.message;
  if (!data?.length) return "Delete blocked or call not found (use server API)";
  return null;
}

/** Removes a call and its transcript / turn rows (dashboard DB). */
export async function deleteVoiceCall(
  callId: string,
  agentSlug?: string | null
): Promise<string | null> {
  const viaApi = await deleteViaServerApi(callId, agentSlug);
  if (!viaApi) return null;
  const viaDb = await deleteViaSupabase(callId);
  if (!viaDb) return null;
  return viaApi.length > viaDb.length ? viaApi : viaDb;
}

export function computeKpis(calls: VoiceCall[]) {
  const total = calls.length;
  const connected = calls.filter(
    (c) => c.status === "connected" || c.status === "completed"
  ).length;
  const durs = calls.map((c) => c.duration_seconds).filter((d): d is number => d != null);
  const avgDur = durs.length ? durs.reduce((a, b) => a + b, 0) / durs.length : 0;
  const resp = calls
    .map((c) => c.avg_response_seconds)
    .filter((d): d is number => d != null && d > 0);
  const avgResp = resp.length ? resp.reduce((a, b) => a + b, 0) / resp.length : 0;
  const route = calls
    .map((c) => c.avg_route_ms)
    .filter((d): d is number => d != null && d > 0);
  const avgRoute = route.length ? route.reduce((a, b) => a + b, 0) / route.length : 0;
  const rate = total ? (connected / total) * 100 : 0;
  return { total, connected, avgDur, avgResp, avgRoute, rate };
}