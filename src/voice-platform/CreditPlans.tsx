import { useEffect, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../components/ui/dialog";
import { useAuth } from "../context/AuthContext";
import {
  useAdminPlansQuery, useCreatePlanMutation, useLazyAdminPlanQuery, usePublishedPlanQuery,
  usePublishedPlansQuery, useUpdatePlanMutation, type Plan, type PlanStatus, type PlanTerms,
} from "../store/planApi";
import { useWalletSettingsQuery, type Pricing } from "../store/walletApi";
import { decimalAmount, formatWalletAmount, minorUnits } from "../lib/walletMoney";
import { useWalletBalanceQuery } from "../store/walletApi";
import { VpDataError } from "./VpDataError";
import { field, kicker, muted, panel, VPBadge, VPButton } from "./ui";

const statuses = { DRAFT: "Draft", PUBLISHED: "Published", ARCHIVED: "Archived" };
const label = "block text-sm font-medium";
const input = field + " mt-1";
type Editor = { mode: "create" } | { mode: "edit" | "publish" | "archive"; plan: Plan };

function planError(error: unknown) {
  if (error instanceof Error) return error.message;
  const data = (error as { data?: { detail?: string; errors?: Record<string, string[]> } })?.data;
  const issue = Object.entries(data?.errors ?? {})[0];
  if (issue) return issue[0] + " " + issue[1][0];
  return data?.detail || "Unable to save this plan. Check the details and try again.";
}

function PlanAmounts({ plan }: { plan: Plan }) {
  const format = (value: number) => formatWalletAmount(value, plan.currency);
  return <div className="space-y-3 break-words">
    <p><strong className="text-3xl font-semibold tracking-tight">{plan.starter ? "Free" : format(plan.priceMinor)}</strong>
      <span className={muted}> {plan.currency}</span></p>
    <p className={muted}>{plan.description}</p>
    <dl className="space-y-2 border-t border-[#dfe6e9] pt-3 text-sm">
      {[
        ["Agents", plan.agentLimit.toLocaleString()],
        [plan.starter ? "Free allowance after approval" : "Wallet funding", format(plan.walletCreditMinor)],
        ["Rate per minute", format(plan.ratePerMinuteMinor)],
        ["Call limit", plan.maxCallSeconds.toLocaleString() + " seconds"],
      ].map(([term, value]) => <div key={term} className="flex flex-wrap justify-between gap-x-3">
        <dt className={muted}>{term}</dt><dd className="font-semibold tabular-nums">{value}</dd>
      </div>)}
    </dl>
  </div>;
}

function PlanEditor({ editor, defaults, close, saved }: {
  editor: Editor; defaults?: Pricing; close: () => void; saved: (plan: Plan) => void;
}) {
  const [plan, setPlan] = useState(editor.mode === "create" ? undefined : editor.plan);
  const [error, setError] = useState("");
  const [stale, setStale] = useState(false);
  const [create, creating] = useCreatePlanMutation();
  const [update, updating] = useUpdatePlanMutation();
  const [reload, loading] = useLazyAdminPlanQuery();
  const busy = creating.isLoading || updating.isLoading || loading.isFetching;
  const currency = plan?.currency ?? defaults?.currency;
  const action = { create: "Save draft", edit: "Save changes", publish: "Publish plan", archive: "Archive plan" }[editor.mode];
  const changingStatus = editor.mode === "publish" || editor.mode === "archive";

  async function loadLatest() {
    if (!plan) return;
    try {
      setPlan(await reload(plan.id).unwrap());
      setError("");
      setStale(false);
    } catch (err) {
      setError(planError(err));
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || stale || !currency) return;
    setError("");
    try {
      if (changingStatus && plan) {
        const status = editor.mode === "archive" ? "ARCHIVED" : "PUBLISHED";
        saved(await update({ id: plan.id, body: { version: plan.version, status } }).unwrap());
        return;
      }
      const fields = new FormData(event.currentTarget);
      const value = (name: string) => String(fields.get(name) ?? "").trim();
      if (plan?.starter) {
        saved(await update({id: plan.id, body: {version: plan.version, name: value("name"), description: value("description"), featured: fields.has("featured")}}).unwrap());
        return;
      }
      const terms: PlanTerms = {
        name: value("name"), description: value("description"), currency, agentLimit: Number(value("agentLimit")),
        priceMinor: minorUnits(value("price"), currency, Number.MAX_SAFE_INTEGER),

        ratePerMinuteMinor: minorUnits(value("rate"), currency),
        maxCallSeconds: Number(value("seconds")), featured: fields.has("featured"),
      };
      if (!terms.name || !terms.description) throw new Error("Enter a plan name and description.");
      saved(plan ? await update({ id: plan.id, body: { ...terms, version: plan.version } }).unwrap()
        : await create(terms).unwrap());
    } catch (err) {
      setError(planError(err));
      setStale((err as {data?: {code?: string}})?.data?.code === "PLAN_CHANGED");
    }
  }

  if (!currency) return null;
  const amount = (value: number | null | undefined) => decimalAmount(value ?? null, currency);
  return <Dialog open onOpenChange={open => { if (!open && !busy) close(); }}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto bg-white p-5 sm:max-w-lg">
      <DialogTitle className="break-words pr-7 text-xl font-semibold">
        {editor.mode === "create" ? "Create plan" : editor.mode === "edit" ? "Edit plan" : action}
      </DialogTitle>
      <DialogDescription className={muted}>
        {changingStatus ? editor.mode === "archive" ? "Remove this plan from the tenant catalog. Its history will be retained."
          : "Make these terms visible to active tenants with a matching wallet currency."
          : "The subscription amount funds the wallet. Set the agent limit, rate and maximum call duration."}
      </DialogDescription>
      <form onSubmit={submit} className="space-y-4">
        {changingStatus && plan ? <><h3 className="break-words font-semibold">{plan.name}</h3><PlanAmounts plan={plan}/></>
        : <fieldset key={plan?.version ?? "new"} disabled={busy || stale} className="space-y-3">
          <label className={label}>Plan name
            <input name="name" className={input} required maxLength={60} defaultValue={plan?.name}/>
          </label>
          <label className={label}>Description
            <textarea name="description" className={input} required maxLength={240} rows={2} defaultValue={plan?.description}/>
          </label>
          {plan?.starter ? <PlanAmounts plan={plan}/> : <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>Price ({currency})
              <input name="price" className={input} inputMode="decimal" required defaultValue={amount(plan?.priceMinor)}/>
            </label>
            <label className={label}>Agent limit
              <input name="agentLimit" className={input} type="number" required min={1} step={1} max={10000} defaultValue={plan?.agentLimit ?? 1}/>
            </label>
            <label className={label}>Rate per minute ({currency})
              <input name="rate" className={input} inputMode="decimal" required defaultValue={amount(plan?.ratePerMinuteMinor ?? defaults?.ratePerMinuteMinor)}/>
            </label>
            <label className={label}>Call limit in seconds
              <input name="seconds" className={input} type="number" min={1} max={14400} step={1} required defaultValue={plan?.maxCallSeconds ?? defaults?.maxCallSeconds}/>
            </label>
          </div>}
          <div>
            <label className="flex min-h-11 items-center gap-2 self-end font-medium">
              <input type="checkbox" name="featured" className="size-4 accent-[#2e6b56]" defaultChecked={plan?.featured}/> Most popular
            </label>
          </div>
          {plan?.status === "PUBLISHED" && <p className={muted}>Changes will appear in the published catalog immediately.</p>}
        </fieldset>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <VPButton type="button" variant="secondary" disabled={busy} onClick={close}>Cancel</VPButton>
          {stale ? <VPButton type="button" disabled={busy} onClick={loadLatest}>Reload latest</VPButton>
            : <VPButton type="submit" disabled={busy} variant={editor.mode === "archive" ? "danger" : "primary"}>
              {busy ? "Saving…" : action}
            </VPButton>}
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}

function PlanDetails({ id, close }: { id: string; close: () => void }) {
  const detail = usePublishedPlanQuery(id, { refetchOnMountOrArgChange: true });

  return <Dialog open onOpenChange={open => { if (!open) close(); }}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto bg-white p-5">
      <DialogTitle className="break-words pr-6 text-xl font-semibold">{detail.currentData?.name ?? "Plan details"}</DialogTitle>
      <DialogDescription className={muted}>Review your plan’s price, agent limit and call terms.</DialogDescription>
      {detail.isError ? <p role="alert">Plan unavailable. Check the latest catalog.</p>
        : detail.isFetching || !detail.currentData ? <p>Loading plan…</p> : <>
          <PlanAmounts plan={detail.currentData}/>
          {!detail.currentData.starter && <VPButton disabled>Purchase unavailable</VPButton>}
        </>}
      <VPButton variant="secondary" onClick={close}>Back to plans</VPButton>
    </DialogContent>
  </Dialog>;
}

export function CreditPlans({ tenant = false }: {tenant?: boolean}) {
  const { user } = useAuth();
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState<PlanStatus | "">("");
  const [editor, setEditor] = useState<Editor>();
  const [detail, setDetail] = useState<string>();
  const [message, setMessage] = useState("");
  const active = user?.role === "tenant_admin" && ["ACTIVE", "PENDING_VERIFICATION"].includes(user.tenantStatus ?? "");
  const wallet = useWalletBalanceQuery(undefined, {skip: !tenant || !active});
  const admin = !tenant && user?.role === "super_admin";
  const defaults = useWalletSettingsQuery(undefined, { skip: !admin, refetchOnMountOrArgChange: true });
  const adminList = useAdminPlansQuery({page, status: status || undefined}, {skip: !admin, refetchOnMountOrArgChange: true});
  const published = usePublishedPlansQuery(page, {skip: !tenant || !active, pollingInterval: 30000, refetchOnMountOrArgChange: true});
  const query = tenant ? published : adminList;
  const data = query.currentData;
  useEffect(() => {
    if (data && page > 0 && !data.content.length) setPage(Math.max(0, data.totalPages - 1));
  }, [data, page]);
  if (tenant ? !active : !admin) return null;

  function saved(plan: Plan) {
    setEditor(undefined);
    setMessage(`${plan.name} saved. Status is ${statuses[plan.status].toLowerCase()}.`);
    if (status && status !== plan.status) { setStatus(plan.status); setPage(0); }
  }

  return <section aria-label="Plans" className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div>
        {!tenant && <p className={kicker}>Platform management</p>}
        {tenant ? <h2 className="text-xl font-semibold">Available plans</h2>
          : <h1 className="mt-2 text-3xl font-semibold tracking-tight">Plans</h1>}
        <p className={muted + " mt-1"}>{tenant ? "Choose a plan to review its terms. Purchasing is coming soon."
          : "Set package prices and calling rates. Only published plans appear in tenant wallets."}</p>
      </div>
      {admin && <div className="flex flex-wrap gap-2">
        <select aria-label="Plan status" className={field + " w-auto"} value={status}
          onChange={e => { setStatus(e.target.value as PlanStatus | ""); setPage(0); setMessage(""); }}>
          <option value="">All statuses</option>
          {Object.entries(statuses).map(([value, title]) => <option key={value} value={value}>{title}</option>)}
        </select>
        <VPButton disabled={!defaults.data?.currency || defaults.isError} onClick={() => setEditor({mode: "create"})}>
          <Plus size={16}/> Create plan
        </VPButton>
      </div>}
    </header>
    {admin && defaults.isError && <VpDataError message="Unable to load wallet currency." onRetry={() => void defaults.refetch()}/>}
    {admin && defaults.data && !defaults.data.currency && <p>Platform currency is unavailable. Contact support.</p>}
    {message && <p role="status" className="break-words text-sm text-[#214c41]">{message}</p>}
    {query.isError ? <VpDataError message="Unable to load plans." onRetry={() => void query.refetch()}/>
      : !data ? <p className={muted}>Loading plans…</p>
      : !data.content.length ? <div className={panel + " p-6 text-center"}>
        <p className="font-semibold">{tenant ? "No plans available" : status ? "No matching plans" : "No plans yet"}</p>
        <p className={muted}>{tenant ? "Published plans for your wallet currency will appear here."
          : status ? "Choose a different status." : "Create a draft to set your first package price."}</p>
      </div>
      : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.content.map(plan => <article key={plan.id} className={panel + " flex min-w-0 flex-col gap-4 p-5" + (plan.featured ? " ring-1 ring-[#74a795]" : "")}>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="mr-auto min-w-0 break-words text-xl font-semibold">{plan.name}</h3>
            {plan.featured && <span className="rounded-full bg-[#e5f3ed] px-2.5 py-1 text-xs font-semibold text-[#275e4d]">Most popular</span>}
            {tenant && wallet.currentData?.planName === plan.name ? <VPBadge value="Current plan"/> : plan.starter && <VPBadge value="Default plan"/>}
            {admin && <VPBadge value={statuses[plan.status]}/>}
          </div>
          <PlanAmounts plan={plan}/>
          <div className="mt-auto flex flex-wrap gap-2 border-t border-[#dfe6e9] pt-4">
            {tenant ? <VPButton variant={plan.featured ? "primary" : "secondary"} className="w-full" onClick={() => setDetail(plan.id)}>
              {plan.starter ? "View details" : "Upgrade your plan"}
            </VPButton> : <>
              <VPButton variant="secondary" onClick={() => setEditor({mode: "edit", plan})}>Edit</VPButton>
              {plan.status !== "PUBLISHED" && <VPButton onClick={() => setEditor({mode: "publish", plan})}>Publish</VPButton>}
              {!plan.starter && plan.status !== "ARCHIVED" && <VPButton variant="ghost" onClick={() => setEditor({mode: "archive", plan})}>Archive</VPButton>}
            </>}
          </div>
        </article>)}
      </div>}
    {data && data.totalPages > 1 && <div className="flex flex-wrap items-center justify-end gap-3">
      <VPButton variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</VPButton>
      <span className={muted}>Page {page + 1} of {data.totalPages}</span>
      <VPButton variant="secondary" disabled={data.last} onClick={() => setPage(page + 1)}>Next</VPButton>
    </div>}
    {editor && <PlanEditor editor={editor} defaults={defaults.data} close={() => setEditor(undefined)} saved={saved}/>}
    {detail && <PlanDetails id={detail} close={() => setDetail(undefined)}/>}
  </section>;
}
