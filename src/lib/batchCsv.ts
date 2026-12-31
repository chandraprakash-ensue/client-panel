export function parseBatchCsv(input: string) {
  const targets: {toNumber: string; customerName?: string; companyName?: string}[] = [];
  const errors: string[] = [];
  const seen = new Map<string, number>();
  const lines = input.replace(/^\uFEFF/, "").split(/\r?\n/);
  for (const [index, raw] of lines.entries()) {
    const line = raw.trim();
    if (!line) continue;
    const fields: string[] = [];
    let value = "", quoted = false, closed = false, invalid = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (quoted && line[i + 1] === '"') {
          value += '"';
          i++;
        } else if (quoted) {
          closed = true;
          quoted = false;
        } else if (!value.trim() && !closed) {
          quoted = true;
        } else invalid = true;
      } else if (!quoted && (char === "," || char === "\t")) {
        fields.push(value.trim());
        closed = false;
        value = "";
      } else if (closed && char.trim()) invalid = true;
      else value += char;
    }
    fields.push(value.trim());
    const [toNumber, customerName, companyName] = fields;
    if (!targets.length && !errors.length && /^(phone|to_number|tonumber)$/i.test(toNumber)) continue;
    const row = index + 1;
    if (invalid || quoted || fields.length > 3) errors.push("Line " + row + " has invalid CSV fields.");
    else if (!/^\+[1-9]\d{6,14}$/.test(toNumber)) errors.push("Line " + row + " needs an international phone number.");
    else if (seen.has(toNumber)) errors.push("Line " + row + " repeats line " + seen.get(toNumber) + ".");
    else if (fields.some(field => field.length > 200)) errors.push("Line " + row + " exceeds 200 characters per field.");
    else {
      seen.set(toNumber, row);
      targets.push({toNumber, customerName: customerName || undefined, companyName: companyName || undefined});
    }
  }
  if (targets.length > 100) errors.push("Use at most 100 numbers per batch.");
  return {targets, errors};
}
