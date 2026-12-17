function basicAuthHeader(): string | undefined {
  const user = import.meta.env.VITE_ADMIN_USERNAME as string | undefined;
  const pass = import.meta.env.VITE_ADMIN_PASSWORD as string | undefined;
  if (!user || !pass) return undefined;
  return `Basic ${btoa(`${user}:${pass}`)}`;
}

export function voiceApiHeaders(): HeadersInit {
  const headers: HeadersInit = { "Content-Type": "application/json" };
  const auth = basicAuthHeader();
  if (auth) headers.Authorization = auth;
  // ngrok free tier: avoid browser interstitial on API calls from the dashboard
  headers["ngrok-skip-browser-warning"] = "1";
  return headers;
}

/** @deprecated use voiceApiHeaders */
export function dialoutHeaders(): HeadersInit {
  return voiceApiHeaders();
}