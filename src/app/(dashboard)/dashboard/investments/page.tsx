import { Suspense } from "react";
import { Money, Section, Skeleton } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { Hero } from "@/components/dashboard/Hero";
import { NewOperationButton, OperationList } from "@/components/investments/PortfolioClient";
import { PerformanceCard } from "@/components/investments/PerformanceCard";
import { PortfolioDonut, PortfolioSummaryBoxes, PositionCards } from "@/components/investments/Positions";
import { YieldAccounts } from "@/components/investments/YieldAccounts";
import { getPlatforms, getYieldAccounts, hasSidesColumn } from "@/lib/data";
import { getPerformance, getPortfolio } from "@/lib/compute/portfolio";
import { currentMonthKey } from "@/lib/utils/format";
import { balanceInArs, yieldTotals } from "@/lib/utils/yield-accounts";
import s from "@/components/investments/investments.module.css";

export const metadata = { title: "Inversiones · Platita" };

export default function InvestmentsPage() {
  return (
    <>
      <h1 className="h1">Inversiones</h1>
      <Suspense fallback={<Skeleton height={520} />}>
        <PortfolioContent />
      </Suspense>
    </>
  );
}

async function PortfolioContent() {
  const [{ ops, positions, summary, pesos, manualByKey, manualAvailable, conv }, platforms, canSell, yieldAccounts] = await Promise.all([
    getPortfolio(),
    getPlatforms(),
    hasSidesColumn(),
    getYieldAccounts(),
  ]);
  const platformOptions = platforms.filter((p) => p.is_active).map((p) => ({ id: p.id, name: p.name }));
  const known = positions.map((p) => ({ asset: p.asset, assetType: p.assetType, units: p.units }));
  const usdRate = conv.fx.usdRate;

  // The portfolio is everything that is held: positions plus interest accounts.
  const accountsArs = yieldTotals(yieldAccounts.rows, usdRate)?.balanceArs ?? 0;
  const positionsArs = pesos.summary.valueUsd;
  const totalArs = positionsArs + accountsArs;
  const hasFees = ops.some((o) => o.fee > 0);
  const platformName = new Map(platforms.map((p) => [p.id, p.name]));
  const accountParts =
    accountsArs > 0
      ? yieldAccounts.rows.map((a) => {
          const platform = a.platform_id && platformName.get(a.platform_id);
          return { key: `account-${a.id}`, label: platform ? `${a.name} · ${platform}` : a.name, value: balanceInArs(a, usdRate) };
        })
      : [];
  const unpriced = summary.unpricedAssets.length > 0 && `Sin precio, valuados al costo: ${summary.unpricedAssets.join(", ")}.`;

  return (
    <>
      {!canSell && (
        <p className={s.banner} role="note">
          <Icon name="info" size={20} />
          <span>
            Para registrar ventas y precios manuales, aplicá la migración <code>004_performance_and_investments.sql</code> en el SQL editor de Supabase.
          </span>
        </p>
      )}

      {(ops.length > 0 || accountsArs > 0) && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Hero
            label="Valor de la cartera"
            usd={summary.valueUsd + (usdRate > 0 ? accountsArs / usdRate : 0)}
            ars={usdRate > 0 ? totalArs : null}
            meta={
              accountsArs > 0 && positionsArs > 0 ? (
                <>
                  <Money value={positionsArs} currency="ARS" /> en inversiones y <Money value={accountsArs} currency="ARS" /> en cuentas que rinden. {unpriced}
                </>
              ) : (
                unpriced || undefined
              )
            }
          />
          <PortfolioSummaryBoxes summary={summary} pesos={pesos.summary} hasAccounts={accountsArs > 0} hasFees={hasFees} />
        </div>
      )}

      <PortfolioDonut positions={positions} pesos={pesos} accounts={accountParts} />

      {ops.length > 0 && (
        <Suspense fallback={<Skeleton height={340} />}>
          <PerformanceChart withoutAccounts={accountsArs > 0} />
        </Suspense>
      )}

      {ops.length > 0 && (
        <PositionCards positions={positions} pesos={pesos} share={totalArs > 0 ? positionsArs / totalArs : 1} hasFees={hasFees} manual={new Map([...manualByKey].map(([k, r]) => [k, { price: r.price, currency: r.currency }]))} manualAvailable={manualAvailable} />
      )}

      {yieldAccounts.available && <YieldAccounts accounts={yieldAccounts.rows} platforms={platformOptions} usdRate={usdRate} />}

      <Section label="Operaciones" title="Compras y ventas" aside={<NewOperationButton platforms={platformOptions} assets={known} canSell={canSell} />}>
        <OperationList
          operations={ops.map((o) => ({ ...o }))}
          platforms={platformOptions}
          assets={known}
          canSell={canSell}
        />
      </Section>
    </>
  );
}

async function PerformanceChart({ withoutAccounts }: { withoutAccounts: boolean }) {
  const perf = await getPerformance();
  return perf && <PerformanceCard perf={perf} current={currentMonthKey()} withoutAccounts={withoutAccounts} />;
}
