-- Trusted-side operations. Clients never send scores or rewards: they send what the child
-- chose, and the database decides what is correct and what it is worth (10 points each, per Assignment 1).

create function public.evaluate_rewards(p_student uuid) returns jsonb
language sql security definer set search_path = public as
$$
  with stats as (
    select coalesce(sum(score), 0) as pts,
           count(distinct activity_id) filter (where completed) as done
    from public.attempts where student_id = p_student
  ),
  granted as (
    insert into public.student_rewards (student_id, reward_id)
    select p_student, r.id from public.rewards r, stats s
    where (r.condition_type = 'points' and s.pts >= r.condition_value)
       or (r.condition_type = 'activities-completed' and s.done >= r.condition_value)
    on conflict do nothing
    returning reward_id
  )
  select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb)
  from public.rewards r join granted g on g.reward_id = r.id
$$;

create function public.submit_attempt(
  p_id uuid, p_activity_id text, p_answers jsonb, p_duration_ms integer, p_client_time timestamptz default now()
) returns jsonb
language plpgsql security definer set search_path = public as
$$
declare
  v_student  uuid := auth.uid();
  v_act      public.activities%rowtype;
  v_existing public.attempts%rowtype;
  v_total    integer;
  v_correct  integer;
  v_first    integer;
  v_when     timestamptz;
  v_attempt  public.attempts%rowtype;
begin
  if v_student is null or public.current_role_name() is distinct from 'student' then
    raise exception 'Only students can submit attempts' using errcode = '42501';
  end if;

  -- Idempotency: a replayed sync returns the stored attempt instead of creating another.
  select * into v_existing from public.attempts where id = p_id;
  if found then
    if v_existing.student_id <> v_student then
      raise exception 'Attempt id belongs to someone else' using errcode = '42501';
    end if;
    return jsonb_build_object('duplicate', true, 'attempt', to_jsonb(v_existing), 'new_rewards', '[]'::jsonb);
  end if;

  select * into v_act from public.activities where id = p_activity_id;
  if not found then raise exception 'Unknown activity' using errcode = '22023'; end if;
  if jsonb_typeof(p_answers) is distinct from 'array' then
    raise exception 'answers must be an array' using errcode = '22023';
  end if;

  select count(*) into v_total from public.questions where activity_id = p_activity_id;

  -- Score from the stored answer key; one answer per question counts.
  with ans as (
    select distinct on (x->>'questionId')
           p_activity_id || ':' || (x->>'questionId') as qid,
           p_activity_id || ':' || (x->>'questionId') || ':' || (x->>'selectedOptionId') as oid,
           case when (x->>'tries') ~ '^[0-9]{1,3}$' then greatest((x->>'tries')::int, 1) else 1 end as tries
    from jsonb_array_elements(p_answers) x
    order by x->>'questionId'
  )
  select count(*) filter (where o.is_correct),
         count(*) filter (where o.is_correct and ans.tries = 1)
    into v_correct, v_first
  from ans
  join public.answer_options o on o.id = ans.oid and o.question_id = ans.qid;

  v_when := least(now(), greatest(coalesce(p_client_time, now()), now() - interval '30 days'));

  insert into public.attempts (id, student_id, activity_id, category, score, max_score, correct_count,
                               total_questions, first_try_correct, duration_ms, answers, completed, created_at)
  values (p_id, v_student, p_activity_id, v_act.category, v_correct * 10, v_total * 10, v_correct,
          v_total, v_first, greatest(0, least(coalesce(p_duration_ms, 0), 3600000)), p_answers, true, v_when)
  returning * into v_attempt;

  insert into public.student_progress (student_id, activity_id, attempts_count, best_score, last_score, completed, last_attempt_at)
  values (v_student, p_activity_id, 1, v_attempt.score, v_attempt.score, true, v_when)
  on conflict (student_id, activity_id) do update
    set attempts_count = student_progress.attempts_count + 1,
        best_score = greatest(student_progress.best_score, excluded.best_score),
        last_score = excluded.last_score, completed = true,
        last_attempt_at = greatest(student_progress.last_attempt_at, excluded.last_attempt_at);

  return jsonb_build_object('duplicate', false, 'attempt', to_jsonb(v_attempt),
                            'new_rewards', public.evaluate_rewards(v_student));
end
$$;

-- New functions are executable by PUBLIC by default: lock them down explicitly.
revoke execute on function public.evaluate_rewards(uuid) from public, anon, authenticated;
revoke execute on function public.submit_attempt(uuid, text, jsonb, integer, timestamptz) from public, anon;
grant execute on function public.submit_attempt(uuid, text, jsonb, integer, timestamptz) to authenticated;
-- evaluate_rewards stays internal (no grant): it is only reachable through submit_attempt.
