import type { TranscriptLine } from "./supabase";

/** Chandra clip ids persisted before call_log skipped source=clip for Supabase. */
function looksLikeClipMarker(content: string): boolean {
  const t = content.trim();
  if (!t || t.length > 64 || /\s/.test(t)) return false;
  return /^[a-z][a-z0-9_]*$/i.test(t);
}

export function transcriptLinesForUi(lines: TranscriptLine[]): TranscriptLine[] {
  return lines.filter((line) => !(line.role === "agent" && looksLikeClipMarker(line.content)));
}