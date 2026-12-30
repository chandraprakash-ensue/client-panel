import { useState } from "react";
import { Link } from "react-router-dom";
import { formatWalletAmount } from "../lib/walletMoney";
import { validPurchaseId } from "../lib/checkout";
import { CreditPlans } from "./CreditPlans";
import { VerificationSteps } from "./VerificationSteps";
import { useUpdateAdminTenantReviewStatusMutation } from "../store/adminApi";
import { useAuth } from "../context/AuthContext";
import type { AdminTenant } from "../lib/adminTypes";
import { formatTenantStatus, primaryTenantAdmin, tenantDisplayName } from "../lib/adminTenantDisplay";
import { useListAdminTenantsQuery } from "../store/adminApi";
import {
  useWalletBalanceQuery, useWalletTransactionsQuery, useAdminWalletBalanceQuery, useAdminWalletTransactionsQuery,
} from "../store/walletApi";
import { field, kicker, muted, panel, VPButton } from "./ui";

function errorText(error: unknown) {
  if (error instanceof Error) return error.message;
  const detail = (error as { data?: { detail?: string } })?.data?.detail;
  return detail || "Unable to update the wallet. Check the details and try again.";
}

export function WalletSettingsPage() {
  const [page, setPage] = useState(0);
  const [tenantId, selectTenant] = useState("");
  const accounts = useListAdminTenantsQuery({ page, size: 100 });
  const selected = accounts.currentData?.content.find(item => item.tenantId === tenantId);

  return <>
    <header className="mb-6">
      <p className={kicker}>Platform management</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Trial reviews</h1>
      <p className={muted + " mt-2"}>Review a one-time $10 trial and inspect transaction history for each business.</p>
    </header>
    <div className="max-w-2xl">
      <section className={panel + " space-y-4 p-5"}>
        <h2 className="text-lg font-semibold">Tenant trial and history</h2>
        <label className="block text-sm font-medium">Business account
          <select className={field + " mt-1"} value={tenantId} onChange={e => { selectTenant(e.target.value); }}>
            <option value="">Select a tenant</option>
            {accounts.currentData?.content.map(item =>
              <option key={item.tenantId} value={item.tenantId}>{tenantDisplayName(item)} · {primaryTenantAdmin(item)?.email || item.tenantId}</option>)}
          </select>
        </label>
        {accounts.currentData && accounts.currentData.totalPages > 1 && <div className="flex gap-2">
          <VPButton type="button" variant="secondary" disabled={!page}
            onClick={() => { selectTenant(""); setPage(page - 1); }}>Previous</VPButton>
          <VPButton type="button" variant="secondary" disabled={accounts.currentData.last}
            onClick={() => { selectTenant(""); setPage(page + 1); }}>Next</VPButton>
        </div>}
        {accounts.isError && <p role="alert">Unable to load business accounts.</p>}
        {selected && <AdminTenantWallet key={selected.tenantId} tenant={selected}/>}
      </section>
    </div>
  </>;
}

