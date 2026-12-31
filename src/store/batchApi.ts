import { authApi } from "./authApi";

export type Batch = {
  batchId: string;
  agentId: string;
  status: "QUEUED" | "RUNNING" | "PAUSED" | "CANCELING" | "CANCELED" | "COMPLETED";
  pauseReason?: string;
  version: number;
  createdAt: string;
  currency: string;
  maxSpendMinor: number;
  chargedMinor: number;
  heldMinor: number;
  remainingBudgetMinor: number;
  total: number;
  waiting: number;
  admitted: number;
  finished: number;
  canceled: number;
};

export type BatchRow = {
  position: number;
  toNumber: string;
  state: string;
  callId?: string;
  callStatus?: string;
  chargedMinor?: number;
  heldMinor?: number;
};

type Page<T> = {content: T[]; last: boolean};
type Scope = {tenantId?: string; page: number};
type Terms = {ratePerMinuteMinor: number; maxCallSeconds: number; runtimeFingerprint: string};
type Request = {
  agentId: string;
  currency: string;
  expectedRatePerMinuteMinor: number;
  expectedMaxCallSeconds: number;
  maxSpendMinor: number;
  targets: {toNumber: string; customerName?: string; companyName?: string}[];
};
const root = (tenantId?: string) => tenantId ? "admin/tenants/" + tenantId + "/call-batches" : "call-batches";

const batchApi = authApi.injectEndpoints({
  endpoints: builder => ({
    bulkEnabled: builder.query<boolean, void>({
      query: () => "call-batches/enabled",
    }),
    batches: builder.query<Page<Batch>, Scope>({
      query: ({tenantId, page}) => ({url: root(tenantId), params: {page, size: 20}}),
      providesTags: ["Batch"],
    }),
    batch: builder.query<Batch, {id: string; tenantId?: string}>({
      query: ({id, tenantId}) => root(tenantId) + "/" + id,
      providesTags: ["Batch"],
    }),
    batchRows: builder.query<Page<BatchRow>, Scope & {id: string}>({
      query: ({id, tenantId, page}) => ({url: root(tenantId) + "/" + id + "/items", params: {page, size: 20}}),
      providesTags: ["Batch"],
    }),
    createBatch: builder.mutation<Batch, {body: Request; key: string}>({
      query: ({body, key}) => ({url: root(), method: "POST", body, headers: {"Idempotency-Key": key}}),
      invalidatesTags: ["Batch", "Wallet"],
    }),
    batchTerms: builder.query<Terms, string>({
      query: id => root() + "/" + id + "/terms",
    }),
    batchAction: builder.mutation<Batch, {id: string; action: "pause" | "resume" | "cancel"; version: number; terms?: Terms}>({
      query: ({id, action, version, terms}) => ({
        url: root() + "/" + id + "/" + action, method: "POST",
        body: {version, expectedRatePerMinuteMinor: terms?.ratePerMinuteMinor,
          expectedMaxCallSeconds: terms?.maxCallSeconds, runtimeFingerprint: terms?.runtimeFingerprint},
      }),
      invalidatesTags: ["Batch", "Wallet", "Call"],
    }),
  }),
});

export const {useBulkEnabledQuery, useBatchesQuery, useBatchQuery, useBatchRowsQuery, useCreateBatchMutation,
  useLazyBatchTermsQuery, useBatchActionMutation} = batchApi;
