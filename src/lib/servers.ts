import type { VoiceCall } from "./supabase";

export type VoiceServerId = "chandra" | "shashank" | "inbound";
export type ServerScope = "all" | VoiceServerId;

export type VoiceServerConfig = {
  id: VoiceServerId;
  label: string;
  agentSlug: string;
  apiUrl: string;
  supportsDialout: boolean;
};

function envUrl(key: string): string {
  const v = import.meta.env[key] as string | undefined;
  return (v ?? "").trim().replace(/\/$/, "");
}

/** Public HTTPS (ngrok/Cloudflare) or local base URL — from dashboard/.env only, not hardcoded. */
export function chandraApiUrl(): string {
  return envUrl("VITE_CHANDRA_API_URL") || envUrl("VITE_VOICE_API_URL");
}

export function shashankApiUrl(): string {
  return envUrl("VITE_SHASHANK_API_URL");
}

export function inboundApiUrl(): string {
  return envUrl("VITE_INBOUND_API_URL");
}

/** Chandra = ensue-voice outbound. Shashank = voice-agent-poc. Inbound = ensue-voice inbound. */
export const VOICE_SERVERS: VoiceServerConfig[] = [
  {
    id: "chandra",
    label: "Chandra-server",
    agentSlug: "chandra-server",
    apiUrl: chandraApiUrl(),
    supportsDialout: true,
  },
  {
    id: "shashank",
    label: "Shashank-server",
    agentSlug: "alex-sales",
    apiUrl: shashankApiUrl(),
    supportsDialout: true,
  },
  {
    id: "inbound",
    label: "Inbound-TollFree",
    agentSlug: "inbound-server",
    apiUrl: inboundApiUrl(),
    supportsDialout: false,
  },
];

export const SCOPE_OPTIONS: { id: ServerScope; label: string }[] = [
  { id: "all", label: "All servers" },
  { id: "chandra", label: "Chandra-server" },
  { id: "shashank", label: "Shashank-server" },
  { id: "inbound", label: "Inbound-TollFree" },
];

export function serverById(id: VoiceServerId): VoiceServerConfig {
  return VOICE_SERVERS.find((s) => s.id === id) ?? VOICE_SERVERS[0];
}

export function scopeLabel(scope: ServerScope): string {
  return SCOPE_OPTIONS.find((o) => o.id === scope)?.label ?? scope;
}

const SHASHANK_SLUGS = new Set(["alex-sales", "shashank-server"]);
const INBOUND_SLUGS = new Set(["inbound-server"]);

export function callMatchesScope(call: VoiceCall, scope: ServerScope): boolean {
  if (scope === "all") return true;
  const slug = call.voice_agents?.slug;
  if (scope === "chandra") return slug === "chandra-server";
  if (scope === "inbound") return (slug != null && INBOUND_SLUGS.has(slug)) || call.direction === "inbound";
  return slug != null && SHASHANK_SLUGS.has(slug);
}

export function filterCallsByScope(calls: VoiceCall[], scope: ServerScope): VoiceCall[] {
  return calls.filter((c) => callMatchesScope(c, scope));
}

export function apiBaseForAgentSlug(slug: string | null | undefined): string {
  const match = VOICE_SERVERS.find((s) => s.agentSlug === slug);
  if (match?.apiUrl) return match.apiUrl;
  if (slug === "chandra-server") return chandraApiUrl();
  if (slug && INBOUND_SLUGS.has(slug)) return inboundApiUrl();
  return shashankApiUrl();
}

export function isInboundCall(call: VoiceCall): boolean {
  if (call.direction === "inbound") return true;
  const slug = call.voice_agents?.slug;
  return slug != null && INBOUND_SLUGS.has(slug);
}

export function displayCallPhone(call: VoiceCall): string {
  if (isInboundCall(call)) {
    return call.from_number || call.to_number || "—";
  }
  return call.to_number || call.from_number || "—";
}

export function displayAgentName(call: VoiceCall): string {
  if (call.voice_agents?.name) return call.voice_agents.name;
  const slug = call.voice_agents?.slug;
  const match = VOICE_SERVERS.find((s) => s.agentSlug === slug);
  if (match) return match.label;
  return slug ?? "Agent";
}