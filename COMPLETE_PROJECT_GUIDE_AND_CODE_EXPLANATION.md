# Complete Project Guide and Code Explanation

For Group 22 (CSE341 Assignment 2). Written so that a student who knows basic programming, but not React, databases or offline web apps, can understand the project and answer the lecturer.

**How to use this guide.** Part 1 to 3 give the big picture. Part 4 explains the most important code with real line numbers (as of the last commit; if you edit a file, the numbers move). Part 5 explains the files you will not be asked about line by line. Part 6 teaches the database. Part 7 is "how do I..." recipes. Part 8 is a lecturer Q&A. Part 9 is a glossary.

**Honesty note.** The code and documents were produced mostly by an AI assistant under the group's direction. The group still has to understand and defend them. This guide explains the **core** files line by line (Part 4) and the remaining files by purpose, key idea and pitfalls (Part 5). It does not claim every one of the ~2,500 source lines is annotated.

---

## Part 1. What the project is

**Problem (from Assignment 1, "LifeFeel").** Special-needs children at PPDK USM need a simple digital way to practise, starting with recognising emotions (Happy, Sad, Angry, Shy, Worried), while teachers need to see progress and give rewards.

**Solution.** A web app with two portals:
- **Student portal:** a child taps their picture, enters a 4-digit PIN, then plays short spoken, picture-based activities. Each correct answer is worth 10 points. A wrong answer gives gentle encouragement and a retry.
- **Teacher portal:** class overview, per-student progress, assigning activities, managing rewards, filtered reports, CSV export and printing.

**Scope decision (yours):** "LifeFeel core + 5 modules": the emotion module is the flagship, and Literacy, Numeracy, Cognitive, Communication and Daily Life are extra modules on the same engine (plus a Sorting module added later to prove extensibility).

## Part 2. Technology in plain words

| Tool | What it is | Why we use it |
|------|-----------|---------------|
| **React** | A library to build screens from small reusable pieces called components. Each component is a function that returns what to draw. | Standard, many examples, easy to split a UI into parts |
| **Vite** | The tool that runs the dev server and bundles the app for production | Fast, simple |
| **Tailwind CSS** | You style by adding small class names (`rounded-card`, `min-h-11`) instead of writing separate CSS files | Consistent design tokens in one place (`src/styles/index.css`) |
| **React Router** | Maps a URL like `/teacher/reports` to a page component | Two portals, many pages |
| **Lucide** | Icon set | Icons that always sit next to text |
| **IndexedDB (via `idb`)** | A database inside the browser that survives reloads | The offline outbox |
| **Service worker (via vite-plugin-pwa/Workbox)** | A script that sits between the page and the network and can answer from a saved copy | Lets the app open with no internet |
| **Supabase** | A hosted PostgreSQL database with login and row-level security | The real, secure backend (written and tested in-process, not deployed) |
| **Vitest + Testing Library** | Run fast tests of functions and components | Unit tests |
| **Playwright** | Drives a real Chrome like a user | End-to-end tests |
| **axe-core** | Automatic accessibility checker | QA1 evidence |
| **PGlite** | PostgreSQL that runs inside Node | Test the real SQL without a cloud project |

## Part 3. Architecture

### 3.1 Layers
```mermaid
flowchart TD
  subgraph Presentation
    P[pages/ and components/<br/>what the user sees]
  end
  subgraph Logic[Business logic]
    S[services/<br/>scoring, rewards, progress, reports, auth, teacher rules]
  end
  subgraph Data[Data access]
    R[repositories/<br/>one interface, two adapters]
    O[offline/<br/>outbox + sync + cache]
  end
  P --> S
  S --> R
  S --> O
  O --> R
  R --> L[(Demo: browser storage)]
  R --> B[(Supabase: PostgreSQL + RLS)]
```
Rule: a layer talks only to the layer below. A page never reads storage directly. This is why we can swap the demo storage for Supabase without touching a page or a business rule (ADR-04).

