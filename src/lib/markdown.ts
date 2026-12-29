import { marked } from "marked";
import TurndownService from "turndown";

const turndown = new TurndownService({
  headingStyle: "atx",
  bulletListMarker: "-",
  codeBlockStyle: "fenced",
});

marked.setOptions({ gfm: true, breaks: true });

export function markdownToHtml(markdown: string): string {
  if (!markdown.trim()) return "<p></p>";
  const parsed = marked.parse(markdown, { async: false });
  return typeof parsed === "string" ? parsed : "";
}

export function htmlToMarkdown(html: string): string {
  if (!html.trim() || html === "<p></p>") return "";
  return turndown.turndown(html).trim();
}