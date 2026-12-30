import { demoTenantBusinessId, type Agent, type Call } from "../lib/voiceDemo";
import type { VoiceCall } from "../lib/supabase";
import { browserVoiceApiBase, registryApiUrl } from "../lib/servers";
import { dialoutHeaders } from "../lib/voiceApi";

export function voiceApiBase(): string | null {
  return browserVoiceApiBase(registryApiUrl());
}

export function voiceApiConfigured(): boolean {
  return voiceApiBase() !== null;
}

export function voiceDataConfigured(): boolean {
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const anon = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();
  return Boolean(url && anon);
}

const STATUS_TO_UI: Record<string, Call["status"]> = {
  completed: "Completed",
  connected: "In progress",
  in_progress: "Ringing",
  ringing: "Ringing",
  no_answer: "No answer",
  failed: "No answer",
  busy: "No answer",
  canceled: "No answer",
};

export function mapVoiceCallToCall(voiceCall: VoiceCall, agents: Agent[]): Call {
  const slug = voiceCall.voice_agents?.slug?.trim() ?? "";
  const matched = slug ? agents.find((a) => a.slug === slug) : undefined;
  const rawStatus = (voiceCall.status ?? "").toLowerCase();
  const status = STATUS_TO_UI[rawStatus] ?? "Ringing";
  const inbound = voiceCall.direction === "inbound";
  const phone =
    (inbound ? voiceCall.from_number : voiceCall.to_number)?.trim() ||
    voiceCall.to_number?.trim() ||
    voiceCall.from_number?.trim() ||
    "—";
  const started = new Date(voiceCall.started_at).getTime();

  return {
    id: voiceCall.id,
    agent: matched?.id ?? (slug || "voice"),
    business: matched?.business ?? demoTenantBusinessId,
    phone,
    time: Number.isNaN(started) ? Date.now() : started,
    duration: voiceCall.duration_seconds ?? 0,
    response: voiceCall.avg_response_seconds ?? 0,
    latency: voiceCall.avg_route_ms ?? 0,
    direction: inbound ? "Inbound" : "Outbound",
    status,
    customer: voiceCall.customer_name ?? undefined,
    company: voiceCall.company_name ?? undefined,
    recordingPath: voiceCall.recording_storage_path,
    agentSlug: slug || voiceCall.voice_agents?.slug || null,
  };
}

export function mapVoiceCalls(voiceCalls: VoiceCall[], agents: Agent[]): Call[] {
  return voiceCalls.map((c) => mapVoiceCallToCall(c, agents));
}

export function agentLabelFor(call: Call, voiceCalls: VoiceCall[], agents: Agent[]): string {
  const raw = voiceCalls.find((v) => v.id === call.id);
  const fromDb = raw?.voice_agents?.name?.trim();
  if (fromDb) return fromDb;
  return agents.find((a) => a.id === call.agent)?.name ?? "Voice agent";
}

export type DialoutPayload = {
  to_number: string;
  customer_name?: string;
  company_name?: string;
  from_number?: string;
};

export async function postDialout(payload: DialoutPayload): Promise<{ call_sid: string }> {
  const base = voiceApiBase();
  if (base === null) throw new Error("Set VITE_VOICE_API_URL to your voice server base URL.");
  const res = await fetch(`${base}/dialout`, {
    method: "POST",
    headers: dialoutHeaders(),
    body: JSON.stringify({
      to_number: payload.to_number.trim(),
      customer_name: payload.customer_name?.trim() || "there",
      company_name: payload.company_name?.trim() || "your team",
      ...(payload.from_number?.trim() ? { from_number: payload.from_number.trim() } : {}),
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { call_sid?: string; detail?: string };
  if (!res.ok) throw new Error(data.detail ?? res.statusText);
  if (!data.call_sid) throw new Error("Dial-out succeeded but no call SID was returned.");
  return { call_sid: data.call_sid };
}