import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { authServiceConfigured } from "../lib/authApiConfig";
import {
  applyAuthResponse,
  applyRefreshResponse,
  authErrorMessage,
  clearAuthCredentials,
  getAuthToken,
} from "../lib/authSession";
import {
  getStoredSession,
  saveSession,
  loginWithPassword,
  signupTenant,
  type SessionUser,
  type SignupInput,
} from "../lib/mockAuth";
import {
  useLazyGetAuthMeQuery,
  useLoginMutation,
  useLogoutAuthMutation,
  useRefreshAuthMutation,
  useRegisterMutation,
  authApi,
} from "../store/authApi";
import { useDispatch } from "react-redux";


type AuthContextValue = {
  user: SessionUser | null;
  login: (email: string, password: string) => Promise<SessionUser>;
  signup: (input: SignupInput) => Promise<void>;
  logout: () => Promise<void>;
  updateVerification: (progress: Pick<SessionUser, "tenantStatus" | "reviewStatus" | "emailVerified" | "phoneVerified">) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(() => getStoredSession());
  const [loginMutation] = useLoginMutation();
  const [registerMutation] = useRegisterMutation();
  const [refreshAuth] = useRefreshAuthMutation();
  const dispatch = useDispatch();
  const initialRefresh = useRef<Promise<import("../lib/authTypes").AuthRefreshResponse> | null>(null);
  const [logoutAuth] = useLogoutAuthMutation();
  const [fetchAuthMe] = useLazyGetAuthMeQuery();

  useEffect(() => {
    if (!authServiceConfigured()) return;

    let cancelled = false;

    void (async () => {
      const fallbackEmail = getStoredSession()?.email ?? "";

      try {
        // StrictMode replays mount effects. Share the rotation so the cookie is used once.
        initialRefresh.current ??= refreshAuth().unwrap();
        const refreshed = await initialRefresh.current;
        if (cancelled) return;
        const next = applyRefreshResponse(refreshed, fallbackEmail);
        setUser(next);
      } catch {
        if (!getAuthToken()) return;
      }

      if (!getAuthToken()) return;

      try {
        await fetchAuthMe().unwrap();
      } catch {
        if (cancelled) return;
        clearAuthCredentials();
        setUser(null);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- bootstrap once on mount
  }, [fetchAuthMe, refreshAuth]);

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        if (!authServiceConfigured()) {
          const next = loginWithPassword(email, password);
          setUser(next);
          return next;
        }

        const body = await loginMutation({ email: email.trim(), password }).unwrap();
        dispatch(authApi.util.resetApiState());
        const next = applyAuthResponse(body, email);
        setUser(next);
        return next;
      } catch (err) {
        throw new Error(authErrorMessage(err));
      }
    },
    [loginMutation, dispatch]
  );

  const signup = useCallback(
    async (input: SignupInput) => {
      try {
        if (!authServiceConfigured()) {
          signupTenant(input);
          clearAuthCredentials();
          setUser(null);
          return;
        }

        await registerMutation({
          fullName: input.name.trim(),
          email: input.email.trim(),
          password: input.password,
          phoneNumber: input.phone.trim(),
          businessName: input.tenantName.trim(),
          businessUseCase: input.useCase.trim(),
        }).unwrap();
      } catch (err) {
        throw new Error(authErrorMessage(err));
      }
    },
    [registerMutation]
  );

  const logout = useCallback(async () => {
    if (authServiceConfigured()) {
      try {
        await logoutAuth().unwrap();
      } catch {
        /* clear local session even when the server call fails */
      }
    }
    clearAuthCredentials();
    setUser(null);
    dispatch(authApi.util.resetApiState());
  }, [logoutAuth, dispatch]);

  const updateVerification = useCallback((progress: Pick<SessionUser, "tenantStatus" | "reviewStatus" | "emailVerified" | "phoneVerified">) => {
    if (!user) return;
    const next = {...user, ...progress, status: progress.tenantStatus === "ACTIVE" ? "active" as const : user.status};
    saveSession(next);
    setUser(next);
  }, [user]);

  const value = useMemo(
    () => ({ user, login, signup, logout, updateVerification }),
    [user, login, signup, logout, updateVerification]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth requires AuthProvider");
  return ctx;
}
