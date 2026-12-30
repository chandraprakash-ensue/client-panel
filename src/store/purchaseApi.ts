import { authApi } from "./authApi";

export type PurchaseStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED" | "CANCELLED" | "EXPIRED";

export type Purchase = {
  purchaseId: string;
  planName?: string;
  status: PurchaseStatus;
  currency?: string;
  totalMinor?: number;
  credits?: number;
  walletCreditMinor?: number;
  taxMinor?: number;
  feeMinor?: number;
  createdAt?: string;
  walletTransactionId?: string;
};
export type Checkout = Purchase & {
  currency: string;
  totalMinor: number;
  credits: number;
  walletCreditMinor: number;
  checkoutUrl: string;
  expiresAt: string;
};
type CheckoutRequest = {
  idempotencyKey: string;
  body: { planId: string; planVersion: number };
};
type PurchasePage = { content: Purchase[]; page: number; last: boolean };

const purchaseApi = authApi.injectEndpoints({
  endpoints: builder => ({
    createCheckout: builder.mutation<Checkout, CheckoutRequest>({
      query: ({idempotencyKey, body}) => ({
        url: "wallet/checkouts",
        method: "POST",
        headers: {"Idempotency-Key": idempotencyKey},
        body: { planId: body.planId, planVersion: body.planVersion },
      }),
      invalidatesTags: (result, error) => result ? ["Purchase"] : error?.status === 409 ? [{type: "Plan", id: "PUBLISHED_LIST"}] : [],
    }),
    purchase: builder.query<Purchase, string>({
      query: id => `wallet/purchases/${encodeURIComponent(id)}`,
      keepUnusedDataFor: 0,
    }),
    purchases: builder.query<PurchasePage, number>({
      query: page => ({url: "wallet/purchases", params: {page, size: 20}}),
      providesTags: ["Purchase"],
    }),
    adminPurchases: builder.query<PurchasePage, {tenantId: string; page: number}>({
      query: ({tenantId, page}) => ({
        url: `admin/tenants/${tenantId}/wallet/purchases`, params: {page, size: 20},
      }),
      providesTags: (_result, _error, {tenantId}) => [{ type: "Purchase", id: tenantId }],
    }),
  }),
});

export const {
  useCreateCheckoutMutation, usePurchaseQuery, usePurchasesQuery, useAdminPurchasesQuery,
} = purchaseApi;
