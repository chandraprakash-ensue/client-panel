import { useCallback, useEffect, useRef, useState } from "react";
import {
  AssistantUnavailableError,
  isAssistantConfigured,
  requestAgentReview,
  sendAssistantChat,
  type AssistantChatMessage,
} from "../../../../lib/agentAssistant";
import type { AgentConfigurationValues } from "../types";
import { AssistantChatComposer } from "./AssistantChatComposer";
import { AssistantChatHeader } from "./AssistantChatHeader";
import { AssistantMessageList } from "./AssistantMessageList";
import type { UiChatMessage } from "./types";

function timeNow() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

type Props = {
  config: AgentConfigurationValues;
  open: boolean;
  reviewNonce: number;
  onClose: () => void;
};

export function AgentAssistantPanel({ config, open, reviewNonce, onClose }: Props) {
  const [messages, setMessages] = useState<UiChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastReview, setLastReview] = useState(0);
  const configRef = useRef(config);
  configRef.current = config;

  const configured = isAssistantConfigured();
  const emptyHint = configured
    ? "Ask for help with greetings, persona, goals, or missing instructions."
    : "Connect VITE_AGENT_ASSISTANT_URL to enable chat and automated reviews.";

  const pushUser = useCallback((content: string) => {
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", content, time: timeNow() },
    ]);
  }, []);

  const pushAssistant = useCallback((content: string, error?: string) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: error ? "Unable to complete this request." : content,
        time: timeNow(),
        error,
      },
    ]);
  }, []);

  const runReview = useCallback(async () => {
    pushUser("Review my agent configuration.");
    setLoading(true);
    try {
      const reply = await requestAgentReview(configRef.current);
      pushAssistant(reply);
    } catch (err) {
      const msg =
        err instanceof AssistantUnavailableError
          ? "Assistant API is not configured. Set VITE_AGENT_ASSISTANT_URL in your environment."
          : err instanceof Error
            ? err.message
            : "Review failed.";
      pushAssistant("", msg);
    } finally {
      setLoading(false);
    }
  }, [pushAssistant, pushUser]);

  useEffect(() => {
    if (!open || reviewNonce < 1 || reviewNonce === lastReview) return;
    setLastReview(reviewNonce);
    void runReview();
  }, [open, reviewNonce, lastReview, runReview]);

  async function sendChat() {
    const text = draft.trim();
    if (!text || loading) return;
    setDraft("");
    pushUser(text);
    setLoading(true);
    const history: AssistantChatMessage[] = [
      ...messages.filter((m) => !m.error).map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: text },
    ];
    try {
      const reply = await sendAssistantChat(history, configRef.current);
      pushAssistant(reply);
    } catch (err) {
      const msg =
        err instanceof AssistantUnavailableError
          ? "Assistant API is not configured. Set VITE_AGENT_ASSISTANT_URL in your environment."
          : err instanceof Error
            ? err.message
            : "Message failed.";
      pushAssistant("", msg);
    } finally {
      setLoading(false);
    }
  }

  function newChat() {
    setMessages([]);
    setDraft("");
  }

  if (!open) return null;

  return (
    <>
      <button type="button" className="agent-assistant-backdrop lg:hidden" aria-label="Close assistant" onClick={onClose} />
      <aside className="agent-assistant-panel" aria-label="Agent assistant">
        <AssistantChatHeader onNewChat={newChat} onClose={onClose} />
        <AssistantMessageList messages={messages} loading={loading} emptyHint={emptyHint} />
        <AssistantChatComposer
          value={draft}
          onChange={setDraft}
          onSubmit={() => void sendChat()}
          disabled={!configured}
          loading={loading}
        />
        <p className="border-t border-[#dde2e8] bg-white px-3 py-2 text-[10px] text-[#9ca3af]">
          Suggestions require backend approval before applying to your agent.
        </p>
      </aside>
    </>
  );
}