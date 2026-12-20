# Submission Checklist

Things only the group can do are marked **YOU**. Do not paste passwords or keys into chat, email or the repository.

## 1. Before submitting
- [ ] **YOU** Set a real git identity, then fix the author on the commits if wanted (they currently say "Group 22 (PPDK prototype)"):
  ```powershell
  git config user.name "Your Name"
  git config user.email "you@example.com"
  ```
- [ ] **YOU** Confirm with the lecturer that the offline outbox (ADR-03) is acceptable as an evolution of Assignment 1 section 10.4.
- [ ] **YOU** Confirm what students may see about rewards (currently only their own points and stars).
- [ ] Run `npm test` and `npm run test:e2e`; both must pass.
- [ ] Do the manual checks in TEST_CASES.md that you can (print to PDF at least, real Wi-Fi off/on).
- [ ] Rehearse DEMO_GUIDE.md once from a clean browser profile.
- [ ] Fill in the contributions page below with real names and real work.

## 2. GitHub (YOU)
- [ ] Create a repository you own (private is fine, add the lecturer as a collaborator if required).
- [ ] Add the remote and push:
  ```powershell
  git remote add origin https://github.com/<your-account>/<repo>.git
  git push -u origin main
  ```
- [ ] Check the repo contains no `.env` file or keys (only `.env.example`).
- [ ] Send the lecturer the link. If access needs credentials, send them through the channel the course specifies, never in the repository.

## 3. Demo link or video (YOU)
- [x] Hosted demo (demo mode): https://ppdk-learning-platform.vercel.app (Vercel, deployed from this project; redeploy with `npx vercel@latest deploy --prod`).
- [ ] **YOU** Check the course rules allow a public link; if not, ask the lecturer or take the project off Vercel.
- [ ] Optional: record a 5 to 10 minute screen recording following DEMO_GUIDE.md.
- [ ] Say clearly in the recording that it is demo mode.

## 4. What the submission contains
| Item | File |
|------|------|
| Source code | `src/`, `supabase/`, `scripts/`, `tests/` |
| Requirements, plan, architecture | REQUIREMENTS.md, PROJECT_PLAN.md, ARCHITECTURE.md, DATABASE.md |
| Quality attributes with evidence | QUALITY_ATTRIBUTES.md, `docs/evidence/` |
| Tests | TEST_PLAN.md, TEST_CASES.md |
| Demo | DEMO_GUIDE.md |
| Honest status | FINAL_AUDIT.md |
| Explanation for the group | COMPLETE_PROJECT_GUIDE_AND_CODE_EXPLANATION.md |

## 5. Contributions document (1 to 2 pages) template

**Group 22. Members:** `<name, matric no.>` ... (fill in)

| Member | Parts of the work (be specific) | Approx. share |
|--------|-------------------------------|---------------|
| `<name>` | e.g. requirements analysis, Assignment 1 traceability | `<%>` |
| `<name>` | e.g. UI design and accessibility testing | `<%>` |
| `<name>` | e.g. database design and security rules | `<%>` |
| `<name>` | e.g. testing, demo | `<%>` |

**Use of AI assistance (state it honestly):** an AI coding assistant (Claude) generated much of the code and documents under the group's direction, and ran the tests. The group is responsible for understanding, checking and presenting it. Suggested wording: "We directed the AI on scope and decisions, reviewed its output, and ran and re-ran the tests ourselves."

**What each member can explain in the viva:** `<list>`.

**Problems met and how we solved them:** see TEST_PLAN.md section 8.

> Do not claim work nobody did. The development history in the project guide comes from the real git log.
