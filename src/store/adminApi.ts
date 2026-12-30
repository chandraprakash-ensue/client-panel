import type {
  AdminTenantPage,
  ListAdminTenantsParams,
  TenantReviewStatusResponse,
  UpdateAdminTenantReviewStatusParams,
} from "@/lib/adminTypes";
import { authApi } from "./authApi";

function listAdminTenantsQueryParams(params: ListAdminTenantsParams | void) {
  const page = params?.page ?? 0;
  const size = params?.size ?? 20;
  const query: Record<string, string | number> = { page, size };
  if (params?.search?.trim()) query.search = params.search.trim();
  if (params?.status) query.status = params.status;
  if (params?.reviewStatus) query.reviewStatus = params.reviewStatus;
  return query;
}

export const adminApi = authApi.injectEndpoints({
  endpoints: (builder) => ({
    listAdminTenants: builder.query<AdminTenantPage, ListAdminTenantsParams | void>({
      query: (params) => ({
        url: "admin/tenants",
        params: listAdminTenantsQueryParams(params),
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.content.map(({ tenantId }) => ({
                type: "AdminTenant" as const,
                id: tenantId,
              })),
              { type: "AdminTenant", id: "LIST" },
            ]
          : [{ type: "AdminTenant", id: "LIST" }],
    }),
    /** SUPER_ADMIN — approve or reject a tenant registration. */
    updateAdminTenantReviewStatus: builder.mutation<
      TenantReviewStatusResponse,
      UpdateAdminTenantReviewStatusParams
    >({
      query: ({ tenantId, body }) => ({
        url: `admin/tenants/${tenantId}/review-status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, { tenantId }) => [
        { type: "AdminWallet", id: tenantId },
        { type: "AdminTenant", id: tenantId },
        { type: "AdminTenant", id: "LIST" },
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useListAdminTenantsQuery,
  useUpdateAdminTenantReviewStatusMutation,
} = adminApi;