import { useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { tenantDisplayName } from "../lib/adminTenantDisplay";
import { useListAdminTenantsQuery } from "../store/adminApi";
import {
  useWalletSettingsQuery, useSaveWalletSettingsMutation, useTenantPricingQuery,
  useSaveTenantPricingMutation, useResetTenantPricingMutation, useWalletBalanceQuery, type Pricing,
  useCreditWalletMutation, useWalletTransactionsQuery,
} from "../store/walletApi";
import { field, kicker, muted, panel, VPButton } from "./ui";

function money(currency: string) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency });
}

function scale(currency: string) {
  return 10 ** (money(currency).resolvedOptions().maximumFractionDigits ?? 2);
}

export function formatWalletAmount(amount: number, currency: string) {
  return money(currency).format(amount / scale(currency));
}

function minorUnits(value: string, currency: string, limit = 1_000_000_000) {
  const decimals = money(currency).resolvedOptions().maximumFractionDigits ?? 2;
  const [whole, fraction = ""] = value.split(".");
  if (!/^\d+(\.\d+)?$/.test(value) || fraction.length > decimals) {
    throw new Error("Use up to " + decimals + " decimal places for " + currency + ".");
  }
  const amount = Number(whole + fraction.padEnd(decimals, "0"));
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > limit) {
    throw new Error("Enter a positive amount within the supported range.");
  }
  return amount;
}

function errorText(error: unknown) {
  if (error instanceof Error) return error.message;
  const detail = (error as { data?: { detail?: string } })?.data?.detail;
  return detail || "Unable to update the wallet. Check the details and try again.";
}

function PricingForm({ pricing, tenantId, onSaved }: {
  pricing: Pricing; tenantId?: string; onSaved: (message: string) => void;
}) {
  const [currency, setCurrency] = useState(pricing.currency ?? "");
  const [enabled, setEnabled] = useState(pricing.enabled);
  const [rate, setRate] = useState(pricing.ratePerMinuteMinor && currency
    ? String(pricing.ratePerMinuteMinor / scale(currency)) : "");
  const [seconds, setSeconds] = useState(pricing.maxCallSeconds);
  const [error, setError] = useState("");
  const [saveDefaults, defaults] = useSaveWalletSettingsMutation();
  const [saveTenant, override] = useSaveTenantPricingMutation();
  const [resetTenant, reset] = useResetTenantPricingMutation();
  const busy = defaults.isLoading || override.isLoading || reset.isLoading;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const body = { ratePerMinuteMinor: minorUnits(rate.trim(), currency), maxCallSeconds: seconds };
      if (tenantId) await saveTenant({ tenantId, body }).unwrap();
      else await saveDefaults({ ...body, currency, enabled }).unwrap();
      onSaved(tenantId ? "Tenant pricing saved." : "Platform defaults saved.");
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function restore() {
    if (!tenantId) return;
    setError("");
    try {
      await resetTenant(tenantId).unwrap();
      onSaved("Platform defaults restored for this tenant.");
    } catch (err) {
      setError(errorText(err));
    }
  }

  return <form onSubmit={submit} className="space-y-4">
    <fieldset disabled={busy} className="space-y-4">
      {!tenantId ? <>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)}/>
          Enable outbound wallet billing
        </label>
        <p className={muted}>{enabled
          ? "New calls require enough credit for the maximum duration."
          : "New calls run without wallet charges or a wallet time limit."}</p>
        <label className="block text-sm font-medium">Currency code
          <input required className={field + " mt-1"} maxLength={3} pattern="[A-Z]{3}" placeholder="INR"
            value={currency} disabled={pricing.currencyLocked} onChange={e => setCurrency(e.target.value.toUpperCase())}/>
        </label>
        {pricing.currencyLocked && <p className={muted}>Existing wallets lock the currency.</p>}
      </> : <p className={muted}>{pricing.overridden ? "Custom tenant pricing" : "Using platform defaults"} · {currency}</p>}
      <label className="block text-sm font-medium">Rate per minute {currency && "(" + currency + ")"}
        <input className={field + " mt-1"} inputMode="decimal" placeholder="2.50" required
          value={rate} onChange={e => setRate(e.target.value)}/>
      </label>
      <label className="block text-sm font-medium">Maximum call duration in seconds
        <input type="number" className={field + " mt-1"} min={1} max={14400} step={1} required
          value={seconds || ""} onChange={e => setSeconds(Number(e.target.value))}/>
      </label>
      <div className="flex flex-wrap gap-3">
        <VPButton type="submit">{busy ? "Saving…" : tenantId ? "Save tenant pricing" : "Save defaults"}</VPButton>
        {tenantId && pricing.overridden &&
          <VPButton type="button" variant="secondary" onClick={() => void restore()}>Use platform defaults</VPButton>}
      </div>
    </fieldset>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
  </form>;
}

