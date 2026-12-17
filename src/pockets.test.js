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

import { weeklyNeeded, requestEmergencyUnlock, cancelEmergencyUnlock, emergencyUnlockReady, certificateReady, POCKET_TEMPLATES } from "./pockets.js";

test("save helper spreads remaining over weeks, rounding up", () => {
  const p = createPocket({ id: "r", name: "Rent", target: 600n });
  deposit(p, 420n);
  assert.equal(weeklyNeeded(p, 4 * 604800, 0), 45n);
  deposit(p, 180n);
  assert.equal(weeklyNeeded(p, 4 * 604800, 0), 0n);
});

test("emergency unlock waits 24h and can be cancelled", () => {
  const p = createPocket({ id: "e", name: "Emergency", target: 100n, lockUntil: 999999 });
  deposit(p, 50n);
  requestEmergencyUnlock(p, 1000);
  assert.equal(emergencyUnlockReady(p, 1000 + 3600), false);
  assert.equal(emergencyUnlockReady(p, 1000 + 24 * 3600), true);
  cancelEmergencyUnlock(p);
  assert.equal(emergencyUnlockReady(p, 1000 + 48 * 3600), false);
});

test("certificate only when goal target met; templates exist", () => {
  const p = createPocket({ id: "c", name: "School", target: 100n });
  deposit(p, 99n); assert.equal(certificateReady(p), false);
  deposit(p, 1n); assert.equal(certificateReady(p), true);
  assert.ok(POCKET_TEMPLATES.length >= 4);
});
