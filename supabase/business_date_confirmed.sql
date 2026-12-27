-- 2026-12-27: a date in the books is either agreed with the client or it is a guess.
-- Until it is confirmed in writing it shows as "est" everywhere and never goes into a client document.
alter table biz_projects add column if not exists date_confirmed boolean not null default false;
alter table biz_milestones add column if not exists date_confirmed boolean not null default false;
