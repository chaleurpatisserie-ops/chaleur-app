-- 11 Dec 2026: photos saved in Supabase Storage first (bucket 'photos', private). Apps Script copies each one into Drive
-- in the background (outbox job photoCopy) and writes the Drive link back; photo_store keeps the Supabase copy for fast viewing.
insert into storage.buckets (id, name, public) values ('photos', 'photos', false) on conflict (id) do nothing;
create table if not exists photo_store (tab text not null, key text not null, col text not null, path text not null, at timestamptz not null default now(), primary key (tab, key, col));
create table if not exists photo_nonce (k text primary key, at timestamptz not null default now());
grant all on photo_store, photo_nonce to service_role;
