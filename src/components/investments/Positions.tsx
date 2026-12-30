import { Box, Delta, Money, Section } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { ChartCard, chartVars } from "@/components/charts/Charts";
import { Donut } from "@/components/charts/Donut";
import { assetTypeLabel } from "@/lib/constants/labels";
import { formatDayMonth, formatPercent } from "@/lib/utils/format";
import { splitFundClass } from "@/lib/utils/fund-name";
import type { PesoBook, PortfolioSummary, Position } from "@/lib/utils/portfolio";
import { PriceButton } from "./PortfolioClient";
import s from "./investments.module.css";

const SOURCE_LABEL = { crypto: "Binance", market: "BYMA · data912", fund: "CAFCI · ArgentinaDatos", manual: "Manual" } as const;

/**
 * Nominal pesos first: what was paid against what it is worth today, like the
 * chart. The dollar result, at the blue of each purchase, stays underneath.
 * Only what is held today: results of past sales are left out (user request).
 */
export function PortfolioSummaryBoxes({ summary, pesos, hasAccounts, hasFees }: { summary: PortfolioSummary; pesos: PortfolioSummary; hasAccounts?: boolean; hasFees?: boolean }) {
  if (pesos.costUsd <= 0) return null;
  const winning = pesos.unrealizedUsd >= 0;
  const leftOut = [hasAccounts && "las cuentas", hasFees && "las comisiones"].filter(Boolean);
  return (
    <div className={s.summary}>
      <Box tone={winning ? "up" : "down"} className={s.stat}>
        <span className={s.statLabel}>{winning ? "Vas ganando" : "Vas perdiendo"}</span>
        <Money className={s.statValue} value={pesos.unrealizedUsd} currency="ARS" signed />
        <span className={s.statSub}>
          <Delta value={pesos.unrealizedPct} /> si vendieras todo hoy
        </span>
        <span className={s.statSub}>
          En dólares: <Money value={summary.unrealizedUsd} currency="USD" decimals={0} signed /> <Delta value={summary.unrealizedPct} />
        </span>
      </Box>
      <Box tone="grey" className={s.stat}>
        <span className={s.statLabel}>Pagaste</span>
        <Money className={s.statValue} value={pesos.costUsd} currency="ARS" />
        <span className={s.statSub}>{leftOut.length > 0 ? `Por tus inversiones, sin contar ${leftOut.join(" ni ")}` : "Por lo que tenés hoy"}</span>
        <span className={s.statSub}>
          En dólares: <Money value={summary.costUsd} currency="USD" decimals={0} />
        </span>
      </Box>
    </div>
  );
}

const splitName = (p: Position) => (p.assetType === "fund" ? splitFundClass(p.asset) : { name: p.asset, share: null });

/**
 * How today's portfolio is shared out, in pesos, interest accounts included. Colours go by size, because
 * the palette is only safe for colour blindness between neighbouring slots;
 * from the seventh holding on they share the neutral one.
 */
export function PortfolioDonut({
  positions,
  pesos,
  accounts = [],
}: {
  positions: Position[];
  pesos: PesoBook;
  /** Interest accounts, already in pesos. */
  accounts?: { key: string; label: string; value: number }[];
}) {
  const parts = positions
    .filter((p) => !p.closed)
    .map((p) => {
      const own = pesos.positions.get(p.key);
      // Without a price it counts at cost, like in the portfolio's value.
      return { key: p.key, label: splitName(p).name, value: own?.valueUsd ?? own?.costUsd ?? 0 };
    })
    .concat(accounts)
    .sort((a, b) => b.value - a.value)
    .map((x, i) => ({ ...x, color: chartVars.slots[Math.min(i, 6)] }));
  // One holding is the whole: there is nothing to compare.
  if (parts.length < 2) return null;
  return (
    <ChartCard title="Cómo se reparte" subtitle="Cuánto pesa cada parte de tu cartera, a su valor de hoy.">
      <Donut parts={parts} label="Cartera de hoy, parte por parte" listLabel="Partes de la cartera, de mayor a menor" empty="Sin inversiones." />
    </ChartCard>
  );
}

/** The direction of a result, for the tint behind its percentage. */
const direction = (pct: number | null) => (pct === null || Math.abs(pct) < 0.05 ? "flat" : pct > 0 ? "up" : "down");

const formatUnits = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: n < 1 ? 8 : 4 });

type ManualPrice = { price: number; currency: string };

/**
 * Closed, a card answers what the holding is worth and whether it wins. A tap
 * opens how it got there: cost, price, the dollar result and the price source.
 */
