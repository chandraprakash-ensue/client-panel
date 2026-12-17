const E164 = /^\+[1-9]\d{6,14}$/;

export function isValidE164(phone: string): boolean {
  return E164.test(phone.trim());
}

export function e164Error(phone: string): string | null {
  const t = phone.trim();
  if (!t) return "Phone number is required";
  if (!t.startsWith("+")) return "Use international format starting with + (E.164)";
  if (!E164.test(t)) return "Invalid E.164 number (e.g. +919876543210)";
  return null;
}

export type BulkDialRow = {
  to_number: string;
  customer_name: string;
  company_name: string;
};

export function parseBulkCsv(text: string): { rows: BulkDialRow[]; errors: string[] } {
  const errors: string[] = [];
  const lines = text
    .trim()
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return { rows: [], errors: ["Paste at least one row"] };

  const rows: BulkDialRow[] = [];
  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split(/[,\t]/).map((p) => p.trim());
    const to_number = parts[0] ?? "";
    const customer_name = parts[1] || "there";
    const company_name = parts[2] || "your team";
    const err = e164Error(to_number);
    if (err) errors.push(`Line ${i + 1}: ${err}`);
    rows.push({ to_number, customer_name, company_name });
  }
  return { rows, errors };
}