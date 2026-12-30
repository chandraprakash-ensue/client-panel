export type UiChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  time: string;
  error?: string;
};