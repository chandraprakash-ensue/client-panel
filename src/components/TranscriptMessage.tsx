import { formatTranscriptMessageTime } from "../lib/format";
import type { TranscriptLine } from "../lib/supabase";

export function TranscriptMessage({ line }: { line: TranscriptLine }) {
  const isAgent = line.role === "agent";
  const time = formatTranscriptMessageTime(line.created_at);

  return (
    <div className={`flex flex-col gap-0.5 ${isAgent ? "items-end" : "items-start"}`}>
      <div
        className={`flex max-w-[88%] items-baseline gap-2 text-[10px] ${
          isAgent ? "flex-row-reverse" : ""
        }`}
      >
        <span className="shrink-0 font-semibold uppercase text-slate-400">
          {isAgent ? "Agent" : "Customer"}
        </span>
        <time className="tabular-nums text-slate-500 dark:text-slate-400" dateTime={line.created_at}>
          {time}
        </time>
      </div>
      <div
        className={`max-w-[88%] rounded-2xl px-3 py-2 text-sm ${
          isAgent
            ? "rounded-br-md bg-blue-600 text-white dark:bg-violet-600"
            : "rounded-bl-md bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100"
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{line.content}</p>
      </div>
    </div>
  );
}