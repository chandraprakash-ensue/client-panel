/** Base URL for the dedicated auth service (no trailing slash). */
export function authApiRoot(): string {
  if (import.meta.env.DEV && import.meta.env.VITE_AUTH_DEV_PROXY?.trim()) {
    return "/auth-api";
  }
  const url = import.meta.env.VITE_AUTH_API_URL?.trim();
  return url ? url.replace(/\/$/, "") : "";
}

export function authServiceConfigured(): boolean {
  return Boolean(authApiRoot());
}

export function authApiV1Base(): string {
  const root = authApiRoot();
  return root ? `${root}/api/v1` : "";
}