export function TenantWallet() {
  const { user } = useAuth();
  const { currentData: data, isError } = useWalletBalanceQuery(undefined, {
    skip: user?.role !== "tenant_admin" || !["ACTIVE", "PENDING_VERIFICATION"].includes(user.tenantStatus ?? ""),
    pollingInterval: 15000,
  });
  const [page, setPage] = useState(0);
  if (!["ACTIVE", "PENDING_VERIFICATION"].includes(user?.tenantStatus ?? "")) return <p className={muted}>Wallet access requires an active tenant account.</p>;
  if (isError) return <p role="alert">Wallet balance unavailable.</p>;
  if (!data) return <p className={muted}>Loading wallet…</p>;
  if (!data.currency) return <p className={muted}>Wallet pricing has yet to be configured.</p>;
  const format = (amount: number) => formatWalletAmount(amount, data.currency!);
  return <div className="space-y-7">
    <header>
      <p className={kicker}>Workspace billing</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Wallet</h1>
      <p className={muted}>{data.planName} plan · {data.agentLimit} {data.agentLimit === 1 ? "agent" : "agents"}</p>
      {data.trialStatus === "APPROVED" ? <p>Free $10 credited</p>
        : data.reviewStatus === "PENDING" && data.tenantStatus === "ACTIVE" ? <p>Free $10 · Organisation Review pending</p>
        : data.reviewStatus === "REJECTED" ? <p>Organisation review declined</p> : null}
    </header>
    <VerificationSteps/>
    <section className={panel + " grid gap-5 p-5 sm:p-6 lg:grid-cols-2"} aria-label="Wallet overview">
      <div className="min-w-0 space-y-4">
        <div>
          <p className="text-sm font-medium text-[#214c41]">Available balance · {data.currency}</p>
          <p className="mt-1 break-all text-4xl font-semibold tracking-tight text-[#214c41] tabular-nums">{format(data.availableMinor)}</p>
        </div>
        <dl className="flex flex-wrap gap-x-10 gap-y-2">
          <div><dt className={muted}>Total balance</dt><dd className="break-all font-semibold tabular-nums">{format(data.balanceMinor)}</dd></div>
          <div><dt className={muted}>On hold</dt><dd className="break-all font-semibold tabular-nums">{format(data.reservedMinor)}</dd></div>
        </dl>
      </div>
      <div className="space-y-2 rounded-xl border border-[#d9e7e1] bg-[#f1f7f4] p-4">
        <h2 className="font-semibold text-[#214c41]">Current calling rate</h2>
        {data.enabled && data.ratePerMinuteMinor != null && data.maxCallCostMinor != null
          ? <>
              <p className="font-medium">{format(data.ratePerMinuteMinor)} per minute · {data.maxCallSeconds}s maximum</p>
              <p className={muted}>Each call reserves {format(data.maxCallCostMinor)}. Unused funds return to your available balance when the call settles.</p>
              {data.availableMinor < data.maxCallCostMinor &&
                <p className="text-sm font-medium text-[#854b14]">You need {format(data.maxCallCostMinor - data.availableMinor)} more to start a call.</p>}
            </>
          : <p className={muted}>New outbound calls and credits are paused.</p>}
      </div>
    </section>
    <CreditPlans tenant/>
    <section className={panel + " space-y-4 px-5 pb-5"}>
      <WalletHistory currency={data.currency} page={page} setPage={setPage}/>

    </section>
  </div>;
}

export function AdminTenantWallet({ tenant }: {tenant: AdminTenant}) {
  const { tenantId } = tenant;
  const [page, setPage] = useState(0);
  const [message, setMessage] = useState("");
  const balance = useAdminWalletBalanceQuery(tenantId, { refetchOnMountOrArgChange: true, pollingInterval: 15000 });
  const [decide, review] = useUpdateAdminTenantReviewStatusMutation();
  const data = balance.currentData;
  const name = tenantDisplayName(tenant);
  if (balance.isError) return <div role="alert" className="space-y-3">
    <p>Unable to load this wallet. Check your access and try again.</p>
    <VPButton variant="secondary" onClick={() => { void balance.refetch(); }}>Retry</VPButton>
  </div>;
  if (!data) return <p className={muted}>Loading wallet…</p>;
  const currency = data.currency;
  const format = (value: number) => currency ? formatWalletAmount(value, currency) : "—";
  return <section aria-label={`Wallet for ${name}`} className="min-w-0 space-y-5">
    <div className="break-words">
      <h3 className="text-lg font-semibold">{name}</h3>
      <p className={muted + " break-all"}>{primaryTenantAdmin(tenant)?.email} · {formatTenantStatus(tenant.status)}</p>
      <p className={muted + " break-all"}>Tenant {tenantId}</p>
    </div>
    <div className="space-y-3 rounded-xl border border-[#d9e7e1] bg-[#f1f7f4] p-4 text-[#214c41]">
      <div>
        <p className="text-sm font-medium">Available balance {currency && `· ${currency}`}</p>
        <p className="break-all text-3xl font-semibold tabular-nums">{format(data.availableMinor)}</p>
      </div>
      <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <div><dt>Total balance</dt><dd className="break-all font-semibold">{format(data.balanceMinor)}</dd></div>
        <div><dt>On hold</dt><dd className="break-all font-semibold">{format(data.reservedMinor)}</dd></div>
      </dl>
      <p className="border-t border-[#d9e7e1] pt-3 text-sm">
        {data.enabled && data.ratePerMinuteMinor != null && data.maxCallCostMinor != null
          ? `${format(data.ratePerMinuteMinor)} per minute · ${data.maxCallSeconds}s maximum · ${format(data.maxCallCostMinor)} reserved per call`
          : "New outbound calls and credits are paused."}
      </p>
    </div>
    <div className="space-y-3">
      <h3 className="font-semibold">One-time $10 trial</h3>
      <p className={muted}>{data.planName} · {data.agentLimit} agent limit</p>
      {data.trialStatus === "PENDING" && data.reviewStatus === "PENDING" && tenant.status === "ACTIVE"
        && tenant.admins.some(a => a.enabled && a.emailVerified && a.phoneVerified) && currency === "USD" && data.enabled ? (
        <div className="flex flex-wrap gap-2">
          {(["APPROVED", "REJECTED"] as const).map(decision => (
            <VPButton key={decision} disabled={review.isLoading} variant={decision === "APPROVED" ? "primary" : "secondary"}
              onClick={async () => {
                if (!window.confirm((decision === "APPROVED" ? "Grant $10 to " : "Reject the trial for ") + name + "?")) return;
                setMessage("");
                try {
                  await decide({tenantId, body: { reviewStatus: decision }}).unwrap();
                  setPage(0);
                } catch (err) {
                  setMessage(errorText(err));
                  void balance.refetch();
                }
              }}>{decision === "APPROVED" ? "Approve $10" : "Reject organisation"}</VPButton>
          ))}
        </div>
      ) : <p className={muted}>{data.trialStatus === "APPROVED" ? "Granted" : data.trialStatus === "REJECTED" ? "Rejected" : data.reviewStatus === "REJECTED" ? "Organisation rejected" : "Awaiting email and phone verification"}</p>}
      {message && <p role="alert">{message}</p>}
      <Link className="font-medium underline" to={"/call-logs?tenantId=" + tenantId}>View call logs and transcripts</Link>
    </div>
    {currency && <WalletHistory tenantId={tenantId} currency={currency} page={page} setPage={setPage}/>}

  </section>;
}

