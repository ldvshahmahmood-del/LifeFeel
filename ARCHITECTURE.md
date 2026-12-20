# ARCHITECTURE — PPDK Learning Platform

Derived from Assignment 1 (LifeFeel): three-tier, modular, role-based access, centralised storage, web-based. 4+1 views are in the A1 report; this document maps the prototype to them.

## 1. Layers (A1 "three tier", kept)
```mermaid
flowchart TB
  subgraph P[Presentation tier - React/Vite]
    S[Student Portal]:::a --- T[Teacher Portal]:::a
  end
  subgraph B[Application logic - client services, mirrors A1 server modules]
    AU[Auth] --- AE[Activity Engine + Emotion Checker]
    AE --- PR[Progress Tracker] --- RW[Reward System] --- RP[Report Generator]
  end
  subgraph D[Data tier]
    REPO[Repository interface]
    LOCAL[Demo/Local adapter + IndexedDB queue]
    SB[(Supabase Postgres + RLS)]
    REPO --> LOCAL
    REPO --> SB
  end
  P --> B --> D
  classDef a fill:#eef;
```

## 2. A1 module → code mapping
| A1 module/sub-module | Prototype location |
|---|---|
| Auth & Interface Module | `src/services/auth`, `src/pages/auth`, `src/components` |
| Learn Stories / Match Emotion / Emotion Checker | `src/modules/emotions` (flagship), `src/services/activities` |
| Reward System | `src/services/rewards` (10 points per correct answer) |
| Progress Tracker | `src/services/progress` |
| Teacher Dashboard Reports | `src/services/reports`, `src/pages/teacher` |
| Data & Storage Module | `src/repositories`, `src/database` (SQL), `src/offline` |
| Audio Support Module | `src/utils/audio` (Web Speech API + cached clips) |
| Extra categories | `src/modules/{literacy,numeracy,cognitive,communication,living-skills}` |

## 3. Architecture Decision Records
- **ADR-01 Three-tier, layered** — kept from A1. Business logic never imported by data layer; UI never calls Supabase directly.
- **ADR-02 Activity module registry (QA2)** — each module exports a manifest `{id, category, type, load()}`; engine discovers modules from a registry. Adding an activity = new folder + one registry line; no existing module edited.
- **ADR-03 Offline-first writes (QA3)** — *deviates from A1 §10.4*, which accepted network dependency. Attempts are written to IndexedDB with a client-generated UUID, then synced; the server upserts by that UUID (idempotent, no duplicates). Justified by A1's own stated limitation and the Assignment 2 brief.
- **ADR-04 Repository + adapter pattern** — one interface, two adapters (Local demo, Supabase). Switching needs env vars only, no business-logic change.
- **ADR-05 Trusted-side scoring** — points are computed by a service/DB function from the stored answer key, never accepted from the client. In Supabase mode via a Postgres function (RLS blocks direct point edits). In demo mode it is simulated and labelled as such.
- **ADR-06 RBAC** — roles `student|teacher`; route guards in UI plus RLS as the real enforcement.

## 4. Data model (implemented in supabase/migrations; see DATABASE.md)
users, students, teachers, teacher_students, activities, questions, answer_options, attempts (client UUID PK), student_progress, rewards, student_rewards, accessibility_preferences. RLS: students own rows only; teachers only assigned students.

## 5. Planned stack
React + Vite, Tailwind, React Router, Lucide, Supabase (Postgres/Auth/RLS), IndexedDB (`idb`), `vite-plugin-pwa`, Vitest + React Testing Library, Playwright (+ axe).

## 6. Known assumptions needing confirmation
1. Student reward visibility (REQUIREMENTS §5).
2. Whether the lecturer accepts ADR-03 as an evolution of A1.
