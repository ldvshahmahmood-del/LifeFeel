# DATABASE — design, security and how to apply it

Status: **written and tested against a real PostgreSQL engine (PGlite) with a stand-in for Supabase's `auth` schema. NOT yet applied to a live Supabase project** (none exists yet). Anything that depends on Supabase Auth itself (sign-in, JWT handling, rate limits) is untested.

## Files
| File | Purpose |
|---|---|
| `supabase/migrations/0001_schema.sql` | Tables, keys, constraints, indexes |
| `0002_security.sql` | Helper functions, privileges, RLS policies |
| `0003_functions.sql` | `submit_attempt()` and `evaluate_rewards()` (trusted scoring) |
| `0004_content.sql` | GENERATED from `src/modules/*/manifest.js` (`node scripts/generate-content-sql.mjs`) |
| `0005_default_rewards.sql` | Default reward catalogue |
| `scripts/create-demo-users.mjs` | Creates fictional demo accounts (needs service-role key in your shell) |

## Tables (A1 "Data and Storage Module")
| Table | Purpose | Key points |
|---|---|---|
| `profiles` | One row per person (`role` = student/teacher) | PK = `auth.users.id`; `role` and `username` cannot be changed by users (column grants) |
| `students`, `teachers` | Role tables | Composite FK `(profile_id, role)` makes a student row impossible for a teacher profile |
| `teacher_students` | Which teacher sees which student | PK `(teacher_id, student_id)`; writable only with the service role |
| `activities`, `questions`, `answer_options` | Learning content | One correct option per question (partial unique index); generated from the modules |
| `attempts` | One finished activity | PK is a **client-generated UUID** => replays cannot duplicate; CHECK constraints keep scores consistent |
| `student_progress` | Per student+activity summary | Written only by `submit_attempt` |
| `rewards`, `student_rewards` | Catalogue and awards | PK `(student_id, reward_id)` => a reward can never be awarded twice |
| `accessibility_preferences` | Per-user settings | Private to the owner |
| `assignments` | Teacher-recommended activities | FK `(teacher_id, student_id)` to `teacher_students` |
| `student_summary` (view) | Points and completed count | **Derived** from attempts: there is no editable points balance |

## Security model (QA5)
1. **Deny by default**: RLS on every table; privileges revoked then granted one by one.
2. **Students cannot write scores.** There is no INSERT/UPDATE policy on `attempts` or `student_progress`. The only way in is `submit_attempt()`, which (a) requires a student session, (b) re-checks each chosen option against the stored answer key, (c) computes 10 points per correct answer, (d) clamps duration and timestamp, (e) grants rewards in the same transaction.
3. **Students cannot read the answer key**: `answer_options.is_correct` has no SELECT grant.
4. **Teachers reach only their students** through `is_teacher_of()` (SECURITY DEFINER, avoids RLS recursion).
5. **Roles are immutable for users**: only `display_name` and `avatar` are updatable on `profiles`.
6. Internal function `evaluate_rewards()` has no grant: reachable only via `submit_attempt`.

Tests: `src/database/rls.test.js` (18 tests) runs the real SQL and attacks it (forged inserts, key reads, role changes, cross-class reads, attempt-id theft, replays, duplicate rewards).

## Known limitations (honest list)
- **Not run on live Supabase yet.** PGlite proves the SQL and policies; it does not prove Supabase Auth behaviour.
- **Offline vs answer key**: the client bundle contains the answer key so it can give instant offline feedback. The *server* does not trust it (it re-scores from `selectedOptionId`), but a determined user can read the bundle. Acceptable for this prototype; the points cannot be inflated beyond what the key allows.
- **Login picker privacy**: `list_login_students()` is callable by anonymous users and returns student first names and avatars so children can tap their picture. For a real deployment, restrict it by device/class code. Demo data is fictional.
- **4-digit PINs are weak**; Supabase rate-limits sign-ins, but production should use longer secrets or a class code plus PIN.
- `student_summary` is derived at read time; fine for this scale, would need a materialised table at larger scale.

## Applying to Supabase (needs your approval of a project)
1. Create a project (free tier is enough). Do **not** share the service-role key in chat.
2. In the SQL editor (or `supabase db push`), run the migrations in order.
3. Create demo users: `node scripts/create-demo-users.mjs` with the keys set in your shell only.
4. Copy `.env.example` to `.env.local`; set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (publishable key only). The app switches to Supabase mode automatically; remove them to return to demo mode.
