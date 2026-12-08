-- Supabase step 3 (8 Dec 2026): saves made in Supabase first, copied to the Google Sheet by Apps Script ("outbox").
-- A row with a change still waiting in the outbox can't be overwritten by a Sheet copy (sb_push below).
create table if not exists outbox (id bigserial primary key, at timestamptz not null default now(), tab text not null, key text not null, row jsonb not null, done boolean not null default false, done_at timestamptz);
create index if not exists outbox_pending on outbox (id) where not done;
create index if not exists outbox_tab_key on outbox (tab, key) where not done;
alter table outbox enable row level security;
grant select, insert, update, delete on outbox to service_role;
grant usage, select on sequence outbox_id_seq to service_role;
-- Log rows made in Supabase get a temporary negative sheet_row until Apps Script has written them to the sheet
create sequence if not exists log_tmp_seq;
grant usage, select on sequence log_tmp_seq to service_role;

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
  execute format('insert into %I as t (%s, src_v, synced_at) select %s, $2, now() from jsonb_populate_recordset(null::%I, $1) on conflict (%I) do update set %s, src_v = excluded.src_v, synced_at = now() where t.src_v <= excluded.src_v and not exists (select 1 from outbox o where not o.done and o.tab = %L and o.key = t.%I::text)',
                 tab, cols, cols, tab, key, upd, tab, key) using rows, v;
  get diagnostics n = row_count; return n;
end $f$;
revoke execute on function sb_push(text, text, jsonb, bigint) from public, anon, authenticated;
grant execute on function sb_push(text, text, jsonb, bigint) to service_role;

-- Apps Script: what to copy to the sheet
create or replace function sb_outbox() returns setof outbox
language sql security definer set search_path = public as $f$ select * from outbox where not done order by id limit 300 $f$;
-- Apps Script: copied; logmap = {"<temporary sheet_row>": <real sheet row>, ...}
create or replace function sb_pulled(ids bigint[], logmap jsonb) returns int
language plpgsql security definer set search_path = public as $f$
declare k text; n int;
begin
  for k in select jsonb_object_keys(coalesce(logmap, '{}'::jsonb)) loop
    if exists (select 1 from log where sheet_row = (logmap->>k)::int) then delete from log where sheet_row = k::int;
    else update log set sheet_row = (logmap->>k)::int where sheet_row = k::int; end if;
  end loop;
  update outbox set done = true, done_at = now() where id = any(ids) and not done;
  get diagnostics n = row_count;
  delete from outbox where done and done_at < now() - interval '7 days';
  return n;
end $f$;
revoke execute on function sb_outbox() from public, anon, authenticated;
revoke execute on function sb_pulled(bigint[], jsonb) from public, anon, authenticated;
grant execute on function sb_outbox() to service_role;
grant execute on function sb_pulled(bigint[], jsonb) to service_role;
