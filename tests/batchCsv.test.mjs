import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBatchCsv } from "../src/lib/batchCsv.ts";

test("CSV preserves quoted values and skips the header and blank lines", () => {
  const input = 'phone,customer,company\r\n+12025550101,"Test, User","A ""B"""\r\n\r\n+12025550102';
  const {targets, errors} = parseBatchCsv(input);
  assert.deepEqual(errors, []);
  assert.equal(targets.length, 2);
  assert.equal(targets[0].customerName, "Test, User");
  assert.equal(targets[0].companyName, 'A "B"');
});

test("duplicate numbers retain source line references", () => {
  const {errors} = parseBatchCsv("+12025550101\n\n+12025550101");
  assert.deepEqual(errors, ["Line 3 repeats line 1."]);
});

test("invalid numbers, malformed quotes and excessive batches are rejected", () => {
  assert.equal(parseBatchCsv('no number\n+12025550101,"invalid').errors.length, 2);
  const rows = Array.from({length: 101}, (_, i) => "+1202555" + (1000 + i));
  assert.equal(parseBatchCsv(rows.join("\n")).errors.length, 1);
});