### 3.2 The journey of one finished activity
```mermaid
sequenceDiagram
  participant C as Child
  participant UI as Play page
  participant AS as activityService
  participant OB as Outbox (IndexedDB)
  participant SE as Sync engine
  participant RP as Repository
  participant DB as Database
  C->>UI: answers last question
  UI->>AS: completeActivity(answers)
  AS->>OB: enqueue(attempt) FIRST
  AS->>SE: flush()
  alt online
    SE->>RP: saveAttempt(attempt)
    RP->>DB: submit_attempt (server re-scores)
    DB-->>RP: attempt + new rewards
    SE->>OB: remove item
    UI-->>C: "Well done! You earned 20 points"
  else offline
    SE-->>AS: nothing sent
    UI-->>C: "Saved on this device. We will send it later."
    Note over SE: later: online event, timer or tab focus triggers flush()
  end
```

### 3.3 Decisions (ADRs, full text in ARCHITECTURE.md)
| ADR | Decision | Reason |
|-----|----------|--------|
| 01 | Layered three-tier | Matches Assignment 1 |
| 02 | Modules and activity types found automatically (`import.meta.glob`) | Add content without editing old code (QA2) |
| 03 | Offline-first outbox | Fault tolerance (QA3). **Changes Assignment 1 section 10.4: tell the lecturer.** |
| 04 | Repository + adapters | Same app runs on demo storage or Supabase |
| 05 | Server decides the score | A child's browser cannot invent points (QA5) |
| 06 | Role-based access control | Students and teachers see different things (QA5) |

### 3.4 How the work actually happened (from `git log` and TASK_TRACKER.md)
All commits are dated 2026-12-20 because the build was done in one working session.

| Commit | What it contains |
|--------|------------------|
| `7b0d4dd` Initial commit (Phases 1 to 6) | Requirements and plan, scaffold, student portal with the emotion module, teacher portal, database design (SQL + adapter), offline engine and service worker |
| `3a90a1e` Phase 7 | Measured quality-attribute evidence, Sorting module, Content-Security-Policy, accessibility fixes |
| `72309e8` Phase 8 | Journey tests, phone layout fix, TEST_PLAN and TEST_CASES |
| (this phase) | README, demo guide, audit, skills, this guide |

Phases: 1 audit and requirements, 2 scaffold, 3 student portal, 4 teacher portal, 5 database, 6 offline, 7 quality evidence, 8 testing, 9 documentation. Bugs found along the way are in TEST_PLAN.md section 8.

---

## Part 4. Core code, explained line by line

### 4.1 `src/services/activities/scoring.js` (the rules)
```js
2  export const POINTS_PER_CORRECT = 10
4  export const checkAnswer = (question, optionId) => question.answer === optionId
```
- Line 2: the Assignment 1 rule lives in exactly one constant.
- Line 4: a "pure function": same input, same output, no side effects, so it is trivial to test.

```js
7  export function buildAttempt({ studentId, activity, answers, durationMs, now = new Date() }) {
8    const total = activity.questions?.length ?? 0
9    const correctCount = answers.length
10   const firstTryCorrect = answers.filter((a) => a.tries === 1).length
```
- `answers` holds only the questions the child eventually got right, each with `tries` (how many taps it took). So `correctCount = answers.length`. Stories have no questions, so `total` is 0 (`?.` and `?? 0` stop a crash).
- `firstTryCorrect` powers "first-try accuracy" in reports.
```js
12   id: crypto.randomUUID(), // client-generated => idempotent sync
16   score: correctCount * POINTS_PER_CORRECT,
22   answers, // sent to the server, which re-checks them against the stored answer key
25   synced: false,
```
- **Line 12 is the key trick of the offline design.** The browser invents the id. If the same attempt is sent twice (network retry), the database sees an id it already has and ignores the repeat. This property is called **idempotence**.
- Line 16 computes a score, but the server will recompute it (line 22 comment). The client score is only for showing the child a result immediately.

