"use client";

import { useId, useState } from "react";
import { Button, Field, Input, Select, ui } from "@/components/ui";
import { ConfirmDialog, Sheet } from "@/components/ui/client";
import { Icon } from "@/components/ui/Icon";
import { useWrite } from "@/lib/supabase/use-write";
import { todayKey } from "@/lib/utils/format";
import { readBalance, type YieldAccount } from "@/lib/utils/yield-accounts";
import type { PlatformOption } from "@/components/movements/MovementForm";

const toInput = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n).replace(".", ","));

/** Adds an account, or updates one: its balance, what it has earned and its rate. */
export function YieldAccountButton({ platforms, account }: { platforms: PlatformOption[]; account?: YieldAccount }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { run, saving, error, setError } = useWrite();

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const name = text("name");
    const balance = readBalance(text("balance"));
    const earned = text("earned") ? readBalance(text("earned")) : 0;
    const rate = text("rate") ? readBalance(text("rate")) : null;
    if (!name) return setError("Poné un nombre a la cuenta.");
    if (balance === null) return setError("Ingresá el saldo de hoy.");
    if (earned === null) return setError("Lo ganado tiene que ser un número.");
    if (text("rate") && (rate === null || rate > 1000)) return setError("Revisá la tasa: es un porcentaje anual, por ejemplo 22,83.");

    const row = {
      name,
      platform_id: text("platform_id") || null,
      currency: text("currency"),
      balance,
      earned,
      earned_since: text("earned_since") || null,
      rate,
      updated_at: new Date().toISOString(),
    };
    const ok = await run((supabase, userId) =>
      account ? supabase.from("yield_accounts").update(row).eq("id", account.id) : supabase.from("yield_accounts").insert({ ...row, user_id: userId })
    );
    if (ok) setOpen(false);
  }

  return (
    <>
      {account ? (
        <Button variant="secondary" size="sm" onClick={() => setOpen(true)} aria-label={`Actualizar ${account.name}`}>
          Actualizar
        </Button>
      ) : (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          <Icon name="plus" size={18} /> Cuenta
        </Button>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title={account ? `Actualizar ${account.name}` : "Nueva cuenta que rinde"}>
        {open && (
          <div className={ui.stack}>
            <form className={ui.stack} onSubmit={save} noValidate>
              <div className={ui.grid2}>
                <Field label="Saldo de hoy" htmlFor={`${id}-balance`} error={error}>
                  <Input id={`${id}-balance`} name="balance" inputMode="decimal" defaultValue={toInput(account?.balance)} placeholder="0" autoComplete="off" aria-invalid={!!error || undefined} data-autofocus />
                </Field>
                <Field label="Moneda" htmlFor={`${id}-cur`} hint="USDT y USDC van como USD">
                  <Select id={`${id}-cur`} name="currency" defaultValue={account?.currency ?? "ARS"}>
                    <option value="ARS">ARS</option>
                    <option value="USD">USD</option>
                  </Select>
                </Field>
              </div>
              <div className={ui.grid2}>
                <Field label="Ganado en total" htmlFor={`${id}-earned`} hint="Los intereses acumulados que muestra la app">
                  <Input id={`${id}-earned`} name="earned" inputMode="decimal" defaultValue={toInput(account?.earned)} placeholder="0" autoComplete="off" />
                </Field>
                <Field label="Contado desde (opcional)" htmlFor={`${id}-since`}>
                  <Input id={`${id}-since`} name="earned_since" type="date" max={todayKey()} defaultValue={account?.earned_since ?? ""} />
                </Field>
              </div>
              <div className={ui.grid2}>
                <Field label="Tasa anual, TNA % (opcional)" htmlFor={`${id}-rate`}>
                  <Input id={`${id}-rate`} name="rate" inputMode="decimal" defaultValue={toInput(account?.rate)} placeholder="22,83" autoComplete="off" />
                </Field>
                <Field label="Nombre" htmlFor={`${id}-name`}>
                  <Input id={`${id}-name`} name="name" defaultValue={account?.name ?? ""} placeholder="Cuenta remunerada" autoComplete="off" required />
                </Field>
              </div>
              <Field label="Plataforma (opcional)" htmlFor={`${id}-platform`}>
                <Select id={`${id}-platform`} name="platform_id" defaultValue={account?.platform_id ?? ""}>
                  <option value="">Sin plataforma</option>
                  {platforms.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Button type="submit" variant="accent" size="lg" block loading={saving}>
                Guardar
              </Button>
            </form>
            {account && (
              <Button variant="ghost" block onClick={() => setDeleting(true)}>
                <Icon name="trash" size={18} /> Eliminar
              </Button>
            )}
          </div>
        )}
      </Sheet>
      {account && (
        <ConfirmDialog
          open={deleting}
          title={`¿Eliminar ${account.name}?`}
          message="Se borran su saldo y lo ganado. No se puede deshacer."
          loading={saving}
          onConfirm={async () => {
            const ok = await run((supabase) => supabase.from("yield_accounts").delete().eq("id", account.id));
            if (ok) {
              setDeleting(false);
              setOpen(false);
            }
          }}
          onClose={() => setDeleting(false)}
        />
      )}
    </>
  );
}
