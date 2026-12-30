/**
 * Argentine mutual funds (FCI) from ArgentinaDatos (free, keyless).
 *
 * Verified against the live endpoints, where the docs are silent:
 * - `valorCuotaparte` is the value of **1,000 shares**, so one share is worth
 *   a thousandth of it.
 * - A fund is looked up by a slug of its full name, class included. Each class
 *   has its own value, so "SBS Acciones Argentina" alone finds nothing.
 * - Values arrive one or more business days late.
 *
 * They ask for at most one request every 3 hours per series.
 */

const BASE = "https://api.argentinadatos.com/v1/finanzas/fci/fondos";
const SHARES_PER_QUOTE = 1000;
const REVALIDATE = 10800;

/** `"SBS Renta Dólar Argentina - Clase A"` → `"sbs-renta-dolar-argentina-clase-a"`. */
export function fundSlug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface FundQuote {
  /** Price of one share. */
  price: number;
  currency: "ARS" | "USD";
  /** Day of the share value, `YYYY-MM-DD`. */
  date: string;
}

interface FundDetail {
  fecha?: string;
  moneda?: string;
  rendimientos?: { valorCuotaparte?: number | null } | null;
}

/** Null when the value is missing or the currency is not one the app converts. */
export function parseFundQuote(detail: FundDetail): FundQuote | null {
  const value = detail.rendimientos?.valorCuotaparte;
  if (!value || !(value > 0)) return null;
  const currency = detail.moneda === "Peso Argentino" ? "ARS" : detail.moneda === "Dolar Estadounidense" ? "USD" : null;
  if (!currency) return null;
  return { price: value / SHARES_PER_QUOTE, currency, date: detail.fecha ?? "" };
}

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { next: { revalidate: REVALIDATE } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Today's value of each fund. Names the service doesn't know are missing. */
export async function getFundQuotes(names: string[]): Promise<Record<string, FundQuote>> {
  const out: Record<string, FundQuote> = {};
  await Promise.all(
    names.map(async (name) => {
      const detail = await getJson<FundDetail>(`${BASE}/${fundSlug(name)}`);
      const quote = detail && parseFundQuote(detail);
      if (quote) out[name] = quote;
    })
  );
  return out;
}

interface FundHistory {
  historico?: { fecha: string; valorCuotaparte: number | null }[];
}

/** Last share value of each month, keyed `YYYY-MM`, in the fund's currency. */
export function fundMonthlyCloses(history: FundHistory, fromMonth: string): Map<string, number> | null {
  const rows = (history.historico ?? []).filter((r) => r.valorCuotaparte && r.fecha.slice(0, 7) >= fromMonth);
  if (rows.length === 0) return null;
  rows.sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
  return new Map(rows.map((r) => [r.fecha.slice(0, 7), r.valorCuotaparte! / SHARES_PER_QUOTE]));
}

export async function getFundMonthlyCloses(name: string, fromMonth: string): Promise<Map<string, number> | null> {
  const history = await getJson<FundHistory>(`${BASE}/${fundSlug(name)}/historico`);
  return history && fundMonthlyCloses(history, fromMonth);
}
