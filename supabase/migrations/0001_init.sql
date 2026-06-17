-- receptAIonist initial schema
-- Run in the Supabase SQL editor (or via `supabase db push`).

-- Call categories. Order/spelling must match lib/categories.ts.
-- 'other' is the catch-all for calls that match none of the predefined ones.
create type call_category as enum (
  'fitting_measurement',
  'alterations',
  'consultation',
  'store_information',
  'order_status',
  'other'
);

-- Every answered call, populated across the Retell webhook lifecycle.
create table calls (
  id             uuid primary key default gen_random_uuid(),
  retell_call_id text unique not null,
  category       call_category,            -- null until call_analyzed fires
  summary        text,
  transcript     jsonb,                     -- [{ role, content }, ...]
  from_number    text,
  started_at     timestamptz,
  ended_at       timestamptz,
  duration_sec   integer,
  created_at     timestamptz not null default now()
);

create index calls_started_at_idx on calls (started_at);
create index calls_category_idx on calls (category);

-- Appointments created live during a call via the book_appointment function.
create table appointments (
  id             uuid primary key default gen_random_uuid(),
  call_id        uuid references calls (id) on delete set null,
  retell_call_id text,                       -- link before the call row settles
  category       call_category not null,     -- one of the bookable categories
  appt_date      date not null,
  customer_name  text,
  customer_phone text,
  notes          text,
  created_at     timestamptz not null default now()
);

-- Business rule: only one appointment per day (any category).
create unique index appointments_one_per_day on appointments (appt_date);

-- No auth in this app: enable RLS and allow public read; writes go through the
-- service-role key (which bypasses RLS) in API routes and the seed script.
alter table calls enable row level security;
alter table appointments enable row level security;

create policy "public read calls" on calls for select using (true);
create policy "public read appointments" on appointments for select using (true);
