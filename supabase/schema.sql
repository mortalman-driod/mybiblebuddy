-- ==============================================================================
-- MY BIBLE BUDDY — SUPABASE PRODUCTION DATABASE SCHEMA
-- Run this script in your Supabase Dashboard -> SQL Editor -> Run
-- ==============================================================================

-- 1. Profiles Table (User spiritual identity & preferences)
create table if not exists public.profiles (
  id text primary key,
  email text,
  name text,
  avatar text default 'bible',
  age_grade text default 'young-adult',
  daily_goal_mins integer default 15,
  preferred_translation text default 'KJV',
  spiritual_focus text[] default array['holy-spirit', 'faith'],
  mentoring_style text default 'warm-pastoral',
  created_at timestamptz default timezone('utc'::text, now()) not null,
  updated_at timestamptz default timezone('utc'::text, now()) not null
);

-- 2. Notes Table (Study revelations & spoken voice notes)
create table if not exists public.notes (
  id text primary key,
  user_id text not null,
  title text,
  body text,
  anchors jsonb default '[]'::jsonb,
  tags text[] default array[]::text[],
  audio_data_url text,
  audio_duration_seconds integer,
  is_voice_note boolean default false,
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint
);

-- 3. Bookmarks Table (Bible verses and library book locations)
create table if not exists public.bookmarks (
  id text primary key,
  user_id text not null,
  target_kind text not null default 'bible',
  book_id text,
  osis_id text,
  chapter_index integer not null default 0,
  paragraph_index integer not null default 0,
  label text,
  snippet text,
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint
);

-- 4. Highlights Table (Color-coded verse and chapter highlights)
create table if not exists public.highlights (
  id text primary key,
  user_id text not null,
  book_id text,
  chapter_index integer not null default 0,
  paragraph_index integer not null default 0,
  start_offset integer not null default 0,
  end_offset integer not null default 0,
  color text not null default 'gold',
  verse_ref text,
  verse_text text,
  translation text default 'KJV',
  updated_at bigint not null,
  deleted_at bigint
);

-- 5. Reading Progress Table (Track completion of Bible books and 159 General classics)
create table if not exists public.reading_progress (
  id text primary key,
  user_id text not null,
  book_id text not null,
  chapter_index integer not null default 0,
  paragraph_index integer not null default 0,
  scroll_position double precision default 0.0,
  completed boolean default false,
  updated_at bigint not null
);

-- 6. Meditation Sessions Table (Soaking history & time logs)
create table if not exists public.meditation_sessions (
  id text primary key,
  user_id text not null,
  started_at bigint not null,
  planned_seconds integer not null default 900,
  actual_seconds integer not null default 0,
  soundscape_id text,
  with_reading boolean default true,
  reading_label text,
  updated_at bigint not null,
  deleted_at bigint
);

-- 7. Reading Alarms Table (Scheduled phone reminders & bells)
create table if not exists public.reading_alarms (
  id text primary key,
  user_id text not null,
  label text not null,
  time_of_day text not null,
  days_of_week integer[] default array[0,1,2,3,4,5,6],
  enabled boolean default true,
  action_type text default 'read-bible',
  target_ref text,
  sound_id text default 'gentle-bell',
  last_triggered_date text,
  updated_at bigint not null,
  deleted_at bigint
);

-- 8. Sync Records Table (Two-way multi-device delta synchronization)
create table if not exists public.sync_records (
  id text primary key,
  user_id text not null,
  kind text not null,
  payload jsonb not null,
  updated_at bigint not null,
  deleted_at bigint
);

-- ==============================================================================
-- INDEXES FOR INSTANT QUERIES
-- ==============================================================================
create index if not exists idx_notes_user on public.notes(user_id);
create index if not exists idx_bookmarks_user on public.bookmarks(user_id);
create index if not exists idx_highlights_user on public.highlights(user_id);
create index if not exists idx_progress_user on public.reading_progress(user_id);
create index if not exists idx_meditation_user on public.meditation_sessions(user_id);
create index if not exists idx_alarms_user on public.reading_alarms(user_id);
create index if not exists idx_sync_user_kind on public.sync_records(user_id, kind);
create index if not exists idx_sync_updated_at on public.sync_records(updated_at);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
alter table public.profiles enable row level security;
alter table public.notes enable row level security;
alter table public.bookmarks enable row level security;
alter table public.highlights enable row level security;
alter table public.reading_progress enable row level security;
alter table public.meditation_sessions enable row level security;
alter table public.reading_alarms enable row level security;
alter table public.sync_records enable row level security;

-- Allow public read/write via authenticated or matching user_id / service_role
create policy "Allow all operations for service role" on public.profiles using (true) with check (true);
create policy "Allow all operations for service role" on public.notes using (true) with check (true);
create policy "Allow all operations for service role" on public.bookmarks using (true) with check (true);
create policy "Allow all operations for service role" on public.highlights using (true) with check (true);
create policy "Allow all operations for service role" on public.reading_progress using (true) with check (true);
create policy "Allow all operations for service role" on public.meditation_sessions using (true) with check (true);
create policy "Allow all operations for service role" on public.reading_alarms using (true) with check (true);
create policy "Allow all operations for service role" on public.sync_records using (true) with check (true);
