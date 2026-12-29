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

type Rate = { ratePerMinuteMinor: number; maxCallSeconds: number };
type Settings = Rate & { currency: string; enabled: boolean };
type Balance = {
  enabled: boolean;
  currency: string | null;
  balanceMinor: number;
  availableMinor: number;
  reservedMinor: number;
  ratePerMinuteMinor: number | null;
  maxCallSeconds: number | null;
  maxCallCostMinor: number | null;
};

type TransactionPage = {
  content: Array<{
    id: string;
    kind: "CREDIT" | "HOLD" | "RELEASE" | "CHARGE";
    amountMinor: number;
    callId: string | null;
    createdAt: string;
  }>;
  last: boolean;
};

const defaults = "admin/wallet/settings";
const tenantPricing = (tenantId: string) => `admin/tenants/${tenantId}/wallet/pricing`;

export const walletApi = authApi.injectEndpoints({
  endpoints: builder => ({
    walletSettings: builder.query<Pricing, void>({
      query: () => defaults,
      providesTags: ["WalletPricing"],
    }),
    tenantPricing: builder.query<Pricing, string>({
      query: tenantPricing,
      providesTags: (_data, _error, id) => [{type: "WalletPricing", id}],
    }),
    saveWalletSettings: builder.mutation<Pricing, Settings>({
      query: body => ({url: defaults, method: "PUT", body}),
      invalidatesTags: result => result ? ["WalletPricing"] : [],
    }),
    saveTenantPricing: builder.mutation<Pricing, {tenantId: string; body: Rate}>({
      query: ({tenantId, body}) => ({url: tenantPricing(tenantId), method: "PUT", body}),
      invalidatesTags: (result, _error, {tenantId}) => result ? [{type: "WalletPricing", id: tenantId}] : [],
    }),
    resetTenantPricing: builder.mutation<Pricing, string>({
      query: id => ({url: tenantPricing(id), method: "DELETE"}),
      invalidatesTags: (result, _error, id) => result ? [{type: "WalletPricing", id}] : [],
    }),
    walletBalance: builder.query<Balance, void>({query: () => "wallet"}),
    walletTransactions: builder.query<TransactionPage, number>({
      query: page => ({url: "wallet/transactions", params: {page, size: 20}}),
    }),
    creditWallet: builder.mutation<Balance, {tenantId: string; amountMinor: number; reference: string}>({
      query: ({tenantId, amountMinor, reference}) => ({
        url: `admin/tenants/${tenantId}/wallet/credits`,
        method: "POST",
        headers: {"Idempotency-Key": reference},
        body: {amountMinor},
      }),
    }),
  }),
});

export const {
  useWalletSettingsQuery, useTenantPricingQuery, useSaveWalletSettingsMutation,
  useSaveTenantPricingMutation, useResetTenantPricingMutation, useWalletBalanceQuery,
  useWalletTransactionsQuery, useCreditWalletMutation,
} = walletApi;
