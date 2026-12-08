-- Supabase step 2a (8 Dec 2026): versioned saves, sign-ins, packet key. Run after schema.sql.
alter table batches add column if not exists src_v bigint not null default 0;
alter table cartons add column if not exists src_v bigint not null default 0;
alter table deliveries add column if not exists src_v bigint not null default 0;
alter table transfers add column if not exists src_v bigint not null default 0;
alter table checks add column if not exists src_v bigint not null default 0;
alter table prints add column if not exists src_v bigint not null default 0;
alter table log add column if not exists src_v bigint not null default 0;
alter table speed add column if not exists src_v bigint not null default 0;
-- sign-ins copied from Apps Script: h = the same SHA-256 key Apps Script uses (never the token itself); exp 0 = ended
create table if not exists sessions (h text primary key, name text, role text, exp bigint, src_v bigint not null default 0, synced_at timestamptz default now());
-- k = 'hmac': key that signs the change packets (written by Apps Script)
create table if not exists config (k text primary key, v text, src_v bigint not null default 0, synced_at timestamptz default now());
alter table sessions enable row level security;
alter table config enable row level security;
grant select, insert, update, delete on sessions, config to service_role;

-- every save goes through here; a row is only replaced by a copy read at the same time or later (v = ms)
create or replace function sb_push(tab text, key text, rows jsonb, v bigint) returns int
language plpgsql security definer set search_path = public as $f$
declare cols text; upd text; n int;
begin
  if tab not in ('batches','cartons','deliveries','transfers','checks','prints','log','speed','sessions','config') then raise exception 'bad table %', tab; end if;
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = tab and column_name = key) then raise exception 'bad key %', key; end if;
  select string_agg(quote_ident(column_name), ',' order by ordinal_position),
         string_agg(quote_ident(column_name) || '=excluded.' || quote_ident(column_name), ',' order by ordinal_position)
    into cols, upd
    from information_schema.columns where table_schema = 'public' and table_name = tab and column_name not in ('synced_at', 'src_v');
  execute format('insert into %I as t (%s, src_v, synced_at) select %s, $2, now() from jsonb_populate_recordset(null::%I, $1) on conflict (%I) do update set %s, src_v = excluded.src_v, synced_at = now() where t.src_v <= excluded.src_v',
                 tab, cols, cols, tab, key, upd) using rows, v;
  get diagnostics n = row_count; return n;
end $f$;
revoke execute on function sb_push(text, text, jsonb, bigint) from public, anon, authenticated;
grant execute on function sb_push(text, text, jsonb, bigint) to service_role;

-- step 2b (8 Dec 2026): sheet row on every table (reads list rows in sheet order); side-by-side test log
alter table batches add column if not exists sheet_row int;
alter table cartons add column if not exists sheet_row int;
alter table deliveries add column if not exists sheet_row int;
alter table transfers add column if not exists sheet_row int;
alter table checks add column if not exists sheet_row int;
create table if not exists shadow_log (id bigserial primary key, at timestamptz default now(), fn text, who text, same boolean, ms_gas int, ms_sb int, diff text);
alter table shadow_log enable row level security;
grant select, insert, update, delete on shadow_log to service_role;
grant usage, select on sequence shadow_log_id_seq to service_role;
