import { Badge, EmptyState, Money, Section } from "@/components/ui";
import type { PlatformOption } from "@/components/movements/MovementForm";
import { formatAgo, formatMonthTick, formatPercent } from "@/lib/utils/format";
import { monthlyYield, yieldTotals, type YieldAccount } from "@/lib/utils/yield-accounts";
import { YieldAccountButton } from "./YieldAccountForm";
import s from "./investments.module.css";

/**
 * Accounts that pay interest: balance, what they have earned and their rate.
 * No percentage over the invested money, because it comes and goes every day.
 */
export function YieldAccounts({ accounts, platforms, usdRate }: { accounts: YieldAccount[]; platforms: PlatformOption[]; usdRate: number }) {
  const totals = yieldTotals(accounts, usdRate);
  const platformName = new Map(platforms.map((p) => [p.id, p.name]));

  return (
    <Section label="Cuentas que rinden" title="Lo que te pagan" aside={<YieldAccountButton platforms={platforms} />}>
      {accounts.length === 0 ? (
        <EmptyState title="Todavía no hay cuentas" text="Cargá el saldo de una billetera o cuenta remunerada para seguir lo que te paga." />
      ) : (
        <>
          {totals && (
            <p className={`muted ${s.yieldTotal}`}>
              En total <Money value={totals.balanceArs} currency="ARS" decimals={0} />, que rinden cerca de <Money value={totals.monthlyArs} currency="ARS" decimals={0} /> por mes. Ya
              están sumados en el valor de la cartera.
            </p>
          )}
          <div className={s.positions}>
            {accounts.map((a, index) => {
              const monthly = monthlyYield(a);
              const decimals = a.currency === "USD" ? 2 : 0;
              return (
                <article key={a.id} className={s.position} style={{ "--i": Math.min(index, 8) } as React.CSSProperties}>
                  <div className={s.posHead}>
                    <div className={s.posName}>
                      <span className={s.posAsset}>{a.name}</span>
                      {a.rate !== null && <Badge tone="up">{formatPercent(a.rate, { signed: false })} TNA</Badge>}
                    </div>
                    {a.platform_id && platformName.has(a.platform_id) && <span className={s.posWeight}>{platformName.get(a.platform_id)}</span>}
                  </div>
                  <Money className={s.posFigure} value={a.balance} currency={a.currency} decimals={decimals} />
                  <dl className={s.facts}>
                    <div className={s.fact}>
                      <dt>{a.earned_since ? `Ganado desde ${formatMonthTick(a.earned_since.slice(0, 7), true)}` : "Ganado en total"}</dt>
                      <dd className={a.earned > 0 ? s.in : undefined}>
                        <Money value={a.earned} currency={a.currency} decimals={decimals} signed={a.earned > 0} />
                      </dd>
                    </div>
                    {monthly !== null && (
                      <div className={s.fact}>
                        <dt>Por mes, a esta tasa</dt>
                        <dd>
                          <Money value={monthly} currency={a.currency} decimals={decimals} />
                        </dd>
                      </div>
                    )}
                  </dl>
                  <div className={s.posFoot}>
                    <span>Actualizado {formatAgo(a.updated_at)}</span>
                    <YieldAccountButton platforms={platforms} account={a} />
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </Section>
  );
}