### 4.2 `src/services/activities/activityService.js` (the write path)
```js
9   const attempt = buildAttempt({ studentId, activity, answers, durationMs })
10  await outbox.enqueue(attempt)
11  await syncEngine.refreshCounts()
12  const result = await syncEngine.flush()
13  const done = result.synced.find((s) => s.id === attempt.id)
14  return { attempt: done?.attempt ?? attempt, newRewards: done?.newRewards ?? [], pending: !done }
```
- Line 10: **save locally first.** Only then try the network. If the browser is closed at line 11, the work is still in IndexedDB.
- Line 12: try to send everything queued (this attempt and any older ones).
- Line 13: was *this* attempt among the ones sent?
- Line 14: if yes use the server's version; if not (`pending: true`) show the local one. The Play page uses `pending` to show "Saved on this device".

### 4.3 `src/offline/outbox.js` (the queue)
- Line 8 to 9: `enqueue` checks whether the id is already stored and returns it if so, so enqueuing twice is harmless.
- Line 10: an item holds the attempt, a `status` (`pending` or `failed`), a `tries` counter, the last error and a timestamp.
- Line 14: `list()` sorts oldest first so results are sent in the order played.
- Lines 16 to 19: `counts()` feeds the connection banner.
- Lines 20 to 22: `retryFailed()` flips failed items back to pending (a "try again" button).

### 4.4 `src/offline/sync.js` (the engine, the most important file for QA3)
```js
7   export const isNetworkError = (e) => e instanceof TypeError || e?.name === 'AbortError' || ...
```
`fetch` throws a `TypeError` when the network is down, so that is how we tell "network problem, try later" from "server said no".

```js
11  export function createSyncEngine({ outbox, store, repository, isOnline, evaluateRewards, now })
```
It receives its dependencies as arguments ("dependency injection"). That is why `sync.test.js` can give it a fake repository and a fake network.

```js
12  let running = null
13  let dirty = false
```
- `running` holds the current flush so two triggers share one run (**single-flight**). `dirty` remembers "something new arrived during the run".

`pass(result)` (lines 20 to 42) loops over pending items:
- Line 22: if offline, stop and report.
- Line 24: `repository.saveAttempt` sends it.
- Lines 25 to 27: in Supabase mode the database already returns new rewards; in demo mode the client evaluates them.
- Line 28: **only after success** the item is removed. If anything throws, it stays.
- Lines 31 to 40, the catch: a **network error** keeps the item, counts the try and stops (we will try again later). Any **other** error (the server rejected it) marks the item `failed`, keeps it visible and continues with the next items so one bad item cannot block the queue.

`flush()` (lines 44 to 59):
- Line 45: if a run is in progress, set `dirty` and return the same promise. No second run starts.
- Line 50: `do { ... } while (dirty && !result.offline)` runs again if something was queued during the run.
- `finally` (lines 52 to 55) always resets `running` and refreshes counts, even after an error. Without it a crash would block syncing forever.

### 4.5 `src/offline/index.js` (wiring)
- Line 13: online status comes from `navigator.onLine`. **Demo caveat:** the demo "server" is local, so it never fails; we gate on `navigator.onLine` so the queue can be demonstrated.
- Lines 20 to 25: sync is triggered by the `online` event, tab becoming visible, a 30-second timer, and once at start. Four triggers because browsers do not reliably fire `online` alone.

### 4.6 `src/offline/store.js` and `cache.js`
- `createIdbStore` (line 6): opens an IndexedDB named `ppdk-offline` with two "object stores": `outbox` (keyed by `id`) and `cache`.
- `createMemoryStore` (line 25): same interface held in memory. Used in unit tests and where IndexedDB is blocked. The line-40 ternary picks one.
- `withCache` (cache.js line 4): try the network (`load()`); on success store the answer; on failure return the last stored answer; if there is none, rethrow. This is why a dashboard still shows points offline.

