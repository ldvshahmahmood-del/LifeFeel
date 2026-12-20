# Test Cases: PPDK Learning Platform

Status is from the last run (2026-12-20). **Pass** = automated test passed. **Manual** = not automated, not run, listed so it can be done before the demo. Unit test names are quoted from the suite so you can find them with `npx vitest run -t "<name>"`.

## A. Functional (end to end, `tests/e2e/`)

| ID | Requirement | Steps | Expected | Test | Status |
|----|-------------|-------|----------|------|--------|
| TC-F01 | FR-01, FR-02 | Student picks picture, enters PIN; logs out | Lands on dashboard "Hello, name"; after logout protected URLs go to login | `journeys` student journey; `security` logout | Pass |
| TC-F02 | FR-01 | Teacher signs in with username/password | Class overview shown | `helpers.teacherLogin` (used by all teacher tests) | Pass |
| TC-F03 | FR-03, FR-06 | Open "Mia's Red Balloon", step to the end | Pages advance; finishes with result screen | `journeys` story | Pass |
| TC-F04 | FR-04, FR-05 | Play "emotions-situations": wrong then right | Gentle retry message, then "Great job", +points | `ChoiceActivity` unit; `accessibility` axe states | Pass |
| TC-F05 | FR-06 | Question opens | Spoken automatically; "Listen again" replays; setting can silence | `accessibility-interaction` audio (speech stubbed) | Pass |
| TC-F06 | Numeracy | Play "Which Has More?" | 20 points, result shown | `journeys` student journey | Pass |
| TC-F07 | Extensibility | Play the Sorting activity | Completes, 50 points | `modularity.spec` | Pass |
| TC-F08 | FR-08 | Teacher adds a reward "Super Helper" (15 points) | Appears in catalogue; qualifying students counted | `journeys` teacher journey | Pass |
| TC-F09 | FR-08 | Teacher assigns an activity with a note | Student dashboard shows "From your teacher" | `journeys` teacher journey | Pass |
| TC-F10 | FR-07 | Teacher filters reports by student | Heading shows that student | `journeys` teacher journey | Pass |
| TC-F11 | FR-09, FR-10 | Click "Download CSV" | File `ppdk-progress-report.csv` with header row | `journeys` teacher journey | Pass |
| TC-F12 | FR-10 | Print / save as PDF | Browser print dialog, print styles | none | Manual |
| TC-F13 | FR-07 | Toggle "Include sample data" | Numbers change, sample labelled | `journeys` sample toggle | Pass |
| TC-F14 | FR-11 | Teacher opens a student's detail and reward history | History listed | `teacher.test` "returns history, category progress and reward history" | Pass |
| TC-F15 | A1 rule | Student pages | No reward catalogue or reward management visible | `journeys` student journey | Pass |

## B. Business logic (unit)

| ID | What | Test name | Status |
|----|------|-----------|--------|
| TC-U01 | 10 points per correct answer, first-try accuracy | scoring: "awards 10 points per correct question and tracks first-try accuracy" | Pass |
| TC-U02 | Answer check | scoring: "checks answers against the key" | Pass |
| TC-U03 | Attempt stored once (idempotent) | "saveAttempt is idempotent on the client id" | Pass |
| TC-U04 | Reward unlocked once | "unlocks a reward once and never duplicates it" | Pass |
| TC-U05 | Recommendations: assigned first, no duplicates | "assigned activities appear first..." | Pass |
| TC-U06 | Reward input validation, manual award duplicate-safe | "validates reward input...", "manual award is duplicate-safe" | Pass |
| TC-U07 | Reports: filters, accuracy, completion, points per day | 4 tests in `teacher.test` "reports ..." | Pass |
| TC-U08 | CSV neutralises spreadsheet formula injection | "exports CSV, marks sample data and neutralises formula injection" | Pass |
| TC-U09 | Module registry finds all categories, valid answers, unique ids, only the five emotions | 4 tests "module registry (QA2)" | Pass |
| TC-U10 | Button minimum size, disabled, click | 3 `Button` tests | Pass |

## C. Offline and sync (QA3)

| ID | What | Test | Status |
|----|------|------|--------|
| TC-O01 | Whole offline journey: play offline, result survives reload, syncs once on reconnect, teacher sees it | `offline.spec` | Pass |
| TC-O02 | Outbox durable and enqueue twice is a no-op | `sync.test` outbox | Pass |
| TC-O03 | Offline sends nothing; reconnect sends once in order | `sync.test` | Pass |
| TC-O04 | Concurrent flushes cause one send per item | `sync.test` | Pass |
| TC-O05 | Network error keeps item and retries; server rejection marks failed and carries on | `sync.test` | Pass |
| TC-O06 | Read cache serves last good value when load fails | `sync.test` | Pass |
| TC-O07 | Real Wi-Fi drop on a real device | none | Manual |

