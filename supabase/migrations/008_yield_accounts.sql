-- Accounts that pay interest (Lemon's pesos and USDT, Brubank's Cuenta Max).
-- Money goes in and out of them every day, so they are not a list of purchases:
-- the row holds today's balance and what it has earned, updated by hand.

begin;

create table yield_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform_id uuid references platforms(id) on delete set null,
  name text not null check (length(trim(name)) > 0),
  -- Digital dollars (USDT, USDC) are stored as USD.
  currency text not null check (currency in ('ARS', 'USD')),
  balance numeric not null check (balance >= 0),
  -- Interest credited since `earned_since`. Null date: since the beginning.
  earned numeric not null default 0 check (earned >= 0),
  earned_since date,
  -- Nominal annual rate, percent.
  rate numeric check (rate >= 0 and rate <= 1000),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index idx_yield_accounts_user on yield_accounts(user_id);
create index idx_yield_accounts_platform on yield_accounts(platform_id);

alter table yield_accounts enable row level security;

create policy "own rows: select" on yield_accounts for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "own rows: insert" on yield_accounts for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "own rows: update" on yield_accounts for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "own rows: delete" on yield_accounts for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on yield_accounts from anon;
grant select, insert, update, delete on yield_accounts to authenticated;

commit;