function CreditForm({ tenantId, currency, name }: { tenantId: string; currency: string; name: string }) {
  const [credit, result] = useCreditWalletMutation();
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const amountMinor = minorUnits(amount.trim(), currency, Number.MAX_SAFE_INTEGER);
      if (!window.confirm(`Credit ${formatWalletAmount(amountMinor, currency)} to ${name} for payment ${reference}?`)) return;
      await credit({tenantId, amountMinor, reference}).unwrap();
      setAmount("");
      setReference("");
    } catch (err) {
      setError(errorText(err));
    }
  }

  return <form onSubmit={submit} className="space-y-3 border-t pt-4">
    <h3 className="font-semibold">Add credit to {name}</h3>
    <p className={muted}>Record a payment already received. Use the same payment reference for retries.</p>
    <fieldset disabled={result.isLoading} className="space-y-3">
      <label className="block text-sm font-medium">Credit amount ({currency})
        <input required inputMode="decimal" className={field + " mt-1"} value={amount}
          onChange={e => setAmount(e.target.value)}/>
      </label>
      <label className="block text-sm font-medium">Payment reference
        <input required pattern="[a-zA-Z0-9._\-]+" maxLength={128} className={field + " mt-1"} value={reference}
          title="Letters, digits, periods, underscores and hyphens" onChange={e => setReference(e.target.value)}/>
      </label>
      <VPButton type="submit">{result.isLoading ? "Adding credit…" : "Add credit"}</VPButton>
    </fieldset>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {result.data && <p role="status">Credit confirmed. Available balance {formatWalletAmount(result.data.availableMinor, currency)}</p>}
  </form>;
}

export function WalletSettingsPage() {
  const [page, setPage] = useState(0);
  const [message, setMessage] = useState("");
  const [tenantId, selectTenant] = useState("");
  const defaults = useWalletSettingsQuery(undefined, { refetchOnMountOrArgChange: true });
  const accounts = useListAdminTenantsQuery({ page, size: 100 });
  const tenant = useTenantPricingQuery(tenantId, { skip: !tenantId, refetchOnMountOrArgChange: true });
  const settings = defaults.data;
  const selected = accounts.currentData?.content.find(item => item.tenantId === tenantId);

  return <>
    <header className="mb-6">
      <p className={kicker}>Platform management</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Wallet settings</h1>
      <p className={muted + " mt-2"}>Changes apply to new outbound calls. Active calls keep the rate and duration saved at reservation.</p>
    </header>
    {message && <p role="status" className="mb-4 text-sm text-[#214c41]">{message}</p>}
    {defaults.isError && <p role="alert">Unable to load wallet settings.</p>}
    {defaults.isLoading && <p>Loading settings…</p>}
    {settings && <div className="grid items-start gap-5 lg:grid-cols-2">
      <section className={panel + " space-y-4 p-5"}>
        <h2 className="text-lg font-semibold">Platform defaults</h2>
        <PricingForm key={settings.updatedAt} pricing={settings} onSaved={setMessage}/>
        <p className={muted}>Last saved {new Date(settings.updatedAt).toLocaleString()}</p>
      </section>
      <section className={panel + " space-y-4 p-5"}>
        <h2 className="text-lg font-semibold">Tenant pricing</h2>
        {!settings.ratePerMinuteMinor ? <p className={muted}>Save platform defaults first.</p> : <>
          <label className="block text-sm font-medium">Business account
            <select className={field + " mt-1"} value={tenantId} onChange={e => { setMessage(""); selectTenant(e.target.value); }}>
              <option value="">Select a tenant</option>
              {accounts.currentData?.content.map(item =>
                <option key={item.tenantId} value={item.tenantId}>{tenantDisplayName(item)}</option>)}
            </select>
          </label>
          {accounts.currentData && accounts.currentData.totalPages > 1 && <div className="flex gap-2">
            <VPButton type="button" variant="secondary" disabled={!page}
              onClick={() => { selectTenant(""); setPage(page - 1); }}>Previous</VPButton>
            <VPButton type="button" variant="secondary" disabled={accounts.currentData.last}
              onClick={() => { selectTenant(""); setPage(page + 1); }}>Next</VPButton>
          </div>}
          {(tenant.isError || accounts.isError) && <p role="alert">Unable to load tenant pricing.</p>}
          {tenant.isFetching && <p className={muted}>Loading tenant pricing…</p>}
          {tenant.currentData && !tenant.isFetching && <PricingForm key={tenantId + tenant.currentData.updatedAt + tenant.currentData.overridden}
            tenantId={tenantId} pricing={tenant.currentData} onSaved={setMessage}/>}
          {selected && tenant.currentData?.enabled && tenant.currentData.currency &&
            <CreditForm key={tenantId} tenantId={tenantId} currency={tenant.currentData.currency} name={tenantDisplayName(selected)}/>}
        </>}
      </section>
    </div>}
  </>;
}

