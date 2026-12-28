-- Owner draws and reserves (2026-12-29).
-- Accounting point this fixes: money the owner takes out is NOT an expense. It is equity leaving
-- the business. Putting a draw in biz_expenses would understate profit and overstate costs, which
-- is the single most common mistake in a one person set of books. Tax set aside is not an expense
-- either until it is actually paid to the FBR; until then it is money held back inside the business.
-- So both live here, apart from the profit and loss.
create table if not exists biz_draws (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  happened_on date not null default current_date,
  kind text not null,              -- draw, tax_reserve, operating_reserve, tax_paid, reserve_spent
  amount numeric(14,2) not null,
  currency text not null default 'PKR',
  fx_to_pkr numeric(12,4) not null default 1,
  note text
);
create index if not exists biz_draws_kind on biz_draws(kind, happened_on desc);
alter table biz_draws enable row level security;
