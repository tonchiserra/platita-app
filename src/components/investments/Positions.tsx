import { Box, Delta, Money, Section } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { assetTypeLabel } from "@/lib/constants/labels";
import { formatPercent } from "@/lib/utils/format";
import { splitFundClass } from "@/lib/utils/fund-name";
import type { PesoBook, PortfolioSummary, Position } from "@/lib/utils/portfolio";
import { PriceButton } from "./PortfolioClient";
import s from "./investments.module.css";

const SOURCE_LABEL = { crypto: "Binance", market: "BYMA · data912", fund: "CAFCI · ArgentinaDatos", manual: "Manual" } as const;

/**
 * Nominal pesos first: what was paid against what it is worth today, like the
 * chart. The dollar result, at the blue of each purchase, stays underneath.
 * In plain words on purpose: "realizado / sin realizar" meant nothing to the user.
 */
export function PortfolioSummaryBoxes({ summary, pesos }: { summary: PortfolioSummary; pesos: PortfolioSummary }) {
  const winning = pesos.unrealizedUsd >= 0;
  return (
    <div className={s.summary}>
      <Box tone={winning ? "up" : "down"} className={s.stat}>
        <span className={s.statLabel}>{winning ? "Vas ganando" : "Vas perdiendo"}</span>
        <Money className={s.statValue} value={pesos.unrealizedUsd} currency="ARS" signed />
        <span className={s.statSub}>Si vendieras todo hoy</span>
        <span className={s.statSub}>
          En dólares: <Money value={summary.unrealizedUsd} currency="USD" decimals={0} signed /> <Delta value={summary.unrealizedPct} />
        </span>
      </Box>
      <Box tone="grey" className={s.stat}>
        <span className={s.statLabel}>Pagaste</span>
        <Money className={s.statValue} value={pesos.costUsd} currency="ARS" />
        <span className={s.statSub}>Por lo que tenés hoy</span>
        <span className={s.statSub}>
          En dólares: <Money value={summary.costUsd} currency="USD" decimals={0} />
        </span>
      </Box>
      <Box tone="grey" className={s.stat}>
        <span className={s.statLabel}>{pesos.realizedUsd >= 0 ? "Ya ganaste" : "Ya perdiste"}</span>
        <Money className={s.statValue} value={pesos.realizedUsd} currency="ARS" signed={pesos.realizedUsd !== 0} />
        <span className={s.statSub}>{pesos.realizedUsd !== 0 ? "Con lo que vendiste" : "Todavía no vendiste nada"}</span>
        {summary.realizedUsd !== 0 && (
          <span className={s.statSub}>
            En dólares: <Money value={summary.realizedUsd} currency="USD" decimals={0} signed />
          </span>
        )}
      </Box>
    </div>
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
  index,
  manual,
  manualAvailable,
}: {
  /** The position in dollars. */
  position: Position;
  /** The same position in the currency it is traded in. */
  own: Position;
  currency: "ARS" | "USD";
  index: number;
  manual: ManualPrice | null;
  manualAvailable: boolean;
}) {
  const inPesos = currency === "ARS";
  // Prices per unit: two decimals, and more for a dollar price under 10.
  const unitDecimals = (n: number) => (!inPesos && n < 10 ? 4 : 2);
  const { name, share } = p.assetType === "fund" ? splitFundClass(p.asset) : { name: p.asset, share: null };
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
            <span>{formatPercent(p.weight, { signed: false, decimals: p.weight < 1 ? 1 : 0 })} de la cartera</span>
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
            {own.realizedUsd !== 0 && (
              <div>
                <dt>{own.realizedUsd > 0 ? "Ya ganaste vendiendo" : "Ya perdiste vendiendo"}</dt>
                <dd>
                  <Money value={Math.abs(own.realizedUsd)} currency={currency} decimals={0} />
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
  manual,
  manualAvailable,
}: {
  positions: Position[];
  pesos: PesoBook;
  manual: Map<string, ManualPrice>;
  manualAvailable: boolean;
}) {
  const open = positions.filter((p) => !p.closed);
  const closed = positions.filter((p) => p.closed);
  // Each position in the currency it is traded in. The dollar book is the base;
  // the peso one has the same positions with pesos in its amounts.
  const inOwn = (p: Position) => {
    const own = pesos.traded.has(p.key) ? pesos.positions.get(p.key) : undefined;
    return own ? { own, currency: "ARS" as const } : { own: p, currency: "USD" as const };
  };

  return (
    <Section label="Posiciones" title="Lo que tenés">
      {open.length === 0 ? (
        <p className="muted">No tenés posiciones abiertas.</p>
      ) : (
        <div className={s.positions}>
          {open.map((p, index) => (
            <PositionCard key={p.key} position={p} {...inOwn(p)} index={index} manual={manual.get(p.key) ?? null} manualAvailable={manualAvailable} />
          ))}
        </div>
      )}
      {closed.length > 0 && (
        <>
          <p className={s.closedTitle}>Lo que ya vendiste</p>
          <ul className={s.closed}>
            {closed.map((p) => {
              const { own, currency } = inOwn(p);
              return (
                <li key={p.key} className={s.closedRow}>
                  <span>{p.asset}</span>
                  <span>
                    {own.realizedUsd >= 0 ? "Ganaste" : "Perdiste"}{" "}
                    <Money className={own.realizedUsd >= 0 ? s.in : s.out} value={Math.abs(own.realizedUsd)} currency={currency} decimals={0} />
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Section>
  );
}
