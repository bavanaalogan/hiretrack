# Hiretrack — ATS with automated, AI-assisted screening

An applicant tracking system for a single company's internal hiring. React frontend, Express + Prisma backend. **All intelligence runs locally — no external API calls.**

## What's included

**Core ATS**
- Auth & roles (`ADMIN`, `RECRUITER`, `HIRING_MANAGER`)
- Jobs (with structured JD: required/nice-to-have skills, min experience, thresholds)
- Candidates with search
- Drag-and-drop pipeline board with activity logging

**Automated flow**
1. **Public application form** (`/apply/:jobId`) — candidates submit details + a resume (PDF / DOCX / TXT). Share the link with the "Copy apply link" button on a job board.
2. **Resume parsing** — text extracted locally (`unpdf` for PDF, `mammoth` for DOCX).
3. **JD ↔ resume matching** — a local scoring engine produces a 0–100 match score with an explainable breakdown (skill coverage, JD text similarity, experience).
4. **Auto-routing** — score ≥ the job's threshold auto-advances to Screening; below threshold is **flagged for manual review** (never auto-rejected). The hiring team is notified in-app.
5. **Interview scheduling** — assign an interviewer + time; the interviewer is notified and a candidate email draft is generated to copy/paste.
6. **Scorecards & shortlisting** — interviewers submit structured feedback; once a round's feedback is in, the average is checked against the shortlist threshold and the team is notified of the recommendation.

**Notifications** are in-app (bell in the top bar). Since there's no external email, candidate-facing messages are produced as **copy-ready drafts** — the boundary is isolated so real email can be added later in one place.

## How the matching works (local, explainable)

`backend/src/lib/scoring.js` blends three signals — no model API:
- **Skill coverage (55%)** — % of required skills found in the resume (+ small nice-to-have bonus)
- **JD similarity (30%)** — TF-IDF cosine similarity between resume and JD text
- **Experience (15%)** — years detected vs the minimum

Because it's rule-based, every score is auditable. Note keyword matching is literal (it won't understand "no GraphQL yet" as a negative) — which is exactly why below-threshold applicants are flagged for a human rather than rejected.

## Quick start

Node 18+ required.

### 1. Backend
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed
npm run dev          # http://localhost:4000
```
> `prisma generate` / `migrate` download an engine binary on first run, so internet is needed once.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
```

### Demo logins (password123)
- `admin@ats.dev` — ADMIN
- `manager@ats.dev` — HIRING_MANAGER
- `lena@ats.dev` — HIRING_MANAGER (use as an interviewer)

### Try the automated flow
1. Sign in, open **Senior Frontend Engineer**, click **Copy apply link**.
2. Open that link in a new tab (works logged-out), submit with a resume mentioning React/TypeScript/Node/GraphQL → it auto-advances and notifies the team.
3. Submit a weak resume → it's flagged for review.
4. Click any candidate card to open the drawer: see the match breakdown, schedule an interview, and submit a scorecard to trigger the shortlist check.

## Moving to PostgreSQL
Switch the datasource in `backend/prisma/schema.prisma` to `postgresql`, set `DATABASE_URL`, re-run `npx prisma migrate dev`. No app code changes.

## Responsible-use notes
Automated hiring decisions carry fairness and legal weight. This build keeps a human in the loop (no auto-reject), logs every automated action in the activity trail, and keeps scoring explainable. Review the thresholds and matching weights for your context before relying on them.

## Architecture
```
frontend (React + Vite)
   │  /api/*  (JWT)               public: /api/public/* (no auth)
   ▼
backend (Express)
   routes → middleware → Prisma → SQLite
   lib/scoring.js   (local JD matching)
   lib/resume.js    (local PDF/DOCX parsing)
   lib/notify.js    (in-app notifications + email drafts)
   │
   └── (next) HRMS onboarding via OnboardingHandoff
```

## Next steps
- HRMS onboarding handoff (the `OnboardingHandoff` table is already in the schema)
- Real email/calendar once you're ready to add a provider
- Editable JD/thresholds and rescoring on the job page
