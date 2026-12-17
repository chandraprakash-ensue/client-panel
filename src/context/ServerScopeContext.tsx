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
  filterCallsByScope,
  scopeLabel,
  type ServerScope,
} from "../lib/servers";
import type { VoiceCall } from "../lib/supabase";
import { computeKpis, useCalls } from "../hooks/useCalls";

export { computeKpis };

const STORAGE_KEY = "voice-dashboard-scope";

function loadScopeFromStorage(): ServerScope {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === "all" || raw === "chandra" || raw === "shashank" || raw === "inbound") return raw;
  return "chandra";
}

function parseScopeParam(value: string | null): ServerScope | null {
  if (value === "all" || value === "chandra" || value === "shashank" || value === "inbound") return value;
  return null;
}

type ServerScopeContextValue = {
  scope: ServerScope;
  setScope: (scope: ServerScope) => void;
  scopeLabel: string;
};

const ServerScopeContext = createContext<ServerScopeContextValue | null>(null);

export function ServerScopeProvider({ children }: { children: ReactNode }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramScope = parseScopeParam(searchParams.get("server"));

  const [scope, setScopeState] = useState<ServerScope>(
    () => paramScope ?? loadScopeFromStorage()
  );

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

  const value = useMemo(
    () => ({
      scope,
      setScope,
      scopeLabel: scopeLabel(scope),
    }),
    [scope, setScope]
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
  const { scope } = useServerScope();
  const result = useCalls(days);
  const calls = useMemo(
    () => filterCallsByScope(result.calls, scope),
    [result.calls, scope]
  );
  return { ...result, calls, scope };
}

export type { ServerScope, VoiceCall };