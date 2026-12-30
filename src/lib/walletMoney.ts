function money(currency: string) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency });
}

export function decimalAmount(amount: number | null, currency: string) {
  if (amount == null) return "";
  const digits = money(currency).resolvedOptions().maximumFractionDigits ?? 2;
  const value = String(Math.abs(amount)).padStart(digits + 1, "0");
  return (amount < 0 ? "-" : "") + (digits ? value.slice(0, -digits) + "." + value.slice(-digits) : value);
}

export function formatWalletAmount(amount: number, currency: string) {
  // Modern Intl accepts decimal strings without a lossy floating-point division.
  const format = money(currency).format as (value: number | bigint | string) => string;
  return format(decimalAmount(amount, currency));
}

export function minorUnits(value: string, currency: string, limit = 1_000_000_000) {
  const decimals = money(currency).resolvedOptions().maximumFractionDigits ?? 2;
  const [whole, fraction = ""] = value.split(".");
  if (!/^\d+(\.\d+)?$/.test(value) || fraction.length > decimals) {
    throw new Error("Use up to " + decimals + " decimal places for " + currency + ".");
  }
  const amount = Number(whole + fraction.padEnd(decimals, "0"));
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > limit) {
    throw new Error("Enter a positive amount within the supported range.");
  }
  return amount;
}
