-- ============================================================================
-- AU Teaching & Learning Center – Faculty Development Analytics  (schema v2)
-- Built around two real sources: the Moodle Course Report (catalogue) and Microsoft Forms
-- satisfaction surveys.  Run in: Supabase Dashboard > SQL Editor.
-- ============================================================================
create extension if not exists "pgcrypto";

create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  name text not null unique, slug text not null unique, description text,
  color text default '#39a9dc', sort_order int default 0, created_at timestamptz not null default now());

-- Facilitators. kind = 'Organisation' for providers such as FutureLearn / Digital Education Council.
create table if not exists public.presenters (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null default 'Person' check (kind in ('Person','Organisation')),
  presenter_type text check (presenter_type in ('Internal','External')),
  department text, email text, created_at timestamptz not null default now());

-- Faculty roster (created automatically from survey respondents)
create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  full_name text not null, email text unique, department text, role text,
  created_at timestamptz not null default now());

-- Course offerings from the Moodle Course Report (one row per live course run).
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  session_code text not null unique,            -- Moodle "Course short name"
  title text not null,                          -- Moodle "Course full name"
  category text,                                -- Moodle category
  program_id uuid references public.programs(id) on delete set null,
  session_date date,                            -- optional (report has no dates)
  semester text check (semester in ('Spring','Fall')),
  academic_year int,
  delivery_mode text default 'Unspecified',     -- Face to Face | Online | Unspecified
  provider_type text check (provider_type in ('Internal','External')),
  cpd_points numeric(6,2),
  duration_hours numeric(5,2),
  description text, success_stories text, key_achievements text, recommendations text,
  source text default 'moodle',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists sessions_period_idx on public.sessions (academic_year, semester);

create table if not exists public.session_presenters (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  presenter_id uuid not null references public.presenters(id) on delete cascade,
  unique (session_id, presenter_id));

-- One row per survey submission = one attendance of a faculty member (survey-evidenced attendance).
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  participant_id uuid references public.participants(id) on delete cascade,
  attended_on date, response_key text, source text default 'survey',
  created_at timestamptz not null default now(),
  unique (session_id, response_key));

-- Survey responses (Likert 1-5; 5 = Very satisfied / Strongly agree)
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  participant_id uuid references public.participants(id) on delete set null,
  response_key text, submitted_at timestamp,
  overall_satisfaction smallint check (overall_satisfaction between 1 and 5),
  organized smallint, knowledgeable smallint, encouraged smallint, learned smallint, help smallint,
  most_useful text, suggestions text, instructor_comments text, content_comments text, other_comments text,
  created_at timestamptz not null default now(),
  unique (session_id, response_key));
create index if not exists feedback_session_idx on public.feedback (session_id);

create table if not exists public.session_files (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  kind text not null check (kind in ('material','attendance','photo','certificate')),
  name text not null, storage_path text not null, created_at timestamptz not null default now());

-- Photo and video galleries. Photos: uploaded (storage) or linked. Videos: link/embed (YouTube, Vimeo, Microsoft Stream/SharePoint,
-- direct .mp4/.webm, HLS .m3u8) or uploaded (storage, streamed with range requests).
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.sessions(id) on delete set null,   -- the success event / course (optional)
  kind text not null check (kind in ('photo','video')),
  source text not null default 'link' check (source in ('upload','link')),
  title text, caption text,                    -- caption doubles as alt text
  url text, storage_path text,
  taken_on date, featured boolean not null default false, sort_order int default 0,
  created_at timestamptz not null default now());
create index if not exists media_session_idx on public.media (session_id);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  year int not null, semester text not null check (semester in ('Spring','Fall')),
  title text not null, status text not null default 'Final' check (status in ('Draft','Final')),
  snapshot jsonb not null default '{}'::jsonb, insights jsonb not null default '[]'::jsonb,
  created_by uuid default auth.uid(), created_at timestamptz not null default now());
create index if not exists reports_period_idx on public.reports (year, semester);

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists sessions_touch on public.sessions;
create trigger sessions_touch before update on public.sessions for each row execute function public.touch_updated_at();

-- ---------- Row Level Security: signed-in staff only ----------
do $$
declare t text;
begin
  foreach t in array array['programs','presenters','session_presenters','participants','sessions','attendance','feedback','session_files','media','reports']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "staff read %1$s"  on public.%1$I', t);
    execute format('drop policy if exists "staff write %1$s" on public.%1$I', t);
    execute format('create policy "staff read %1$s"  on public.%1$I for select to authenticated using (true)', t);
    execute format('create policy "staff write %1$s" on public.%1$I for all    to authenticated using (true) with check (true)', t);
    begin execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null; end;
  end loop;
end $$;

insert into storage.buckets (id, name, public) values ('tlc-files','tlc-files',false) on conflict (id) do nothing;
drop policy if exists "staff files" on storage.objects;
create policy "staff files" on storage.objects for all to authenticated using (bucket_id='tlc-files') with check (bucket_id='tlc-files');

insert into public.programs (name, slug, description, color, sort_order) values
 ('Teaching at AU','teaching-at-au','Core pedagogy, learning design, assessment and inclusive teaching.','#39a9dc',1),
 ('Moodle Certification','moodle','Essentials of Moodle Certification and Moodle workshops.','#f29f00',2),
 ('AI Certification','ai-certification','AI literacy, DEC certificates and applied AI for teaching.','#164e9f',3),
 ('Gemini Academy','gemini-academy','Gemini for educators.','#0d657d',4),
 ('Gulf Fellowship Network','gulf-fellowship','Fellowship, FHEA pathway and peer exchange.','#6d9d31',5),
 ('AU LIFT','au-lift','Leadership, innovation and faculty transformation.','#8c2534',6),
 ('Other Internal Training','other-internal','Other internal and self-paced training.','#f6c900',7)
on conflict (slug) do nothing;
