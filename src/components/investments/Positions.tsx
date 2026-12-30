import { Badge, Box, Delta, Money, Section } from "@/components/ui";
import { assetTypeLabel } from "@/lib/constants/labels";
import { formatPercent } from "@/lib/utils/format";
import type { PesoBook, PortfolioSummary, Position } from "@/lib/utils/portfolio";
import { PriceButton } from "./PortfolioClient";
import s from "./investments.module.css";

const SOURCE_LABEL = { crypto: "Binance", market: "BYMA · data912", fund: "CAFCI · ArgentinaDatos", manual: "Manual" } as const;

/**
 * Nominal pesos first: what was paid against what it is worth today, like the
 * chart. The dollar result, at the blue of each purchase, stays underneath.
 */
export function PortfolioSummaryBoxes({ summary, pesos }: { summary: PortfolioSummary; pesos: PortfolioSummary }) {
  return (
    <div className={s.summary}>
      <Box tone="grey" className={s.stat}>
        <span className={s.statLabel}>Invertido hoy</span>
        <Money className={s.statValue} value={pesos.costUsd} currency="ARS" />
        <Money className={s.statSub} value={summary.costUsd} currency="USD" decimals={0} />
      </Box>
      <Box tone={pesos.unrealizedUsd >= 0 ? "up" : "down"} className={s.stat}>
        <span className={s.statLabel}>Resultado sin realizar</span>
        <Money className={s.statValue} value={pesos.unrealizedUsd} currency="ARS" signed />
        <span className={s.statSub}>
          En dólares: <Money value={summary.unrealizedUsd} currency="USD" decimals={0} signed /> <Delta value={summary.unrealizedPct} />
        </span>
      </Box>
      <Box tone="grey" className={s.stat}>
        <span className={s.statLabel}>Resultado realizado</span>
        <Money className={s.statValue} value={pesos.realizedUsd} currency="ARS" signed />
        <span className={s.statSub}>
          <Money value={summary.realizedUsd} currency="USD" decimals={0} signed /> · por ventas
        </span>
      </Box>
    </div>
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
  manual: Map<string, { price: number; currency: string }>;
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
  const units = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: n < 1 ? 8 : 4 });

  return (
    <Section label="Posiciones" title="Lo que tenés">
      {open.length === 0 ? (
        <p className="muted">No tenés posiciones abiertas.</p>
      ) : (
        <div className={s.positions}>
          {open.map((p, index) => {
            const { own, currency } = inOwn(p);
            const inPesos = currency === "ARS";
            // Prices per unit: two decimals, and more for a dollar price under 10.
            const unit = (n: number) => (!inPesos && n < 10 ? 4 : 2);
            return (
            <article key={p.key} className={s.position} style={{ "--i": Math.min(index, 8) } as React.CSSProperties}>
              <div className={s.posHead}>
                <div className={s.posName}>
                  <span className={s.posAsset}>{p.asset}</span>
                  <Badge>{assetTypeLabel(p.assetType)}</Badge>
                </div>
                <span className={s.posWeight}>{formatPercent(p.weight, { signed: false, decimals: 0 })} de la cartera</span>
              </div>
              <div className={s.bar} aria-hidden="true">
                <div className={s.barFill} style={{ width: `${Math.max(2, p.weight)}%` }} />
              </div>
              <div className={s.posValue}>
                {own.valueUsd !== null ? (
                  <Money className={s.posFigure} value={own.valueUsd} currency={currency} decimals={own.valueUsd < 100 ? 2 : 0} />
                ) : (
                  <span className={s.posFigure}>Sin precio</span>
                )}
                {own.unrealizedUsd !== null && (
                  <span>
                    <Money value={own.unrealizedUsd} currency={currency} decimals={0} signed /> <Delta value={own.unrealizedPct} />
                  </span>
                )}
              </div>
              {inPesos && p.unrealizedUsd !== null && (
                <div className={s.posOther}>
                  <span>En dólares</span>
                  <span>
                    <Money value={p.unrealizedUsd} currency="USD" decimals={0} signed /> <Delta value={p.unrealizedPct} />
                  </span>
                </div>
              )}
              <dl className={s.facts}>
                <div className={s.fact}>
                  <dt>Unidades</dt>
                  <dd>{units(p.units)}</dd>
                </div>
                <div className={s.fact}>
                  <dt>Invertido</dt>
                  <dd>
                    <Money value={own.costUsd} currency={currency} decimals={0} />
                  </dd>
                </div>
                <div className={s.fact}>
                  <dt>Costo promedio</dt>
                  <dd>{own.avgCostUsd !== null ? <Money value={own.avgCostUsd} currency={currency} decimals={unit(own.avgCostUsd)} /> : "—"}</dd>
                </div>
                <div className={s.fact}>
                  <dt>Precio actual</dt>
                  <dd>{own.priceUsd !== null ? <Money value={own.priceUsd} currency={currency} decimals={unit(own.priceUsd)} /> : "—"}</dd>
                </div>
                {own.realizedUsd !== 0 && (
                  <div className={s.fact}>
                    <dt>Realizado</dt>
                    <dd>
                      <Money value={own.realizedUsd} currency={currency} decimals={0} signed />
                    </dd>
                  </div>
                )}
              </dl>
              <div className={s.posFoot}>
                <span>
                  {p.priceSource ? SOURCE_LABEL[p.priceSource] : "Sin cotización"}
                  {p.priceChange !== null && p.priceSource === "market" && <> · hoy {formatPercent(p.priceChange)}</>}
                </span>
                <PriceButton asset={p.asset} assetType={p.assetType} current={manual.get(p.key) ?? null} available={manualAvailable} quoted={p.priceSource !== null && p.priceSource !== "manual"} />
              </div>
            </article>
            );
          })}
        </div>
      )}
      {closed.length > 0 && (
        <>
          <p className={s.closedTitle}>Posiciones cerradas</p>
          <ul className={s.closed}>
            {closed.map((p) => {
              const { own, currency } = inOwn(p);
              return (
                <li key={p.key} className={s.closedRow}>
                  <span>{p.asset}</span>
                  <span>
                    Realizado <Money value={own.realizedUsd} currency={currency} decimals={0} signed />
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
