/** Client idempotency key for POST /calls (sent as Idempotency-Key header). */
export function createCallIdempotencyKey(): string {
  return crypto.randomUUID();
}

/** Stable identity for one single-call form intent (retries reuse the same key). */
export function buildSingleCallFingerprint(
  agentId: string,
  toNumber: string,
  customer?: string,
  company?: string,
): string {
  const phone = toNumber.trim();
  const cust = (customer ?? "").trim().toLowerCase();
  const co = (company ?? "").trim().toLowerCase();
  return `${agentId.trim()}|${phone}|${cust}|${co}`;
}