function PositionCard({
  position: p,
  own,
  currency,
  weight,
  index,
  manual,
  manualAvailable,
}: {
  /** The position in dollars. */
  position: Position;
  /** The same position in the currency it is traded in. */
  own: Position;
  currency: "ARS" | "USD";
  /** Share of the whole portfolio, 0–100. */
  weight: number;
  index: number;
  manual: ManualPrice | null;
  manualAvailable: boolean;
}) {
  const inPesos = currency === "ARS";
  // Prices per unit: two decimals, and more for a dollar price under 10.
  const unitDecimals = (n: number) => (!inPesos && n < 10 ? 4 : 2);
  const { name, share } = splitName(p);
  const priced = own.valueUsd !== null;

  return (
    <article className={s.posCard} style={{ "--i": Math.min(index, 8) } as React.CSSProperties}>
      {/* A holding without a price opens by itself: loading one is what it needs. */}
      <details open={!priced}>
        <summary className={s.posSummary}>
          <span className={s.posTop}>
            <span className={s.posAsset}>{name}</span>
            <Icon name="chevronDown" size={20} className={s.posChevron} />
          </span>
          <span className={s.posMeta}>
            <span>
              {assetTypeLabel(p.assetType)}
              {share && <> · {share}</>} · {formatUnits(p.units)} u.
            </span>
            <span>{formatPercent(weight, { signed: false, decimals: weight < 1 ? 1 : 0 })} de la cartera</span>
          </span>
          <span className={s.posLine}>
            {own.valueUsd !== null ? (
              <Money className={s.posFigure} value={own.valueUsd} currency={currency} decimals={own.valueUsd < 100 ? 2 : 0} />
            ) : (
              <span className={s.posFigure}>Sin precio</span>
            )}
            {p.priceChange !== null && p.priceSource === "market" && (
              <span className={s.posAside}>
                Hoy <Delta value={p.priceChange} />
              </span>
            )}
          </span>
          {own.unrealizedUsd !== null && (
            <span className={s.posLine}>
              <span className={s.posResult} data-direction={direction(own.unrealizedPct)}>
                {own.unrealizedPct !== null && (
                  <span className={s.posPill}>
                    <Delta value={own.unrealizedPct} />
                  </span>
                )}
                <Money value={own.unrealizedUsd} currency={currency} decimals={0} signed />
              </span>
              {inPesos && p.unrealizedPct !== null && (
                <span className={s.posAside}>
                  En dólares <Delta value={p.unrealizedPct} />
                </span>
              )}
            </span>
          )}
        </summary>
        <div className={s.posDetail}>
          <dl className={s.posRows}>
            <div>
              <dt>Primera compra</dt>
              <dd>
                {formatDayMonth(p.heldSince)} {p.heldSince.slice(0, 4)}
              </dd>
            </div>
            <div>
              <dt>Pagaste en total</dt>
              <dd>
                <Money value={own.costUsd} currency={currency} decimals={0} />
              </dd>
            </div>
            {own.avgCostUsd !== null && (
              <div>
                <dt>Promedio por unidad</dt>
                <dd>
                  <Money value={own.avgCostUsd} currency={currency} decimals={unitDecimals(own.avgCostUsd)} />
                </dd>
              </div>
            )}
            {own.priceUsd !== null && (
              <div>
                <dt>Precio actual</dt>
                <dd>
                  <Money value={own.priceUsd} currency={currency} decimals={unitDecimals(own.priceUsd)} />
                </dd>
              </div>
            )}
            {inPesos && p.unrealizedUsd !== null && (
              <div>
                <dt>Resultado en dólares</dt>
                <dd>
                  <Money value={p.unrealizedUsd} currency="USD" decimals={0} signed />
                </dd>
              </div>
            )}
          </dl>
          <div className={s.posFoot}>
            <span>{p.priceSource ? SOURCE_LABEL[p.priceSource] : "Sin cotización"}</span>
            <PriceButton asset={p.asset} assetType={p.assetType} current={manual} available={manualAvailable} quoted={p.priceSource !== null && p.priceSource !== "manual"} />
          </div>
        </div>
      </details>
    </article>
  );
}

export function PositionCards({
  positions,
  pesos,
  share = 1,
  hasFees,
  manual,
  manualAvailable,
}: {
  positions: Position[];
  pesos: PesoBook;
  /** Part of the portfolio that is positions, 0–1; the rest is interest accounts. */
  share?: number;
  /** Some operation carries a fee, which the results leave out. */
  hasFees?: boolean;
  manual: Map<string, ManualPrice>;
  manualAvailable: boolean;
}) {
  const open = positions.filter((p) => !p.closed);
  // Each position in the currency it is traded in. The dollar book is the base;
  // the peso one has the same positions with pesos in its amounts.
  const inOwn = (p: Position) => {
    const own = pesos.traded.has(p.key) ? pesos.positions.get(p.key) : undefined;
    return own ? { own, currency: "ARS" as const } : { own: p, currency: "USD" as const };
  };

  return (
    <Section label="Posiciones" title="Lo que tenés">
      {open.length === 0 ? (
        <p className="muted">No tenés inversiones en este momento.</p>
      ) : (
        <>
          <p className="muted">Lo que gana o pierde cada una desde que la compraste{hasFees && ", sin contar las comisiones"}.</p>
          <div className={s.positions}>
            {open.map((p, index) => (
              <PositionCard key={p.key} position={p} {...inOwn(p)} weight={p.weight * share} index={index} manual={manual.get(p.key) ?? null} manualAvailable={manualAvailable} />
            ))}
          </div>
        </>
      )}
    </Section>
  );
}
