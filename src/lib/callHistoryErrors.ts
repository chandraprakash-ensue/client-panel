import { isProblemDetails } from "./agentTypes";

export function getCallApiErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "status" in error) {
    const e = error as { status?: unknown; data?: unknown };
    if (e.data && isProblemDetails(e.data)) {
      return e.data.detail?.trim() || e.data.title?.trim() || "Request failed.";
    }
    if (e.status === 401) return "Sign in again to view call history.";
    if (e.status === 402) return "Insufficient available credit. Check your wallet balance.";
    if (e.status === 403) return "You do not have access to these calls.";
    if (e.status === 404) return "Call not found.";
    if (e.status === 409) {
      return "Agent is unpublished or this idempotency key is already used for another call.";
    }
    if (e.status === 503) return "Outbound calling is temporarily unavailable.";
    if (typeof e.status === "number" && e.status >= 500) {
      return "Call history is unavailable. Try again shortly.";
    }
  }
  return "Unable to load calls.";
}