import { AGENT_LANGUAGES } from "../../../lib/mockAgents";
import { IconPhone } from "../../../lib/icons";
import { VpSelect } from "../../../voice-platform/VpSelect";

type Props = {
  name: string;
  language: string;
  submitLabel: string;
  busy: boolean;
  settingsOpen: boolean;
  assistantOpen: boolean;
  onNameChange: (name: string) => void;
  onLanguageChange: (language: string) => void;
  onToggleSettings: () => void;
  onTest: () => void;
  onToggleAssistant: () => void;
  onCancel: () => void;
};

export function AgentConfigurationHeader({
  name,
  language,
  submitLabel,
  busy,
  settingsOpen,
  assistantOpen,
  onNameChange,
  onLanguageChange,
  onToggleSettings,
  onTest,
  onToggleAssistant,
  onCancel,
}: Props) {
  return (
    <header className="agent-config-header">
      <input
        required
        className="agent-config-name"
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
        placeholder="Agent name"
        aria-label="Agent name"
      />
      <div className="flex flex-wrap items-center gap-2">
        <VpSelect
          className="w-full min-w-[8rem] sm:w-auto"
          triggerClassName="app-input py-2 text-sm"
          aria-label="Language"
          value={language}
          onValueChange={onLanguageChange}
          options={AGENT_LANGUAGES.map((lang) => ({ value: lang, label: lang }))}
        />
        <button type="button" className="app-button--ghost px-3 py-2 text-sm" onClick={onToggleSettings}>
          {settingsOpen ? "Hide settings" : "Settings"}
        </button>
        <button
          type="button"
          className="app-button--ghost hidden px-3 py-2 text-sm lg:inline-flex"
          onClick={onToggleAssistant}
        >
          {assistantOpen ? "Hide assistant" : "Assistant"}
        </button>
        <button type="button" className="app-button--ghost inline-flex items-center gap-1.5 px-3 py-2 text-sm" onClick={onTest}>
          <IconPhone className="h-4 w-4" />
          Test agent
        </button>
        <button type="submit" className="app-button px-4 py-2 text-sm" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </button>
        <details className="relative">
          <summary className="app-button--ghost list-none cursor-pointer px-2 py-2 text-lg leading-none [&::-webkit-details-marker]:hidden">
            ⋯
          </summary>
          <div className="absolute right-0 z-20 mt-1 min-w-[10rem] overflow-hidden rounded-md border border-[#e5e9ef] bg-white py-1 shadow-lg">
            <button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-[#f4f6f8]" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </details>
      </div>
    </header>
  );
}