"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui";
import { formatMonthKey } from "@/lib/utils/format";
import { Donut } from "./Donut";
import s from "./chart.module.css";

export interface DonutSlice {
  name: string;
  /** Display label (Spanish for built-in categories). */
  label: string;
  icon?: string;
  ars: number;
  usd: number;
}

export interface DonutMonth {
  month: string;
  slices: DonutSlice[];
}

/**
 * The month's spending by category. Colour follows the category, not its
 * rank that month: the colours are fixed once over the whole window, so
 * Supermercado keeps its colour as you step between months.
 */
export function MonthlyDonut({
  months,
  colors,
  initialIndex,
}: {
  months: DonutMonth[];
  /** Category name → colour, fixed over every month shown. */
  colors: Record<string, string>;
  initialIndex?: number;
}) {
  const [index, setIndex] = useState(initialIndex ?? months.length - 1);
  if (months.length === 0) return <div className={s.emptyPlot}>Todavía no cargaste gastos.</div>;
  const current = months[Math.min(Math.max(index, 0), months.length - 1)];

  return (
    <div className={s.wrap} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className={s.monthNav} aria-live="polite">
        <Button variant="ghost" size="sm" iconOnly aria-label="Mes anterior" disabled={index <= 0} onClick={() => setIndex(index - 1)}>
          <Icon name="chevronLeft" size={18} />
        </Button>
        <span key={current.month} className={s.monthLabel}>
          {formatMonthKey(current.month)}
        </span>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label="Mes siguiente"
          disabled={index >= months.length - 1}
          onClick={() => setIndex(index + 1)}
        >
          <Icon name="chevronRight" size={18} />
        </Button>
      </div>

      {/* Keyed by month, so stepping to another month redraws the donut. */}
      <Donut
        key={current.month}
        parts={current.slices.map((x) => ({ key: x.name, label: x.label, icon: x.icon, value: x.ars, color: colors[x.name] }))}
        label={`Gastos de ${formatMonthKey(current.month)} por categoría`}
        listLabel="Categorías de mayor a menor"
        empty="Sin gastos este mes."
      />
    </div>
  );
}
