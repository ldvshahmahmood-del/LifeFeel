# Demo Guide

Total time about 10 minutes. Everything here uses fictional data. Use **Chrome**.

## Live version
The same build is hosted at https://ppdk-learning-platform.vercel.app (demo mode, data stays in the visitor's browser). Use it to show the app quickly; use the local preview below for the offline demo, because the DevTools "Offline" switch and "Clear site data" are easier to control locally.

## Before you start (once)
```powershell
npm install
npm run build
npm run preview
```
Use the preview build (not `npm run dev`) if you want to show offline mode, because the service worker only exists in a production build. Open the printed address (for example http://localhost:4173).

To reset the demo data: DevTools, Application, Storage, "Clear site data", then reload.

## Accounts
| Role | Details |
|------|---------|
| Student | Aisyah PIN 1111, Daniel PIN 2222, Mei Ling PIN 3333 |
| Teacher | `teacher.nadia` / `Teach-2026` |

Say this at the start: "This is demo mode, data lives in the browser and is not secure. The secure version is the SQL with row-level security, tested but not deployed."

## Script

| # | Do | Say / point out | Evidence |
|---|----|-----------------|----------|
| 1 | Home page, click **Student** | Two portals, as in Assignment 1 | FR-01 |
| 2 | Tap **Daniel**, enter 2222 | Child logs in with a picture and a PIN, no typing | FR-01, QA1 |
| 3 | Dashboard: show the six categories and "From your teacher" (after step 9 it appears) | Six learning categories; the emotion module is the LifeFeel flagship | A1 match |
| 4 | Open **Feelings & Friends**, play "Mia's Red Balloon" story | Picture, text and audio; "Listen again" | FR-03, FR-06 |
| 5 | Play the emotions game. Tap a wrong answer, then the right one | Gentle message, no red error, +10 points per correct answer | FR-04, FR-05 |
| 6 | Open **Settings**: turn on Calm screen, Bigger words | Per-child accessibility settings | QA1 |
| 7 | Keyboard demo: press Tab and Enter through one question | Fully usable without a mouse, focus always visible | QA1 |
| 8 | **Offline demo.** DevTools, Network, set "Offline". Play "Which Has More?" to the end | Result screen says "Saved on this device" | QA3 |
| 9 | Set network back to "No throttling" | The banner shows syncing; the result is sent once | QA3 |
| 10 | Log out, go to `/teacher/login`, sign in as the teacher | Role-based redirect | FR-01 |
| 11 | Dashboard: Daniel's new attempt is there. Open **Students**, then Daniel | Progress per category, reward history | FR-07, FR-11 |
| 12 | **Activities**, "Assign to a student" for Mei Ling with a note | Teacher assigns work. Log in as Mei Ling to show "From your teacher" | extension |
| 13 | **Rewards**: add a reward | Teacher manages rewards. The student side shows only the child's own stars | FR-08 |
| 14 | **Reports**: filter by student, **Download CSV**, **Print / save as PDF** | Reports from stored attempts | FR-09, FR-10 |
| 15 | While logged in as a student, type `/teacher` in the address bar | You are sent back to the student page | QA5 |

## Quality evidence to show quickly
- `QUALITY_ATTRIBUTES.md`, summary table at the top.
- Terminal: `npm test` (71 passed) and `npm run test:e2e` (23 passed, about 2 minutes).
- `docs/evidence/*.json` hold the raw measured numbers.

## Be ready for these questions
- *Is it secure?* Demo mode is not. The database rules are tested on real PostgreSQL but not on a live project.
- *Is it under 100 ms?* Visual feedback yes, measured. Sound output on real hardware was not measured.
- *Why did you change the offline design from Assignment 1?* Assignment 1 listed network dependence as a limitation. The brief asked for fault tolerance, so we added a local queue (ADR-03).

## If something goes wrong
- Page looks stale after a rebuild: DevTools, Application, Service Workers, Unregister, then reload.
- Port already in use: close the earlier preview window, or pass another port: `npx vite preview --port 4180`.
