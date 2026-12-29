import type { CallDirection } from "./callHistoryTypes";

export type CallDatePreset = "all" | "1" | "7" | "30";

const MS_PER_DAY = 86_400_000;

/** Rolling window end = now; bounds sent as ISO-8601 UTC date-times. */
export function callListDatesFromPreset(
  preset: CallDatePreset,
): { fromDate?: string; toDate?: string } {
  if (preset === "all") return {};
  const days = Number(preset);
  const toDate = new Date().toISOString();
  const fromDate = new Date(Date.now() - days * MS_PER_DAY).toISOString();
  return { fromDate, toDate };
}

/** Legacy client filter: minimum call.timestamp (ms) for the same rolling window. */
export function legacyCallTimeCutoffFromPreset(preset: CallDatePreset): number | null {
  if (preset === "all") return null;
  const days = Number(preset);
  return Date.now() - days * MS_PER_DAY;
}

export function mapUiDirectionToApi(
  uiLabel: string,
): CallDirection | undefined {
  if (uiLabel === "Inbound") return "INBOUND";
  if (uiLabel === "Outbound") return "OUTBOUND";
  return undefined;
}