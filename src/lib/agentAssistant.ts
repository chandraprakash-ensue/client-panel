import type { AgentConfigurationValues } from "../components/agents/configuration/types";

export type AssistantChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export class AssistantUnavailableError extends Error {
  constructor() {
    super("Voice assistant API is not configured.");
    this.name = "AssistantUnavailableError";
  }
}

function baseUrl(): string {
  const url = import.meta.env.VITE_AGENT_ASSISTANT_URL as string | undefined;
  if (!url?.trim()) throw new AssistantUnavailableError();
  return url.replace(/\/$/, "");
}

export function isAssistantConfigured(): boolean {
  const url = import.meta.env.VITE_AGENT_ASSISTANT_URL as string | undefined;
  return Boolean(url?.trim());
}

export async function sendAssistantChat(
  messages: AssistantChatMessage[],
  config: AgentConfigurationValues,
): Promise<string> {
  const res = await fetch(`${baseUrl()}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, config }),
  });
  if (!res.ok) {
    throw new Error(res.statusText || "Assistant request failed.");
  }
  const data = (await res.json()) as { reply?: string };
  if (!data.reply?.trim()) throw new Error("Assistant returned an empty response.");
  return data.reply;
}

export async function requestAgentReview(config: AgentConfigurationValues): Promise<string> {
  const res = await fetch(`${baseUrl()}/review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ config }),
  });
  if (!res.ok) {
    throw new Error(res.statusText || "Review request failed.");
  }
  const data = (await res.json()) as { reply?: string };
  if (!data.reply?.trim()) throw new Error("Review returned an empty response.");
  return data.reply;
}