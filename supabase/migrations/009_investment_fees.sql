-- What the platform charged for an operation. `total_amount` stays what left or
-- entered the account, fee included, as the bank lists it. The portfolio takes
-- the fee out, so its cost and result are the ones the bank shows.

alter table investments
  add column if not exists fee numeric not null default 0 check (fee >= 0);
