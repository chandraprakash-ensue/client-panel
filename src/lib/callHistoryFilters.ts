import type { CallDirection } from "./callHistoryTypes";

export type CallDatePreset = "all" | "1" | "7" | "30";

const MS_PER_DAY = 86_400_000;

/** The API includes both UTC calendar dates, including today. */
export function callDatesForDays(days: number) {
  const today = new Date();
  const firstDay = new Date(today.getTime() - (days - 1) * MS_PER_DAY);
  return {
    fromDate: firstDay.toISOString().slice(0, 10),
    toDate: today.toISOString().slice(0, 10),
  };
}

export function callListDatesFromPreset(
  preset: CallDatePreset,
): { fromDate?: string; toDate?: string } {
  return preset === "all" ? {} : callDatesForDays(Number(preset));
}

export function mapUiDirectionToApi(
  uiLabel: string,
): CallDirection | undefined {
  if (uiLabel === "Inbound") return "INBOUND";
  if (uiLabel === "Outbound") return "OUTBOUND";
  return undefined;
}