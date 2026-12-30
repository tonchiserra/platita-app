import { fundMonthlyCloses, fundSlug, parseFundQuote } from "@/lib/api/funds";
import { buildPesoResults, sumPesoResults, type Operation } from "@/lib/utils/portfolio";

let pass = 0, fail = 0;
const check = (n: string, c: boolean, x = "") => {
  if (c) { pass++; console.log("  ok   " + n); }
  else { fail++; console.log("  FAIL " + n + (x ? "  << " + x : "")); }
};
const section = (n: string) => console.log("\n" + n);
const near = (a: number | null | undefined, b: number) => a !== null && a !== undefined && Math.abs(a - b) < 1e-6;

section("slug");
check("accents, dash and class", fundSlug("SBS Renta Dólar Argentina - Clase A") === "sbs-renta-dolar-argentina-clase-a");
check("spacing and case don't matter", fundSlug("  sbs acciones argentina  -  CLASE A ") === "sbs-acciones-argentina-clase-a");

section("cotización");
{
  const ars = parseFundQuote({ fecha: "2026-12-28", moneda: "Peso Argentino", rendimientos: { valorCuotaparte: 1398885.008 } });
  check("the published value is per 1,000 shares", near(ars?.price, 1398.885008));
  check("pesos", ars?.currency === "ARS");
  check("dollars", parseFundQuote({ moneda: "Dolar Estadounidense", rendimientos: { valorCuotaparte: 1379.324 } })?.currency === "USD");
  check("an unknown currency has no price", parseFundQuote({ moneda: "Euro", rendimientos: { valorCuotaparte: 1000 } }) === null);
  check("a missing value has no price", parseFundQuote({ moneda: "Peso Argentino", rendimientos: null }) === null);
}

section("cierres mensuales");
{
  const historico = [
    { fecha: "2026-02-27", valorCuotaparte: 3000 },
    { fecha: "2026-01-05", valorCuotaparte: 1000 },
    { fecha: "2026-01-30", valorCuotaparte: 2000 },
    { fecha: "2026-02-28", valorCuotaparte: null },
    { fecha: "2025-12-30", valorCuotaparte: 500 },
  ];
  const closes = fundMonthlyCloses({ historico }, "2026-01");
  check("last value of the month, whatever the order", closes?.get("2026-01") === 2 && closes?.get("2026-02") === 3);
  check("earlier months are left out", closes?.has("2025-12") === false);
  check("no rows is null", fundMonthlyCloses({}, "2026-01") === null);
}

section("resultado en pesos");
{
  const op = (asset: string, side: "buy" | "sell", units: number, total: number, currency: string): Operation =>
    ({ date: "2026-01-10", asset, asset_type: "cedear", side, units, total_amount: total, currency });
  const ops = [
    op("TSLA", "buy", 2, 80_000, "ARS"),
    op("TSLA", "buy", 2, 120_000, "ARS"),
    op("TSLA", "sell", 1, 60_000, "ARS"),
    op("QQQ", "buy", 1, 50_000, "ARS"),
    op("qqq", "buy", 1, 30, "USD"),
    op("NU", "buy", 1, 10_000, "ARS"),
  ];
  const r = buildPesoResults(ops, { TSLA: { usd: 40, source: "market" }, QQQ: { usd: 35, source: "market" } }, 1500);
  const tsla = r.get("TSLA");
  check("cost is what was paid, in pesos", near(tsla?.costArs, 150_000));
  check("result at today's peso price", near(tsla?.unrealizedArs, 3 * 60_000 - 150_000));
  check("percent over cost", near(tsla?.unrealizedPct, 20));
  check("realized in pesos", near(tsla?.realizedArs, 10_000));
  check("anything touched in dollars is left out", !r.has("QQQ"));
  check("the total adds only priced positions", near(sumPesoResults(r)?.unrealizedArs, 30_000) && near(sumPesoResults(r)?.unrealizedPct, 20));
  check("nothing priced, no total", sumPesoResults(new Map()) === null);
  check("no price, no result", r.get("NU")?.unrealizedArs === null);
  check("no blue rate, no result", buildPesoResults(ops, { TSLA: { usd: 40, source: "market" } }, 0).get("TSLA")?.unrealizedArs === null);
}

console.log(`\n${pass} ok, ${fail} fail`);
process.exit(fail ? 1 : 0);
