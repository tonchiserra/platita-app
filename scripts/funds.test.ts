import { fundMonthlyCloses, fundSlug, parseFundQuote } from "@/lib/api/funds";
import { splitFundClass } from "@/lib/utils/fund-name";
import { buildPesoBook, buildPositions, type Operation } from "@/lib/utils/portfolio";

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

section("nombre y clase");
{
  const split = splitFundClass("SBS Acciones Argentina - Clase A");
  check("the class goes apart", split.name === "SBS Acciones Argentina" && split.share === "Clase A");
  check("a dash inside the name stays", splitFundClass("Fondo A - B - Clase C").name === "Fondo A - B");
  check("a name without a class is kept whole", splitFundClass("Fondo Uno").name === "Fondo Uno" && splitFundClass("Fondo Uno").share === null);
}

section("cartera en pesos");
{
  const op = (asset: string, side: "buy" | "sell", units: number, total: number, currency: string): Operation =>
    ({ date: "2026-01-10", asset, asset_type: "cedear", side, units, total_amount: total, currency });
  const ops = [
    op("TSLA", "buy", 2, 80_000, "ARS"),
    op("TSLA", "buy", 2, 120_000, "ARS"),
    op("TSLA", "sell", 1, 60_000, "ARS"),
    op("QQQ", "buy", 1, 50_000, "ARS"),
    op("qqq", "buy", 1, 30, "USD"),
    op("FONDO", "buy", 10, 100, "USD"),
    op("NU", "buy", 1, 10_000, "ARS"),
  ];
  // The blue was 1000 that day and is 1500 today.
  const toArs = (o: Operation) => (o.currency === "USD" ? o.total_amount * 1000 : o.total_amount);
  const toUsd = (o: Operation) => (o.currency === "ARS" ? o.total_amount / 1000 : o.total_amount);
  const prices = { TSLA: { usd: 40, source: "market" as const }, FONDO: { usd: 11, source: "fund" as const } };
  const book = buildPesoBook(ops, toArs, prices, 1500);
  const tsla = book.positions.get("TSLA");
  check("cost is what was paid, in pesos", near(tsla?.costUsd, 150_000));
  check("result at today's peso price", near(tsla?.unrealizedUsd, 3 * 60_000 - 150_000));
  check("percent over cost", near(tsla?.unrealizedPct, 20));
  check("realized in pesos", near(tsla?.realizedUsd, 10_000));
  check("only what was always paid in pesos is a peso position", [...book.traded].sort().join() === "NU,TSLA");
  check("a dollar purchase enters at the blue of its date", near(book.positions.get("FONDO")?.costUsd, 100_000));
  check("no price, no result", book.positions.get("NU")?.unrealizedUsd === null);
  check("no blue rate, no result", buildPesoBook(ops, toArs, prices, 0).positions.get("TSLA")?.unrealizedUsd === null);
  const dollars = buildPositions(ops, toUsd, prices).positions.find((p) => p.key === "TSLA");
  check("the same position can win in pesos and lose in dollars", (tsla?.unrealizedUsd ?? 0) > 0 && (dollars?.unrealizedUsd ?? 0) < 0);
}

console.log(`\n${pass} ok, ${fail} fail`);
process.exit(fail ? 1 : 0);
