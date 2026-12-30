import { listPlatformUsers } from "./mockAuth";

export type AgentStatus = "active" | "draft" | "paused";
/** Internal runtime label; not shown in the agent builder UI. */
export type VoiceProvider = "platform";

export type VoiceAgent = {
  id: string;
  tenantId: string;
  tenantName: string;
  name: string;
  slug: string;
  language: string;
  status: AgentStatus;
  purpose: string;
  callsThisWeek: number;
  voiceProvider: VoiceProvider;
  systemPrompt: string;
  firstMessage: string;
};

export type CreateAgentInput = {
  tenantId: string;
  name: string;
  slug: string;
  language: string;
  purpose: string;
  systemPrompt: string;
  firstMessage: string;
};

export const AGENT_LANGUAGES = [
  "English",
  "Hindi",
  "Hindi + English",
  "Tamil",
  "Telugu",
  "Kannada",
  "Marathi",
] as const;

const AGENTS_KEY = "calling-platform-agents";

const SEED_AGENTS: VoiceAgent[] = [
  {
    id: "agent-harbor-orders",
    tenantId: "tenant-harbor",
    tenantName: "Harbor Kitchen",
    name: "Order Confirmation",
    slug: "harbor-orders",
    language: "Hindi + English",
    status: "active",
    purpose: "Confirm food orders and delivery windows",
    callsThisWeek: 128,
    voiceProvider: "platform",
    firstMessage:
      "Hi, this is Harbor Kitchen calling about your recent order. Am I speaking with {{customer_name}}?",
    systemPrompt: `You are a friendly order confirmation agent for Harbor Kitchen.
Goals:
- Confirm the customer's name and order details.
- Share the estimated delivery window.
- Answer simple menu questions briefly.

Rules:
- Keep responses under 2 sentences unless the customer asks for more.
- If they want changes, offer to transfer to a human.
- Never invent prices or items not in the order.`,
  },
  {
    id: "agent-harbor-support",
    tenantId: "tenant-harbor",
    tenantName: "Harbor Kitchen",
    name: "Support Line",
    slug: "harbor-support",
    language: "English",
    status: "active",
    purpose: "Answer FAQs about menu and refunds",
    callsThisWeek: 44,
    voiceProvider: "platform",
    firstMessage: "Hello! Thanks for picking up — how can I help you with your Harbor Kitchen order today?",
    systemPrompt: `You are Harbor Kitchen phone support.
Help with delivery status, refunds, and common menu questions.
Be calm and professional. Escalate billing disputes to a human agent.`,
  },
  {
    id: "agent-nova-appts",
    tenantId: "tenant-nova",
    tenantName: "Nova Clinics",
    name: "Appointment Reminder",
    slug: "nova-appts",
    language: "English",
    status: "draft",
    purpose: "Remind patients about upcoming visits",
    callsThisWeek: 0,
    voiceProvider: "platform",
    firstMessage: "Hello, this is Nova Clinics calling with a reminder about your appointment.",
    systemPrompt: `You remind patients about upcoming clinic appointments.
Confirm date, time, and location. Offer reschedule if they cannot attend.`,
  },
  {
    id: "agent-orbit-billing",
    tenantId: "tenant-orbit",
    tenantName: "Orbit Retail",
    name: "Payment Follow-up",
    slug: "orbit-billing",
    language: "Hindi",
    status: "paused",
    purpose: "Polite payment reminders for overdue invoices",
    callsThisWeek: 0,
    voiceProvider: "platform",
    firstMessage: "Namaste, main Orbit Retail se bol raha hoon — aapke invoice ke baare mein ek chhoti si baat karni thi.",
    systemPrompt: `You collect overdue payments politely in Hindi.
Never threaten. Offer payment link or callback from accounts team.`,
  },
];

function readAgents(): VoiceAgent[] {
  try {
    const raw = localStorage.getItem(AGENTS_KEY);
    if (!raw) {
      localStorage.setItem(AGENTS_KEY, JSON.stringify(SEED_AGENTS));
      return [...SEED_AGENTS];
    }
    const parsed = JSON.parse(raw) as VoiceAgent[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(AGENTS_KEY, JSON.stringify(SEED_AGENTS));
      return [...SEED_AGENTS];
    }
    return parsed.map(normalizeAgent);
  } catch {
    localStorage.setItem(AGENTS_KEY, JSON.stringify(SEED_AGENTS));
    return [...SEED_AGENTS];
  }
}

