import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useSearchParams } from "react-router-dom";
import {
  fetchVoiceServers,
  filterCallsByScope,
  scopeLabel as labelForScope,
  setVoiceServers,
  type ServerScope,
  type VoiceServerConfig,
} from "../lib/servers";
import type { VoiceCall } from "../lib/supabase";
import { computeKpis, useCalls } from "../hooks/useCalls";

export { computeKpis };

const STORAGE_KEY = "voice-dashboard-scope";

function loadScopeFromStorage(): ServerScope {
  const raw = localStorage.getItem(STORAGE_KEY)?.trim();
  return raw || "all";
}

function parseScopeParam(value: string | null): ServerScope | null {
  const raw = value?.trim();
  return raw || null;
}

type ServerScopeContextValue = {
  scope: ServerScope;
  setScope: (scope: ServerScope) => void;
  scopeLabel: string;
  servers: VoiceServerConfig[];
  serversLoading: boolean;
  serversError: string | null;
  refreshServers: () => Promise<void>;
};

const ServerScopeContext = createContext<ServerScopeContextValue | null>(null);

export function ServerScopeProvider({ children }: { children: ReactNode }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramScope = parseScopeParam(searchParams.get("server"));

  const [scope, setScopeState] = useState<ServerScope>(
    () => paramScope ?? loadScopeFromStorage()
  );
  const [servers, setServers] = useState<VoiceServerConfig[]>([]);
  const [serversLoading, setServersLoading] = useState(true);
  const [serversError, setServersError] = useState<string | null>(null);

  setVoiceServers(servers);

  const refreshServers = useCallback(async () => {
    try {
      const list = await fetchVoiceServers();
      setVoiceServers(list);
      setServers(list);
      setServersError(list.length ? null : "No servers returned by /api/servers");
    } catch (err) {
      setServersError(err instanceof Error ? err.message : "Could not load servers");
    } finally {
      setServersLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshServers();
  }, [refreshServers]);

  useEffect(() => {
    if (paramScope && paramScope !== scope) {
      setScopeState(paramScope);
    }
  }, [paramScope, scope]);

  const setScope = useCallback(
    (next: ServerScope) => {
      setScopeState(next);
      localStorage.setItem(STORAGE_KEY, next);
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          p.set("server", next);
          return p;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  useEffect(() => {
    if (serversLoading || servers.length === 0) return;
    if (scope !== "all" && servers.some((s) => s.id === scope)) return;
    const preferred = servers.find((s) => s.supportsDialout) ?? servers[0];
    if (preferred) setScope(preferred.id);
  }, [servers, serversLoading, scope, setScope]);

  const value = useMemo(
    () => ({
      scope,
      setScope,
      scopeLabel:
        serversLoading && servers.length === 0
          ? "Loading servers…"
          : labelForScope(scope, servers),
      servers,
      serversLoading,
      serversError,
      refreshServers,
    }),
    [scope, setScope, servers, serversLoading, serversError, refreshServers]
  );

  return (
    <ServerScopeContext.Provider value={value}>{children}</ServerScopeContext.Provider>
  );
}

export function useServerScope(): ServerScopeContextValue {
  const ctx = useContext(ServerScopeContext);
  if (!ctx) {
    throw new Error("useServerScope must be used within ServerScopeProvider");
  }
  return ctx;
}

export function useScopedCalls(days: number) {
  const { scope, servers } = useServerScope();
  const result = useCalls(days);
  const calls = useMemo(
    () => filterCallsByScope(result.calls, scope, servers),
    [result.calls, scope, servers]
  );
  return { ...result, calls, scope };
}

export type { ServerScope, VoiceCall };
