import { useMemo, useState, type FormEvent } from "react";
import { slugifyAgentName, type CreateAgentInput } from "../../../lib/mockAgents";
import { AgentAssistantPanel } from "./assistant/AgentAssistantPanel";
import { AgentConfigurationHeader } from "./AgentConfigurationHeader";
import { AgentInstructionsEditor } from "./AgentInstructionsEditor";
import { AgentSettingsFields } from "./AgentSettingsFields";
import { GreetingEditor } from "./GreetingEditor";
import { ReviewAgentButton } from "./ReviewAgentButton";
import type { AgentConfigurationValues } from "./types";

export type { AgentConfigurationValues };

type Props = {
  initial: AgentConfigurationValues;
  submitLabel: string;
  statusLabel?: string;
  tenantLocked?: boolean;
  tenantOptions?: { id: string; name: string }[];
  onSubmit: (values: CreateAgentInput) => void | Promise<void>;
  onCancel: () => void;
};

export function AgentConfigurationWorkspace({
  initial,
  submitLabel,
  statusLabel,
  tenantLocked,
  tenantOptions,
  onSubmit,
  onCancel,
}: Props) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches,
  );
  const [reviewNonce, setReviewNonce] = useState(0);
  const [testNote, setTestNote] = useState<string | null>(null);

  const titleCaps = useMemo(() => {
    const base = values.name.trim() || "Outbound voice agent";
    return base.toUpperCase();
  }, [values.name]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onSubmit({
        tenantId: values.tenantId,
        name: values.name,
        slug: values.slug.trim() || slugifyAgentName(values.name),
        language: values.language,
        purpose: values.purpose,
        systemPrompt: values.systemPrompt,
        firstMessage: values.firstMessage,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save agent.");
    } finally {
      setBusy(false);
    }
  }

  function openReview() {
    setAssistantOpen(true);
    setReviewNonce((n) => n + 1);
  }

  return (
    <form className="agent-workspace" onSubmit={handleSubmit}>
      <AgentConfigurationHeader
        name={values.name}
        language={values.language}
        submitLabel={submitLabel}
        busy={busy}
        settingsOpen={settingsOpen}
        assistantOpen={assistantOpen}
        onNameChange={(name) => setValues((v) => ({ ...v, name }))}
        onLanguageChange={(language) => setValues((v) => ({ ...v, language }))}
        onToggleSettings={() => setSettingsOpen((o) => !o)}
        onTest={() => setTestNote("Test calls will be available when your voice API is connected.")}
        onToggleAssistant={() => setAssistantOpen((o) => !o)}
        onCancel={onCancel}
      />

      {statusLabel ? (
        <p className="agent-workspace-strip text-xs text-[#6b7280]">
          Status: <span className="capitalize font-medium text-[#374151]">{statusLabel}</span>
        </p>
      ) : null}

      {settingsOpen ? (
        <AgentSettingsFields
          tenantOptions={tenantOptions}
          tenantLocked={tenantLocked}
          tenantId={values.tenantId}
          slug={values.slug}
          purpose={values.purpose}
          agentName={values.name}
          onChange={(patch) => setValues((v) => ({ ...v, ...patch }))}
        />
      ) : null}

      {(testNote || error) && (
        <div className="agent-workspace-strip space-y-2">
          {testNote ? (
            <p className="app-alert-info text-sm" role="status">
              {testNote}
            </p>
          ) : null}
          {error ? (
            <p className="auth-alert" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      )}

      <div className={`agent-workspace-panels${assistantOpen ? "" : " agent-workspace-panels--full"}`}>
        <div className="agent-workspace-editor">
          <div className="agent-workspace-editor-scroll app-scrollbar">
            <GreetingEditor
              value={values.firstMessage}
              onChange={(firstMessage) => setValues((v) => ({ ...v, firstMessage }))}
              onTranslations={() =>
                setTestNote("Translations will be available when your voice API is connected.")
              }
            />
            <AgentInstructionsEditor
              value={values.systemPrompt}
              onChange={(systemPrompt) => setValues((v) => ({ ...v, systemPrompt }))}
              titleCaps={titleCaps}
            />
            <ReviewAgentButton onClick={openReview} />
          </div>
        </div>

        <AgentAssistantPanel
          config={values}
          open={assistantOpen}
          reviewNonce={reviewNonce}
          onClose={() => setAssistantOpen(false)}
        />
      </div>

      {!assistantOpen ? (
        <button
          type="button"
          className="agent-assistant-mobile-fab lg:hidden"
          onClick={() => setAssistantOpen(true)}
        >
          Assistant
        </button>
      ) : null}
    </form>
  );
}