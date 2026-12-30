import { marked } from "marked";
import type { UiChatMessage } from "./types";

type Props = {
  messages: UiChatMessage[];
  loading: boolean;
  emptyHint: string;
};

export function AssistantMessageList({ messages, loading, emptyHint }: Props) {
  if (!messages.length && !loading) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-[#6b7280]">
        {emptyHint}
      </div>
    );
  }

  return (
    <div className="agent-assistant-messages">
      {messages.map((m) => (
        <article key={m.id} className={m.role === "user" ? "agent-assistant-user" : "agent-assistant-bot"}>
          {m.role !== "user" ? (
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#9ca3af]">Assistant</p>
          ) : null}
          {m.role === "user" ? (
            <p className="whitespace-pre-wrap text-sm text-[#1f2933]">{m.content}</p>
          ) : (
            <div
              className="agent-assistant-md text-sm leading-relaxed text-[#1f2933]"
              dangerouslySetInnerHTML={{ __html: marked.parse(m.content, { async: false }) as string }}
            />
          )}
          {m.error ? <p className="mt-1 text-xs text-rose-600">{m.error}</p> : null}
          <div className="mt-1 flex items-center gap-2">
            <time className="text-[10px] text-[#9ca3af]">{m.time}</time>
            {m.role === "assistant" && !m.error ? (
              <>
                <button
                  type="button"
                  className="text-[10px] text-[#6b7280] hover:text-[#1f2933]"
                  onClick={() => navigator.clipboard?.writeText(m.content)}
                >
                  Copy
                </button>
                <button type="button" className="text-[10px] text-[#6b7280] hover:text-[#1f2933]" title="Helpful">
                  👍
                </button>
                <button type="button" className="text-[10px] text-[#6b7280] hover:text-[#1f2933]" title="Not helpful">
                  👎
                </button>
              </>
            ) : null}
          </div>
        </article>
      ))}
      {loading ? <p className="text-sm text-[#6b7280]">Thinking…</p> : null}
    </div>
  );
}