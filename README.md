# LifeFeel (prototype)

CSE341 / CKS221 Software Architecture and Design, Assignment 2 (Quality-Driven Software Prototype), Group 22, USM.

A web app for special-needs learners at PPDK USM. It builds on the **LifeFeel** design from Assignment 1: a child plays short, spoken, picture-based activities (emotion recognition first, plus five other learning categories) and earns 10 points per correct answer. A teacher sees progress, manages rewards and exports reports.

**Live demo:** https://ppdk-learning-platform.vercel.app (hosted on Vercel, demo mode, fictional data). The app is named **LifeFeel**; the web address keeps the earlier project name `ppdk-learning-platform`. See "Live deployment" below.

> **Demo mode warning.** Out of the box the app stores everything in your browser. This is for demonstration and testing only. It is **not** a secure system: anyone with browser DevTools can change the data. Real security (row-level security on a database) is written and tested but has **not been run on a live Supabase project**. All people and data are fictional.

## Quick start

Requirements: Node.js 20 or newer (the project was built and tested with Node 26), and Chrome (for the browser tests).

```powershell
npm install
npm run dev
```

Open the address printed in the terminal (usually http://localhost:5173).

| Role | Sign in with |
|------|--------------|
| Student | tap a picture (Aisyah, Daniel or Mei Ling), then PIN 1111 / 2222 / 3333 |
| Teacher | `/teacher/login`: username `teacher.nadia`, password `Teach-2026` |

These are fictional demo accounts. See [DEMO_GUIDE.md](DEMO_GUIDE.md) for a step-by-step presentation script.

## Commands

| Command | What it does |
|---------|--------------|
| `npm run dev` | development server |
| `npm run build` / `npm run preview` | production build and local preview |
| `npm test` | 71 unit, component and database tests (Vitest, includes PostgreSQL policy tests) |
| `npm run test:e2e` | 23 browser tests in real Chrome against the production build (takes about 2 minutes) |
| `node scripts/bundle-report.mjs` | bundle size report (run after a build) |

## What is in it

- **Student portal:** picture login with PIN, six learning categories, spoken questions, gentle retry feedback, points and stars, accessibility settings (read aloud, sound, calm screen, bigger words, strong colours).
- **Teacher portal:** class overview, student detail, assign activities, reward catalogue and awards, filtered reports, CSV export, print to PDF.
- **Activity content:** 7 modules (Emotions: 2 stories and 2 games; Literacy; Numeracy; Cognitive; Communication; Daily Life; Sorting).
- **Works offline:** results are saved on the device first and sent when the network returns, exactly once.

## Architecture in one picture

```
Pages (React)  ->  Services (scoring, progress, rewards, reports, auth)  ->  Repository  ->  Demo (browser storage)
                          |                                                         \->  Supabase (PostgreSQL + RLS)
                          \-> Offline outbox (IndexedDB) + sync engine + service worker
```

Details: [ARCHITECTURE.md](ARCHITECTURE.md). Database and security rules: [DATABASE.md](DATABASE.md).

## Quality attributes (each with evidence)

| Attribute | Evidence summary | Full detail |
|-----------|------------------|-------------|
| QA1 Usability and accessibility | 0 axe violations on 17 screens; keyboard-only play; targets at least 44 px | [QUALITY_ATTRIBUTES.md](QUALITY_ATTRIBUTES.md) |
| QA2 Modularity | Sorting module added without editing existing source | same |
| QA3 Offline resilience | play offline, reload, reconnect, one record on the server | same |
| QA4 Performance | feedback p95 19 to 27 ms (normal CPU), 52 to 64 ms (4x slowdown), over 4 runs; audio hardware latency not measured | same |
| QA5 Security | 18 PostgreSQL policy attack tests, route guards, CSP; demo mode is not secure | same |

## Live deployment (Vercel)

- Address: https://ppdk-learning-platform.vercel.app (public, no sign-in needed to open it).
- It is the same production build as `npm run build` (service worker and offline mode included), in **demo mode**: data stays in each visitor's own browser. It is not connected to any database.
- `vercel.json` makes deep links such as `/student` or `/teacher/login` open `index.html` (single-page-app rewrite) and stops the service worker file from being cached. `.vercelignore` keeps `node_modules`, test output and the artifact build out of the upload.
- Redeploy (owner's Vercel login needed, no cost on the free plan as far as the group has checked): `npx vercel@latest deploy --prod`.
- A visitor who opened an older version once may see it for one more page load, because the service worker updates itself in the background.
- `npm run build:artifact` builds a separate variant (`dist-artifact/`, no service worker, in-memory routing) that was used for a private claude.ai artifact preview. It is not needed for submission and does not affect the normal build.

## Using a real Supabase project (optional, not yet done)

1. Create a Supabase project (the owner does this; it may have a cost).
2. Run `supabase/migrations/*.sql` in order.
3. Copy `.env.example` to `.env.local` and fill in the project URL and the public **anon** key.
4. Create demo users with `scripts/create-demo-users.mjs`, supplying the service key **only in your own shell** (see the script header). Never commit keys.

## Documents

[REQUIREMENTS](REQUIREMENTS.md) · [PROJECT_PLAN](PROJECT_PLAN.md) · [ARCHITECTURE](ARCHITECTURE.md) · [DATABASE](DATABASE.md) · [QUALITY_ATTRIBUTES](QUALITY_ATTRIBUTES.md) · [TEST_PLAN](TEST_PLAN.md) · [TEST_CASES](TEST_CASES.md) · [DEMO_GUIDE](DEMO_GUIDE.md) · [TASK_TRACKER](TASK_TRACKER.md) · [FINAL_AUDIT](FINAL_AUDIT.md) · [SUBMISSION_CHECKLIST](SUBMISSION_CHECKLIST.md) · [COMPLETE_PROJECT_GUIDE_AND_CODE_EXPLANATION](COMPLETE_PROJECT_GUIDE_AND_CODE_EXPLANATION.md)

## Known limitations

See the "Limitations" sections in QUALITY_ATTRIBUTES.md and the manual items in TEST_CASES.md. The main ones: not run on live Supabase, not tested on a real tablet or with a screen reader, audio latency on hardware not measured, 4-digit PIN is weak by design, the answer key is in the client bundle in demo mode.
