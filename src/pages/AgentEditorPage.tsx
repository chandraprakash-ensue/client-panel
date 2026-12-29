import { useMemo } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { AgentConfigurationWorkspace } from "../components/agents/configuration/AgentConfigurationWorkspace";
import type { AgentConfigurationValues } from "../components/agents/configuration/types";
import { useAuth } from "../context/AuthContext";
import { listPlatformUsers } from "../lib/mockAuth";
import {
  PROMPT_PLACEHOLDER,
  createVoiceAgent,
  getVoiceAgent,
  updateVoiceAgent,
} from "../lib/mockAgents";

type EditorProps = {
  mode: "create" | "edit";
  agentId?: string;
};

export function AgentEditorPage({ mode, agentId }: EditorProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isSuperAdmin = user?.role === "super_admin";
  const agent = mode === "edit" && agentId ? getVoiceAgent(agentId) : null;

  const tenantOptions = useMemo(() => {
    return listPlatformUsers()
      .filter((u) => u.role === "tenant_admin" && u.tenantId && u.status === "active")
      .map((u) => ({ id: u.tenantId!, name: u.tenantName ?? u.email }));
  }, []);

  if (!user) return <Navigate to="/login" replace />;

  if (mode === "edit") {
    if (!agent) return <Navigate to="/agents" replace />;
    if (user.role === "tenant_admin" && agent.tenantId !== user.tenantId) {
      return <Navigate to="/agents" replace />;
    }
  }

  const defaultTenant = isSuperAdmin
    ? (tenantOptions[0]?.id ?? "")
    : (user.tenantId ?? "");

  if (mode === "create" && !defaultTenant && isSuperAdmin) {
    return <p className="auth-alert">No active business accounts to attach an agent to yet.</p>;
  }

  const initial: AgentConfigurationValues =
    mode === "edit" && agent
      ? {
          tenantId: agent.tenantId,
          name: agent.name,
          slug: agent.slug,
          language: agent.language,
          purpose: agent.purpose,
          systemPrompt: agent.systemPrompt,
          firstMessage: agent.firstMessage,
        }
      : {
          tenantId: defaultTenant,
          name: "",
          slug: "",
          language: "English",
          purpose: "",
          firstMessage: "Hi, this is {{company_name}} calling.",
          systemPrompt: PROMPT_PLACEHOLDER,
        };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Link to="/agents" className="mb-2 inline-flex text-sm text-[#6b7280] hover:text-[#1f2933] lg:hidden">
        ← Agents
      </Link>
      <AgentConfigurationWorkspace
        key={mode === "edit" ? agentId : "new"}
        initial={initial}
        submitLabel={mode === "create" ? "Create agent" : "Save changes"}
        statusLabel={mode === "edit" ? agent!.status : undefined}
        tenantLocked={!isSuperAdmin || mode === "edit"}
        tenantOptions={isSuperAdmin && mode === "create" ? tenantOptions : undefined}
        onCancel={() => navigate("/agents")}
        onSubmit={(input) => {
          if (mode === "create") {
            createVoiceAgent(input);
          } else {
            updateVoiceAgent(agent!.id, {
              name: input.name,
              slug: input.slug,
              language: input.language,
              purpose: input.purpose,
              systemPrompt: input.systemPrompt,
              firstMessage: input.firstMessage,
            });
          }
          navigate("/agents");
        }}
      />
    </div>
  );
}

export function AgentCreatePage() {
  return <AgentEditorPage mode="create" />;
}

export function AgentEditPage() {
  const { agentId } = useParams<{ agentId: string }>();
  return <AgentEditorPage mode="edit" agentId={agentId} />;
}