### 4.7 `src/repositories/index.js` (choosing the backend)
```js
9   export const isDemoMode = !(url && key)
11  const impl = isDemoMode ? Promise.resolve(localRepository) : Promise.all([import('@supabase/supabase-js'), import('./supabaseRepository')]).then(...)
18  export const repository = new Proxy({}, { get: (_, name) => ... (...args) => impl.then((r) => r[name](...args)) })
```
- Line 9: if the two environment variables are empty we are in demo mode.
- Line 13: `import(...)` inside the ternary is a **dynamic import**: the Supabase library is downloaded only if needed, keeping the demo's first load small (QA4).
- Line 18: a **Proxy** lets every other file call `repository.saveAttempt(...)` as if it were an ordinary object, while behind the scenes it waits for the right adapter to load. No other file needs `await` logic for that.

### 4.8 `src/components/activities/registry.js` and `src/modules/index.js` (QA2)
```js
3  const found = import.meta.glob(['./types/*.jsx', '!./types/*.test.jsx'], { eager: true })
5  export const activityTypes = Object.fromEntries(Object.values(found).map((m) => [m.type, m.default]))
```
- `import.meta.glob` is a Vite feature: "import every file matching this pattern". Adding a new file in `types/` makes it appear here with no edit.
- The `!` pattern excludes test files. **This was a real bug:** without it the test file was bundled into the browser and crashed with `describe is not defined`.
- Each type file exports `type` (a string such as `'choice'`) and a default React component. The result is a lookup table `{ choice: ChoiceActivity, story: StoryActivity, sort: SortActivity }`.

`modules/index.js`: line 4 globs every `*/manifest.js`; lines 17 to 19 flatten all modules' activities and stamp each with its `category` and `moduleId`; lines 21 to 23 are lookup helpers. A manifest is plain data (questions, options, the right answer), so **adding content is adding data**.

### 4.9 `src/pages/student/Play.jsx` (gluing it together)
- Line 20: look up the activity from the URL (`/student/play/:activityId`). Line 21: unknown id gives the NotFound page.
- Line 22: `activityTypes[activity.type]` picks the right engine. The page does not know or care what kinds exist.
- Lines 24 to 34 `finish`: stop speech, call `completeActivity`, show the result, play a tone, speak. If saving throws, show a calm message ("Your work is safe, please try again").
- Lines 42 to 46: show "Saved on this device" when `pending`.
- Lines 47 to 49: show any new star.

### 4.10 `src/services/auth/authService.js` (login rules)
- Lines 3 to 5: 5 failures lock a username for 30 seconds. This is only "damping" in the browser; Supabase also rate-limits.
- Line 9: **one message for every failure.** If we said "no such user" vs "wrong PIN", an attacker could discover which usernames exist (account enumeration).
- Line 15: reject absurdly long input.
- Lines 21 to 22: if a student logs in at the teacher door (or vice versa) the credentials may be valid but the role is wrong, so we **sign out** (do not keep the session) and show the same generic error.
- Line 27: success clears the failure counter.

### 4.11 `src/components/common/ProtectedRoute.jsx`
Three decisions in order: still loading? show "Loading". No user? go to that portal's login. Wrong role? go to your own home. Remember this only controls what the **screen** shows. In Supabase mode the database enforces access (Part 6). In demo mode there is no real enforcement (disclose this).

### 4.12 `src/App.jsx` and `src/main.jsx`
- `main.jsx` lines 11 to 12 start the service worker and auto-sync before React renders. Lines 16 to 22 wrap the app in providers: Router (URLs), Auth (who is logged in), Prefs (accessibility settings).
- `App.jsx` lines 12 to 22: `lazy(() => import(...))` splits each page into its own file loaded on demand (smaller first download). Line 26: `Suspense` shows "Loading" while a page loads. Lines 30 and 38: whole route groups are wrapped in `ProtectedRoute`, so a new student page inherits protection automatically.