## D. Security (QA5)

| ID | What | Test | Status |
|----|------|------|--------|
| TC-S01 | Anonymous on 8 protected URLs goes to login | `security` anonymous | Pass |
| TC-S02 | Student on 6 teacher URLs goes to `/student` | `security` student | Pass |
| TC-S03 | Teacher cannot use student portal | `security` | Pass |
| TC-S04 | Wrong-door sign-in rejected, no session; 5 failures lock | `security`, `services.test` | Pass |
| TC-S05 | `<script>`/`<img onerror>` shown as text; negative points refused | `security` | Pass |
| TC-S06 | CSP blocks injected inline script, no false violations | `security` | Pass |
| TC-S07 | No service key in built JS | `security` | Pass |
| TC-S08 | Student cannot read others' attempts, answer key, or write attempts directly; cannot promote self | `rls.test` (8 tests) | Pass |
| TC-S09 | Score computed server-side; forged question or option not credited; replay creates no duplicate; absurd timestamps clamped | `rls.test` submit_attempt (7 tests) | Pass |
| TC-S10 | Teacher sees only own students; only right teacher can award or assign | `rls.test` | Pass |
| TC-S11 | Same checks on live Supabase | none | Manual |

## E. Accessibility and usability (QA1)

| ID | What | Test | Status |
|----|------|------|--------|
| TC-A01 | No WCAG 2.1 A/AA violations on 17 screens | `accessibility.spec` (2 tests) | Pass |
| TC-A02 | Student targets at least 44 px (8 screens), teacher at least 24 px | `accessibility-interaction` | Pass |
| TC-A03 | Keyboard-only play with visible focus | `accessibility-interaction` | Pass |
| TC-A04 | Reduced motion (OS and setting), persisted | `accessibility-interaction` | Pass |
| TC-A05 | Larger text and high contrast apply | `accessibility-interaction` | Pass |
| TC-A06 | No sideways scrolling at 375 px | `journeys` small phone | Pass |
| TC-A07 | Screen reader (NVDA/VoiceOver) walkthrough | none | Manual |
| TC-A08 | Real device: speech audible, tablet touch comfort | none | Manual |
| TC-A09 | Session with PPDK staff or children | none | Manual |

## F. Performance (QA4)

| ID | What | Test | Status |
|----|------|------|--------|
| TC-P01 | 48 samples, normal CPU: p95 and worst case under 100 ms | `performance.spec` | Pass (p95 19 to 27 ms) |
| TC-P02 | 48 samples, 4x CPU slowdown: p95 and worst under 100 ms | `performance.spec` | Pass (p95 59 to 64 ms, worst 83 to 96 ms) |
| TC-P03 | Audio hardware latency | none | Manual |

## G. Database and migrations

| ID | What | Test | Status |
|----|------|------|--------|
| TC-D01 | Migrations apply; generated content SQL equals the manifests | `rls.test` migrations (2) | Pass |
| TC-D02 | Exactly one correct option per question | `rls.test` | Pass |
| TC-D03 | Points are derived and match attempts | `rls.test` | Pass |
| TC-D04 | Supabase adapter mapping (PIN padding, no score sent, duplicate handling, row mapping) | `supabaseRepository.test` (4) | Pass |

## Traceability: requirement to test cases
| Requirement | Test cases |
|-------------|-----------|
| FR-01 Login | F01, F02, S04 |
| FR-02 Logout | F01, S01 |
| FR-03 Learn stories | F03 |
| FR-04 Match emotions | F04 |
| FR-05 Select emotion | F04, U09 |
| FR-06 Listen audio | F05, F03 |
| FR-07 View progress | F10, F13 |
| FR-08 Manage rewards | F08, F09, U04, U06 |
| FR-09 Generate report | F11, U07 |
| FR-10 View report | F11, F12 (manual) |
| FR-11 View rewards | F14 |
| QA1 | A01 to A09 |
| QA2 | F07, U09 |
| QA3 | O01 to O07 |
| QA4 | P01 to P03 |
| QA5 | S01 to S11 |

**Manual items still to do before the demo:** F12, O07, A07, A08, A09, P03, S11.