function WalletHistory({ tenantId, currency, page, setPage }: {
  tenantId?: string; currency: string; page: number; setPage: (value: number) => void;
}) {
  const options = { pollingInterval: 15000, refetchOnMountOrArgChange: true };
  const own = useWalletTransactionsQuery(page, { ...options, skip: !!tenantId });
  const admin = useAdminWalletTransactionsQuery({ tenantId: tenantId ?? "", page }, { ...options, skip: !tenantId });
  const history = tenantId ? admin : own;
  return <>
    <h3 className="pt-5 font-semibold">Transactions</h3>
    {history.isError && <p role="alert">Unable to load transactions.</p>}
    {history.isFetching && !history.currentData && <p>Loading transactions…</p>}
    {history.currentData?.content.length === 0 && <p className={muted}>No transactions yet.</p>}
    <ul className="divide-y">
      {history.currentData?.content.map(entry => <li key={entry.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
        <div>
          {({CREDIT: "Credit", HOLD: "Reserved", RELEASE: "Released", CHARGE: "Call charge"})[entry.kind]}
          <p className={muted}>{new Date(entry.createdAt).toLocaleString()}</p>
          {entry.callId && <Link className="block break-all underline" to={tenantId ? "/call-logs?tenantId=" + tenantId : "/call-logs"}>Call {entry.callId}</Link>}
          {entry.source && <p className={muted + " break-words"}>{entry.source.replaceAll("_", " ")}</p>}
          {entry.planName && <p className={muted + " break-words"}>{entry.planName}</p>}
          {entry.purchaseId && validPurchaseId(entry.purchaseId) && (tenantId
            ? <p className={muted + " break-all"}>Purchase {entry.purchaseId}</p>
            : <Link className="inline-flex min-h-11 items-center text-[#214c41] underline" to={`/plan/return/${entry.purchaseId}`}>View purchase</Link>)}
          {entry.reference && entry.source !== "TRIAL" && <p className={muted + " break-all"}>Payment {entry.reference}</p>}
          {entry.creditedBy && <p className={muted + " break-all"}>Credited by {entry.creditedBy}</p>}
        </div>
        <strong>{formatWalletAmount(entry.amountMinor, currency)}</strong>
      </li>)}
    </ul>
    {(page > 0 || history.currentData?.last === false) && <div className="flex gap-3">
      <VPButton variant="secondary" disabled={!page} onClick={() => setPage(page - 1)}>Previous</VPButton>
      <VPButton variant="secondary" disabled={history.currentData?.last !== false} onClick={() => setPage(page + 1)}>Next</VPButton>
    </div>}
  </>;
}
