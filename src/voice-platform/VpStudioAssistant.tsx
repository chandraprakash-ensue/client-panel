import { marked } from "marked";
import {
  ArrowUp,
  Copy,
  History,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AssistantUnavailableError,
  isAssistantConfigured,
  requestAgentReview,
  sendAssistantChat,
  type AssistantChatMessage,
} from "../lib/agentAssistant";
import { ChatThinkingSkeleton } from "../components/loading-skeletons";
import { cn } from "../lib/utils";
const iconBtn =
  "inline-flex min-h-9 items-center justify-center rounded-lg text-[#425563] hover:bg-[#edf4f3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6b56]/45";

export type VpStudioAssistantConfig = {
  tenantId: string;
  name: string;
  slug: string;
  language: string;
  purpose: string;
  systemPrompt: string;
  firstMessage: string;
};

type UiMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  time: string;
  error?: string;
};

function timeNow() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

type Props = {
  config: VpStudioAssistantConfig;
  reviewNonce: number;
  onClose?: () => void;
  className?: string;
};

export function VpStudioAssistant({ config, reviewNonce, onClose, className }: Props) {
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastReview, setLastReview] = useState(0);
  const configRef = useRef(config);
  configRef.current = config;
  const sessionId = useMemo(() => crypto.randomUUID().slice(0, 10), []);

  const configured = isAssistantConfigured();
  const emptyHint = configured
    ? "Ask about persona, greetings, guardrails, or handoff rules."
    : "Connect VITE_AGENT_ASSISTANT_URL to enable chat and automated reviews.";

  const pushUser = useCallback((content: string) => {
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", content, time: timeNow() }]);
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
    if (reviewNonce < 1 || reviewNonce === lastReview) return;
    setLastReview(reviewNonce);
    void runReview();
  }, [reviewNonce, lastReview, runReview]);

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
          ? "Assistant API is not configured."
          : err instanceof Error
            ? err.message
            : "Message failed.";
      pushAssistant("", msg);
    } finally {
      setLoading(false);
    }
  }

  const chatTitle =
    config.name.trim() ?
      `Voice agent configuration — ${config.name.trim()}`
    : "Voice agent configuration review";

  return (
    <aside className={cn("vp-doc-assistant", className)} aria-label="Agent assistant">
      <div className="vp-doc-assistant-head">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#1f2933]">{chatTitle}</p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            className={`${iconBtn} rounded-full px-2.5 py-1 text-xs`}
            onClick={() => {
              setMessages([]);
              setDraft("");
            }}
          >
            + New chat
          </button>
          <button type="button" className={`${iconBtn} min-w-9 px-2`} aria-label="Chat history">
            <History size={16} />
          </button>
          {onClose ? (
            <button type="button" className={`${iconBtn} min-w-9 px-2`} onClick={onClose} aria-label="Close assistant">
              <X size={18} />
            </button>
          ) : null}
        </div>
      </div>

      <AssistantMessages messages={messages} loading={loading} emptyHint={emptyHint} />

      <form
        className="vp-doc-assistant-compose"
        onSubmit={(e) => {
          e.preventDefault();
          void sendChat();
        }}
      >
        <textarea
          rows={2}
          className="vp-doc-assistant-input"
          placeholder="Ask a follow-up…"
          value={draft}
          disabled={!configured}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void sendChat();
            }
          }}
        />
        <button
          type="submit"
          className="vp-doc-assistant-send"
          disabled={!configured || loading || !draft.trim()}
          aria-label="Send message"
        >
          <ArrowUp size={18} />
        </button>
      </form>

      <footer className="vp-doc-assistant-foot">
        <button type="button" className="text-[#6b7280] hover:text-[#1f2933]">
          Report an issue
        </button>
        <span className="tabular-nums text-[#9ca3af]">Session {sessionId}</span>
      </footer>
    </aside>
  );
}

function AssistantMessages({
  messages,
  loading,
  emptyHint,
}: {
  messages: UiMessage[];
  loading: boolean;
  emptyHint: string;
}) {
  if (!messages.length && !loading) {
    return (
      <div className="vp-doc-assistant-messages grid flex-1 place-items-center p-8 text-center text-sm text-[#6b7280]">
        {emptyHint}
      </div>
    );
  }

  return (
    <div className="vp-doc-assistant-messages">
      {messages.map((m) => (
        <article key={m.id} className={m.role === "user" ? "vp-doc-chat-user" : "vp-doc-chat-bot"}>
          {m.role === "assistant" ? (
            <p className="mb-1.5 text-xs font-medium text-[#6b7280]">Assistant</p>
          ) : null}
          {m.role === "user" ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#1f2933]">{m.content}</p>
          ) : (
            <div
              className="vp-doc-chat-md text-sm leading-relaxed text-[#1f2933]"
              dangerouslySetInnerHTML={{
                __html: marked.parse(m.content, { async: false }) as string,
              }}
            />
          )}
          {m.error ? <p className="mt-1 text-xs text-[#8d2935]">{m.error}</p> : null}
          {m.role === "assistant" && !m.error ? (
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                className="inline-flex items-center gap-1 text-xs text-[#6b7280] hover:text-[#1f2933]"
                onClick={() => void navigator.clipboard?.writeText(m.content)}
              >
                <Copy size={13} aria-hidden />
                Copy
              </button>
              <button type="button" className="text-[#6b7280] hover:text-[#1f2933]" title="Helpful" aria-label="Helpful">
                <ThumbsUp size={14} />
              </button>
              <button type="button" className="text-[#6b7280] hover:text-[#1f2933]" title="Not helpful" aria-label="Not helpful">
                <ThumbsDown size={14} />
              </button>
            </div>
          ) : null}
        </article>
      ))}
      {loading ? <ChatThinkingSkeleton /> : null}
    </div>
  );
}