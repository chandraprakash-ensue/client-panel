import { slugifyAgentName } from "../../../lib/mockAgents";
import { VpSelect } from "../../../voice-platform/VpSelect";

type Props = {
  tenantOptions?: { id: string; name: string }[];
  tenantLocked?: boolean;
  tenantId: string;
  slug: string;
  purpose: string;
  agentName: string;
  onChange: (patch: { tenantId?: string; slug?: string; purpose?: string }) => void;
};

export function AgentSettingsFields({
  tenantOptions,
  tenantLocked,
  tenantId,
  slug,
  purpose,
  agentName,
  onChange,
}: Props) {
  return (
    <div className="grid gap-3 border-t border-[#e8ecf0] bg-[#fafbfc] px-4 py-4 sm:grid-cols-2 lg:px-6">
      {tenantOptions && !tenantLocked ? (
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-xs font-medium text-[#374151]">Business</span>
          <VpSelect
            aria-label="Business"
            value={tenantId}
            onValueChange={(value) => onChange({ tenantId: value })}
            triggerClassName="app-input text-sm"
            options={tenantOptions.map((t) => ({ value: t.id, label: t.name }))}
          />
        </label>
      ) : null}
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-[#374151]">Slug</span>
        <input
          className="app-input font-mono text-sm"
          value={slug}
          onChange={(e) => onChange({ slug: e.target.value })}
          placeholder={slugifyAgentName(agentName) || "agent-slug"}
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-[#374151]">Purpose</span>
        <input
          className="app-input text-sm"
          value={purpose}
          onChange={(e) => onChange({ purpose: e.target.value })}
          placeholder="Shown in agents list"
        />
      </label>
    </div>
  );
}