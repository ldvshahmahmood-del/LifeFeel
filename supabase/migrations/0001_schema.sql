-- PPDK Learning Platform - schema (PostgreSQL / Supabase)
-- Assumes Supabase's `auth` schema (auth.users, auth.uid()).

create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  role         text not null check (role in ('student', 'teacher')),
  username     text not null unique check (username ~ '^[a-z0-9._-]{2,32}$'),
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar       text not null default '🙂',
  is_sample    boolean not null default false,
  created_at   timestamptz not null default now(),
  unique (id, role)
);

-- Composite FKs guarantee a students row can only point at a profile whose role is 'student'.
create table public.students (
  profile_id uuid primary key,
  role       text not null default 'student' check (role = 'student'),
  created_at timestamptz not null default now(),
  foreign key (profile_id, role) references public.profiles (id, role) on delete cascade
);
create table public.teachers (
  profile_id uuid primary key,
  role       text not null default 'teacher' check (role = 'teacher'),
  created_at timestamptz not null default now(),
  foreign key (profile_id, role) references public.profiles (id, role) on delete cascade
);

create table public.teacher_students (
  teacher_id uuid not null references public.teachers (profile_id) on delete cascade,
  student_id uuid not null references public.students (profile_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (teacher_id, student_id)
);
create index teacher_students_student_idx on public.teacher_students (student_id);

-- Learning content (generated from src/modules by scripts/generate-content-sql.mjs)
create table public.activities (
  id           text primary key,
  module_id    text not null,
  category     text not null check (category in ('social','literacy','numeracy','cognitive','communication','living-skills')),
  type         text not null check (type in ('choice', 'story')),
  title        text not null,
  instructions text not null,
  level        integer not null default 1 check (level between 1 and 5),
  pages        jsonb
);
create table public.questions (
  id          text primary key,
  activity_id text not null references public.activities (id) on delete cascade,
  position    integer not null,
  prompt      text not null,
  visual      jsonb,
  unique (activity_id, position)
);
create table public.answer_options (
  id          text primary key,
  question_id text not null references public.questions (id) on delete cascade,
  position    integer not null,
  label       text not null,
  visual      jsonb,
  is_correct  boolean not null default false,
  unique (question_id, position)
);
-- exactly one correct option per question
create unique index answer_options_one_correct on public.answer_options (question_id) where is_correct;

create table public.attempts (
  id               uuid primary key,                       -- generated on the client: makes sync idempotent
  student_id       uuid not null references public.students (profile_id) on delete cascade,
  activity_id      text not null references public.activities (id),
  category         text not null,
  score            integer not null check (score >= 0),
  max_score        integer not null check (max_score >= 0),
  correct_count    integer not null check (correct_count >= 0),
  total_questions  integer not null check (total_questions >= 0),
  first_try_correct integer not null check (first_try_correct >= 0),
  duration_ms      integer not null check (duration_ms between 0 and 3600000),
  answers          jsonb not null default '[]'::jsonb,
  completed        boolean not null default true,
  created_at       timestamptz not null,                   -- when the child finished (clamped server-side)
  received_at      timestamptz not null default now(),
  is_sample        boolean not null default false,
  check (score <= max_score),
  check (correct_count <= total_questions),
  check (first_try_correct <= correct_count)
);
create index attempts_student_time_idx on public.attempts (student_id, created_at desc);
create index attempts_activity_idx on public.attempts (activity_id);

create table public.student_progress (
  student_id      uuid not null references public.students (profile_id) on delete cascade,
  activity_id     text not null references public.activities (id),
  attempts_count  integer not null default 0,
  best_score      integer not null default 0,
  last_score      integer not null default 0,
  completed       boolean not null default false,
  last_attempt_at timestamptz,
  primary key (student_id, activity_id)
);

create table public.rewards (
  id              text primary key,
  title           text not null check (char_length(title) between 1 and 40),
  description     text not null default '' check (char_length(description) <= 120),
  icon            text not null default '🏅',
  condition_type  text not null check (condition_type in ('points', 'activities-completed')),
  condition_value integer not null check (condition_value between 1 and 10000),
  created_by      uuid references public.teachers (profile_id) on delete set null,
  is_sample       boolean not null default false
);
create table public.student_rewards (
  student_id uuid not null references public.students (profile_id) on delete cascade,
  reward_id  text not null references public.rewards (id) on delete cascade,
  awarded_at timestamptz not null default now(),
  awarded_by uuid references public.teachers (profile_id) on delete set null, -- null = automatic
  is_sample  boolean not null default false,
  primary key (student_id, reward_id)                      -- duplicate awards are impossible
);
create index student_rewards_reward_idx on public.student_rewards (reward_id);

create table public.accessibility_preferences (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  prefs      jsonb not null default '{}'::jsonb check (jsonb_typeof(prefs) = 'object'),
  updated_at timestamptz not null default now()
);

create table public.assignments (
  id          uuid primary key default gen_random_uuid(),
  teacher_id  uuid not null,
  student_id  uuid not null,
  activity_id text not null references public.activities (id) on delete cascade,
  note        text not null default '' check (char_length(note) <= 200),
  created_at  timestamptz not null default now(),
  unique (student_id, activity_id),
  foreign key (teacher_id, student_id) references public.teacher_students (teacher_id, student_id) on delete cascade
);
create index assignments_student_idx on public.assignments (student_id);
