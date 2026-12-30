import { formatWalletAmount } from "./walletMoney";
import type { AgentRecord } from "./agentTypes";
import type { CallEntry, CallStatus, RecordingResponse } from "./callHistoryTypes";
import { agentLabelFor } from "../voice-platform/voiceBindings";
import type { VoiceCall } from "./supabase";
import { demoTenantBusinessId, type Agent, type Call } from "./voiceDemo";

export function mapApiStatusToUi(apiStatus: string | undefined): Call["status"] {
  const s = (apiStatus ?? "").toUpperCase();
  if (s === "COMPLETED") return "Completed";
  if (s === "QUEUED") return "Queued";
  if (s === "RINGING") return "Ringing";
  if (s === "CONNECTED") return "Connected";
  if (s === "IN_PROGRESS") return "In progress";
  if (s === "BUSY") return "Busy";
  if (s === "FAILED") return "Failed";
  if (s === "CANCELED") return "Canceled";
  if (s === "NOT_CONNECTED") return "Not connected";
  return "No answer";
}

export function mapUiStatusFilterToApi(uiLabel: string): CallStatus | undefined {
  switch (uiLabel) {
    case "Completed":
      return "COMPLETED";
    case "In progress":
      return "IN_PROGRESS";
    case "Connected":
      return "CONNECTED";
    case "Queued":
      return "QUEUED";
    case "Busy":
      return "BUSY";
    case "Failed":
      return "FAILED";
    case "Canceled":
      return "CANCELED";
    case "Not connected":
      return "NOT_CONNECTED";
    case "Ringing":
      return "RINGING";
    case "No answer":
      return "NO_ANSWER";
    default:
      return undefined;
  }
}

export function agentLabelForEntry(
  entry: CallEntry,
  apiAgents?: AgentRecord[],
): string {
  const titled = entry.agentTitle?.trim();
  if (titled) return titled;
  const match = apiAgents?.find((a) => a.agentId === entry.agentId);
  if (match?.title?.trim()) return match.title.trim();
  return "Voice agent";
}

function parseEntryTime(entry: CallEntry): number {
  const raw = entry.startedAt ?? entry.createdAt;
  if (!raw) return Date.now();
  const t = Date.parse(raw);
  return Number.isNaN(t) ? Date.now() : t;
}

function entryPhone(entry: CallEntry): string {
  const inbound = (entry.direction ?? "").toUpperCase() === "INBOUND";
  const primary = inbound ? entry.fromNumber : entry.toNumber;
  const fallback = entry.toNumber ?? entry.fromNumber;
  return primary?.trim() || fallback?.trim() || "—";
}

function entryDirection(entry: CallEntry): Call["direction"] {
  return (entry.direction ?? "").toUpperCase() === "INBOUND" ? "Inbound" : "Outbound";
}

export function mapCallEntryToCall(
  entry: CallEntry,
  _demoAgents?: Agent[],
  apiAgents?: AgentRecord[],
): Call {
  const agentTitle = agentLabelForEntry(entry, apiAgents);
  const money = (value: number) => formatWalletAmount(value, entry.currency!);
  const hasHold = entry.currency && entry.heldMinor != null;
  const matchedDemo = _demoAgents?.find((a) => a.id === entry.agentId);
  return {
    id: entry.callId,
    agent: entry.agentId,
    business: matchedDemo?.business ?? demoTenantBusinessId,
    phone: entryPhone(entry),
    time: parseEntryTime(entry),
    duration: entry.durationSeconds ?? 0,
    response: entry.avgResponseSeconds ?? 0,
    latency: entry.avgRouteMs ?? 0,
    direction: entryDirection(entry),
    status: mapApiStatusToUi(entry.status),
    customer: entry.customerName,
    company: entry.companyName,
    recordingPath: entry.recordingId ? `api:${entry.recordingId}` : null,
    recordingId: entry.recordingId,
    agentSlug: matchedDemo?.slug ?? null,
    callDataSource: "api",
    agentDisplayName: agentTitle,
    cost: hasHold ? entry.chargedMinor == null ? money(entry.heldMinor!) + " held" : money(entry.chargedMinor) : undefined,
    billingDetail: hasHold && entry.ratePerMinuteMinor != null
      ? money(entry.ratePerMinuteMinor) + " per minute · " + money(entry.heldMinor!) + " reserved" : undefined,
  };
}

export function mapRecordingToCall(
  recording: RecordingResponse,
  callHint?: CallEntry,
  apiAgents?: AgentRecord[],
): Call {
  const entry = callHint;
  const t = recording.createdAt
    ? Date.parse(recording.createdAt)
    : entry
      ? parseEntryTime(entry)
      : Date.now();
  return {
    id: recording.callId,
    agent: entry?.agentId ?? "",
    business: demoTenantBusinessId,
    phone: entry ? entryPhone(entry) : "—",
    time: Number.isNaN(t) ? Date.now() : t,
    duration: recording.durationSeconds ?? entry?.durationSeconds ?? 0,
    response: entry?.avgResponseSeconds ?? 0,
    latency: entry?.avgRouteMs ?? 0,
    direction: entry ? entryDirection(entry) : "Outbound",
    status: entry ? mapApiStatusToUi(entry.status) : "Completed",
    customer: entry?.customerName,
    company: entry?.companyName,
    recordingPath: `api:${recording.recordingId}`,
    recordingId: recording.recordingId,
    agentSlug: null,
    callDataSource: "api",
    agentDisplayName: entry ? agentLabelForEntry(entry, apiAgents) : undefined,
  };
}

export function callDisplayAgentLabel(
  call: Call,
  voiceCalls: VoiceCall[],
  agents: Agent[],
): string {
  if (call.agentDisplayName?.trim()) return call.agentDisplayName.trim();
  return agentLabelFor(call, voiceCalls, agents);
}

export function callCanPlayRecording(call: Call): boolean {
  return Boolean(call.recordingId || call.recordingPath);
}