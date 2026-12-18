-- 18 Dec 2026: chat inbox (run via Supabase migration 'chat_inbox')
create table if not exists public.chat_inbox (id text primary key, at timestamptz not null, chat_id text not null, is_group boolean not null default false, chat_name text, contact_id integer, sender text, sender_name text, from_me boolean not null default false, staff boolean not null default false, kind text, body text, quoted text, media jsonb, tag text, needs_human boolean, urgency smallint, summary text, reply_hint text, lang text, tagged_at timestamptz, status text not null default 'new', answered_at timestamptz, done_by text, done_at timestamptz, alerted_at timestamptz, created_at timestamptz not null default now());
create index if not exists chat_inbox_chat_at on public.chat_inbox (chat_id, at desc);
create index if not exists chat_inbox_status on public.chat_inbox (status, at desc);
create table if not exists public.chat_names (chat_id text primary key, name text, contact_id integer, kind text, updated_at timestamptz default now());
create table if not exists public.chat_outbox (id bigserial primary key, at timestamptz not null default now(), chat_id text not null, body text not null, by_name text, sent_at timestamptz, result text);
create table if not exists public.inbox_cfg (k text primary key, v text);  -- 'key' = bot key, made in the database, never typed
alter table public.chat_inbox enable row level security; alter table public.chat_names enable row level security; alter table public.chat_outbox enable row level security; alter table public.inbox_cfg enable row level security;