export function TenantWallet() {
  const { user } = useAuth();
  const { data, isError } = useWalletBalanceQuery(undefined, {
    skip: user?.role !== "tenant_admin" || user.tenantStatus !== "ACTIVE",
    pollingInterval: 15000,
  });
  const [page, setPage] = useState(0);
  const history = useWalletTransactionsQuery(page, {
    skip: !data?.currency,
    pollingInterval: 15000,
    refetchOnMountOrArgChange: true,
  });
  if (user?.tenantStatus !== "ACTIVE") return <p className={muted}>Wallet access requires an active tenant account.</p>;
  if (isError) return <p role="alert">Wallet balance unavailable.</p>;
  if (!data) return <p className={muted}>Loading wallet…</p>;
  if (!data.currency) return <p className={muted}>Wallet pricing has yet to be configured.</p>;
  const format = (amount: number) => money(data.currency!).format(amount / scale(data.currency!));
  return <section className={panel + " mb-6 space-y-2 p-5"}>
    <h2 className="text-lg font-semibold">Wallet · {data.currency}</h2>
    <p>{format(data.availableMinor)} available · {format(data.reservedMinor)} on hold</p>
    {data.enabled && data.ratePerMinuteMinor != null && data.maxCallCostMinor != null
      ? <p className={muted}>{format(data.ratePerMinuteMinor)} per minute · {data.maxCallSeconds}s maximum · {format(data.maxCallCostMinor)} reserved per call</p>
      : <p className={muted}>Outbound billing is paused.</p>}
    <h3 className="pt-5 font-semibold">Transactions</h3>
    {history.isError && <p role="alert">Unable to load transactions.</p>}
    {history.isLoading && <p>Loading transactions…</p>}
    {history.currentData?.content.length === 0 && <p className={muted}>No transactions yet.</p>}
    <ul className="divide-y">
      {history.currentData?.content.map(entry => <li key={entry.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
        <div>
          {({CREDIT: "Credit", HOLD: "Reserved", RELEASE: "Released", CHARGE: "Call charge"})[entry.kind]}
          <p className={muted}>{new Date(entry.createdAt).toLocaleString()}</p>
          {entry.callId && <p className={muted + " break-all"}>Call {entry.callId}</p>}
        </div>
        <strong>{format(entry.amountMinor)}</strong>
      </li>)}
    </ul>
    <div className="flex gap-3">
      <VPButton variant="secondary" disabled={!page} onClick={() => setPage(page - 1)}>Previous</VPButton>
      <VPButton variant="secondary" disabled={history.currentData?.last !== false} onClick={() => setPage(page + 1)}>Next</VPButton>
    </div>
  </section>;
}
