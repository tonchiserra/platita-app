import { balanceInArs, monthlyYield, readBalance, yieldTotals, type YieldAccount } from "@/lib/utils/yield-accounts";

let pass = 0, fail = 0;
const check = (n: string, c: boolean, x = "") => {
  if (c) { pass++; console.log("  ok   " + n); }
  else { fail++; console.log("  FAIL " + n + (x ? "  << " + x : "")); }
};
const near = (a: number | null | undefined, b: number) => a !== null && a !== undefined && Math.abs(a - b) < 1e-6;
const acc = (currency: "ARS" | "USD", balance: number, rate: number | null): YieldAccount =>
  ({ id: "x", name: "x", platform_id: null, currency, balance, earned: 0, earned_since: null, rate, updated_at: "2026-12-30T00:00:00Z" });

check("a month is a twelfth of the nominal rate", near(monthlyYield(acc("ARS", 1_200_000, 20)), 20_000));
check("no rate, no estimate", monthlyYield(acc("ARS", 1000, null)) === null);

check("a dollar balance counts at today's rate", balanceInArs(acc("USD", 10, null), 1500) === 15_000 && balanceInArs(acc("ARS", 10, null), 1500) === 10);
const t = yieldTotals([acc("ARS", 1_200_000, 20), acc("USD", 1200, 10), acc("ARS", 5000, null)], 1500);
check("balances add up in pesos", near(t?.balanceArs, 1_200_000 + 1_800_000 + 5000));
check("so do the monthly yields", near(t?.monthlyArs, 20_000 + 15_000));
check("dollars without a rate have no total", yieldTotals([acc("USD", 10, 10)], 0) === null);
check("pesos alone don't need one", near(yieldTotals([acc("ARS", 10, 0)], 0)?.balanceArs, 10));

check("Brubank's format", readBalance("$ 123.456,78") === 123456.78);
check("Lemon's format", readBalance("1,234,567.92") === 1234567.92);
check("decimal comma", readBalance("456,12") === 456.12);
check("decimal point", readBalance("456.12") === 456.12);
check("thousands only", readBalance("1.234.567") === 1234567 && readBalance("1,234,567") === 1234567);
check("one dot and three digits are thousands", readBalance("123.456") === 123456);
check("what the form writes back reads the same", readBalance("456,125") === 456.125 && readBalance("0.125") === 0.125);
check("zero is a balance", readBalance("0") === 0);
check("empty, words and negatives are not", [readBalance(""), readBalance("abc"), readBalance("-5")].every((v) => v === null));

console.log(`\n${pass} ok, ${fail} fail`);
process.exit(fail ? 1 : 0);
