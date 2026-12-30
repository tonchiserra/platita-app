import { Money } from "@/components/ui";
import { formatPercent } from "@/lib/utils/format";
import s from "./chart.module.css";

export interface DonutPart {
  key: string;
  /** Display label, in Spanish. */
  label: string;
  icon?: string;
  value: number;
  color: string;
}

const R = 76;
const STROKE = 22;
const GAP_PX = 2;

function arc(cx: number, cy: number, r: number, start: number, end: number) {
  const large = end - start > Math.PI ? 1 : 0;
  const p = (a: number) => `${(cx + r * Math.sin(a)).toFixed(3)},${(cy - r * Math.cos(a)).toFixed(3)}`;
  return `M${p(start)}A${r},${r} 0 ${large} 1 ${p(end)}`;
}

/** Parts of a whole, in pesos: the ring and, beside it, every part with its amount and share. */
export function Donut({ parts, label, listLabel, empty }: { parts: DonutPart[]; label: string; listLabel: string; empty: string }) {
  const slices = parts.filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
  const total = slices.reduce((sum, x) => sum + x.value, 0);
  const gap = slices.length > 1 ? GAP_PX / R : 0;
  const sweeps = slices.map((x) => (x.value / total) * Math.PI * 2);

  return (
    <div className={s.donutWrap}>
      <div className={s.donut}>
        <svg viewBox="0 0 200 200" role="img" aria-label={label}>
          {slices.length === 0 && <circle cx={100} cy={100} r={R} fill="none" stroke="var(--block)" strokeWidth={STROKE} />}
          {slices.map((slice, i) => {
            if (slices.length === 1)
              return <circle key={slice.key} cx={100} cy={100} r={R} fill="none" stroke={slice.color} strokeWidth={STROKE} className={s.donutSeg} />;
            const from = sweeps.slice(0, i).reduce((sum, x) => sum + x, 0);
            const start = from + gap / 2;
            const end = from + sweeps[i] - gap / 2;
            if (end <= start) return null;
            return (
              <path
                key={slice.key}
                d={arc(100, 100, R, start, end)}
                fill="none"
                stroke={slice.color}
                strokeWidth={STROKE}
                className={s.donutSeg}
                style={{ "--i": i } as React.CSSProperties}
              >
                <title>{`${slice.label}: ${formatPercent((slice.value / total) * 100, { signed: false })}`}</title>
              </path>
            );
          })}
        </svg>
        <div className={s.donutCenter}>
          <span className={s.donutLabel}>Total</span>
          <Money className={s.donutTotal} value={total} currency="ARS" compact={total >= 1e7} decimals={total >= 1e7 ? 1 : 0} />
        </div>
      </div>
      {slices.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ol className={s.rank} aria-label={listLabel}>
          {slices.map((slice, i) => (
            <li key={slice.key} className={s.rankRow} style={{ "--i": Math.min(i, 10) } as React.CSSProperties}>
              <span className={s.keyRect} style={{ background: slice.color }} aria-hidden="true" />
              <span className={s.rankName}>
                {slice.icon && <span aria-hidden="true">{slice.icon} </span>}
                {slice.label}
              </span>
              <Money className={s.rankValue} value={slice.value} currency="ARS" decimals={0} />
              <span className={s.rankPct}>{formatPercent((slice.value / total) * 100, { signed: false, decimals: 0 })}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
