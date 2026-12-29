type Props = {
  onNewChat: () => void;
  onClose: () => void;
};

export function AssistantChatHeader({ onNewChat, onClose }: Props) {
  return (
    <div className="agent-assistant-head">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-[#1f2933]">Voice agent assistant</p>
        <p className="truncate text-xs text-[#6b7280]">Configuration review and prompt help</p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button type="button" className="app-button--ghost px-2 py-1 text-xs" onClick={onNewChat}>
          New chat
        </button>
        <button type="button" className="app-button--ghost px-2 py-1 text-sm" onClick={onClose} aria-label="Close assistant">
          ×
        </button>
      </div>
    </div>
  );
}