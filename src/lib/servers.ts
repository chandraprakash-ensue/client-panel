import { voiceApiHeaders } from "./voiceApi";
import type { VoiceCall } from "./supabase";

/** "all" or a server id returned by GET /api/servers. */
export type ServerScope = string;

export type VoiceServerConfig = {
  id: string;
  label: string;
  agentSlug: string;
  apiUrl: string;
  supportsDialout: boolean;
  direction: string;
};

let currentServers: VoiceServerConfig[] = [];

/** Latest list from the registry. Updated by ServerScopeProvider before children render. */
export function setVoiceServers(servers: VoiceServerConfig[]): void {
  currentServers = servers;
}

export function getVoiceServers(): VoiceServerConfig[] {
  return currentServers;
}

function envUrl(key: string): string {
  const value = import.meta.env[key] as string | undefined;
  return value?.trim().replace(/\/$/, "") ?? "";
}

/** The one voice process that serves GET /api/servers. */
export function registryApiUrl(): string {
  return envUrl("VITE_VOICE_API_URL") || envUrl("VITE_CHANDRA_API_URL");
}

/** Vite proxies /api and /dialout to VITE_VOICE_API_URL in dev — avoid cross-origin ngrok. */
export function isDevVoiceProxyEnabled(): boolean {
  return Boolean(import.meta.env.DEV && registryApiUrl());
}

/**
 * Base URL for browser fetch calls to the voice API.
 * In dev with VITE_VOICE_API_URL set, returns "" so requests stay same-origin via Vite proxy.
 */
export function browserVoiceApiBase(absoluteApiUrl?: string | null): string | null {
  const registry = registryApiUrl();
  if (!absoluteApiUrl?.trim() && !registry) {
    return null;
  }
  if (isDevVoiceProxyEnabled()) {
    return "";
  }
  const base = (absoluteApiUrl?.trim().replace(/\/$/, "") || registry).trim();
  return base || null;
}

/** Map voice-API absolute URLs to same-origin paths when the Vite dev proxy is active. */
export function browserVoiceApiUrl(absoluteUrl: string): string {
  if (!isDevVoiceProxyEnabled()) {
    return absoluteUrl;
  }
  const registry = registryApiUrl();
  try {
    const parsed = new URL(absoluteUrl);
    const registryHost = registry ? new URL(registry).host : "";
    const isVoiceApi =
      (registryHost && parsed.host === registryHost) ||
      parsed.pathname.startsWith("/api/") ||
      parsed.pathname === "/dialout";
    if (isVoiceApi) {
      return `${parsed.pathname}${parsed.search}`;
    }
  } catch {
  }
  return absoluteUrl;
}

function asBool(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const raw = value.trim().toLowerCase();
    if (raw === "true" || raw === "1" || raw === "yes" || raw === "on") return true;
    if (raw === "false" || raw === "0" || raw === "no" || raw === "off") return false;
  }
  return fallback;
}

function normalizeServer(raw: unknown): VoiceServerConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const id = String(row.id ?? row.agent_slug ?? row.agentSlug ?? "").trim();
  if (!id) return null;
  const agentSlug = String(row.agent_slug ?? row.agentSlug ?? row.slug ?? id).trim() || id;
  const label = String(row.label ?? row.name ?? id).trim() || id;
  const direction = String(row.direction ?? "outbound").trim().toLowerCase() || "outbound";
  const apiUrl = String(row.api_url ?? row.apiUrl ?? "")
    .trim()
    .replace(/\/$/, "");
  const supportsDialout = asBool(
    row.supports_dialout ?? row.supportsDialout,
    direction !== "inbound"
  );
  return { id, label, agentSlug, apiUrl, supportsDialout, direction };
}

export async function fetchVoiceServers(): Promise<VoiceServerConfig[]> {
  const fetchBase = browserVoiceApiBase(registryApiUrl());
  if (fetchBase === null) {
    throw new Error("Set VITE_VOICE_API_URL to the voice server that serves /api/servers");
  }
  const res = await fetch(`${fetchBase}/api/servers`, { headers: voiceApiHeaders() });
  if (!res.ok) {
    throw new Error(`GET /api/servers failed (${res.status})`);
  }
  const data = (await res.json().catch(() => ({}))) as { servers?: unknown };
  const rows = Array.isArray(data.servers) ? data.servers : [];
  const servers: VoiceServerConfig[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const server = normalizeServer(row);
    if (!server || seen.has(server.id)) continue;
    seen.add(server.id);
    servers.push(server);
  }
  return servers;
}

export function serverById(
  id: string,
  servers: VoiceServerConfig[] = getVoiceServers()
): VoiceServerConfig | null {
  return servers.find((s) => s.id === id) ?? null;
}

export function scopeLabel(scope: ServerScope, servers: VoiceServerConfig[] = getVoiceServers()): string {
  if (scope === "all") return "All servers";
  return servers.find((s) => s.id === scope)?.label ?? scope;
}

export function callMatchesScope(
  call: VoiceCall,
  scope: ServerScope,
  servers: VoiceServerConfig[] = getVoiceServers()
): boolean {
  if (scope === "all") return true;
  const server = servers.find((s) => s.id === scope);
  if (!server) return false;
  const slug = call.voice_agents?.slug ?? "";
  if (slug && (slug === server.agentSlug || slug === server.id)) return true;
  if (server.direction === "inbound" && call.direction === "inbound" && !slug) return true;
  return false;
}

export function filterCallsByScope(
  calls: VoiceCall[],
  scope: ServerScope,
  servers: VoiceServerConfig[] = getVoiceServers()
): VoiceCall[] {
  if (scope === "all") return calls;
  return calls.filter((c) => callMatchesScope(c, scope, servers));
}

export function apiBaseForAgentSlug(
  slug: string | null | undefined,
  servers: VoiceServerConfig[] = getVoiceServers()
): string | null {
  let absolute: string | null = null;
  if (!slug) {
    const dialable = servers.find((s) => s.supportsDialout && s.apiUrl);
    absolute =
      dialable?.apiUrl || servers.find((s) => s.apiUrl)?.apiUrl || registryApiUrl() || null;
  } else {
    const match = servers.find((s) => s.agentSlug === slug || s.id === slug);
    absolute = match?.apiUrl || registryApiUrl() || null;
  }
  return browserVoiceApiBase(absolute);
}

export function isInboundCall(
  call: VoiceCall,
  servers: VoiceServerConfig[] = getVoiceServers()
): boolean {
  if (call.direction === "inbound") return true;
  const slug = call.voice_agents?.slug;
  if (!slug) return false;
  return servers.some(
    (s) => s.direction === "inbound" && (s.agentSlug === slug || s.id === slug)
  );
}

export function displayCallPhone(
  call: VoiceCall,
  servers: VoiceServerConfig[] = getVoiceServers()
): string {
  if (isInboundCall(call, servers)) {
    return call.from_number?.trim() || call.to_number?.trim() || "Unknown";
  }
  return call.to_number?.trim() || call.from_number?.trim() || "Unknown";
}

export function displayAgentName(
  call: VoiceCall,
  servers: VoiceServerConfig[] = getVoiceServers()
): string {
  const slug = call.voice_agents?.slug;
  const match = slug
    ? servers.find((s) => s.agentSlug === slug || s.id === slug)
    : undefined;
  if (match?.label) return match.label;
  return call.voice_agents?.name?.trim() || "—";
}
