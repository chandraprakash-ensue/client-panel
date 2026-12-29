import type {
  AgentPage,
  AgentRecord,
  CreateAgentRequest,
  DeleteAgentParams,
  ListAdminTenantAgentsParams,
  ListMyAgentsParams,
  UpdateAgentParams,
  UpdateAgentStatusParams,
} from "@/lib/agentTypes";
import { authApi } from "./authApi";

function adminTenantAgentsTag(tenantId: string) {
  return { type: "Agent" as const, id: `TENANT_${tenantId}` };
}

function agentRecordInvalidates(result: AgentRecord | undefined, agentId: string) {
  return [
    { type: "Agent" as const, id: agentId },
    { type: "Agent" as const, id: "LIST" },
    ...(result ? [adminTenantAgentsTag(result.tenantId)] : []),
  ];
}

export const agentsApi = authApi.injectEndpoints({
  endpoints: (builder) => ({
    /** Tenant admin — create a DRAFT voice agent for the authenticated tenant. */
    createAgent: builder.mutation<AgentRecord, CreateAgentRequest>({
      query: (body) => ({
        url: "agents",
        method: "POST",
        body,
      }),
      invalidatesTags: (result) =>
        result
          ? [
              { type: "Agent", id: "LIST" },
              { type: "Agent", id: `TENANT_${result.tenantId}` },
            ]
          : [{ type: "Agent", id: "LIST" }],
    }),
    /** Tenant admin — paginated agents for the authenticated tenant. */
    listMyAgents: builder.query<AgentPage, ListMyAgentsParams | void>({
      query: (params) => ({
        url: "agents",
        params: {
          page: params?.page ?? 0,
          size: params?.size ?? 20,
        },
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.content.map(({ agentId }) => ({
                type: "Agent" as const,
                id: agentId,
              })),
              { type: "Agent", id: "LIST" },
            ]
          : [{ type: "Agent", id: "LIST" }],
    }),
    /** Tenant admin — replace agent title, prompts, and settings. */
    updateAgent: builder.mutation<AgentRecord, UpdateAgentParams>({
      query: ({ agentId, body }) => ({
        url: `agents/${agentId}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (result, _error, { agentId }) => agentRecordInvalidates(result, agentId),
    }),
    /** Tenant admin — soft delete; excluded from normal listings. */
    deleteAgent: builder.mutation<void, DeleteAgentParams>({
      query: ({ agentId }) => ({
        url: `agents/${agentId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { agentId }) => [
        { type: "Agent", id: agentId },
        { type: "Agent", id: "LIST" },
      ],
    }),
    /** Tenant admin — lifecycle transition (DRAFT / PUBLISHED / ARCHIVED). */
    updateAgentStatus: builder.mutation<AgentRecord, UpdateAgentStatusParams>({
      query: ({ agentId, body }) => ({
        url: `agents/${agentId}/status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (result, _error, { agentId }) => agentRecordInvalidates(result, agentId),
    }),
    /** SUPER_ADMIN — paginated agents for a tenant. */
    listAdminTenantAgents: builder.query<AgentPage, ListAdminTenantAgentsParams>({
      query: ({ tenantId, page = 0, size = 20 }) => ({
        url: `admin/tenants/${tenantId}/agents`,
        params: { page, size },
      }),
      providesTags: (result, _error, { tenantId }) =>
        result
          ? [
              ...result.content.map(({ agentId }) => ({
                type: "Agent" as const,
                id: agentId,
              })),
              adminTenantAgentsTag(tenantId),
            ]
          : [adminTenantAgentsTag(tenantId)],
    }),
  }),
  overrideExisting: false,
});

export const {
  useCreateAgentMutation,
  useUpdateAgentMutation,
  useDeleteAgentMutation,
  useUpdateAgentStatusMutation,
  useListMyAgentsQuery,
  useListAdminTenantAgentsQuery,
  useLazyListAdminTenantAgentsQuery,
} = agentsApi;