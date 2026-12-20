# Quality Attributes: PPDK Learning Platform

Group 22, CSE341 Assignment 2. Every claim below points to a test you can re-run. Where something is **not** proven, it says so under "Limitations".

Re-run everything with:

```
npm test                 # 71 unit/integration tests (Vitest, incl. 18 PostgreSQL RLS tests)
npm run test:e2e         # 18 browser tests (Playwright, real Chrome, production build)
node scripts/bundle-report.mjs   # after npm run build
```

Raw numbers from the last run are saved in `docs/evidence/*.json`.

| QA | Attribute | Verdict | Main evidence |
|----|-----------|---------|---------------|
| QA1 | Usability and accessibility | Automated checks pass; no test with real children or assistive technology | `accessibility*.spec.js` |
| QA2 | Modularity and extensibility | Demonstrated by adding a module without editing existing code | `src/modules/sorting/`, `modularity.spec.js` |
| QA3 | Fault tolerance / offline resilience | Demonstrated in Chrome offline emulation | `offline.spec.js`, `sync.test.js` |
| QA4 | Performance (feedback under 100 ms) | Measured: met on this machine, with limited headroom under 4x CPU slow-down | `performance.spec.js` |
| QA5 | Security | Database rules proven on real PostgreSQL; the demo-mode client is not a security boundary | `rls.test.js`, `security.spec.js` |

---

## QA1. Usability and accessibility

**Problem.** The students have special needs: many cannot read well, need large targets, are sensitive to motion and sound, and may use a tablet. A normal dashboard UI would exclude them.

**Decisions.**
- One shared `Button` with a 56 px minimum size (`--min-touch`); positive feedback only ("Not quite yet. Think again, you can do it!"), no red errors for children.
- Every question is spoken aloud (SpeechSynthesis) and has a "Listen again" button.
- Per-student settings: read aloud, sound effects, calm screen (reduced motion), bigger words, strong colours. They are stored per student and applied on `<html>` (`PrefsContext`).
- Visible focus ring, semantic landmarks, `role="status"` live regions for feedback, hidden data tables behind the charts.

**Testing and results.**

| Check | Method | Result |
|-------|--------|--------|
| WCAG 2.1 A/AA | axe-core on 17 screens (public, student, teacher, including the "try again" state) | 0 violations on all 17 |
| Touch targets | measured in the browser at 768x1024 on 8 student screens | smallest control 45 px, all at least 44 px. See the limitation below |
| Teacher targets | measured at 1280x900 on 5 screens | smallest 47 px (the WCAG 2.2 minimum is 24 px) |
| Keyboard only | log in, answer wrong, answer right, move to next question, finish, no mouse | passes; every focused control had a 3 px or thicker outline |
| Reduced motion | OS preference and in-app switch | transitions become 0 s; the choice survives a reload |
| Audio | SpeechSynthesis calls recorded | question read on load; "Listen again" always works; the setting silences automatic speech |
| Text/contrast | settings toggled | font 18 px to 22 px; high contrast sets black body text |

**Defects found by these tests and fixed (this is the value of measuring).**
1. axe: the green "Next" button had contrast 2.78:1 (white on `#3fae7a`). Changed to the darker mint, the scan now passes.
2. Wrong answers used `disabled`, which drops keyboard focus to the page body. Changed to `aria-disabled`, so focus stays where the child was.
3. After "Next" the focused button disappeared and focus was lost. Focus now moves to the new question heading.
4. Several "Back" and teacher links were only 21 to 32 px high. All now at least 44 px.
5. My first touch-target test measured five pages before they had rendered (0 controls found), so it proved nothing. The test now fails if a page has no controls.

**Limitations.**
- The spec asks for 56 px student targets. Activity buttons and the PIN pad are 63 px or larger, but a few navigation links are 45 px. The automated check enforces 44 px, not 56 px.
- axe finds roughly a third of accessibility problems. No manual screen-reader test (NVDA/VoiceOver) was done.
- Speech was stubbed to count calls. Whether it is audible and understandable on a real device, and in Malay, is untested.
- No usability test with children or PPDK staff. Claims about being "child friendly" are design intent, not measured outcome.
- Tablet layout was checked by viewport size only, not on a physical tablet.