function normalizeAgent(row: VoiceAgent): VoiceAgent {
  const seed = SEED_AGENTS.find((s) => s.id === row.id);
  return {
    ...row,
    voiceProvider: "platform",
    systemPrompt: row.systemPrompt || seed?.systemPrompt || "",
    firstMessage: row.firstMessage || seed?.firstMessage || "",
    callsThisWeek: row.callsThisWeek ?? 0,
  };
}

function writeAgents(agents: VoiceAgent[]) {
  localStorage.setItem(AGENTS_KEY, JSON.stringify(agents));
}

export function slugifyAgentName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function tenantNameFor(id: string): string {
  const user = listPlatformUsers().find((u) => u.tenantId === id);
  return user?.tenantName ?? "Workspace";
}

export function listVoiceAgents(tenantId?: string | null): VoiceAgent[] {
  const all = readAgents();
  if (!tenantId) return all;
  return all.filter((a) => a.tenantId === tenantId);
}

export function getVoiceAgent(agentId: string): VoiceAgent | null {
  return readAgents().find((a) => a.id === agentId) ?? null;
}

export function createVoiceAgent(input: CreateAgentInput): VoiceAgent {
  const name = input.name.trim();
  const slug = slugifyAgentName(input.slug || name);
  if (name.length < 2) throw new Error("Agent name is required.");
  if (slug.length < 2) throw new Error("Agent slug is required.");
  if (input.systemPrompt.trim().length < 40) {
    throw new Error("System prompt should be at least 40 characters — describe persona, goals, and rules.");
  }
  if (input.firstMessage.trim().length < 8) {
    throw new Error("First message is required — this is what the agent says when the call connects.");
  }

  const agents = readAgents();
  if (agents.some((a) => a.tenantId === input.tenantId && a.slug === slug)) {
    throw new Error("An agent with this slug already exists in your workspace.");
  }

  const agent: VoiceAgent = {
    id: `agent-${crypto.randomUUID()}`,
    tenantId: input.tenantId,
    tenantName: tenantNameFor(input.tenantId),
    name,
    slug,
    language: input.language,
    status: "draft",
    purpose: input.purpose.trim() || "Outbound voice agent",
    callsThisWeek: 0,
    voiceProvider: "platform",
    systemPrompt: input.systemPrompt.trim(),
    firstMessage: input.firstMessage.trim(),
  };

  writeAgents([...agents, agent]);
  return agent;
}

export function updateVoiceAgent(
  agentId: string,
  input: Omit<CreateAgentInput, "tenantId">,
): VoiceAgent {
  const agents = readAgents();
  const idx = agents.findIndex((a) => a.id === agentId);
  if (idx < 0) throw new Error("Agent not found.");

  const tenantId = agents[idx].tenantId;
  const slug = slugifyAgentName(input.slug || input.name);
  if (input.systemPrompt.trim().length < 40) {
    throw new Error("System prompt should be at least 40 characters.");
  }

  const clash = agents.some(
    (a, i) => i !== idx && a.tenantId === tenantId && a.slug === slug,
  );
  if (clash) throw new Error("Another agent already uses this slug.");

  agents[idx] = {
    ...agents[idx],
    name: input.name.trim(),
    slug,
    language: input.language,
    purpose: input.purpose.trim() || agents[idx].purpose,
    systemPrompt: input.systemPrompt.trim(),
    firstMessage: input.firstMessage.trim(),
    voiceProvider: "platform",
  };
  writeAgents(agents);
  return agents[idx];
}

export function setVoiceAgentStatus(agentId: string, status: AgentStatus): VoiceAgent {
  const agents = readAgents();
  const idx = agents.findIndex((a) => a.id === agentId);
  if (idx < 0) throw new Error("Agent not found.");
  agents[idx] = { ...agents[idx], status };
  writeAgents(agents);
  return agents[idx];
}

export function countActiveAgents(tenantId: string): number {
  return readAgents().filter((a) => a.tenantId === tenantId && a.status === "active").length;
}

export const PROMPT_PLACEHOLDER = `# Persona
You are a helpful voice agent for {{company_name}}.

# Goals
- Greet the customer and confirm their identity.
- Complete the task in under 3 minutes.

# Rules
- Speak clearly; keep replies short.
- Never make up prices or policies.
- Offer a human callback if unsure.`;