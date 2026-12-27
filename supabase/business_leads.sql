-- Leads (2026-12-27): the top of the funnel, built around the one method that has actually paid.
-- Adeel came in like this: Claude found a CA, Anas cold called him, he gave work. So a lead carries
-- the reason to call and the opening line, not just a phone number, and the page is a call list.
-- found_by says whether Anas added it himself or Claude sourced it.
create table if not exists biz_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text,                      -- the person
  business text,                  -- their firm or company
  role text,                      -- CA, accountant, shop owner, finance manager
  city text,
  phone text,
  whatsapp text,
  email text,
  website text,
  source text,                    -- claude search, google maps, referral, instagram, linkedin, walk in
  found_by text not null default 'anas',   -- anas, claude
  why text,                       -- why this one is worth a call, in one line
  opener text,                    -- the first line to say when they pick up
  status text not null default 'to_call',  -- to_call, called, no_answer, callback, talking, dead, won
  call_count int not null default 0,
  last_called_on date,
  next_call_on date,
  dead_reason text,
  notes text,
  deal_id uuid references biz_deals(id) on delete set null,
  client_id uuid references biz_clients(id) on delete set null
);
create index if not exists biz_leads_status on biz_leads(status, next_call_on);
create index if not exists biz_leads_found on biz_leads(found_by, created_at desc);

-- One row per call or message, so the history survives and the opener can be improved from evidence.
create table if not exists biz_lead_calls (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  lead_id uuid not null references biz_leads(id) on delete cascade,
  called_on date not null default current_date,
  channel text not null default 'call',   -- call, whatsapp, email, in person
  outcome text not null,                  -- no_answer, not_interested, interested, callback, meeting, won
  what_they_said text
);
create index if not exists biz_lead_calls_lead on biz_lead_calls(lead_id, called_on desc);

alter table biz_leads enable row level security;
alter table biz_lead_calls enable row level security;