### 4.13 `src/contexts/PrefsContext.jsx` and `src/utils/audio.js`
- PrefsContext lines 14 to 17: when the user changes, load their settings. Lines 19 to 24: copy settings onto the `<html>` element as `data-reduced-motion`, `data-contrast` and a font size; the CSS reacts to those attributes. Line 29: saving fails quietly offline, the setting still applies on screen.
- audio.js: `unlockAudio` (line 8) must run inside a user tap because browsers block sound until the user interacts. `speak` (line 15) uses the built-in SpeechSynthesis at a slower rate (0.85). `playTone` (line 30) builds a short melody from oscillators with Web Audio, which starts instantly, unlike loading sound files. Line 32 records the moment the sound was scheduled for the latency measurement. **Whether it is audible on a given device is untested.**

---

## Part 5. The remaining files, by purpose

| File | Purpose and key idea | Watch out for |
|------|----------------------|----------------|
| `components/activities/types/ChoiceActivity.jsx` | Shows one question at a time with 2 to 4 big options. Wrong tap: gentle message, option marked, try again (`aria-disabled` so keyboard focus stays). Right tap: tone, "Great job", focus the Next button. After Next, focus moves to the new question heading. Records `{questionId, selectedOptionId, tries}`. Calls `startInteraction`/`endInteraction` for latency | Real bugs here were found by tests: focus loss, sideways scrolling |
| `.../types/StoryActivity.jsx` | Pages with picture and text and "Listen again"; no questions, so no points | Completes with an empty `answers` array |
| `.../types/SortActivity.jsx` | Added later: tap the place (bin) an item belongs in. Same answer format | Proof of QA2 |
| `components/activities/Visual.jsx`, `EmotionFace.jsx` | Draws emoji, text, counted items or an SVG face for the five emotions | Large emoji strings must wrap on phones |
| `components/common/Button.jsx` | The one button style, 56 px minimum via `--min-touch` | Do not shrink |
| `components/common/ConnectionBanner.jsx` | `role="status"` banner: online/offline and pending count | Has `data-` attributes the tests read |
| `components/layout/*Shell.jsx` | Navigation frames for each portal; teacher shell shows the demo-mode warning | |
| `components/charts/*` | Simple bar list and trend line, each with a hidden table for screen readers | |
| `modules/*/manifest.js` | The content. Each activity: `id`, `type`, `title`, `level`, `questions[{id, prompt, visual, options, answer}]` | Emotions may only use the five LifeFeel emotions (a test enforces it) |
| `database/seed.js` | Fictional users, teacher link, rewards, sample attempts for the demo. Passwords stored as salted SHA-256 hashes. `SEED_VERSION` forces a refresh when changed | Demo only; hashing in the browser is not real security |
| `repositories/localRepository.js` | Implements the interface on `localStorage` (key `ppdk.demo.db.v1`). `saveAttempt` ignores a repeated id | Not secure; for the demo |
| `repositories/supabaseRepository.js` | Implements the same interface on Supabase. Turns a 4-digit PIN into a longer password (`ppdk-pin-1111`) because Supabase needs 6+ characters; calls the `submit_attempt` database function and never sends a score | Never run on a live project |
| `services/progress/progressService.js` | Summaries per category, recommendations (assigned first, then social), merges unsent outbox items so offline results show | |
| `services/rewards/rewardService.js` | Decides which rewards a student has earned and grants each once | In Supabase mode the database does this |
| `services/reports/reportService.js` | Filters, accuracy, per-day points, completion rates, CSV. CSV cells that start with `=`, `+`, `-`, `@` are neutralised to stop spreadsheet formula injection | |
| `services/teacher/teacherService.js` | Teacher actions. `assertTeacher` and `assertAssigned` throw `PermissionError` when a student, or a teacher with the wrong student, calls them | Client-side in demo mode |
| `hooks/useClassData.js`, `useSyncStatus.js` | Load the teacher's class data; subscribe to sync-engine state | |
| `pages/**` | One file per screen; they only compose components and call services | |
| `utils/latency.js` | Starts a timer at the input event's own timestamp and stops after React rendered and the browser painted | Does not include touch hardware or audio device delay |
| `styles/index.css` | Design tokens, focus ring, reduced motion, high contrast, print styles | |
| `vite.config.js` | Plugins, PWA manifest and precaching, test config, **production Content-Security-Policy** | CSP applies to builds only |
| `scripts/generate-content-sql.mjs` | Writes `0004_content.sql` from the manifests so the database content cannot drift from the app | A test fails if they differ |
| `scripts/create-demo-users.mjs` | Creates Supabase auth users; reads the service key from your shell, never from a file | Not run |

