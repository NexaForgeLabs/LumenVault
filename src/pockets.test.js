import { test } from "node:test";
import assert from "node:assert/strict";
import { createPocket, deposit, withdraw, canWithdraw, progress, roundUpSaving } from "./pockets.js";

test("goal pocket locks until target met or lock expires", () => {
  const p = createPocket({ id: "rent", name: "Rent", target: 100n, lockUntil: 1000 });
  deposit(p, 50n);
  assert.equal(canWithdraw(p, 10n, 500).reason, "locked");
  deposit(p, 50n); // target met
  assert.equal(canWithdraw(p, 10n, 500).ok, true);
  assert.equal(progress(p), 1);
});

test("allowance cap resets each period", () => {
  const p = createPocket({ id: "mum", name: "Mum", kind: "allowance", capPerPeriod: 30n, periodSeconds: 604800 });
  deposit(p, 100n);
  withdraw(p, 30n, 0);
  assert.equal(canWithdraw(p, 1n, 100).reason, "cap_exceeded");
  withdraw(p, 30n, 604800);
  assert.equal(p.balance, 40n);
});

test("round-up saving", () => {
  assert.equal(roundUpSaving(12_300_000n), 7_700_000n);
  assert.equal(roundUpSaving(20_000_000n), 0n);
});
