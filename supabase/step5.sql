-- 11 Dec 2026: stock check scans saved in Supabase first. Apps Script V94 copies outbox rows of tab 'checkscans'
-- into sheet tab CheckScans and sends the real sheet row back in logmap as 'cs:<temporary negative row>'.
create or replace function sb_pulled(ids bigint[], logmap jsonb) returns int
language plpgsql security definer set search_path = public as $f$
declare k text; n int; tmp int; real int;
begin
  for k in select jsonb_object_keys(coalesce(logmap, '{}'::jsonb)) loop
    real := (logmap->>k)::int;
    if k like 'cs:%' then
      tmp := substr(k, 4)::int;
      if exists (select 1 from checkscans where sheet_row = real) then delete from checkscans where sheet_row = tmp;
      else update checkscans set sheet_row = real where sheet_row = tmp; end if;
    else
      if exists (select 1 from log where sheet_row = real) then delete from log where sheet_row = k::int;
      else update log set sheet_row = real where sheet_row = k::int; end if;
    end if;
  end loop;
  update outbox set done = true, done_at = now() where id = any(ids) and not done;
  get diagnostics n = row_count;
  delete from outbox where done and done_at < now() - interval '7 days';
  return n;
end $f$;
revoke execute on function sb_pulled(bigint[], jsonb) from public, anon, authenticated;
grant execute on function sb_pulled(bigint[], jsonb) to service_role;
