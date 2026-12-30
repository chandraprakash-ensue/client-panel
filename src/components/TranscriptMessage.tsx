import { formatTranscriptMessageTime } from "../lib/format";
import type { TranscriptLine } from "../lib/supabase";

export function TranscriptMessage({
  line,
  variant = "default",
}: {
  line: TranscriptLine;
  variant?: "default" | "voice";
}) {
  const isAgent = line.role === "agent";
  const time = formatTranscriptMessageTime(line.created_at);
  const voice = variant === "voice";

  return (
    <div className={`flex flex-col gap-1 ${isAgent ? "items-end" : "items-start"}`}>
      <div
        className={`flex max-w-[92%] items-baseline gap-2 ${
          voice ? "text-xs" : "text-[10px]"
        } ${isAgent ? "flex-row-reverse" : ""}`}
      >
        <span
          className={
            voice
              ? "shrink-0 font-semibold tracking-wide text-[#3d6b5c] uppercase"
              : "shrink-0 font-semibold uppercase text-slate-400"
          }
        >
          {isAgent ? "Agent" : "Customer"}
        </span>
        <time
          className={
            voice
              ? "tabular-nums text-[#6b7f78]"
              : "tabular-nums text-slate-500 dark:text-slate-400"
          }
          dateTime={line.created_at}
        >
          {time}
        </time>
      </div>
      <div
        className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
          isAgent
            ? voice
              ? "rounded-br-md bg-[#2e6b56] text-white shadow-sm shadow-[#2e6b56]/20"
              : "rounded-br-md bg-blue-600 text-white dark:bg-violet-600"
            : voice
              ? "rounded-bl-md border border-[#dfe8ec] bg-white text-[#1f2933] shadow-sm"
              : "rounded-bl-md bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100"
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{line.content}</p>
      </div>
    </div>
  );
}