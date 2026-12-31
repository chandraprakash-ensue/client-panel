import { Phone, PhoneCall } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { parseBatchCsv } from "../lib/batchCsv";
import { useBulkEnabledQuery, useCreateBatchMutation } from "../store/batchApi";
import { minorUnits, decimalAmount } from "../lib/walletMoney";
import { useAuth } from "../context/AuthContext";
import { authServiceConfigured } from "../lib/authApiConfig";
import {
  buildSingleCallFingerprint,
  createCallIdempotencyKey,
} from "../lib/callIdempotency";
import { getCallApiErrorMessage } from "../lib/callHistoryErrors";
import { e164Error, parseBulkCsv, type BulkDialRow } from "../lib/validation";
import { callingAllowed, getWorkspaceAccess } from "../lib/workspaceAccess";
import { useListMyAgentsQuery } from "../store/agentsApi";
import { useWalletBalanceQuery } from "../store/walletApi";
import { formatWalletAmount } from "../lib/walletMoney";
import { useInitiateCallMutation } from "../store/callsApi";
import { VpSelect } from "./VpSelect";
import { field, muted, panel } from "./ui";
import { postDialout, voiceApiConfigured, voiceDataConfigured } from "./voiceBindings";

const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-medium motion-safe:transition-colors disabled:cursor-not-allowed disabled:bg-[#eef2f5] disabled:text-[#596875]";
const primary = `${btn} bg-[#1f2933] text-white hover:bg-[#324452]`;
const kicker = "text-xs font-semibold uppercase tracking-[.15em] text-[#47685f]";

function FieldLabel({ text, children }: { text: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium">
      {text}
      {children}
    </label>
  );
}

function FieldAlert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-lg border border-[#f0c9cc] bg-[#fdf0f2] px-3 py-2.5 text-sm text-[#8d2935]">
      {children}
    </p>
  );
}

type Props = {
  notify: (text: string) => void;
  onSuccess: () => void | Promise<void>;
};

