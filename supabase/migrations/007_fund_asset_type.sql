-- Mutual funds (FCI) as an asset type of their own: their price is the share
-- value published by CAFCI, not a market quote.

begin;

alter table investments drop constraint if exists investments_asset_type_check;
alter table investments
  add constraint investments_asset_type_check
  check (asset_type in ('crypto', 'stock', 'bond', 'cedear', 'fund', 'other'));

commit;