---

## QA2. Modularity and extensibility

**Problem.** PPDK will want new activities and categories over time. Editing existing code for every addition risks breaking what already works.

**Decision (ADR-02).** Content is data, behaviour is a plugin:
- A module is one folder with a `manifest.js` (activities and questions). `src/modules/index.js` discovers manifests with `import.meta.glob`.
- An activity type is one file in `components/activities/types/`, discovered the same way by `registry.js`.
- All types report results in the same `answers` format, so scoring, outbox, sync, reports and rewards need no change.

**Demonstration.** The Sorting module "Land or Water?" was added **after** everything else was working. Changes:

| File | Kind |
|------|------|
| `src/modules/sorting/manifest.js` | new |
| `src/components/activities/types/SortActivity.jsx` | new |
| `src/modules/sorting/sorting.test.jsx` | new |
| `supabase/migrations/0003a_activity_types.sql` | new (allows type `sort`) |
| `supabase/migrations/0004_content.sql` | regenerated by `scripts/generate-content-sql.mjs`, not hand-edited |

**Zero hand-written existing source files were modified** (checked with `git diff --cached --name-status`, only the generated SQL file shows as modified). The activity appears in the Cognitive category, is playable end to end (`modularity.spec.js`), and the SQL sync test guarantees the database content matches the manifests.

**Limitations.**
- A new *type* that is not a question/answer shape (for example free drawing) would need a new answer format and a server scoring rule, so it touches more code.
- Seven modules and one extra type is a small sample. "Extensible" is shown, not stress-tested.
- The new SQL migration is untested against a live Supabase project. It is applied in the PGlite test only.

---

## QA3. Fault tolerance and offline resilience

**Problem.** Assignment 1 listed network dependence as a limitation. A child who loses Wi-Fi mid-activity must not lose their work or see an error.

**Decision (ADR-03).** Offline-first outbox: every result is written to IndexedDB first, then synced. The attempt UUID is generated on the device, so retrying is idempotent. A Workbox service worker precaches the whole app including lazy chunks. This is an evolution of Assignment 1 section 10.4 and should be explained to the lecturer.

**Evidence (`offline.spec.js`, real Chrome).**
1. Student logs in online and the service worker takes control.
2. Network is switched off. A deep-link reload still loads (served from the service-worker cache).
3. The student completes an activity. The result sits in IndexedDB, and the server has nothing. The dashboard already shows the new points (cache plus outbox merge).
4. Reload while offline: the outbox item survives.
5. Network returns (extra `online` events are fired on purpose): the outbox empties and the server holds **exactly one** record, so no duplicates.
6. The teacher sees the attempt as a real, non-sample record.

`sync.test.js` covers the engine: retry on network errors, no retry loop on permanent errors, single-flight, idempotence.

**Limitations.**
- Offline was simulated with Chrome's offline switch, not a real Wi-Fi drop or flaky connection.
- Teacher pages are online-only by design. Sign-in in Supabase mode needs the network.
- In demo mode the "server" is the same browser's storage, so "sync" there proves the queue logic, not a real network round trip.
- Installability (Add to Home Screen) and other browsers (Safari/iPad) are untested.

---

## QA4. Performance

**Requirement.** Visual and sound feedback within 100 ms of a tap.

**Measurement method (`performance.spec.js`).**
- Start time is the browser's own input-event timestamp (so queueing before our handler is included). End time is after React rendered the feedback **and** the browser painted a frame.
- 48 samples per condition (6 plays of "Which has more?", a wrong then a right tap per question, both feedback types).
- Production build, Chrome 159, 1024x768, localhost, demo mode. Second condition uses 4x CPU throttling as a rough stand-in for a slow tablet.
- The test fails if p95 or worst case reaches 100 ms.

**Results (three full runs on the same machine; range shown).**

| Condition | p50 | p95 | worst | Verdict |
|-----------|-----|-----|-------|---------|
| Normal CPU | 14 to 15 ms | 19 to 27 ms | 26 to 32 ms | well under 100 ms |
| 4x CPU throttle | 36 to 40 ms | 59 to 64 ms | 83 to 96 ms | under 100 ms, thin margin |

