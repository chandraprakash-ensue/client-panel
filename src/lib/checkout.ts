export function allowedOrigins(raw: string): string[] {
  return raw.split(",").flatMap(entry => {
    try {
      const url = new URL(entry.trim());
      return url.protocol === "https:" && url.href === url.origin + "/" ? [url.origin] : [];
    } catch {
      return [];
    }
  });
}

export function hostedUrl(value: string, allowed: string[]): string | null {
  try {
    const url = new URL(value);
    return !url.username && !url.password && url.protocol === "https:" && allowed.includes(url.origin)
      ? url.href : null;
  } catch {
    return null;
  }
}

export function validPurchaseId(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function checkoutError(error: unknown) {
  const response = error as { status?: number; data?: { detail?: string } };
  if (response.status === 401) return "Sign in again to continue.";
  if (response.status === 403) return "An active tenant account is required.";
  if (response.status === 404) return "This item is unavailable for your account.";
  if (response.status === 429) return "Too many requests. Wait a moment and try again.";
  if (response.status === 503) return "Checkout is temporarily unavailable. Try again later.";
  return response.data?.detail || "Could not confirm the request. Retry to check the same purchase.";
}

// Only an opaque retry key and purchase ID are retained across reloads in this tab.
// The server owns the amounts, checkout URL and payment state.
export function checkoutAttempt(storage: Storage, account: string, planId: string, version: number) {
  const key = `wallet.checkout:${account}:${planId}:${version}`;
  let idempotencyKey = storage.getItem(key);
  if (!idempotencyKey) {
    idempotencyKey = crypto.randomUUID();
    storage.setItem(key, idempotencyKey);
  }
  return {
    idempotencyKey,
    body: { planId, planVersion: version },
    remember(purchaseId: string) {
      storage.setItem(`wallet.purchase:${account}:${purchaseId}`, key);
    },
  };
}

export function finishAttempt(storage: Storage, account: string, purchaseId: string) {
  const marker = `wallet.purchase:${account}:${purchaseId}`;
  const key = storage.getItem(marker);
  if (key?.startsWith(`wallet.checkout:${account}:`)) storage.removeItem(key);
  storage.removeItem(marker);
}
