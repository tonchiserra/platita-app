import { Suspense } from "react";
import { Section, Skeleton } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { Hero } from "@/components/dashboard/Hero";
import { NewOperationButton, OperationList } from "@/components/investments/PortfolioClient";
import { PerformanceCard } from "@/components/investments/PerformanceCard";
import { PortfolioDonut, PortfolioSummaryBoxes, PositionCards } from "@/components/investments/Positions";
import { YieldAccounts } from "@/components/investments/YieldAccounts";
import { getPlatforms, getYieldAccounts, hasSidesColumn } from "@/lib/data";
import { getPerformance, getPortfolio } from "@/lib/compute/portfolio";
import { currentMonthKey } from "@/lib/utils/format";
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

      {ops.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Hero
            label="Valor de la cartera"
            usd={summary.valueUsd}
            ars={usdRate > 0 ? pesos.summary.valueUsd : null}
            change={usdRate > 0 ? pesos.summary.unrealizedPct : summary.unrealizedPct}
            changeLabel="sobre lo que pagaste"
            meta={summary.unpricedAssets.length > 0 ? `Sin precio, valuados al costo: ${summary.unpricedAssets.join(", ")}.` : undefined}
          />
          <PortfolioSummaryBoxes summary={summary} pesos={pesos.summary} />
        </div>
      )}

      <PortfolioDonut positions={positions} pesos={pesos} />

      {ops.length > 0 && (
        <Suspense fallback={<Skeleton height={340} />}>
          <PerformanceChart />
        </Suspense>
      )}

      {ops.length > 0 && (
        <PositionCards positions={positions} pesos={pesos} manual={new Map([...manualByKey].map(([k, r]) => [k, { price: r.price, currency: r.currency }]))} manualAvailable={manualAvailable} />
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

async function PerformanceChart() {
  const perf = await getPerformance();
  return perf && <PerformanceCard perf={perf} current={currentMonthKey()} />;
}
