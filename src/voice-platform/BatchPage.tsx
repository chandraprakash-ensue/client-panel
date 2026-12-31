import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useAuth } from "../context/AuthContext";
import { tenantDisplayName } from "../lib/adminTenantDisplay";
import { getCallApiErrorMessage } from "../lib/callHistoryErrors";
import { mapCallEntryToCall } from "../lib/callHistoryMappers";
import { formatWalletAmount } from "../lib/walletMoney";
import { date, time } from "../lib/voiceDemo";
import { useListAdminTenantsQuery } from "../store/adminApi";
import { useGetAdminTenantCallQuery } from "../store/adminCallsApi";
import { authApi } from "../store/authApi";
import { useGetCallQuery } from "../store/callsApi";
import { useBatchActionMutation, useBatchesQuery, useBatchQuery, useBatchRowsQuery,
  useLazyBatchTermsQuery, type Batch } from "../store/batchApi";
import { field, muted, panel, VPButton } from "./ui";
import { VpTranscriptPanel } from "./VpTranscriptPanel";

function Pager({page, last, change}: {page: number; last?: boolean; change: (page: number) => void}) {
  return <div className="flex gap-2">
    <VPButton variant="secondary" disabled={!page} onClick={() => change(page - 1)}>Previous</VPButton>
    <VPButton variant="secondary" disabled={last !== false} onClick={() => change(page + 1)}>Next</VPButton>
  </div>;
}

export function BatchPage() {
  const {user} = useAuth();
  const {batchId, tenantId} = useParams();
  const admin = user?.role === "super_admin";
  const tenants = useListAdminTenantsQuery({size: 100}, {skip: !admin});
  const [selected, setSelected] = useState(tenantId ?? "");
  const scope = admin ? selected : undefined;
  if (!admin && user?.tenantStatus !== "ACTIVE") return <Link to="/plan">Verify your organisation</Link>;
  return <div className="space-y-5">
    <h1 className="text-3xl font-semibold">Call batches</h1>
    {admin && <label>Business account
      <select className={field} value={selected} onChange={event => setSelected(event.target.value)}>
        <option value="">Select a business</option>
        {tenants.currentData?.content.map(t => <option key={t.tenantId} value={t.tenantId}>{tenantDisplayName(t)}</option>)}
      </select>
    </label>}
    {(!admin || scope) && <BatchList key={scope ?? "own"} tenantId={scope} initial={batchId}/>}
  </div>;
}

function BatchList({tenantId, initial}: {tenantId?: string; initial?: string}) {
  const [page, setPage] = useState(0);
  const [id, select] = useState(initial);
  const list = useBatchesQuery({tenantId, page}, {skip: !!id, refetchOnMountOrArgChange: true, pollingInterval: 5000});
  if (id) return <BatchDetail id={id} tenantId={tenantId} close={() => select(undefined)}/>;
  return <section className={panel + " space-y-4 p-5"}>
    {list.isError ? <p role="alert">{getCallApiErrorMessage(list.error)}</p>
      : !list.currentData ? <p>Loading batches…</p>
      : !list.currentData.content.length ? <p>No batches yet.</p>
      : list.currentData.content.map(b => <button key={b.batchId} onClick={() => select(b.batchId)}
        className="flex w-full flex-wrap items-center justify-between gap-3 border-b py-3 text-left">
        <span>{new Date(b.createdAt).toLocaleString()}</span>
        <span>{b.status} · {b.finished} of {b.total} finished</span>
        <strong>{formatWalletAmount(b.chargedMinor, b.currency)}</strong>
      </button>)}
    <Pager page={page} last={list.currentData?.last} change={setPage}/>
  </section>;
}

