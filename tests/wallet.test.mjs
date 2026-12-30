import { test } from "node:test";
import assert from "node:assert/strict";
import { allowedOrigins, checkoutAttempt, checkoutError, finishAttempt, hostedUrl, validPurchaseId } from "../src/lib/checkout.ts";
import { decimalAmount, minorUnits } from "../src/lib/walletMoney.ts";

function tab() {
  const items = new Map();
  return {
    getItem: key => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: key => items.delete(key),
  };
}

test("currency amounts round-trip without converting package credits into money", () => {
  for (const [currency, text, units] of [
    ["USD", "10.01", 1001],
    ["JPY", "3", 3],
    ["KWD", "0.001", 1],
    ["USD", "90071992547409.91", Number.MAX_SAFE_INTEGER],
  ]) {
    assert.equal(minorUnits(text, currency, Number.MAX_SAFE_INTEGER), units);
    assert.equal(decimalAmount(units, currency), text);
  }
  assert.equal(decimalAmount(-1, "USD"), "-0.01");
});

test("non-positive, fractional minor units and unsafe inputs are rejected", () => {
  for (const value of ["0", "-2", "0.001", "1e3", "90071992547409.92", ""]) {
    assert.throws(() => minorUnits(value, "USD", Number.MAX_SAFE_INTEGER));
  }
  assert.throws(() => minorUnits("1.1", "JPY"));
  assert.throws(() => minorUnits("10000000.01", "USD"));
});

test("only explicitly allowed HTTPS hosted checkout origins can receive a redirect", () => {
  const allowed = allowedOrigins("http://pay.test,https://pay.test,https://other.test/session, javascript:void(0)");
  assert.deepEqual(allowed, ["https://pay.test"]);
  assert.equal(hostedUrl("https://pay.test/session?id=a", allowed), "https://pay.test/session?id=a");
  for (const url of ["https://pay.test.evil.test", "https://pay.test:8443", "http://pay.test",
    "https://user:pass@pay.test", "//pay.test", "javascript:void(0)"]) {
    assert.equal(hostedUrl(url, allowed), null);
  }
  assert.equal(hostedUrl("https://pay.test", allowedOrigins("")), null);
});

test("same-tab retries send only the reviewed plan and version and reuse the original key", () => {
  const storage = tab();
  const attempt = (account = "a:user", version = 1) => checkoutAttempt(storage, account, "plan", version);
  const first = attempt();
  assert.deepEqual(first.body, {planId: "plan", planVersion: 1});
  assert.equal(attempt().idempotencyKey, first.idempotencyKey);
  assert.notEqual(attempt("b:user").idempotencyKey, first.idempotencyKey);
  assert.notEqual(attempt("a:other").idempotencyKey, first.idempotencyKey);
  assert.notEqual(attempt("a:user", 2).idempotencyKey, first.idempotencyKey);
  const purchase = crypto.randomUUID();
  first.remember(purchase);
  finishAttempt(storage, "b:user", purchase);
  finishAttempt(storage, "a:user", crypto.randomUUID());
  assert.equal(attempt().idempotencyKey, first.idempotencyKey);
  finishAttempt(storage, "a:user", purchase);
  assert.notEqual(attempt().idempotencyKey, first.idempotencyKey);
});

test("invalid purchase links are rejected and ownership errors hide other tenant details", () => {
  assert.ok(validPurchaseId(crypto.randomUUID()));
  assert.equal(validPurchaseId("../other"), false);
  for (const status of [403, 404]) {
    assert.doesNotMatch(checkoutError({status, data: {detail: "another tenant"}}), /another tenant/);
  }
});
