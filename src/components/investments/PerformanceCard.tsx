import { ChartCard, ChartTable, Legend, LineChart, ToggleView, chartVars, type LineSeries } from "@/components/charts/Charts";
import type { PerformanceSeries } from "@/lib/compute/portfolio";

/**
 * What the holdings of each month were worth, against what they had cost and
 * against having bought dollars instead. The chip hides the dollar line; it
 * starts on, because beating the dollar is the question the user asks.
 * Interest accounts stay out: only their balance of today is known.
 * Amber is the dollarized line here and on Patrimonio.
 */
export function PerformanceCard({ perf, current, withoutAccounts }: { perf: PerformanceSeries; current: string; withoutAccounts?: boolean }) {
  const notes = perf.atCost.map((c) => (c ? "Algún activo sin precio ese mes: va al costo" : undefined));
  const value: LineSeries = { key: "value", label: "Vale", color: chartVars.line, values: perf.value, area: true };
  const cost: LineSeries = { key: "cost", label: "Pagaste", color: chartVars.reference, values: perf.cost };
  const dollarized: LineSeries = { key: "dollarized", label: "Si me dolarizaba", color: chartVars.line2, values: perf.dollarized };
  const legend = [
    { label: "Lo que vale", color: chartVars.line, kind: "line" as const },
    { label: "Lo que pagaste", color: chartVars.reference, kind: "line" as const },
  ];

  return (
    <ChartCard
      title="Rendimiento"
      subtitle="Lo que valían tus inversiones cada mes, contra lo que pagaste y contra haber comprado dólares."
      toggle={{ label: "vs. dolarizado", defaultOn: true }}
      legend={
        <>
          <ToggleView when="off">
            <Legend items={legend} />
          </ToggleView>
          <ToggleView when="on">
            <Legend items={[...legend, { label: "Si hubieras comprado dólares", color: chartVars.line2, kind: "line" }]} />
          </ToggleView>
        </>
      }
      table={
        <ChartTable
          months={perf.months}
          columns={[
            { label: "Vale", values: perf.value },
            { label: "Pagaste", values: perf.cost },
            { label: "Dolarizado", values: perf.dollarized },
          ]}
        />
      }
      note={`Dolarizado: lo que pagaste en cada compra, pasado a dólares al blue de ese día y valuado al blue de cada mes.${withoutAccounts ? " Las cuentas que rinden no están en este gráfico." : ""}`}
    >
      <ToggleView when="off">
        <LineChart months={perf.months} current={current} notes={notes} series={[value, cost]} />
      </ToggleView>
      <ToggleView when="on">
        <LineChart months={perf.months} current={current} notes={notes} series={[value, cost, dollarized]} />
      </ToggleView>
    </ChartCard>
  );
}
