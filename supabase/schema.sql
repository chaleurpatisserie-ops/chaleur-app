-- BEKU packing app: Supabase (Postgres) tables, step 1 (copy of the Google Sheet "BEKU Packing Data")
-- Columns mirror the sheet tabs 1:1 (camelCase kept, quoted) so the copy is exact and the app code changes little.
-- Dates/times are kept as text in step 1 (same as the sheet, MYT "yyyy-MM-dd HH:mm:ss"); typed columns come in step 2.
-- Row-level security ON with no public policies: only the server key (kept in Apps Script properties, entered by Alfred) can read/write.

create table if not exists batches (
  batch text primary key, sku text, code text, name text, ctype text, pcs numeric, cartons numeric,
  made text, "bestBefore" text, run text, status text, "createdBy" text, "createdAt" text,
  "closedBy" text, "closedAt" text, packed text, voided text, "madeChanged" text,
  synced_at timestamptz default now()
);

create table if not exists cartons (
  carton text primary key, batch text, n numeric, "of" numeric, status text,
  photo1 text, photo2 text, "photoBy" text, "photoAt" text, location text, "updatedAt" text, delivery text, sticker text,
  synced_at timestamptz default now()
);
create index if not exists cartons_batch on cartons(batch);
create index if not exists cartons_status_loc on cartons(status, location);
create index if not exists cartons_delivery on cartons(delivery);

create table if not exists deliveries (
  id text primary key, customer text, ref text, status text, cartons numeric, "createdBy" text, "createdAt" text,
  "sentBy" text, "sentAt" text, note text, invoice text, "deliveryDate" text, address text, "group" text,
  need text, photo text, "photoBy" text, "photoAt" text, "confirmedBy" text, "confirmedAt" text, plan text,
  "packedAt" text, "deliveredBy" text, "deliveredAt" text, "deliveredNote" text, source text,
  "releasedAt" text, proof text, "dateOk" text, bulk text, parent text,
  synced_at timestamptz default now()
);
create index if not exists deliveries_status on deliveries(status);
create index if not exists deliveries_invoice on deliveries(invoice);

create table if not exists transfers (
  id text primary key, "from" text, "to" text, status text, "createdBy" text, "createdAt" text,
  "sentBy" text, "sentAt" text, "receivedBy" text, "receivedAt" text, missing text, note text, pdf text,
  photo text, "photoBy" text, "photoAt" text, "stockPhoto" text, "stockPhotoBy" text, "stockPhotoAt" text,
  synced_at timestamptz default now()
);

create table if not exists checks (
  id text primary key, status text, location text, "startedBy" text, "startedAt" text, expected text,
  "doneBy" text, "doneAt" text, report text, note text, resolved text,
  synced_at timestamptz default now()
);

-- append-only tabs: the sheet row number is the key (rows are never deleted)
create table if not exists prints (
  sheet_row int primary key, at text, who text, batch text, name text, kind text, count numeric, cartons text,
  synced_at timestamptz default now()
);
create table if not exists log (
  sheet_row int primary key, at text, who text, action text, ref text, detail text,
  synced_at timestamptz default now()
);
create index if not exists log_action_ref on log(action, ref);
create table if not exists speed (
  sheet_row int primary key, at text, call text, ms numeric, result text,
  synced_at timestamptz default now()
);

alter table batches enable row level security;
alter table cartons enable row level security;
alter table deliveries enable row level security;
alter table transfers enable row level security;
alter table checks enable row level security;
alter table prints enable row level security;
alter table log enable row level security;
alter table speed enable row level security;

-- 8 Dec 2026: this project does not give service_role table rights by default
-- (the first copy failed with 42501 permission denied), so grant them here.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
