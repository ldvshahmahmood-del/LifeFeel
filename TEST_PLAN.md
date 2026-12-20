# Test Plan: LifeFeel

Group 22, CSE341 Assignment 2. Last full run: 2026-12-20, **71/71 unit and integration tests and 23/23 browser tests passed, 0 flaky, 0 skipped.**

## 1. Objectives
1. Show that each Assignment 1 functional requirement (FR-01 to FR-11) works.
2. Produce repeatable evidence for the five quality attributes (details in `QUALITY_ATTRIBUTES.md`).
3. Find defects early. Defects found and fixed are listed in section 8, because the point of testing is to find them.

## 2. Scope
**In scope:** student portal, teacher portal, scoring, rewards, reports, offline queue and sync, role separation, the SQL migrations and row-level security, accessibility checks, interaction latency.
**Out of scope / not tested:** a live Supabase project, real tablets, other browsers, screen readers, load testing, real children and PPDK staff (see section 7).

## 3. Test levels and tools

| Level | Tool | What it covers | Files | Count |
|-------|------|----------------|-------|-------|
| Unit / component | Vitest + React Testing Library (jsdom) | scoring, services, adapters, components, route guard | `src/**/*.test.js(x)` | 53 |
| Database / security | Vitest + PGlite (real PostgreSQL in-process) running the actual `supabase/migrations/*.sql` | RLS, trusted scoring, idempotence, content/SQL sync | `src/database/rls.test.js` | 18 |
| End to end | Playwright with system Chrome against the **production build** (the service worker only exists in production) | user journeys, offline, accessibility, security, performance | `tests/e2e/*.spec.js` | 23 |

Counts come from `docs/evidence/unit-results.json` and `docs/evidence/e2e-results.json`.

## 4. Environment
- Windows 11, Node 26, Chrome 159, Playwright 1.66, Vitest.
- Demo mode (browser storage) for end-to-end tests. Supabase mode is tested only through a fake client (adapter mapping) and PGlite (policies).
- Fictional seed data only. Demo accounts are in `DEMO_GUIDE.md`.

## 5. How to run
```
npm test                       # unit + database tests
npm run test:e2e               # builds, starts vite preview on :4174, runs Chrome tests
node scripts/bundle-report.mjs # bundle size after a build
```

## 6. Entry and exit criteria
- **Entry:** `npm run build` succeeds.
- **Exit:** all tests pass; no known defect above "cosmetic" is open; every limitation is written in the documents; evidence files regenerated in the same run.

## 7. Risks and what is NOT covered
| Gap | Consequence |
|-----|-------------|
| No live Supabase run | Network, auth and RLS behaviour with the real service is unverified. Policies are verified on real PostgreSQL only. |
| Chrome only, emulated offline | Safari/iPad and a real flaky network are untested. |
| No physical tablet, no screen reader | Touch feel, audio on device and NVDA/VoiceOver behaviour are unknown. |
| Speech is stubbed | We prove the app asks for speech, not that it sounds right. |
| No user testing | Usability for the target children is not measured. |
| Timing numbers depend on the machine | Latency is reported as a range over repeated runs. |

## 8. Defects found by testing (all fixed)
| # | Found by | Defect | Fix |
|---|----------|--------|-----|
| 1 | Chrome run | `describe is not defined`: the activity registry bundled a test file | glob excludes `*.test.jsx` |
| 2 | Teacher tests | Sample rewards inconsistent with sample points | seed made consistent, version bumped |
| 3 | RLS tests | Test expected the wrong error text for a blocked insert | test accepts either denial message |
| 4 | axe | "Next" button contrast 2.78:1 | darker green |
| 5 | Keyboard test | Wrong answer used `disabled`, so focus was lost | `aria-disabled` |
| 6 | Keyboard test | Focus lost after "Next" | focus moves to the new question |
| 7 | Touch-target test | Back/teacher links only 21 to 32 px high | at least 44 px |
| 8 | Touch-target test | Test itself measured unrendered pages (empty evidence) | test waits for render and fails on zero controls |
| 9 | 375 px layout test | Activity page scrolled sideways on a phone (long emoji line at 96 px) | smaller text on phones, wrapping, `min-w-0` |
| 10 | Playwright | Stale preview server blocked the test server | stopped by process id; config uses a dedicated port |

## 9. Traceability
Requirement to test case mapping is in `TEST_CASES.md` (section "Traceability").

## Latest full run (2026-12-20, after the LifeFeel rename)
- `npm test`: 9 test files, **71 of 71** passed.
- `npm run test:e2e`: **23 of 23** passed (about 1.5 minutes).
- Hand check of the hosted copy: see FINAL_AUDIT.md section 7.