---

## Part 6. The database, taught from scratch

### 6.1 Concepts
- A **table** is a spreadsheet with strict column types. A **row** is one record.
- A **primary key** uniquely identifies a row (our `attempts.id` is the browser-made UUID).
- A **foreign key** points to a row in another table (an attempt points to a student and an activity).
- A **view** is a saved query that looks like a table. Ours, `student_summary`, adds up points from attempts, so **points are never stored and cannot be edited**.
- **Row Level Security (RLS)** attaches a rule to a table: "a user may see/change only the rows for which this condition is true". The rule runs inside the database, so even a hacked browser cannot bypass it.
- A **policy** is one such rule. `auth.uid()` is the id of the logged-in user.
- **SECURITY DEFINER** function: runs with its owner's power, not the caller's. We use it for the few things a student may trigger but not do directly (submitting an attempt).

### 6.2 Tables (see `0001_schema.sql` and DATABASE.md)
`profiles` (everyone: role, username, display name), `students`, `teachers`, `teacher_students` (who teaches whom), `activities`, `questions`, `answer_options` (with `is_correct`), `attempts`, `student_progress`, `rewards`, `student_rewards`, `assignments`, `accessibility_preferences`.

### 6.3 Security walk-through of `0002_security.sql`
- Lines 26 to 27: **take every right away first** (`revoke all`), then grant back only what is needed. Default deny.
- Line 36: students may read answer-option columns **except** `is_correct`. They can see the choices but never the key.
- Line 38: users may update only their display name and avatar, so nobody can promote themselves to teacher.
- Lines 45 to 57: switch RLS on for every table. A table with RLS on and no matching policy returns nothing.
- Lines 59 to 69: example policies. `profiles_read`: you may read your own profile, or a profile of a student you teach (`is_teacher_of`).
- There is **no policy and no grant** that lets a student insert into `attempts`. The only door is `submit_attempt`.

### 6.4 `submit_attempt` in `0003_functions.sql`
- Lines 39 to 41: only a logged-in student may call it.
- Lines 44 to 50: **idempotence in SQL.** If the id exists and belongs to this student, return it with `duplicate: true`. If it belongs to someone else, refuse (id theft).
- Lines 52 to 56: unknown activity or malformed answers are rejected.
- Lines 61 to 73: the **trusted scoring**. For each answer sent, join to `answer_options` and count how many chosen options are marked correct. The client never says "I scored 20". A forged question or option id simply does not join, so it scores 0.
- Line 75: the client timestamp is clamped to between 30 days ago and now.
- Line 80: duration is clamped to 0 to one hour.
- Lines 83 to 89: update the progress row with `on conflict ... do update` ("insert or update").
- Line 92: call `evaluate_rewards`, which grants each earned reward once (`on conflict do nothing`).
- Lines 97 to 99: functions are public by default in PostgreSQL, so we explicitly revoke and grant. `evaluate_rewards` has no grant at all: it can only be reached through `submit_attempt`.

### 6.5 How we know it works
`src/database/rls.test.js` starts PGlite, applies the real migration files, creates fake users, and **attacks**: reads other students' data, inserts attempts directly, forges scores, reads the answer key, promotes itself. All 18 pass. **Limit:** not run on a real Supabase project; Supabase's own auth tokens, API layer and rate limits are untested.

---

## Part 7. Practical how-tos

**Run it:** `npm install`, `npm run dev`. **Tests:** `npm test`, `npm run test:e2e`.

