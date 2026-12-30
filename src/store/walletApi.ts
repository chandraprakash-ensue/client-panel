import { authApi } from "./authApi";

export type Pricing = {
  enabled: boolean;
  currency: string | null;
  ratePerMinuteMinor: number | null;
  maxCallSeconds: number;
  overridden: boolean;
  currencyLocked: boolean;
  updatedAt: string;
};

export type Balance = {
  enabled: boolean;
  currency: string | null;
  balanceMinor: number;
  availableMinor: number;
  reservedMinor: number;
  ratePerMinuteMinor: number | null;
  maxCallSeconds: number | null;
  maxCallCostMinor: number | null;
  planName?: string;
  agentLimit?: number;
  tenantStatus?: string;
  reviewStatus?: string;
  trialStatus?: "PENDING" | "APPROVED" | "REJECTED";
};

type TransactionPage = {
  content: Array<{
    id: string;
    kind: "CREDIT" | "HOLD" | "RELEASE" | "CHARGE";
    amountMinor: number;
    callId: string | null;
    createdAt: string;
    source?: string;
    purchaseId?: string;
    planName?: string;
  agentLimit?: number;
  tenantStatus?: string;
  reviewStatus?: string;
    reference?: string;
    creditedBy?: string;
  }>;
  last: boolean;
};

const defaults = "admin/wallet/settings";
const adminWallet = (tenantId: string) => `admin/tenants/${tenantId}/wallet`;

export const walletApi = authApi.injectEndpoints({
  endpoints: builder => ({
    walletSettings: builder.query<Pricing, void>({
      query: () => defaults,
      providesTags: ["WalletPricing"],
    }),
    adminWalletBalance: builder.query<Balance, string>({
      query: adminWallet,
      providesTags: (_data, _error, id) => [{type: "WalletPricing", id}, {type: "AdminWallet", id}],
    }),
    adminWalletTransactions: builder.query<TransactionPage, {tenantId: string; page: number}>({
      query: ({tenantId, page}) => ({url: `${adminWallet(tenantId)}/transactions`, params: {page, size: 20}}),
      providesTags: (_data, _error, {tenantId}) => [{type: "AdminWallet", id: tenantId}],
    }),
    walletBalance: builder.query<Balance, void>({query: () => "wallet", providesTags: ["Wallet"]}),
    walletTransactions: builder.query<TransactionPage, number>({
      query: page => ({url: "wallet/transactions", params: {page, size: 20}}),
      providesTags: ["Wallet"],
    }),
    reviewTrial: builder.mutation<Balance, {tenantId: string; decision: "APPROVED" | "REJECTED"}>({
      query: ({tenantId, decision}) => ({
        url: adminWallet(tenantId) + "/trial-review", method: "POST", body: {decision},
      }),
      invalidatesTags: (result, _error, {tenantId}) => result ? [{type: "AdminWallet", id: tenantId}] : [],
    }),
  }),
});

export const {
  useWalletSettingsQuery, useReviewTrialMutation, useWalletBalanceQuery, useWalletTransactionsQuery, useAdminWalletBalanceQuery, useAdminWalletTransactionsQuery,
} = walletApi;
