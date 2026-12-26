-- Business OS (2026-12-27): the whole consultancy as one set of books.
-- One currency rule: every money row stores its own currency plus fx_to_pkr,
-- so every report can add up in PKR without rewriting history when the rate moves.
-- Cash basis: a payment counts the day the money lands, not the day it was invoiced.
-- Locked, like filer: service role only, no anon policies.

-- Clients -------------------------------------------------------------------
create table if not exists biz_clients (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,                       -- what Anas calls them
  legal_name text,                          -- the name that goes on an invoice
  contact_name text,
  contact_email text,
  contact_whatsapp text,
  country text default 'Pakistan',
  currency text not null default 'PKR',
  status text not null default 'active',    -- active, paused, ended
  source text,                              -- friend, referral, instagram, cold, inbound
  started_on date,
  notes text
);

-- Projects ------------------------------------------------------------------
create table if not exists biz_projects (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  client_id uuid not null references biz_clients(id) on delete cascade,
  name text not null,
  summary text,                             -- one line: what it does
  scope text,                               -- what is in, what is out
  model text not null default 'fixed',      -- fixed, milestone, retainer, hourly
  contract_value numeric(14,2) default 0,
  currency text not null default 'PKR',
  rate numeric(14,2),                       -- per hour / per month where it applies
  status text not null default 'building',  -- discovery, building, delivered, maintenance, closed
  start_date date,
  due_date date,
  notes text
);
create index if not exists biz_projects_client on biz_projects(client_id);

-- Milestones: the delivery and billing spine ---------------------------------
create table if not exists biz_milestones (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  project_id uuid not null references biz_projects(id) on delete cascade,
  title text not null,
  amount numeric(14,2) not null default 0,
  currency text not null default 'PKR',
  due_date date,
  status text not null default 'pending',   -- pending, in_progress, delivered, invoiced, paid
  delivered_at date,
  sort int not null default 0,
  notes text
);
create index if not exists biz_milestones_project on biz_milestones(project_id, sort);

-- Invoices ------------------------------------------------------------------
create table if not exists biz_invoices (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  number text not null unique,               -- AQ-2026-001
  client_id uuid not null references biz_clients(id) on delete cascade,
  project_id uuid references biz_projects(id) on delete set null,
  issue_date date not null default current_date,
  due_date date,
  currency text not null default 'PKR',
  fx_to_pkr numeric(12,4) not null default 1,
  tax numeric(14,2) not null default 0,       -- withholding or sales tax where it applies
  status text not null default 'draft',       -- draft, sent, partial, paid, void
  sent_at timestamptz,
  terms text,
  notes text
);
create index if not exists biz_invoices_client on biz_invoices(client_id, issue_date desc);

create table if not exists biz_invoice_lines (
  id bigserial primary key,
  invoice_id uuid not null references biz_invoices(id) on delete cascade,
  description text not null,
  qty numeric(10,2) not null default 1,
  unit_price numeric(14,2) not null default 0,
  milestone_id uuid references biz_milestones(id) on delete set null,
  sort int not null default 0
);
create index if not exists biz_invoice_lines_invoice on biz_invoice_lines(invoice_id, sort);

-- Money in ------------------------------------------------------------------
create table if not exists biz_payments (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  client_id uuid references biz_clients(id) on delete set null,
  invoice_id uuid references biz_invoices(id) on delete set null,
  project_id uuid references biz_projects(id) on delete set null,
  paid_on date not null default current_date,
  amount numeric(14,2) not null,
  currency text not null default 'PKR',
  fx_to_pkr numeric(12,4) not null default 1,
  method text,                                -- bank, wise, payoneer, cash, crypto, jazzcash
  reference text,
  notes text
);
create index if not exists biz_payments_date on biz_payments(paid_on desc);

-- Money out -----------------------------------------------------------------
create table if not exists biz_expenses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  spent_on date not null default current_date,
  category text not null default 'tools',     -- tools, api, hosting, hardware, travel, fees, tax, other
  vendor text,
  description text,
  amount numeric(14,2) not null,
  currency text not null default 'PKR',
  fx_to_pkr numeric(12,4) not null default 1,
  project_id uuid references biz_projects(id) on delete set null,
  billable boolean not null default false,
  recurring text,                             -- monthly, yearly, one_off
  notes text
);
create index if not exists biz_expenses_date on biz_expenses(spent_on desc);

-- Pipeline / CRM --------------------------------------------------------------
create table if not exists biz_deals (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  title text not null,
  company text,
  contact_name text,
  contact_channel text,                       -- whatsapp, linkedin, email, instagram, in person
  contact_handle text,
  source text,
  stage text not null default 'new',           -- new, talking, scoping, proposal, negotiation, won, lost
  value numeric(14,2) default 0,
  currency text not null default 'PKR',
  confidence int default 30,                   -- 0 to 100
  next_action text,
  next_action_on date,
  client_id uuid references biz_clients(id) on delete set null,  -- set when it is won
  lost_reason text,
  notes text
);
create index if not exists biz_deals_stage on biz_deals(stage, next_action_on);

-- Delivery to do ---------------------------------------------------------------
create table if not exists biz_tasks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title text not null,
  client_id uuid references biz_clients(id) on delete cascade,
  project_id uuid references biz_projects(id) on delete cascade,
  deal_id uuid references biz_deals(id) on delete cascade,
  due_on date,
  priority int not null default 2,             -- 1 high, 2 normal, 3 low
  status text not null default 'open',         -- open, doing, done, dropped
  done_at timestamptz,
  notes text
);
create index if not exists biz_tasks_open on biz_tasks(status, due_on);

-- Hours, where the model is hourly or the value needs proving -------------------
create table if not exists biz_time (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  project_id uuid not null references biz_projects(id) on delete cascade,
  worked_on date not null default current_date,
  hours numeric(6,2) not null,
  note text
);
create index if not exists biz_time_project on biz_time(project_id, worked_on desc);

-- Log ---------------------------------------------------------------------------
create table if not exists biz_log (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  kind text not null,                          -- payment, invoice, milestone, deal, client, note
  summary text not null,
  client_id uuid references biz_clients(id) on delete set null,
  meta jsonb not null default '{}'::jsonb
);
create index if not exists biz_log_recent on biz_log(created_at desc);

alter table biz_clients enable row level security;
alter table biz_projects enable row level security;
alter table biz_milestones enable row level security;
alter table biz_invoices enable row level security;
alter table biz_invoice_lines enable row level security;
alter table biz_payments enable row level security;
alter table biz_expenses enable row level security;
alter table biz_deals enable row level security;
alter table biz_tasks enable row level security;
alter table biz_time enable row level security;
alter table biz_log enable row level security;
