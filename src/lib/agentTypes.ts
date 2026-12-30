import type { Agent } from "@/lib/voiceDemo";

/** Voice agent lifecycle from the agents API. */
export type AgentLifecycleStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type AgentApiStatus = AgentLifecycleStatus | "PAUSED" | string;

export type AgentSettings = {
  provider?: "ELEVENLABS";
  voiceId?: string;
  language?: string;
  [key: string]: unknown;
};

export type CreateAgentRequest = {
  title: string;
  systemPrompt: string;
  openingMessage: string;
  settings?: AgentSettings;
};

export type AgentRecord = {
  agentId: string;
  tenantId: string;
  title: string;
  systemPrompt: string;
  openingMessage: string;
  /** API may return a JSON string or an object depending on version. */
  settings: AgentSettings | string;
  status: AgentApiStatus;
  outboundReady: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type AgentPage = {
  content: AgentRecord[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

export type ListAdminTenantAgentsParams = {
  tenantId: string;
  /** Zero-based page number (default 0). */
  page?: number;
  /** Page size (default 20). */
  size?: number;
};

export type ListMyAgentsParams = {
  /** Zero-based page number (default 0). */
  page?: number;
  /** Page size (default 20). */
  size?: number;
};

export type UpdateAgentParams = {
  agentId: string;
  body: CreateAgentRequest;
};

export type DeleteAgentParams = {
  agentId: string;
};

export type UpdateAgentStatusRequest = {
  status: AgentLifecycleStatus;
};

export type UpdateAgentStatusParams = {
  agentId: string;
  body: UpdateAgentStatusRequest;
};

export type ProblemDetails = {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  properties?: Record<string, string>;
};

export function isProblemDetails(value: unknown): value is ProblemDetails {
  if (typeof value !== "object" || value === null) return false;
  const o = value as Record<string, unknown>;
  return (
    typeof o.title === "string" ||
    typeof o.detail === "string" ||
    typeof o.status === "number"
  );
}

export function agentSettingsLanguage(settings: AgentSettings | string): string {
  if (typeof settings === "string") {
    try {
      const parsed = JSON.parse(settings) as AgentSettings;
      return parsed.language?.trim() || "—";
    } catch {
      return settings.trim() || "—";
    }
  }
  return settings?.language?.trim() || "—";
}

export function formatAgentApiStatus(status: AgentApiStatus): string {
  switch (status) {
    case "DRAFT":
      return "Draft";
    case "PUBLISHED":
      return "Published";
    case "PAUSED":
      return "Paused";
    case "ARCHIVED":
      return "Archived";
    default:
      return status;
  }
}

const LANGUAGE_LABEL_TO_API: Record<string, string> = {
  "English (US)": "en-US",
  "English (UK)": "en-GB",
  Spanish: "es",
  French: "fr",
  Hindi: "hi-IN",
};

export function languageLabelToApiCode(label: string): string {
  return LANGUAGE_LABEL_TO_API[label] ?? label;
}

const API_CODE_TO_LANGUAGE_LABEL: Record<string, string> = Object.fromEntries(
  Object.entries(LANGUAGE_LABEL_TO_API).map(([label, code]) => [code.toLowerCase(), label]),
);

/** Friendly label for API language codes (e.g. en-US → English (US)). */
export function formatApiLanguageDisplay(code: string): string {
  const key = code.trim().toLowerCase();
  if (!key) return "—";
  return API_CODE_TO_LANGUAGE_LABEL[key] ?? code;
}

export function mapApiStatusToUi(status: AgentApiStatus): Agent["status"] {
  const normalized = status.toUpperCase();
  if (normalized === "PUBLISHED") return "Published";
  if (normalized === "PAUSED" || normalized === "ARCHIVED") return "Paused";
  return "Draft";
}

export function mapAgentRecordToAgent(
  record: AgentRecord,
  extra: { slug: string; purpose: string; language: string },
): Agent {
  return {
    id: record.agentId,
    business: record.tenantId,
    name: record.title,
    slug: extra.slug,
    language: extra.language,
    purpose: extra.purpose,
    status: mapApiStatusToUi(record.status),
    greeting: record.openingMessage,
    instructions: record.systemPrompt,
  };
}

function slugFromAgentTitle(title: string, agentId: string): string {
  const base = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || agentId.slice(0, 8);
}

/** Map a list/detail API record into demo `Agent` shape for studio and tables. */
export function agentRecordToAgent(record: AgentRecord): Agent {
  const langCode = agentSettingsLanguage(record.settings);
  return mapAgentRecordToAgent(record, {
    slug: slugFromAgentTitle(record.title, record.agentId),
    purpose: "",
    language: langCode === "hi" ? "Hindi" : langCode === "en" ? "English" : formatApiLanguageDisplay(langCode),
  });
}

/** Primary list action: draft→publish, published→draft, archived→draft. */
export function nextAgentStatusForToggle(status: AgentApiStatus): AgentLifecycleStatus | null {
  const normalized = status.toUpperCase();
  if (normalized === "DRAFT") return "PUBLISHED";
  if (normalized === "PUBLISHED") return "DRAFT";
  if (normalized === "ARCHIVED") return "DRAFT";
  return null;
}

export function agentStatusToggleLabel(status: AgentApiStatus): string {
  const normalized = status.toUpperCase();
  if (normalized === "PUBLISHED") return "Unpublish";
  if (normalized === "ARCHIVED") return "Restore";
  return "Publish";
}

export function canArchiveAgentStatus(status: AgentApiStatus): boolean {
  const normalized = status.toUpperCase();
  return normalized === "DRAFT" || normalized === "PUBLISHED";
}

export function getAgentApiErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "status" in error) {
    const e = error as { status?: unknown; data?: unknown };
    if (e.data && isProblemDetails(e.data)) {
      return e.data.detail?.trim() || e.data.title?.trim() || "Request failed.";
    }
    if (e.status === 401) return "Sign in again to view agents.";
    if (e.status === 403) return "Tenant administrator access is required.";
    if (e.status === 409) return "That status change is not allowed for this agent.";
    if (e.status === 404) return "Tenant not found.";
    if (typeof e.status === "number" && e.status >= 500) {
      return "The agents service is unavailable. Try again shortly.";
    }
  }
  return "Unable to load agents.";
}