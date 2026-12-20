-- Row Level Security and privileges.
-- Principles: deny by default; students never write scores/points/rewards directly;
-- teachers only reach students linked in teacher_students.

-- ---------- helpers (SECURITY DEFINER avoids RLS recursion) ----------
create function public.current_role_name() returns text
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() $$;

create function public.is_teacher_of(p_student uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.teacher_students where teacher_id = auth.uid() and student_id = p_student) $$;

-- Login screen helper: lists student names/avatars for the picture picker (see DATABASE.md privacy note).
create function public.list_login_students() returns table (username text, display_name text, avatar text)
language sql stable security definer set search_path = public as
$$ select username, display_name, avatar from public.profiles where role = 'student' order by display_name $$;

-- Aggregates are derived from attempts: there is no editable points balance.
create view public.student_summary with (security_invoker = true) as
  select student_id, coalesce(sum(score), 0)::int as total_points,
         count(distinct activity_id) filter (where completed)::int as completed_activities
  from public.attempts group by student_id;

-- ---------- privileges ----------
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.current_role_name(), public.is_teacher_of(uuid) to authenticated;
grant execute on function public.list_login_students() to anon, authenticated;

grant select on public.profiles, public.students, public.teachers, public.teacher_students,
  public.activities, public.questions, public.attempts, public.student_progress,
  public.rewards, public.student_rewards, public.assignments, public.student_summary to authenticated;
-- Students cannot read the answer key: is_correct is deliberately not granted.
grant select (id, question_id, position, label, visual) on public.answer_options to authenticated;

grant update (display_name, avatar) on public.profiles to authenticated;           -- role/username immutable
grant insert, update on public.rewards to authenticated;                           -- teachers (policy)
grant insert on public.student_rewards to authenticated;                           -- teachers (policy)
grant select, insert, update on public.accessibility_preferences to authenticated;
grant insert, delete on public.assignments to authenticated;                       -- teachers (policy)

-- ---------- RLS ----------
alter table public.profiles                  enable row level security;
alter table public.students                  enable row level security;
alter table public.teachers                  enable row level security;
alter table public.teacher_students          enable row level security;
alter table public.activities                enable row level security;
alter table public.questions                 enable row level security;
alter table public.answer_options            enable row level security;
alter table public.attempts                  enable row level security;
alter table public.student_progress          enable row level security;
alter table public.rewards                   enable row level security;
alter table public.student_rewards           enable row level security;
alter table public.accessibility_preferences enable row level security;
alter table public.assignments               enable row level security;

create policy profiles_read   on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_teacher_of(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy students_read on public.students for select to authenticated
  using (profile_id = auth.uid() or public.is_teacher_of(profile_id));
create policy teachers_read on public.teachers for select to authenticated
  using (profile_id = auth.uid());
create policy teacher_students_read on public.teacher_students for select to authenticated
  using (teacher_id = auth.uid() or student_id = auth.uid());

create policy activities_read on public.activities     for select to authenticated using (true);
create policy questions_read  on public.questions      for select to authenticated using (true);
create policy options_read    on public.answer_options for select to authenticated using (true);

-- No INSERT/UPDATE/DELETE policy on attempts or student_progress: writes only via submit_attempt().
create policy attempts_read on public.attempts for select to authenticated
  using (student_id = auth.uid() or public.is_teacher_of(student_id));
create policy progress_read on public.student_progress for select to authenticated
  using (student_id = auth.uid() or public.is_teacher_of(student_id));

create policy rewards_read   on public.rewards for select to authenticated using (true);
create policy rewards_insert on public.rewards for insert to authenticated
  with check (public.current_role_name() = 'teacher' and created_by = auth.uid());
create policy rewards_update on public.rewards for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid());

create policy student_rewards_read on public.student_rewards for select to authenticated
  using (student_id = auth.uid() or public.is_teacher_of(student_id));
create policy student_rewards_teacher_insert on public.student_rewards for insert to authenticated
  with check (public.is_teacher_of(student_id) and awarded_by = auth.uid());

create policy prefs_own on public.accessibility_preferences for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy assignments_read on public.assignments for select to authenticated
  using (teacher_id = auth.uid() or student_id = auth.uid());
create policy assignments_insert on public.assignments for insert to authenticated
  with check (teacher_id = auth.uid() and public.is_teacher_of(student_id));
create policy assignments_delete on public.assignments for delete to authenticated
  using (teacher_id = auth.uid());
