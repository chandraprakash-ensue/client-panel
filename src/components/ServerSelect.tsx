import { useEffect, useId, useRef, useState } from "react";
import { IconChevronDown, IconInfo } from "../lib/icons";
import { useServerScope } from "../context/ServerScopeContext";
import { useServerHealthInfo } from "../hooks/useServerHealth";
import type { ServerScope } from "../lib/servers";
import { ServerInfoModal } from "./ServerInfoModal";

function StatusDot({ online }: { online: boolean | null }) {
  const color =
    online === null
      ? "bg-slate-400"
      : online
        ? "bg-emerald-500"
        : "bg-rose-500";
  return <span className={`h-2 w-2 shrink-0 rounded-full ${color}`} aria-hidden />;
}

export function ServerSelect() {
  const { scope, setScope, scopeLabel, servers, serversLoading, serversError } = useServerScope();
  const { entries, refresh, refreshing } = useServerHealthInfo();
  const [open, setOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  const anyOnline = servers.some((s) => entries[s.id]?.status === "online");
  const triggerOnline = scope === "all" ? anyOnline : entries[scope]?.status === "online";
  const activeVersion = scope === "all" ? null : entries[scope]?.version ?? null;
  const options: { id: ServerScope; label: string }[] = [
    { id: "all", label: "All servers" },
    ...servers.map((s) => ({ id: s.id, label: s.label })),
  ];

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  function pick(next: ServerScope) {
    setScope(next);
    setOpen(false);
  }

  return (
    <div className="flex items-center gap-1.5">
      <div ref={rootRef} className="relative">
        <button
          type="button"
          id="server-select-trigger"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen((o) => !o)}
          className="flex min-w-[200px] items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm transition hover:border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
        >
          <span className="flex min-w-0 items-center gap-2 truncate">
            <StatusDot online={triggerOnline} />
            <span className="truncate font-medium">{scopeLabel}</span>
            {activeVersion ? (
              <span
                title={`Deployed server version: ${activeVersion}`}
                className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300"
              >
                {activeVersion}
              </span>
            ) : null}
          </span>
          <IconChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
        </button>

        {open ? (
          <ul
            id={listId}
            role="listbox"
            aria-labelledby="server-select-trigger"
            className="absolute right-0 z-50 mt-1 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-600 dark:bg-slate-800"
          >
            {serversError ? (
              <li className="px-3 py-2.5 text-xs text-rose-700 dark:text-rose-300">{serversError}</li>
            ) : null}
            {serversLoading && servers.length === 0 ? (
              <li className="px-3 py-2.5 text-xs text-slate-500 dark:text-slate-400">Loading servers…</li>
            ) : null}
            {options.map((opt) => {
              const online = opt.id === "all" ? anyOnline : entries[opt.id]?.status === "online";
              const ver = opt.id === "all" ? null : entries[opt.id]?.version ?? null;
              return (
                <li key={opt.id} role="option" aria-selected={scope === opt.id}>
                  <button
                    type="button"
                    onClick={() => pick(opt.id)}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm text-slate-800 transition hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-700 ${
                      scope === opt.id
                        ? "bg-slate-100 font-medium dark:bg-slate-700 dark:text-white"
                        : ""
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2 truncate">
                      <StatusDot online={online} />
                      <span className="truncate">{opt.label}</span>
                    </span>
                    {ver ? (
                      <span className="shrink-0 rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] text-slate-700 dark:bg-slate-600 dark:text-slate-100">
                        {ver}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>

      <button
        type="button"
        onClick={() => {
          setInfoOpen(true);
          void refresh();
        }}
        title="Server deployment details (version, models, voice agent & config)"
        aria-label="Server deployment details"
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
      >
        <IconInfo className="h-4 w-4" />
      </button>

      <ServerInfoModal
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        scope={scope}
        entries={entries}
        refreshing={refreshing}
        onRefresh={() => void refresh()}
      />
    </div>
  );
}