**Add a new activity (data only).** Open a module's `manifest.js` and add an object to `activities` with a unique `id`, `type: 'choice'`, `title`, `level`, `instructions` and `questions` (each with `options` and the `answer` id). Then run `node scripts/generate-content-sql.mjs` so the SQL matches, and `npm test`.

**Add a new module.** Create `src/modules/<name>/manifest.js` exporting `{ id, category, activities }`. Nothing else changes.

**Add a new activity type.** Create `components/activities/types/MyType.jsx` exporting `type = 'mytype'` and a default component receiving `{ activity, prefs, onComplete }`. Call `onComplete({ answers, durationMs })` in the standard format. Add a migration widening the `type` check (copy `0003a_activity_types.sql`).

**Change the points per answer.** Edit `POINTS_PER_CORRECT` in `scoring.js` **and** the `* 10` values in `0003_functions.sql`, then update tests. (Two places is a known weakness; mention it if asked.)

**Connect Supabase.** Follow README "Using a real Supabase project". Never put the service key in a file that is committed.

**Reset demo data.** DevTools, Application, "Clear site data".

**Make a screen accessible.** Use the shared `Button`, add the screen to `tests/e2e/accessibility.spec.js`, run it.

**Debug offline.** DevTools, Application, IndexedDB, `ppdk-offline`, `outbox` shows queued attempts; Network, Offline toggles connectivity.

---

## Part 8. Lecturer Q&A (prepare your own words)

1. **Why layered architecture?** Pages, rules and storage change for different reasons. Keeping them apart let us swap storage (demo to Supabase) without changing the rules, and test the rules without a screen.
2. **Which quality attributes and how did you prove them?** QA1 to QA5; evidence table in QUALITY_ATTRIBUTES.md; each has measured numbers and written limits.
3. **Is 100 ms really met?** Visual feedback: yes, measured, p95 19 to 27 ms normally and 59 to 64 ms with the CPU slowed 4x (worst 83 to 96 ms, so margin is thin). Sound: we measured when sound is scheduled, not device output, so we do not claim it.
4. **Is it secure?** The database design is, and 18 attack tests prove it on real PostgreSQL. The demo mode is not, and we say so on screen. We never ran it on live Supabase.
5. **Why did you change Assignment 1's offline limitation?** The brief asks for fault tolerance. Children lose Wi-Fi; losing their work is unacceptable. We disclosed it as ADR-03.
6. **How does a client not cheat?** The browser only sends which option was picked. The database checks it against a key students cannot read.
7. **What if the same result is sent twice?** The browser-made UUID is the primary key; the database returns the stored row instead of inserting again. Tested in the sync tests, the SQL tests and the offline e2e test (exactly one record).
8. **How is it modular?** Content is data in manifests, activity types are plug-in files, both discovered automatically. We proved it by adding the Sorting module with zero edits to existing source.
9. **What did testing find?** 10 defects (TEST_PLAN.md section 8), including a contrast failure, lost keyboard focus and sideways scrolling on phones.
10. **What would you do next?** Run on a live Supabase project, test on a real tablet with PPDK staff, measure audio latency on hardware, screen-reader test, and replace PIN login with something stronger for older users.
11. **Did AI write this?** Yes, largely, under our direction; we reviewed it and ran the tests. (Be honest. See SUBMISSION_CHECKLIST.md.)
12. **Why can students not see rewards management?** Assignment 1 says students must not see reports or reward management; they see only their own points and stars. This is an open question for the lecturer.

## Part 9. Glossary
**ADR** architecture decision record. **Adapter** code that makes one thing look like another interface. **Idempotent** doing it twice has the same effect as once. **Outbox** local queue of work waiting to be sent. **PWA** web app that can work offline and be installed. **Service worker** background script that can answer requests from a saved copy. **RLS** database rules about which rows a user can touch. **RBAC** role-based access control. **CSP** a browser rule listing where scripts may come from. **axe** accessibility checker. **WCAG** the web accessibility guidelines. **p95** the value 95% of samples are below. **Dependency injection** passing what a function needs as arguments, so tests can pass fakes.
