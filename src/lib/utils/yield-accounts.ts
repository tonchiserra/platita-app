/**
 * Accounts that pay interest. Pure and import-free, so it is testable on its
 * own. They are kept apart from the portfolio: money goes in and out daily, so
 * a percentage over "what was invested" would mean nothing.
 */

export interface YieldAccount {
  id: string;
  name: string;
  platform_id: string | null;
  currency: "ARS" | "USD";
  balance: number;
  /** Interest credited since `earned_since`, or since the beginning. */
  earned: number;
  earned_since: string | null;
  /** Nominal annual rate, percent. */
  rate: number | null;
  updated_at: string;
}

/** What the balance pays in a month at its nominal rate, in its own currency. */
export function monthlyYield(account: Pick<YieldAccount, "balance" | "rate">): number | null {
  return account.rate === null ? null : (account.balance * account.rate) / 100 / 12;
}

/** Every account together, in pesos at `usdRate`. Null when dollars can't be converted. */
export function yieldTotals(accounts: readonly YieldAccount[], usdRate: number): { balanceArs: number; monthlyArs: number } | null {
  if (!(usdRate > 0) && accounts.some((a) => a.currency === "USD")) return null;
  const ars = (n: number, currency: string) => (currency === "USD" ? n * usdRate : n);
  return {
    balanceArs: accounts.reduce((sum, a) => sum + ars(a.balance, a.currency), 0),
    monthlyArs: accounts.reduce((sum, a) => sum + ars(monthlyYield(a) ?? 0, a.currency), 0),
  };
}

/**
 * Reads an amount in either format: `1.234.567,92`, as Brubank writes it, or
 * `1,234,567.92`, as Lemon does. The last separator is the decimal one when
 * both appear; repeated separators of one kind are thousands, and so is a
 * single dot before exactly three digits (`123.456`). Null when it is not a
 * number of zero or more.
 */
export function readBalance(text: string): number | null {
  let t = text.replace(/[\s$]/g, "");
  if (!/^\d[\d.,]*$/.test(t)) return null;
  const comma = t.lastIndexOf(",");
  const dot = t.lastIndexOf(".");
  const count = (c: string) => t.split(c).length - 1;
  if (comma >= 0 && dot >= 0) t = comma > dot ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  else if (count(",") > 1) t = t.replace(/,/g, "");
  else if (count(".") > 1 || /^[1-9]\d{0,2}\.\d{3}$/.test(t)) t = t.replace(/\./g, "");
  else t = t.replace(",", ".");
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
