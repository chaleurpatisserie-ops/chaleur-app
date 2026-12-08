-- Step 4 (9 Dec 2026): stock check served by Supabase. Scans of a stock check (sheet tab CheckScans) copied here.
-- A removed scan is kept with verdict 'removed' (V88), so rows never shift and sheet_row stays a safe key.
create table if not exists checkscans (sheet_row int primary key, "check" text, carton text, "by" text, at text, verdict text, synced_at timestamptz, src_v bigint);
create index if not exists checkscans_check on checkscans ("check");
alter table checkscans enable row level security;
grant select, insert, update, delete on checkscans to service_role;

create or replace function sb_push(tab text, key text, rows jsonb, v bigint) returns int
language plpgsql security definer set search_path = public as $f$
declare cols text; upd text; n int;
begin
  if tab not in ('batches','cartons','deliveries','transfers','checks','checkscans','prints','log','speed','sessions','config') then raise exception 'bad table %', tab; end if;
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = tab and column_name = key) then raise exception 'bad key %', key; end if;
  select string_agg(quote_ident(column_name), ',' order by ordinal_position),
         string_agg(quote_ident(column_name) || '=excluded.' || quote_ident(column_name), ',' order by ordinal_position)
    into cols, upd
    from information_schema.columns where table_schema = 'public' and table_name = tab and column_name not in ('synced_at', 'src_v');
  execute format('insert into %I as t (%s, src_v, synced_at) select %s, $2, now() from jsonb_populate_recordset(null::%I, $1) on conflict (%I) do update set %s, src_v = excluded.src_v, synced_at = now() where t.src_v <= excluded.src_v and not exists (select 1 from outbox o where not o.done and o.tab = %L and o.key = t.%I::text)',
                 tab, cols, cols, tab, key, upd, tab, key) using rows, v;
  get diagnostics n = row_count; return n;
end $f$;
revoke execute on function sb_push(text, text, jsonb, bigint) from public, anon, authenticated;
grant execute on function sb_push(text, text, jsonb, bigint) to service_role;
