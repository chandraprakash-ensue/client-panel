type Props = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled: boolean;
  loading: boolean;
};

export function AssistantChatComposer({ value, onChange, onSubmit, disabled, loading }: Props) {
  return (
    <form
      className="agent-assistant-compose"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <textarea
        rows={2}
        className="app-input min-h-[2.75rem] resize-none text-sm"
        placeholder="Ask a follow-up…"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            onSubmit();
          }
        }}
      />
      <button type="submit" className="app-button shrink-0 px-3 py-2 text-sm" disabled={disabled || loading || !value.trim()}>
        {loading ? "…" : "Send"}
      </button>
    </form>
  );
}