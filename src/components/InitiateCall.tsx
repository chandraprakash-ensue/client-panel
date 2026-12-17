import { FormEvent, useEffect, useMemo, useState } from "react";
import { useServerScope } from "../context/ServerScopeContext";
import { serverById } from "../lib/servers";
import { dialoutHeaders, voiceApiHeaders } from "../lib/voiceApi";
import { e164Error, parseBulkCsv } from "../lib/validation";

export function InitiateCall({ onStarted }: { onStarted?: () => void }) {
  const { scope } = useServerScope();
  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [phone, setPhone] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const isServerScope = scope === "chandra" || scope === "shashank" || scope === "inbound";
  const server = isServerScope ? serverById(scope) : null;
  const canDial = Boolean(server?.supportsDialout);

  useEffect(() => {
    if (!server?.apiUrl) {
      if (server && isServerScope) {
        const envName =
          server.id === "chandra"
            ? "VITE_CHANDRA_API_URL"
            : server.id === "inbound"
              ? "VITE_INBOUND_API_URL"
              : "VITE_SHASHANK_API_URL";
        console.warn(`[InitiateCall] Missing API URL for ${server.id}. Set ${envName} in dashboard/.env`);
      }
      return;
    }
    let cancelled = false;
    fetch(`${server.apiUrl}/health`, {
      headers: voiceApiHeaders(),
      signal: AbortSignal.timeout(4000),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || (scope !== "chandra" && scope !== "inbound") || !data || data.dashboard_sync) return;
        const err = data.dashboard_sync_detail?.error;
        const detail = typeof err === "string" ? err : "dashboard_sync is false";
        console.warn(`[InitiateCall] ${server.label} dashboard Supabase sync:`, detail);
      })
      .catch((err) => {
        if (!cancelled) {
          console.warn(`[InitiateCall] /health failed for ${server.label}:`, err);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isServerScope, scope, server?.apiUrl, server?.id, server?.label]);
  const phoneError = phone.trim() ? e164Error(phone) : null;

  const bulkPreview = useMemo(() => parseBulkCsv(bulkText), [bulkText]);

  const missingApiUrl = canDial && server && !server.apiUrl;
  const singleDisabled =
    !canDial ||
    busy ||
    !phone.trim() ||
    Boolean(phoneError) ||
    mode !== "single" ||
    Boolean(missingApiUrl);

  async function submitSingle(e: FormEvent) {
    e.preventDefault();
    if (!server || phoneError) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`${server.apiUrl}/dialout`, {
        method: "POST",
        headers: dialoutHeaders(),
        body: JSON.stringify({
          to_number: phone.trim(),
          customer_name: customerName.trim() || "there",
          company_name: companyName.trim() || "your team",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail ?? res.statusText);
      setMessage(`Call initiated · ${data.call_sid}`);
      onStarted?.();
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Dial-out failed";
      if (raw.toLowerCase().includes("failed to fetch")) {
        setMessage(
          `Cannot reach ${server.label} (${server.apiUrl}). Make sure the server is running.`
        );
      } else {
        setMessage(raw);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Initiate Call</h2>
        <div
          className="flex rounded-lg border border-slate-200 p-0.5 text-xs dark:border-slate-600"
          role="tablist"
          aria-label="Dial mode"
        >
          {(["single", "bulk"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`rounded-md px-3 py-1 capitalize transition ${
                mode === m
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {scope === "inbound" ? (
        <p className="mb-4 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-100">
          <strong>Inbound-TollFree</strong> only handles incoming calls routed from Twilio (
          <code className="text-xs">POST /twilio/inbound</code>). Outbound dialing is disabled on this server.
        </p>
      ) : !canDial ? (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
          Select <strong>Chandra-server</strong> or <strong>Shashank-server</strong> in the navbar to
          place a call. &quot;All servers&quot; is for viewing logs only.
        </p>
      ) : (
        <>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Target: <span className="font-semibold text-slate-800 dark:text-slate-200">{server!.label}</span>
          </p>
        </>
      )}

      {mode === "single" ? (
        <form className="space-y-4" onSubmit={submitSingle} noValidate>
          <div>
            <label htmlFor="phone" className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Phone (E.164)
            </label>
            <input
              id="phone"
              className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm dark:bg-slate-800 dark:text-white ${
                phoneError ? "border-rose-400" : "border-slate-300 dark:border-slate-600"
              }`}
              placeholder="+919876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              aria-invalid={Boolean(phoneError)}
              aria-describedby={phoneError ? "phone-error" : "phone-hint"}
            />
            <p id="phone-hint" className="mt-1 text-[10px] text-slate-500">
              Include country code, e.g. +91 for India
            </p>
            {phoneError ? (
              <p id="phone-error" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {phoneError}
              </p>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Customer</label>
              <input
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
                placeholder="Rahul"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Company</label>
              <input
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
                placeholder="Acme Corp"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={singleDisabled}
            className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Calling…" : `Initiate on ${server?.label ?? "…"}`}
          </button>
        </form>
      ) : (
        <div className="space-y-3">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Paste CSV (phone, customer, company)
          </label>
          <textarea
            className="h-28 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs dark:border-slate-600 dark:bg-slate-800"
            placeholder={"+919876543210,Rahul,Acme\n+14155552671,Jane,Widgets"}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
          />
          {bulkPreview.rows.length ? (
            <div className="max-h-32 overflow-auto rounded-lg border border-slate-200 dark:border-slate-700">
              <table className="min-w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800">
                  <tr>
                    <th className="px-2 py-1">Phone</th>
                    <th className="px-2 py-1">Customer</th>
                    <th className="px-2 py-1">Company</th>
                  </tr>
                </thead>
                <tbody>
                  {bulkPreview.rows.slice(0, 8).map((row, i) => (
                    <tr key={i} className="border-t border-slate-100 dark:border-slate-700">
                      <td className="px-2 py-1 font-mono">{row.to_number}</td>
                      <td className="px-2 py-1">{row.customer_name}</td>
                      <td className="px-2 py-1">{row.company_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          <button
            type="button"
            disabled
            className="w-full rounded-lg bg-slate-200 py-2.5 text-sm font-semibold text-slate-500"
            title="Bulk dial will ship in a later release"
          >
            Start bulk dial (coming soon)
          </button>
        </div>
      )}

      {message ? <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">{message}</p> : null}
    </div>
  );
}