- The slowest sample in every run was the **first tap after page load** (cold). In the 4x case it was 83 to 96 ms, close to the limit.
- Sound: the tone is scheduled 3 to 5 ms after the tap (normal) and about 19 to 24 ms (4x). This is when the audio was *queued*.
- Size: entry bundle 100.5 KB gzip (JS+CSS), all assets 123.8 KB gzip (`docs/evidence/bundle.json`).

**Limitations (important).**
- Not measured: touchscreen/OS input latency, display refresh delay, and audio-hardware output latency. Real perceived sound delay is the scheduling time plus the device's audio latency (often 10 to 100+ ms on tablets and Bluetooth), so "sound under 100 ms" is **not proven**. "Visual feedback under 100 ms in Chrome on a laptop, including a 4x slowed CPU" is proven.
- The 4x throttle is an approximation, not a real tablet. Real low-end devices could exceed 100 ms on the first tap.
- Supabase mode adds network time to saving, but feedback does not wait for it (the result is stored locally first). That path was not timed on a live project.
- Numbers vary run to run, which is why a range is given and not one favourable figure.

---

## QA5. Security

**Threats considered.** A student reading teacher data or other students' data, a student changing their own score, a teacher touching an unassigned student, script injection through teacher-entered text, leaked keys.

**Decisions (ADR-05, ADR-06).**
- Roles (`student`, `teacher`) with route guards and service-layer checks (`assertTeacher`, `assertAssigned`).
- In the database: RLS on every table, privileges revoked then granted, scoring done by `submit_attempt()` (SECURITY DEFINER) from the student's chosen option, `answer_options.is_correct` unreadable by students, no write policy on `attempts`, `role`/`username` immutable.
- A production Content-Security-Policy (no inline scripts, `connect-src` limited to the app and Supabase).
- No secrets in the client: only the public anon key is ever used. The service key is read from the shell by a one-off script.

**Evidence.**

| Test | Result |
|------|--------|
| `rls.test.js` (real PostgreSQL via PGlite, the actual migrations) | 18 attack cases pass: cross-student reads, forged scores, writing `attempts` directly, role escalation, reading the answer key, unassigned student access |
| Anonymous visitor on 8 protected URLs | all redirected to login |
| Student on 6 teacher URLs (including another student's detail) | all redirected to `/student`; no teacher content visible |
| Teacher on student portal; logout | blocked; session cleared; protected route needs login again |
| Teacher login with student credentials | generic error, no session left behind |
| 5 wrong passwords | account locked, even the correct password is then refused |
| `<img onerror>` and `<script>` in a reward title | shown as text, nothing executed, no dialog |
| Negative points | refused with a message |
| CSP | injected inline script blocked; a normal session raised 0 violations |
| Built JavaScript scanned for `service_role`, `sb_secret`, JWT prefix | none found in 19 files |

**Limitations.**
- **Demo mode is not secure.** Data and sessions live in browser storage and teacher checks run in the client. Anyone with DevTools can edit them. It exists for the demo and tests only, and the UI says so. The real boundary is RLS, which has been tested on PostgreSQL in-process but **never on a live Supabase project**.
- The login screen lists student names (privacy trade-off documented in `DATABASE.md`). The lockout is client-side in demo mode. Supabase has its own rate limiting.
- Students sign in with a 4-digit PIN, which is weak by design for accessibility. Treat it as a classroom convenience, not strong authentication.
- `npm audit` reports 4 moderate advisories in build tooling (vite-plugin-pwa to workbox to minimatch). They are not shipped to the browser. Not force-fixed because that would be a breaking downgrade.
- No penetration test, and no review by a security specialist.

---

## Summary of what is and is not proven

**Proven by repeatable tests:** no axe violations on 17 screens; keyboard-only play; touch targets of at least 44 px; reduced-motion honoured; offline completion then exactly-once sync; new module added without editing existing source; visual feedback p95 below 100 ms at normal and 4x-throttled CPU; RLS and route guards; CSP; no keys in the bundle.

**Not proven:** audio latency on real hardware; real tablets and other browsers; screen readers; real children; live Supabase behaviour; real network drops.
