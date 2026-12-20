# REQUIREMENTS — PPDK Learning Platform (CKS221/CSE341 Assignment 2)

Source of truth: Assignment 1 report "LifeFeel" (Group 22, 15/11/2026) and the Assignment 1&2 instruction PDF.
Scope decision (confirmed by the student): **LifeFeel's emotion module is the flagship core; five further categories are added as modules on the same activity engine.**

## 1. Actors
| Actor | Source | Notes |
|---|---|---|
| Student | A1 §7 | Uses learning features only. |
| Teacher | A1 §7 | Monitors progress, manages rewards, generates/views reports. |

## 2. Functional requirements (A1 FR-01…FR-11 → prototype)
| ID | A1 function | Prototype behaviour |
|---|---|---|
| FR-01 | Login | Student and teacher login, role-based redirect. |
| FR-02 | Logout | Ends session; protected routes become inaccessible. |
| FR-03 | Learn Stories | Emotion stories: picture + text + audio. |
| FR-04 | Match Emotions | Situation shown; student matches an emotion. |
| FR-05 | Select Emotion | Visual options Happy, Sad, Angry, Shy, Worried. |
| FR-06 | Listen Audio | Instructions/stories read aloud, replayable. |
| FR-07 | View Progress | Teacher views recorded progress per student/category. |
| FR-08 | Manage Rewards | Teacher manages reward catalogue and grants. |
| FR-09 | Generate Report | Teacher generates report from stored attempts. |
| FR-10 | View Report | Teacher views/exports (CSV/PDF where practical). |
| FR-11 | View Rewards | Teacher views reward info and history. |

## 3. Extensions beyond Assignment 1 (declared, not claimed as A1)
- Five extra categories as modules: Basic Literacy, Numeracy, Cognitive, Communication, Living Skills (and Social Skills linked to the emotion module).
- Offline queue and sync (A1 §10.4 listed network dependence as a limitation; this is a deliberate architectural evolution — see ADR-03).
- Accessibility settings, student points/level display.

## 4. A1 process rule (kept exactly)
Incorrect answer → positive feedback + retry. Correct answer → **10 points**, progress updated, attempt saved.

## 5. Open conflict needing the student's ruling
A1 §6.3: "Students do not have access to … reward information." The master brief wants rewards on the student dashboard.
**Provisional default:** students see only their own earned-points balance and unlocked-reward badges; the reward catalogue, management and reports stay teacher-only. To be confirmed.

## 6. Non-functional requirements → quality attributes
A1 NFRs: Usability, Performance, Security, Reliability, Maintainability, Modularity.
Prototype demonstrates five: **QA1 Usability/Accessibility, QA2 Modularity/Extensibility, QA3 Offline resilience/Fault tolerance (A1 "Reliability"), QA4 Performance (<100 ms feedback, measured), QA5 Security (RBAC + RLS).**
No attribute is claimed achieved without recorded evidence (see QUALITY_ATTRIBUTES.md, written in Phase 7).

## 7. Constraints and risks
- Supabase project not yet created → demo-adapter mode first; RLS SQL untested against a live DB until a project exists.
- Demo auth is not production security and will be labelled as such.
- Fictional data only; no real children's information.
