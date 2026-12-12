-- Filer intake assistant (2026-12-12): one row per person who opens /filer, every message, every uploaded file.
create table if not exists filer_intakes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text, whatsapp text, ig_handle text, case_type text, language text,
  status text not null default 'in_progress',   -- in_progress, complete, filed, paid
  data jsonb not null default '{}'::jsonb,       -- facts the assistant has gathered
  summary text,
  notified boolean not null default false
);
create table if not exists filer_messages (
  id bigserial primary key,
  intake_id uuid not null references filer_intakes(id) on delete cascade,
  role text not null,          -- user, assistant, file
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists filer_messages_intake on filer_messages(intake_id, id);
create table if not exists filer_files (
  id bigserial primary key,
  intake_id uuid not null references filer_intakes(id) on delete cascade,
  path text not null, file_name text, mime text, size int,
  created_at timestamptz not null default now()
);
create index if not exists filer_files_intake on filer_files(intake_id);
-- Locked: only the service role (server code) can read or write. No anon policies on purpose.
alter table filer_intakes enable row level security;
alter table filer_messages enable row level security;
alter table filer_files enable row level security;
-- Private bucket for CNICs, salary slips and bank statements. Read only through signed URLs in /admin.
insert into storage.buckets (id, name, public, file_size_limit)
values ('filer-docs', 'filer-docs', false, 10485760)
on conflict (id) do update set public = false, file_size_limit = 10485760;
