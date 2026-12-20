# Final Audit Report

Date of last full run: 2026-12-20. Commit history: `git log --oneline`. Test status: **71/71 unit and database tests, 23/23 browser tests passed, build succeeds.** This report lists what each claim stands on. Anything not listed as tested was not tested.

## 1. Fully implemented and tested (automated, repeatable)

| Item | Evidence |
|------|----------|
| Student and teacher login, role redirect, logout (FR-01, FR-02) | `services.test`, `ProtectedRoute.test`, `security.spec`, journeys |
| Emotion stories, matching games, five emotions (FR-03 to FR-05) | `ChoiceActivity.test`, module registry tests, `journeys`, axe states |
| Audio instructions and replay (FR-06) | `accessibility-interaction` audio (speech stubbed) |
| Scoring: 10 points per correct answer, first-try accuracy | `services.test`, `rls.test` |
| Progress, recommendations, derived points | `services.test`, `teacher.test`, `rls.test` |
| Teacher: class view, student detail, assign activity, reward catalogue and awards (FR-07, FR-08, FR-11) | `teacher.test`, `journeys` |
| Reports with filters and CSV export, formula-injection protection (FR-09, FR-10 CSV) | `teacher.test`, `journeys` |
| Six categories plus Sorting module; add a module without editing existing code (QA2) | module tests, `sorting.test`, `modularity.spec` |
| Offline play, durable outbox, exactly-once sync (QA3, Chrome emulation) | `offline.spec`, `sync.test` |
| Feedback latency under 100 ms in Chrome at normal CPU and 4x slowdown (QA4, visual) | `performance.spec`, `docs/evidence/performance-latency.json` |
| axe: 0 violations on 17 screens; keyboard-only play; target sizes; reduced motion; text and contrast settings (QA1) | `accessibility*.spec` |
| Route guards, lockout, XSS handling, CSP, no secrets in bundle (QA5, application) | `security.spec` |
| SQL schema, RLS, trusted scoring, idempotence, content generated from manifests (on in-process PostgreSQL) | `rls.test` (18) |
| No sideways scrolling at 375 px | `journeys` |

## 2. Implemented but not fully tested

| Item | What is missing |
|------|-----------------|
| Print / save as PDF (FR-10) | Print stylesheet exists; never exercised in a test or by hand |
| Supabase adapter and SQL on a live project | Adapter mapping tested with a fake client; policies tested on PGlite; never run against real Supabase (no project created) |
| Sound effects and speech | Calls are verified; audibility, quality and Malay voices on real devices are not |
| Audio latency (QA4 sound) | Only the time the sound is scheduled is measured, not device output delay |
| Service worker update behaviour, installability, other browsers (Safari/iPad) | Only Chrome tested |
| Tablet and phone use | Viewport emulation only |
| Account lockout in Supabase mode | Client-side damping tested; server rate limits not tested |
| Sync failure state ("failed" items) shown to the user | Engine logic tested; the on-screen presentation is not covered by a browser test |

## 3. Partially implemented or compromised

| Item | Detail |
|------|--------|
| Security in demo mode | Data, sessions and teacher checks live in browser storage. Anyone with DevTools can change them. It is labelled but it is not security. |
| Student reward visibility | Students see their own points and stars only. Whether Assignment 1 allows this is an open question for the lecturer. |
| Offline design | ADR-03 changes Assignment 1 section 10.4 (which listed offline as a limitation). Teacher pages and Supabase sign-in still need the network. |
| 4-digit PIN | Deliberately simple for children; weak as authentication |
| Login picker lists student names | Privacy trade-off, documented in DATABASE.md |
| Answer key in the client bundle (demo mode and activity content) | In Supabase mode scoring is server-side and `is_correct` is unreadable, but the content shipped to the browser still holds answers |
| `npm audit` | 4 moderate advisories in build tooling (not shipped to the browser); not force-fixed |
| Git author | Placeholder identity on the commits |

## 4. Not implemented

- Live Supabase project (the hosted demo at https://ppdk-learning-platform.vercel.app runs in demo mode, see section 7).
- Real user testing with children or PPDK staff.
- Screen-reader testing; Malay or other language content.
- Real-time teacher updates, notifications, parent portal, user management screens (not required by Assignment 1 as implemented here).
- Load/performance testing at scale.
- Multi-teacher administration UI (the data model supports several teachers).

## 5. Deviations and decisions to disclose
1. Scope: LifeFeel emotion module is the flagship; five more categories added as modules (user's decision).
2. ADR-03 offline outbox (above).
3. Added packages beyond the initial list: `@supabase/supabase-js` and `@electric-sql/pglite` (dev only, for testing policies on real PostgreSQL).
4. Playwright uses the installed Chrome rather than downloading its own browser.
5. AI assistance: the code and documents were largely produced by an AI assistant under the group's direction. This must be stated in the contributions document.

## 6. Verdict against the rubric
| Criterion | Status |
|-----------|--------|
| Fully working software | Yes in demo mode, verified by tests. Supabase mode unproven. |
| Matches Assignment 1 | Yes for FR-01 to FR-11 (print-to-PDF untested); deviations disclosed |
| 4 to 5 quality attributes with evidence | Five, each with measured evidence and written limits |
| Presentation flow | DEMO_GUIDE.md written; needs one rehearsal by the group |

## 7. Live deployment check (https://ppdk-learning-platform.vercel.app)

Checked on 2026-12-20 after the rename to LifeFeel, in Chrome on Windows, from the group's own browser. The site is in demo mode (no database).

**Verified by hand on the live site**
- The page title and the home heading say "LifeFeel"; both doors ("I am a student", "I am a teacher") show.
- Without signing in, `/`, `/student`, `/teacher/login` and the manifest answer 200; a missing asset answers 404; the service worker file is served.
- One full student journey: pick Daniel, enter his PIN (typed by the owner, not by the assistant), open "Match the Feeling", answer 5 of 5 questions (one deliberately wrong at first: the app said "Not quite yet. Look again, you can do it!" and marked it "Try another"), press Finish.
- Result screen: "Well done, Daniel! You earned 50 points", two new stars (Gold Star, Feelings Explorer) and "All your work is saved!".
- Afterwards Home showed 130 points (80 before), level 3 (level 2 before), 3 done (2 before); the Stars page listed the new stars and the session survived a full page reload; "Bye" returned to the picker.

**Not verified on the live site**
- Teacher portal, other categories, offline mode, installing the app, other browsers or devices, and sound. These are covered only by the automated tests on `localhost`.
- That the lecturer or classmates can open the link from their networks.

**Automated results on the same code (run after the rename, before this check)**
- Vitest: 9 files, 71 of 71 tests passed (including the PostgreSQL policy tests).
- Playwright, real Chrome against the production build: 23 of 23 passed, none flaky or skipped.
