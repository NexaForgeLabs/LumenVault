// Pocket logic shared by the web app and mirrored by the Soroban vault.
// Amounts are integer stroops (1 unit = 10^7 stroops) to avoid float drift.

export const STROOPS = 10_000_000n;

export function createPocket({ id, name, kind = "goal", target = 0n, lockUntil = 0, capPerPeriod = 0n, periodSeconds = 0 }) {
  if (!id || !name) throw new Error("pocket id and name required");
  if (!["goal", "allowance", "free"].includes(kind)) throw new Error(`unknown pocket kind: ${kind}`);
  return { id, name, kind, target: BigInt(target), lockUntil, capPerPeriod: BigInt(capPerPeriod), periodSeconds, balance: 0n, drawnThisPeriod: 0n, periodStart: 0 };
}

export function deposit(pocket, amount) {
  amount = BigInt(amount);
  if (amount <= 0n) throw new Error("deposit must be positive");
  pocket.balance += amount;
  return pocket;
}

export function progress(pocket) {
  if (pocket.target <= 0n) return 1;
  const ratio = Number(pocket.balance) / Number(pocket.target);
  return Math.min(1, Math.max(0, ratio));
}

export function canWithdraw(pocket, amount, nowSeconds) {
  amount = BigInt(amount);
  if (amount <= 0n || amount > pocket.balance) return { ok: false, reason: "insufficient" };
  if (pocket.kind === "goal" && pocket.lockUntil > nowSeconds && pocket.balance < pocket.target)
    return { ok: false, reason: "locked" };
  if (pocket.kind === "allowance" && pocket.capPerPeriod > 0n) {
    const periodElapsed = pocket.periodSeconds > 0 && nowSeconds - pocket.periodStart >= pocket.periodSeconds;
    const drawn = periodElapsed ? 0n : pocket.drawnThisPeriod;
    if (drawn + amount > pocket.capPerPeriod) return { ok: false, reason: "cap_exceeded" };
  }
  return { ok: true };
}

export function withdraw(pocket, amount, nowSeconds) {
  const check = canWithdraw(pocket, amount, nowSeconds);
  if (!check.ok) throw new Error(`withdraw refused: ${check.reason}`);
  amount = BigInt(amount);
  if (pocket.kind === "allowance" && pocket.periodSeconds > 0 && nowSeconds - pocket.periodStart >= pocket.periodSeconds) {
    pocket.periodStart = nowSeconds;
    pocket.drawnThisPeriod = 0n;
  }
  pocket.balance -= amount;
  pocket.drawnThisPeriod += amount;
  return pocket;
}

// Round an incoming amount up to the next whole unit; the difference is saved.
export function roundUpSaving(amountStroops, unitStroops = STROOPS) {
  const amount = BigInt(amountStroops), unit = BigInt(unitStroops);
  const remainder = amount % unit;
  return remainder === 0n ? 0n : unit - remainder;
}

// --- Save helper: weekly amount needed to hit a goal by a date ---
export function weeklyNeeded(pocket, targetDateSeconds, nowSeconds) {
  const remaining = pocket.target > pocket.balance ? pocket.target - pocket.balance : 0n;
  if (remaining === 0n) return 0n;
  const weeks = Math.max(1, Math.ceil((targetDateSeconds - nowSeconds) / 604800));
  return (remaining + BigInt(weeks) - 1n) / BigInt(weeks);
}

// --- Emergency unlock: request, wait, cancel anytime during the wait ---
export const EMERGENCY_WAIT_SECONDS = 24 * 3600;
export function requestEmergencyUnlock(pocket, nowSeconds) {
  pocket.emergencyUnlockAt = nowSeconds + EMERGENCY_WAIT_SECONDS;
  return pocket.emergencyUnlockAt;
}
export function cancelEmergencyUnlock(pocket) { pocket.emergencyUnlockAt = 0; }
export function emergencyUnlockReady(pocket, nowSeconds) {
  return !!pocket.emergencyUnlockAt && nowSeconds >= pocket.emergencyUnlockAt;
}

// --- Goal certificate eligibility: target met ---
export function certificateReady(pocket) {
  return pocket.kind === "goal" && pocket.target > 0n && pocket.balance >= pocket.target;
}

export const POCKET_TEMPLATES = [
  { name: "🏠 Rent", kind: "goal", target: 500 },
  { name: "🎓 School fees", kind: "goal", target: 300 },
  { name: "🏪 Business stock", kind: "goal", target: 400 },
  { name: "🆘 Emergency", kind: "goal", target: 200 },
  { name: "👩 Family allowance", kind: "allowance", target: 50 },
];
