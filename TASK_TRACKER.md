# TASK TRACKER

Legend: [x] done · [ ] pending · [~] in progress

## Phase 1 — Analysis & architecture
- [x] Read Assignment 1 (LifeFeel), instructions, rubric
- [x] Capability/tool audit
- [x] Scope decision: LifeFeel core + 5 modules
- [x] REQUIREMENTS.md, ARCHITECTURE.md, PROJECT_PLAN.md, TASK_TRACKER.md
- [ ] Confirm student reward visibility (open question)

## Phase 2 — Init & design system
- [x] Dependencies installed (React 19, Vite 8, Tailwind 4, Router 7, Lucide, idb, Vitest 5, RTL, vite-plugin-pwa, Playwright, axe)
- [x] Scaffold: vite.config.js, design tokens (src/styles/index.css), Button, Home, NotFound, router
- [x] Verified: 3 Vitest tests pass, production build OK, Home page rendered and checked in Chrome
- [ ] Layouts (student/teacher shells), settings context, remaining shared components (Phase 3 start)
- Known: Home links to /student/login and /teacher/login currently reach the 404 page until Phases 3-4
## Phase 3 — Student Portal
- [x] Data layer: seed (fictional, isSample), local demo repository (idempotent saveAttempt / grantReward), salted-hash demo auth with lockout
- [x] Services: scoring (10 pts/correct, per A1), progress (points derived from attempts), rewards (no duplicates)
- [x] Activity engine: type registry (choice, story) + module registry (6 manifests, auto-discovered)
- [x] Content: emotions (2 stories, Name the Face, Match the Feeling) + literacy, numeracy, cognitive, communication, living-skills
- [x] Pages: student login (avatar + PIN pad), dashboard, category, play, stars, settings (5 accessibility prefs)
- [x] Verified: 21 Vitest tests pass; build OK; real Chrome walkthrough of login -> activity -> retry -> points -> reward banner
- [ ] Not yet verified: audio actually audible (speech/tones), tablet/mobile layout, keyboard-only run, logout in browser (unit-tested only)
- [ ] Open: first-interaction feedback latency measured 82 ms once (AudioContext cold start), later ~8-10 ms; proper measurement in Phase 7
## Phase 4 — Teacher Portal
- [x] Teacher login (separate form, role-checked), TeacherShell (sidebar identity), ProtectedRoute role separation
- [x] Dashboard: 4 tiles from stored attempts, accuracy-by-category bars, points-per-day chart (+ hidden data table), recent activity, attention list; filters student/category/date/sample
- [x] Students: search, table, detail (history, category progress, assignments, rewards + manual award, reward history)
- [x] Activities: browse, details, completion stats, assign with note (shown to student as "From your teacher")
- [x] Rewards: catalogue, add reward (validated), existing qualifiers receive it once
- [x] Reports: filters, category performance, history, completion rates, CSV export (formula-injection safe), print/save as PDF
- [x] Verified: 35 Vitest tests pass; Chrome walkthrough of bad login, dashboard, filters, assign, CSV download, student sees assignment, student redirected from /teacher
- [ ] Not verified: print-to-PDF output, tablet/mobile layouts of teacher pages, keyboard-only run, axe scan
- Note: seed bumped to v2 (sample rewards made consistent with sample points); wipes demo data in an existing browser once
## Phase 5 — Backend and database (no live Supabase project yet)
- [x] Migrations 0001-0005: schema, RLS + privileges, trusted `submit_attempt`/`evaluate_rewards`, generated content SQL, default rewards
- [x] Repository interface extended (authenticate/currentUser/signOut); auth service no longer touches credentials; Supabase adapter (`supabaseRepository.js`) selected by env vars, lazy-loaded
- [x] Client sends chosen options; server re-scores from the answer key (client score is ignored)
- [x] Verified in real PostgreSQL (PGlite): 18 tests attack the policies; 57 tests total pass; demo mode re-checked in Chrome (student attempt appears on teacher dashboard as 'Recorded', student blocked from /teacher, wrong-door login keeps no session)
- [ ] NOT verified: anything on live Supabase (Auth sign-in, JWT, rate limits, real network). Needs an approved project + `scripts/create-demo-users.mjs`
- [ ] `npm audit`: 4 moderate advisories, via vite-plugin-pwa -> workbox -> minimatch (build tooling, not shipped). Revisit in Phase 6 when PWA plugin is configured
## Phase 6 — Offline functionality (QA3)
- [x] IndexedDB outbox (`src/offline/store.js`, `outbox.js`) written BEFORE any network call; in-memory fallback if IndexedDB is unavailable
- [x] Sync engine (`sync.js`): oldest first, single-flight, idempotent (attempt UUID), network errors keep items queued, server rejections mark `failed` (visible, retry button)
- [x] Triggers: `online` event, tab becoming visible, app start, 30 s timer, finish button
- [x] Read cache + outbox merge: dashboard/points/progress update instantly offline; rewards/assignments served from cache
- [x] Service worker (vite-plugin-pwa/Workbox): 29 precached entries incl. all lazy chunks; web manifest + generated PNG icons
- [x] UI: ConnectionBanner (student wording / teacher wording), "Saved on this device" on the result screen
- [x] Verified: 68 Vitest tests pass (11 new sync/outbox/cache); Playwright e2e in real Chrome passes: login online -> SW controls page -> offline -> deep-link reload served from SW cache -> activity completed -> result in IndexedDB, NOT on server -> dashboard shows new points -> reload keeps it -> reconnect (+4 duplicate online events) -> outbox empties, server has exactly 1 record -> teacher sees it as Recorded
- [ ] Limits / not verified: Supabase-mode offline (code written, only unit-tested with fakes); real Wi-Fi drop (tested with Chrome's offline emulation); installability prompt; other browsers/Safari; teacher portal offline (not a goal - needs network by design); sign-in itself needs the network in Supabase mode
- [ ] Demo-mode caveat: the demo "server" is browser storage, so connectivity is gated by navigator.onLine; labelled in the UI banner
## Phase 7 - Quality attribute evidence (done, see QUALITY_ATTRIBUTES.md)
- [x] QA4 latency measured (48 samples x 2 CPU conditions, 3 runs); QA1 axe on 17 screens, touch targets, keyboard, motion, audio
- [x] QA2 Sorting module added without editing existing source; QA5 security e2e + CSP
- [x] Defects found and fixed: low-contrast button, focus loss (disabled / Next), small links, empty touch-target measurement
- [ ] Open: audio latency on real hardware, real tablet, screen reader, live Supabase

## Phase 8 - Testing (done, see TEST_PLAN.md, TEST_CASES.md)
- [x] 71 unit/DB tests and 23 browser tests pass (0 flaky); build OK
- [x] New journey tests (student, story, teacher assign/filter/CSV/reward, sample toggle, 375 px)
- [x] Bug found and fixed: activity page scrolled sideways on phones
- [ ] Manual items: print/PDF, real Wi-Fi drop, screen reader, real device audio, user session, live Supabase

## Phase 9 - Documentation and demo (done, owner actions pending)
- [x] README, DEMO_GUIDE, FINAL_AUDIT, SUBMISSION_CHECKLIST, COMPLETE_PROJECT_GUIDE_AND_CODE_EXPLANATION
- [x] Six project skills for the AI assistant (kept locally in `.claude/skills`, deliberately not published in the repository)
- [ ] Owner: git identity, GitHub repo + push, demo video/link, contributions page, rehearse demo, lecturer questions (ADR-03, reward visibility)
- [ ] Not yet done: DEMO_GUIDE never rehearsed end to end by a person; the guide's line numbers must be rechecked if code changes

## Phase 10 - Rename, hosting, final verification (done, see FINAL_AUDIT.md section 7)
- [x] Project renamed to LifeFeel (home page, page title, manifest, teacher header, document titles)
- [x] Deployed to Vercel (vercel.json, .vercelignore), full test suites re-run
- [ ] Owner: GitHub repo + push (steps in the final report and SUBMISSION_CHECKLIST.md)

## Development log
| Date | Decision | Files | Reason |
|---|---|---|---|
| 2026-12-20 | Emotion module is flagship; 5 extra categories as modules | REQUIREMENTS.md, ARCHITECTURE.md | Match A1 for rubric while meeting the brief |
| 2026-12-20 | Offline-first write path (ADR-03) deviates from A1 §10.4 | ARCHITECTURE.md | A1 listed it as a limitation; A2 requires fault tolerance |
| 2026-12-20 | Tailwind v4 `@theme` tokens; min touch target 56px; focus ring + reduced-motion + high-contrast hooks in CSS | src/styles/index.css | QA1 foundation |
| 2026-12-20 | Playwright's bundled browser build (1260) not downloaded; screenshots use installed system Chrome (`channel: 'chrome'`) | - | Avoids an unapproved download; e2e config must use the same channel |
| 2026-12-20 | Points are derived from stored attempts, not a stored balance | progressService.js | Students cannot tamper with points (QA5) |
| 2026-12-20 | Registry globs must exclude *.test.jsx (bug found in real browser: test file was bundled -> 'describe is not defined') | registry.js | Vitest globals hid it; fixed and verified in Chrome |
| 2026-12-20 | Teacher permission checks live in teacherService (assertTeacher/assertAssigned), mirroring future RLS | teacherService.js | Trusted-side validation (QA5); in demo mode this is client-side and NOT real security |
| 2026-12-20 | Dashboard 'active' = attempt in last 7 days from the real current date; sample data is dated Dec 2026 so it ages out | reportService.js | No fake always-fresh statistics |
| 2026-12-20 | Added @supabase/supabase-js and @electric-sql/pglite (dev) beyond the originally listed packages | package.json | PGlite lets the SQL/RLS be tested for real without a cloud project; supabase-js is the adapter's client |
| 2026-12-20 | Server re-scores from selectedOptionId; answer_options.is_correct not readable by students | 0002/0003 SQL | Points cannot be forged by a client (QA5) |
| 2026-12-20 | Local demo auth moved behind repository.authenticate | localRepository.js, authService.js | Same login code works for demo and Supabase |
| 2026-12-20 | Outbox-first write path: attempt is queued locally, then synced; completeActivity returns `pending` | activityService.js, offline/* | ADR-03 / QA3 |
| 2026-12-20 | Playwright runs against the production build with the system Chrome (SW only exists in prod) | playwright.config.js | Avoids browser download; stale `vite preview` on :4173 from my earlier checks had to be stopped before the e2e server could start |
| 2026-12-20 | Phase 7: aria-disabled instead of disabled for wrong answers; focus moves to next question; production CSP meta tag | ChoiceActivity.jsx, vite.config.js | Keyboard users lost focus (found by the keyboard e2e test); QA1/QA5 |
| 2026-12-20 | Latency probe now starts at event.timeStamp and ends after paint | utils/latency.js | Earlier single-sample probe started inside the handler and under-reported |
| 2026-12-20 | Phase 8: responsive fix (Visual wraps, min-w-0 on activity grids) | Visual.jsx, ChoiceActivity.jsx, SortActivity.jsx | 375 px test found sideways scrolling |
| 2026-12-20 | Phase 9 documents written from the real code; guide explains core files line by line, the rest by purpose | *.md | Assignment deliverables |
| 2026-12-20 | Renamed the product to LifeFeel in the UI and docs; internal storage keys (`ppdk.*`) and the Vercel project name were left unchanged | Home.jsx, TeacherShell.jsx, index.html, vite.config.js, docs | Rename without architectural change or breaking saved demo data |
| 2026-12-20 | Hosted on Vercel in demo mode with a SPA rewrite; artifact build variant added behind VITE_ARTIFACT_BUILD | vercel.json, .vercelignore, vite.config.js, src/artifactShim.js, scripts/build-artifact.mjs | Shareable link for classmates; regular build unchanged |