function BatchDetail({id, tenantId, close}: {id: string; tenantId?: string; close: () => void}) {
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string>();
  const [error, setError] = useState("");
  const dispatch = useDispatch();
  const [mutate, result] = useBatchActionMutation();
  const [getTerms] = useLazyBatchTermsQuery();
  const [interval, setIntervalMs] = useState(5000);
  const query = useBatchQuery({id, tenantId}, {pollingInterval: interval, refetchOnMountOrArgChange: true});
  const rows = useBatchRowsQuery({id, tenantId, page}, {pollingInterval: interval, refetchOnMountOrArgChange: true});
  const data = query.currentData;
  useEffect(() => {
    if (!data) return;
    const ended = data.status === "COMPLETED" || data.status === "CANCELED";
    setIntervalMs(ended ? 0 : 5000);
    dispatch(authApi.util.invalidateTags(tenantId ? [{type: "AdminWallet", id: tenantId}] : ["Wallet", "Call"]));
    void rows.refetch();
  }, [data?.finished, data?.admitted, data?.status, tenantId, dispatch]);

  async function act(action: "pause" | "resume" | "cancel", batch: Batch) {
    setError("");
    try {
      const terms = action === "resume" ? await getTerms(id).unwrap() : undefined;
      if (terms && !window.confirm("Resume with " + formatWalletAmount(terms.ratePerMinuteMinor, batch.currency)
        + " per minute and a " + terms.maxCallSeconds + " second limit using the current agent configuration?")) return;
      if (action === "cancel" && !window.confirm("Cancel waiting calls? An admitted call may still dial and settle.")) return;
      await mutate({id, action, version: batch.version, terms}).unwrap();
    } catch (err) {
      setError(getCallApiErrorMessage(err));
      void query.refetch();
    }
  }

  if (query.isError || !data) return <><VPButton onClick={close}>Back to batches</VPButton>
    <p>{query.isError ? getCallApiErrorMessage(query.error) : "Loading batch…"}</p></>;
  const amount = (value: number) => formatWalletAmount(value, data.currency);
  return <section className={panel + " space-y-4 p-5"}>
    <VPButton variant="secondary" onClick={close}>Back to batches</VPButton>
    <h2 className="text-xl font-semibold">{data.status} · {data.finished} of {data.total} finished</h2>
    <p className={muted}>{data.waiting} waiting · {data.admitted} active · {data.canceled} canceled</p>
    <p className="break-all text-sm">Batch {id}</p>
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {([["Budget",data.maxSpendMinor],["Charged",data.chargedMinor],["On hold",data.heldMinor],
        ["Remaining",data.remainingBudgetMinor]] as const).map(([label,value]) =>
        <div key={label}><p className={muted}>{label}</p><strong>{amount(value)}</strong></div>)}
    </div>
    {data.pauseReason && <p role="status">Paused · {data.pauseReason.replaceAll("_", " ").toLowerCase()}</p>}
    {!tenantId && ["QUEUED","RUNNING","PAUSED"].includes(data.status) && <div className="flex flex-wrap gap-2">
      {data.status !== "PAUSED" ? <VPButton disabled={result.isLoading} onClick={() => act("pause",data)}>Pause</VPButton>
        : <VPButton disabled={result.isLoading || !!data.admitted || data.pauseReason === "BUDGET"} onClick={() => act("resume",data)}>Resume</VPButton>}
      <VPButton variant="secondary" disabled={result.isLoading} onClick={() => act("cancel",data)}>Cancel waiting</VPButton>
    </div>}
    {error && <p role="alert">{error}</p>}
    {rows.isError && <p role="alert">{getCallApiErrorMessage(rows.error)}</p>}
    {rows.currentData?.content.map(row => <div key={row.position} className="flex flex-wrap items-center justify-between gap-3 border-t py-3">
      <span>{row.position}. {row.toNumber}</span>
      <span>{row.callStatus ?? row.state}</span>
      <span>{row.chargedMinor != null ? amount(row.chargedMinor) : row.heldMinor != null ? amount(row.heldMinor) + " held" : "—"}</span>
      {row.callId && <VPButton variant="secondary" onClick={() => setSelected(row.callId)}>Transcript</VPButton>}
    </div>)}
    <Pager page={page} last={rows.currentData?.last} change={setPage}/>
    {selected && <BatchTranscript key={selected} callId={selected} tenantId={tenantId} close={() => setSelected(undefined)}/>}
  </section>;
}

function BatchTranscript({callId, tenantId, close}: {callId: string; tenantId?: string; close: () => void}) {
  const own = useGetCallQuery({callId}, {skip: !!tenantId});
  const admin = useGetAdminTenantCallQuery({tenantId: tenantId ?? "", callId}, {skip: !tenantId});
  const query = tenantId ? admin : own;
  const entry = query.currentData?.call;
  const call = entry && mapCallEntryToCall(entry);
  return <div className="border-t pt-4">
    <VPButton variant="secondary" onClick={close}>Close transcript</VPButton>
    {call ? <VpTranscriptPanel call={call} agentName={call.agentDisplayName} dateLabel={date(call.time)}
      timeLabel={time(call.time)} adminTenantId={tenantId}/> : <p>{query.isError ? "Call unavailable" : "Loading call…"}</p>}
  </div>;
}
