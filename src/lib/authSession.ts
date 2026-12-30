import type { AccountStatus, SessionUser, UserRole } from "./mockAuth";
import { getStoredSession, saveSession } from "./mockAuth";
import type { AuthApiResponse, AuthApiUser, AuthRefreshResponse } from "./authTypes";

/** Required on cookie-based auth mutations (refresh, logout). */
export const AUTH_CSRF_HEADER = "X-CSRF-Protection";
export const AUTH_CSRF_VALUE = "1";

const COOKIE_AUTH_ENDPOINTS = new Set([
  "login",
  "register",
  "refreshAuth",
  "logoutAuth",
]);

const COOKIE_AUTH_PATHS = new Set([
  "auth/login",
  "auth/register",
  "auth/refresh",
  "auth/logout",
]);

/** Refresh/logout use HttpOnly cookie + CSRF only — never attach access JWT. */
export function authRequestUsesCookieSession(
  endpoint: string | undefined,
  requestUrl: string | undefined,
): boolean {
  if (endpoint && COOKIE_AUTH_ENDPOINTS.has(endpoint)) return true;
  if (requestUrl && COOKIE_AUTH_PATHS.has(requestUrl)) return true;
  return false;
}

const TOKEN_KEY = "calling-platform-auth-token";

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null) {
  try {
    if (!token) localStorage.removeItem(TOKEN_KEY);
    else localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* ignore */
  }
}

function normalizeRole(role: string | undefined): UserRole {
  const r = (role ?? "").toUpperCase().replace(/-/g, "_");
  if (r.includes("SUPER") || r === "PLATFORM_ADMIN") return "super_admin";
  return "tenant_admin";
}

function normalizeStatus(status?: string, tenantStatus?: string): AccountStatus {
  const raw = (tenantStatus ?? status ?? "active").toLowerCase().replace(/-/g, "_");
  if (raw.includes("pending") || raw.includes("verification") || raw === "awaiting_approval") {
    return "pending";
  }
  if (raw.includes("suspend") || raw === "inactive" || raw === "deactivated") return "suspended";
  return "active";
}

export function mapAuthUserToSession(user: AuthApiUser, fallbackEmail: string): SessionUser {
  const role = normalizeRole(user.role);
  const id = user.userId ?? user.id ?? crypto.randomUUID();
  return {
    id,
    name: (user.fullName ?? user.name ?? fallbackEmail).trim(),
    email: (user.email ?? fallbackEmail).trim().toLowerCase(),
    phone: (user.phoneNumber ?? user.phone ?? "").trim(),
    role,
    tenantId: user.tenantId ?? (role === "tenant_admin" ? id : null),
    tenantName: user.businessName ?? user.tenantName ?? null,
    status: normalizeStatus(user.status, user.tenantStatus),
    useCase: (user.businessUseCase ?? user.useCase ?? "").trim(),
    emailVerified: user.emailVerified,
    phoneVerified: user.phoneVerified,
    tenantStatus: user.tenantStatus,
    reviewStatus: user.reviewStatus,
  };
}

function pickToken(body: AuthApiResponse): string | null {
  return (
    body.accessToken ??
    body.token ??
    body.data?.accessToken ??
    body.data?.token ??

    null
  );
}

function pickUser(body: AuthApiResponse): AuthApiUser | null {
  if (body.user) return body.user;
  if (body.data?.user) return body.data.user;
  if (body.userId || body.email) {
    return {
      userId: body.userId,
      id: body.userId,
      email: body.email,
      fullName: body.fullName,
      role: body.role,
      tenantId: body.tenantId,
      emailVerified: body.emailVerified, phoneVerified: body.phoneVerified,
      tenantStatus: body.tenantStatus,
      reviewStatus: body.reviewStatus,
      status: body.status,
      phoneNumber: body.phoneNumber,
      businessName: body.businessName,
      businessUseCase: body.businessUseCase,
    };
  }
  return null;
}

export function applyRefreshResponse(
  body: AuthRefreshResponse,
  fallbackEmail: string,
): SessionUser {
  if (body.accessToken) setAuthToken(body.accessToken);

  const stored = getStoredSession();
  const mergedUser: AuthApiUser = {
    userId: body.userId,
    tenantId: body.tenantId,
    role: body.role,
    emailVerified: body.emailVerified, phoneVerified: body.phoneVerified,
      tenantStatus: body.tenantStatus,
    reviewStatus: body.reviewStatus,
    email: stored?.email ?? fallbackEmail,
    fullName: stored?.name,
    phoneNumber: stored?.phone,
    businessName: stored?.tenantName ?? undefined,
    businessUseCase: stored?.useCase,
  };
  const session = mapAuthUserToSession(mergedUser, fallbackEmail);
  saveSession(session);
  return session;
}

export function applyAuthResponse(body: AuthApiResponse, fallbackEmail: string): SessionUser {
  const token = pickToken(body);
  if (token) setAuthToken(token);

  const raw = pickUser(body);
  if (!raw) {
    const msg =
      typeof body.detail === "string"
        ? body.detail
        : body.detail?.message ?? body.message ?? "Authentication response did not include a user.";
    throw new Error(msg);
  }

  const session = mapAuthUserToSession(raw, fallbackEmail);
  saveSession(session);
  return session;
}

export function clearAuthCredentials() {
  setAuthToken(null);
  saveSession(null);
}

export function authErrorMessage(err: unknown): string {
  if (typeof err === "object" && err !== null && "status" in err && "data" in err) {
    const data = (err as { data: unknown }).data;
    if (typeof data === "string" && data.trim()) return data;
    if (data && typeof data === "object") {
      const rec = data as Record<string, unknown>;
      if (typeof rec.message === "string" && rec.message) return rec.message;
      if (typeof rec.detail === "string" && rec.detail) return rec.detail;
      if (Array.isArray(rec.detail)) {
        const first = rec.detail[0];
        if (typeof first === "object" && first && "msg" in first) {
          return String((first as { msg: string }).msg);
        }
      }
    }
  }
  if (err instanceof Error && err.message) return err.message;
  return "Request failed.";
}