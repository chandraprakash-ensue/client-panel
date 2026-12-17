import { useEffect, useState } from "react";
import { useServerScope } from "../context/ServerScopeContext";
import type { ServerScope } from "../lib/servers";
import type { ServerHealthEntry } from "../hooks/useServerHealth";
import { formatDateTime } from "../lib/format";
import { IconRefresh, IconX } from "../lib/icons";

type Props = {
  open: boolean;
  onClose: () => void;
  scope: ServerScope;
  entries: Record<string, ServerHealthEntry>;
  refreshing: boolean;
  onRefresh: () => void;
};

function formatUptime(sec: number | null | undefined): string {
  if (sec == null || Number.isNaN(sec) || sec < 0) return "—";
  const total = Math.floor(sec);
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5 text-xs">
      <span className="shrink-0 text-slate-500 dark:text-slate-400">{label}</span>
      <span
        className={`text-right font-medium text-slate-900 dark:text-slate-100 ${
          mono ? "font-mono text-[11px]" : ""
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function Badge({ ok, label }: { ok: boolean | null | undefined; label: string }) {
  const cls =
    ok === true
      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
      : ok === false
        ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
        : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${cls}`}>
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          ok === true ? "bg-emerald-500" : ok === false ? "bg-slate-400" : "bg-amber-500"
        }`}
      />
      {label}
    </span>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-700 dark:bg-slate-800/50">
      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {title}
      </h3>
      <div className="divide-y divide-slate-200/70 dark:divide-slate-700/70">{children}</div>
    </section>
  );
}

export function ServerInfoModal({
  open,
  onClose,
  scope,
  entries,
  refreshing,
  onRefresh,
}: Props) {
  const { servers, serversError } = useServerScope();
  const [selectedId, setSelectedId] = useState<string>(scope === "all" ? "" : scope);

  useEffect(() => {
    if (!open) return;
    const fallback = servers[0]?.id ?? "";
    setSelectedId(scope === "all" || !servers.some((s) => s.id === scope) ? fallback : scope);
  }, [open, scope, servers]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const server = servers.find((s) => s.id === selectedId) ?? servers[0];
  if (!server) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-labelledby="server-info-title"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="server-info-title" className="text-base font-semibold text-slate-900 dark:text-white">
                Server Deployment Details
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {serversError ?? "No servers loaded yet."}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close server details"
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <IconX className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const entry = entries[server.id];
  const details = entry?.details;
  const online = entry?.status === "online";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="server-info-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-700">
          <div>
            <h2 id="server-info-title" className="text-base font-semibold text-slate-900 dark:text-white">
              Server Deployment Details
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live version, voice provider, models, VAD &amp; noise configuration
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <IconRefresh className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close server details"
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <IconX className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex gap-1.5 border-b border-slate-200 bg-slate-50 px-5 py-2.5 dark:border-slate-700 dark:bg-slate-800/40">
          {servers.map((s) => {
            const st = entries[s.id]?.status;
            const active = s.id === selectedId;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200 dark:bg-slate-800 dark:text-white dark:ring-slate-600"
                    : "text-slate-600 hover:bg-white/60 dark:text-slate-400 dark:hover:bg-slate-800/60"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    st === "online"
                      ? "bg-emerald-500"
                      : st === "checking"
                        ? "bg-slate-400"
                        : "bg-rose-500"
                  }`}
                />
                {s.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/60">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {details?.identity?.name || server.label}
                </span>
                <Badge ok={online} label={online ? "Online" : entry?.status === "checking" ? "Checking…" : "Offline"} />
                {entry?.version ? (
                  <span className="rounded-md bg-blue-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-800 dark:bg-blue-900/50 dark:text-blue-200">
                    {entry.version}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {server.apiUrl || "This server did not report an apiUrl"}
              </p>
            </div>
            {details ? (
              <div className="text-right text-[11px] text-slate-500 dark:text-slate-400">
                <div>Updated: {formatDateTime(details.updated_at)}</div>
                <div>Uptime: {formatUptime(details.uptime_seconds)}</div>
              </div>
            ) : null}
          </div>

          {!online ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-200">
              {server.apiUrl
                ? `Could not reach ${server.apiUrl}/health. Make sure the server container and tunnel are running.`
                : `${server.label} did not report an apiUrl.`}
            </div>
          ) : !details ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              This server responded to <code className="font-mono">/health</code> but did not return
              deployment details yet. Redeploy with the latest server build to view models and
              configuration.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Section title="Build & Identity">
                <Row label="Version" value={details.version} mono />
                <Row label="Code hash" value={details.code_hash || "—"} mono />
                <Row label="Git commit" value={details.git_commit || "—"} mono />
                <Row label="Direction" value={details.identity?.direction || "—"} />
                <Row label="Agent slug" value={details.identity?.slug || "—"} mono />
                <Row
                  label="Environment"
                  value={`${details.identity?.app_env || "—"} / ${details.identity?.environment || "—"}`}
                />
                <Row label="Started at" value={formatDateTime(details.started_at)} />
              </Section>

              <Section title="Voice Agent">
                <Row label="Provider" value={details.voice_agent?.provider || "—"} />
                <Row label="Agent ID" value={details.voice_agent?.agent_id || "—"} mono />
                {details.voice_agent?.agent_version ? (
                  <Row label="Agent version" value={`v${details.voice_agent.agent_version}`} mono />
                ) : null}
                <Row
                  label="Opening mode"
                  value={details.voice_agent?.play_recordings ? "Scripted opening + Live AI" : "Direct Live AI"}
                />
                <Row
                  label="Preconnect"
                  value={details.voice_agent?.sarvam_preconnect ? "Enabled" : "Disabled"}
                />
                <Row
                  label="Handoff max wait"
                  value={
                    details.voice_agent?.handoff_max_wait_s != null
                      ? `${details.voice_agent.handoff_max_wait_s}s`
                      : "—"
                  }
                />
              </Section>

              <Section title="Models">
                <Row label="STT" value={details.models?.stt || "—"} />
                <Row label="LLM" value={details.models?.llm || "—"} />
                <Row label="TTS" value={details.models?.tts || "—"} />
                <Row label="TTS speaker" value={details.models?.tts_speaker || "—"} mono />
                <Row
                  label="Intent LLM"
                  value={
                    details.models?.intent_llm_model
                      ? `${details.models.intent_llm_mode} (${details.models.intent_llm_model})`
                      : details.models?.intent_llm_mode || "off"
                  }
                />
                <Row
                  label="Line router"
                  value={
                    details.models?.line_router_mode
                      ? `${details.models.line_router_mode} (max ${details.models.line_router_max ?? 0})`
                      : "off"
                  }
                />
              </Section>

              <Section title="Dialog & Audio">
                <Row label="Script flow" value={details.dialog?.script_flow || "—"} mono />
                <Row label="Script voice" value={details.dialog?.script_voice || "—"} />
                <Row
                  label="Language"
                  value={`${details.dialog?.default_language || "en"} (lock: ${details.dialog?.language_lock || "off"})`}
                />
                <Row
                  label="Clip delivery"
                  value={`${details.dialog?.clip_delivery || "—"} / ${details.dialog?.clip_pacing || "—"}`}
                />
                <Row
                  label="Fragment merge"
                  value={
                    details.dialog?.fragment_merge_ms != null
                      ? `${details.dialog.fragment_merge_ms} ms`
                      : "—"
                  }
                />
                <Row
                  label="Silence reprompt"
                  value={
                    details.dialog?.silence_reprompt_secs != null
                      ? `${details.dialog.silence_reprompt_secs}s`
                      : "—"
                  }
                />
              </Section>

              <div className="sm:col-span-2">
                <Section title="Noise Reduction & VAD">
                  <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                    <Row
                      label="Audio noise filter"
                      value={details.audio_noise?.audio_noise_filter ? "Enabled" : "Disabled"}
                    />
                    <Row
                      label="VAD-gated STT"
                      value={details.audio_noise?.vad_stt_gate ? "Enabled" : "Disabled"}
                    />
                    <Row
                      label="High-pass cutoff"
                      value={
                        details.audio_noise?.noise_highpass_hz != null
                          ? `${details.audio_noise.noise_highpass_hz} Hz`
                          : "—"
                      }
                    />
                    <Row
                      label="Noise gate RMS"
                      value={
                        details.audio_noise?.noise_gate_rms != null
                          ? `${details.audio_noise.noise_gate_rms} (hangover ${details.audio_noise.noise_gate_hangover_ms ?? 350} ms)`
                          : "—"
                      }
                    />
                    <Row label="STT noise gate" value={details.audio_noise?.stt_gate_mode || "—"} />
                    <Row
                      label="VAD confidence / vol"
                      value={`${details.audio_noise?.vad_confidence ?? "—"} / ${details.audio_noise?.vad_min_volume ?? "—"}`}
                    />
                    <Row
                      label="VAD start / stop"
                      value={`${details.audio_noise?.vad_start_secs ?? "—"}s / ${details.audio_noise?.vad_stop_secs ?? "—"}s`}
                    />
                    <Row
                      label="Barge-in min speech"
                      value={
                        details.audio_noise?.barge_in_min_speech_secs != null
                          ? `${details.audio_noise.barge_in_min_speech_secs}s`
                          : "—"
                      }
                    />
                  </div>
                </Section>
              </div>

              <div className="sm:col-span-2">
                <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-700 dark:bg-slate-800/50">
                  <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Integrations
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <Badge ok={entry.dashboardSync ?? details.integrations?.supabase_configured} label="Supabase Sync" />
                    <Badge ok={details.integrations?.s3_recordings_configured} label="S3 Recordings" />
                    <Badge ok={details.integrations?.twilio_configured} label="Twilio" />
                    <Badge ok={details.integrations?.n8n_webhook_configured} label="n8n Webhook" />
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