export function InitiateCallCard({ notify, onSuccess }: Props) {
  const { user } = useAuth();
  const canCall = callingAllowed(user);
  const workspaceAccess = getWorkspaceAccess(user);
  const liveAuth = authServiceConfigured();
  const legacyVoice = voiceApiConfigured();
  const apiReady = liveAuth || legacyVoice;

  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [phone, setPhone] = useState("");
  const [customer, setCustomer] = useState("");
  const [company, setCompany] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [budget, setBudget] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const navigate = useNavigate();
  const {currentData: bulkEnabled} = useBulkEnabledQuery(undefined, {skip: !liveAuth || user?.tenantStatus !== "ACTIVE"});
  const [createBatch] = useCreateBatchMutation();
  const batchKey = useRef({payload: "", key: ""});
  const [agentId, setAgentId] = useState("");

  const { data: agentsPage, isLoading: agentsLoading } = useListMyAgentsQuery(
    { page: 0, size: 100 },
    { skip: !liveAuth, refetchOnMountOrArgChange: true },
  );
  const publishedAgents = useMemo(
    () => (agentsPage?.content ?? []).filter((a) => a.status === "PUBLISHED" && a.outboundReady),
    [agentsPage?.content],
  );
  const agentOptions = useMemo(
    () =>
      publishedAgents.map((a) => ({
        value: a.agentId,
        label: a.title?.trim() || "Voice agent",
      })),
    [publishedAgents],
  );

  useEffect(() => {
    if (!liveAuth || publishedAgents.some(a => a.agentId === agentId)) return;
    setAgentId(publishedAgents[0]?.agentId ?? "");
  }, [liveAuth, agentId, publishedAgents]);

  const [initiateCall] = useInitiateCallMutation();
  const wallet = useWalletBalanceQuery(undefined, {skip: !liveAuth || user?.role !== "tenant_admin", pollingInterval: 10000});
  const funds = wallet.currentData;
  const blocked = liveAuth && (wallet.isError || !funds?.enabled || funds.maxCallCostMinor == null ||
    funds.availableMinor < funds.maxCallCostMinor);

  const singleFingerprint = useMemo(
    () => buildSingleCallFingerprint(agentId, phone, customer, company),
    [agentId, phone, customer, company],
  );
  const singleIdemRef = useRef({
    fingerprint: "",
    key: createCallIdempotencyKey(),
  });

  function idempotencyKeyForSingle(): string {
    if (singleIdemRef.current.fingerprint !== singleFingerprint) {
      singleIdemRef.current = {
        fingerprint: singleFingerprint,
        key: createCallIdempotencyKey(),
      };
    }
    return singleIdemRef.current.key;
  }

  function resetSingleIdempotencyKey() {
    singleIdemRef.current = { fingerprint: "", key: createCallIdempotencyKey() };
  }

  const phoneError = phone.trim() ? e164Error(phone) : null;
  const bulkPreview = useMemo(() => parseBulkCsv(bulkText), [bulkText]);
  const batch = useMemo(() => parseBatchCsv(bulkText), [bulkText]);
  const maximum = (funds?.maxCallCostMinor ?? 0) * batch.targets.length;
  const cap = funds?.currency && Number.isSafeInteger(maximum) ? decimalAmount(maximum, funds.currency) : "";
  const serverBatch = liveAuth && mode === "bulk";

  const needsPublishedAgent = liveAuth && !agentsLoading && publishedAgents.length === 0;
  const submitDisabled =
    !canCall ||
    !apiReady ||
    blocked ||
    busy ||
    needsPublishedAgent ||
    (liveAuth && !agentId) ||
    (serverBatch && (!bulkEnabled || !confirmed || !batch.targets.length || !!batch.errors.length)) ||
    (mode === "single" && Boolean(phoneError));

  async function dialRow(row: BulkDialRow, options?: { stableSingleIdempotency?: boolean }) {
    const err = e164Error(row.to_number);
    if (err) throw new Error(err);

    if (liveAuth) {
      if (!agentId) throw new Error("Select a published voice agent.");
      const result = await initiateCall({
        idempotencyKey: options?.stableSingleIdempotency
          ? idempotencyKeyForSingle()
          : createCallIdempotencyKey(),
        body: {
          agentId,
          toNumber: row.to_number.trim(),
          customerName: row.customer_name?.trim() || undefined,
          companyName: row.company_name?.trim() || undefined,
        },
      }).unwrap();
      return result.callSid?.trim() || result.callId;
    }

    const result = await postDialout(row);
    return result.call_sid;
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!canCall) {
      setError(workspaceAccess.message);
      return;
    }
    if (!apiReady) {
      setError(
        import.meta.env.DEV
          ? "Set VITE_AUTH_API_URL (auth API) or VITE_VOICE_API_URL (legacy dial-out)."
          : "Outbound calling isn’t configured for this environment.",
      );
      return;
    }
    if (liveAuth && !agentId) {
      setError("Select a published voice agent.");
      return;
    }
    if (submitting.current || blocked) return;
    submitting.current = true;
    setBusy(true);
    try {
      if (mode === "single") {
        const err = e164Error(phone);
        if (err) throw new Error(err);
        const label = await dialRow(
          {
            to_number: phone.trim(),
            customer_name: customer.trim(),
            company_name: company.trim(),
          },
          { stableSingleIdempotency: true },
        );
        notify(`Call initiated · ${label}`);
        resetSingleIdempotencyKey();
        setPhone("");
        setCustomer("");
        setCompany("");
      } else {
        if (liveAuth) {
          if (!bulkEnabled || !confirmed || batch.errors.length || !batch.targets.length ||
              !funds?.currency || !funds.ratePerMinuteMinor || !funds.maxCallSeconds || !funds.maxCallCostMinor) return;
          const maxSpendMinor = minorUnits(budget || cap, funds.currency, Number.MAX_SAFE_INTEGER);
          if (maxSpendMinor < funds.maxCallCostMinor) throw new Error("Set a budget that covers at least one hold.");
          const body = {agentId, currency: funds.currency, maxSpendMinor, targets: batch.targets,
            expectedRatePerMinuteMinor: funds.ratePerMinuteMinor, expectedMaxCallSeconds: funds.maxCallSeconds};
          const payload = JSON.stringify(body);
          if (batchKey.current.payload !== payload) batchKey.current = {payload, key: createCallIdempotencyKey()};
          const result = await createBatch({body, key: batchKey.current.key}).unwrap();
          setBulkText("");
          setConfirmed(false);
          navigate("/call-batches/" + result.batchId);
          return;
        }
        if (bulkPreview.errors.length) throw new Error(bulkPreview.errors[0]);
        if (!bulkPreview.rows.length) throw new Error("Add at least one valid phone number.");
        let lastLabel = "";
        for (const row of bulkPreview.rows) {
          lastLabel = await dialRow(row);
        }
        notify(
          bulkPreview.rows.length === 1
            ? `Call initiated · ${lastLabel}`
            : `${bulkPreview.rows.length} calls initiated.`,
        );
        setBulkText("");
      }
      await onSuccess();
    } catch (err) {
      setError(
        liveAuth && !(err instanceof Error)
          ? getCallApiErrorMessage(err)
          : err instanceof Error
            ? err.message
            : "Dial-out failed.",
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <section id="vp-initiate-call" className={`${panel} flex h-full min-h-0 flex-col scroll-mt-24`}>
      <div className="flex flex-col gap-3 border-b border-[#e7edf0] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#eaf4ef] text-[#29604f]">
            <PhoneCall size={19} />
          </span>
          <div>
            <p className={kicker}>Outbound</p>
            <h2 className="text-base font-semibold tracking-tight sm:text-lg">Initiate call</h2>
            <p className={`${muted} mt-0.5`}>
              {liveAuth
                ? "Queue outbound calls for a published agent"
                : "Place outbound calls through your voice server"}
            </p>
          </div>
        </div>
      </div>
      <form onSubmit={submit} className="space-y-3 px-3 py-4 sm:px-4" aria-busy={busy}>
        {liveAuth ? (
          <FieldLabel text="Voice agent">
            <VpSelect
              aria-label="Voice agent"
              value={agentId || "none"}
              onValueChange={(v) => {
                if (v !== "none") setAgentId(v);
                setConfirmed(false);
              }}
              options={
                agentOptions.length
                  ? agentOptions
                  : [{ value: "none", label: agentsLoading ? "Loading agents…" : "No published agents" }]
              }
            />
          </FieldLabel>
        ) : null}
        <div className="flex w-full rounded-lg bg-[#edf2f3] p-1" role="group" aria-label="Call mode">
          {(liveAuth && !bulkEnabled ? ["single"] as const : ["single", "bulk"] as const).map((item) => (
            <button
              type="button"
              key={item}
              aria-pressed={item === mode}
              onClick={() => {
                setMode(item);
                setConfirmed(false);
                setError("");
              }}
              className={`${btn} flex-1 px-2 sm:flex-none sm:px-3.5 ${item === mode ? "bg-white shadow-sm" : "text-[#526371]"}`}
            >
              {item === "single" ? "Single call" : "Bulk CSV"}
            </button>
          ))}
        </div>
        {mode === "single" ? (
          <>
            <FieldLabel text="Phone number">
              <input
                className={field}
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+14155550128"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </FieldLabel>
            {phoneError ? <FieldAlert>{phoneError}</FieldAlert> : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <FieldLabel text="Customer name">
                <input
                  className={field}
                  name="customer"
                  placeholder="Optional"
                  value={customer}
                  onChange={(e) => setCustomer(e.target.value)}
                />
              </FieldLabel>
              <FieldLabel text="Company">
                <input
                  className={field}
                  name="company"
                  placeholder="Optional"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              </FieldLabel>
            </div>
          </>
        ) : (
          <FieldLabel text="Paste CSV (phone, customer, company)">
            <textarea
              className={`${field} min-h-28 font-mono text-xs`}
              value={bulkText}
              onChange={(e) => { setBulkText(e.target.value); setConfirmed(false); }}
              placeholder={"+14155550128, Jane, Northwind\n+14155550200, John, Relay"}
            />
          </FieldLabel>
        )}
        {serverBatch && <>
          <FieldLabel text="Upload CSV">
            <input type="file" accept=".csv,text/csv" disabled={busy} onChange={async event => {
              const file = event.target.files?.[0];
              if (!file) return;
              if (file.size > 128000) { setError("Use a CSV under 128 KB."); return; }
              setBulkText(await file.text());
              setConfirmed(false);
              setError("");
            }}/>
          </FieldLabel>
          {batch.errors.slice(0, 5).map(message => <FieldAlert key={message}>{message}</FieldAlert>)}
          {funds?.currency && batch.targets.length > 0 && <>
            <p className={muted}>{batch.targets.length} destinations · Maximum {formatWalletAmount(maximum, funds.currency)}</p>
            <FieldLabel text={"Spending limit (" + funds.currency + ")"}>
              <input className={field} inputMode="decimal" value={budget} placeholder={cap}
                onChange={event => { setBudget(event.target.value); setConfirmed(false); }}/>
            </FieldLabel>
            <label className="flex gap-2 text-sm">
              <input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)}/>
              I have permission to call these numbers and approve this spending limit.
            </label>
          </>}
        </>}
        {error ? <FieldAlert>{error}</FieldAlert> : null}
        {!canCall ? (
          <div
            className="rounded-lg border border-[#e8dcc0] bg-[#fff9ed] px-3 py-2.5 text-sm text-[#6b5420]"
            role="status"
          >
            <p className="font-semibold text-[#5c4818]">{workspaceAccess.title}</p>
            <p className="mt-1">{workspaceAccess.message}</p>
            {workspaceAccess.ctaTo ? (
              <Link
                to={workspaceAccess.ctaTo}
                className="mt-2 inline-flex font-semibold text-[#245949] underline-offset-2 hover:underline"
              >
                {workspaceAccess.ctaLabel}
              </Link>
            ) : null}
          </div>
        ) : null}
        {!apiReady ? (
          <FieldAlert>
            {import.meta.env.DEV
              ? "Set VITE_AUTH_API_URL for auth API dial-out or VITE_VOICE_API_URL for legacy dial-out."
              : "Outbound calling isn’t configured for this environment. Contact your administrator."}
          </FieldAlert>
        ) : null}
        {liveAuth && <div className="rounded-lg bg-[#f1f7f4] p-3 text-sm">
          {wallet.isError ? "Wallet unavailable" : !funds ? "Checking balance…" : !funds.enabled ? "Billing is paused."
            : funds.currency && funds.maxCallCostMinor != null && <>
              <p>Available {formatWalletAmount(funds.availableMinor, funds.currency)} · Hold {formatWalletAmount(funds.maxCallCostMinor, funds.currency)}</p>
              {funds.ratePerMinuteMinor != null && <p>{formatWalletAmount(funds.ratePerMinuteMinor, funds.currency)} per minute · {funds.maxCallSeconds}s maximum</p>}
              {blocked && <Link to="/plan" className="underline">Insufficient funds. See wallet</Link>}
            </>}
        </div>}
        {needsPublishedAgent ? (
          <FieldAlert>
            Publish an agent with a valid ElevenLabs voice and outbound route under{" "}
            <Link to="/agents" className="font-semibold underline-offset-2 hover:underline">
              Agents
            </Link>{" "}
            before placing calls.
          </FieldAlert>
        ) : null}
        {!liveAuth && !voiceDataConfigured() ? (
          <p className={muted}>Call logs need VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.</p>
        ) : null}
        <button
          disabled={submitDisabled}
          aria-disabled={submitDisabled}
          title={!canCall ? workspaceAccess.title : undefined}
          className={`${primary} w-full`}
          type="submit"
        >
          <Phone size={16} />
          {busy
            ? mode === "single"
              ? "Starting call…"
              : "Dialing numbers…"
            : mode === "single"
              ? "Start call"
              : liveAuth ? "Queue batch" : "Dial all numbers"}
        </button>
      </form>
    </section>
  );
}