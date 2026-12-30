import { authApi } from "./authApi";

export type PlanStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type PlanTerms = {
  name: string;
  description: string;
  currency: string;
  priceMinor: number;
  agentLimit: number;
  ratePerMinuteMinor: number;
  maxCallSeconds: number;
  featured: boolean;
};

export type Plan = PlanTerms & { walletCreditMinor: number; starter?: boolean; id: string; version: number; status: PlanStatus };
type AdminPlan = Plan & { createdAt: string; updatedAt: string; createdBy: string; updatedBy: string };
type PlanPage<T> = {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
};

type UpdatePlan = {
  id: string;
  body: { version: number } & Partial<PlanTerms & { status: PlanStatus }>;
};

const planApi = authApi.injectEndpoints({
  endpoints: builder => ({
    adminPlans: builder.query<PlanPage<AdminPlan>, { page: number; status?: PlanStatus }>({
      query: params => ({ url: "admin/plans", params: { ...params, size: 12 } }),
      providesTags: ["Plan"],
    }),
    adminPlan: builder.query<AdminPlan, string>({
      query: id => `admin/plans/${id}`,
      providesTags: ["Plan"],
    }),
    createPlan: builder.mutation<AdminPlan, PlanTerms>({
      query: body => ({ url: "admin/plans", method: "POST", body }),
      invalidatesTags: result => result ? ["Plan"] : [],
    }),
    updatePlan: builder.mutation<AdminPlan, UpdatePlan>({
      query: ({ id, body }) => ({ url: `admin/plans/${id}`, method: "PATCH", body }),
      invalidatesTags: (result, error) => result || error?.status === 409 ? ["Plan"] : [],
    }),
    publishedPlans: builder.query<PlanPage<Plan>, number>({
      query: page => ({ url: "plans", params: { page, size: 12 } }),
      providesTags: [{type: "Plan", id: "PUBLISHED_LIST"}],
    }),
    publishedPlan: builder.query<Plan, string>({
      query: id => `plans/${id}`,
      providesTags: ["Plan"],
    }),
  }),
});

export const {
  useAdminPlansQuery, useLazyAdminPlanQuery, useCreatePlanMutation, useUpdatePlanMutation,
  usePublishedPlansQuery, usePublishedPlanQuery,
} = planApi;
