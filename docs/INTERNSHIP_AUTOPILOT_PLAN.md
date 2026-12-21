# Internship Autopilot — Plan

Built with the Hackathon Strategy Framework: Problem Expansion → Criteria Alignment → Score-Driven Build → Rapid Prototyping.

## Phase 1 — Problem (locked)

I apply to ~3–4 internships a week across company career pages and LinkedIn. Each application takes ~1 hour, mostly tailoring my resume and writing a cover letter, and afterwards applications are scattered across sites with no single record of where I applied or what stage each is at.

- Volume is not the bottleneck; time per application is.
- Tracking: browser extension logs at apply time; email confirmations catch misses and update status.
- Resume tailoring already exists in Resume Studio; cover letters are new.

## Phase 2 — Success criteria (locked)

| # | Criterion | Target | Weight |
|---|---|---|---|
| 1 | Time per application | ~60 min → under 5 min of review | 5 |
| 2 | One place for everything | 100% of applications logged without manual typing | 5 |
| 3 | Resume quality | Tailored resume needs at most a couple of manual edits; match score shown | 4 |
| 4 | Cover letter quality | Company-specific draft, grounded in real experience, never invented | 4 |
| 5 | Status always current | Interview/rejection emails update the tracker | 3 |
| 6 | Never miss a follow-up | Reminder after 7–10 days of silence | 2 |
| 7 | Discover new roles | Daily matched internships (deferred) | 1 |

## Phase 3 — Score-driven build order

| Sprint | Build | Criteria hit | Demo |
|---|---|---|---|
| 0 | Repo cleanup: remove debug/verify scripts and `mlruns/`, `.env.example`, README refresh | — | App runs cleanly from a fresh clone |
| 1 | **One-click prepare**: paste a job link/JD → tailored resume + cover letter in one flow → auto-create tracker entry (company, role, link, JD, resume, cover letter, status "Preparing") → "Mark applied" | 1, 2, 3, 4 | Link to paste-ready application in under 5 min |
| 2 | **Cover letter quality**: master profile (LinkedIn export import) as grounding; editable draft; tone/length options; DOCX/PDF export | 3, 4 | Cover letter needs only light edits |
| 3 | **Browser extension**: "Save to Resume Studio" on LinkedIn and career pages — captures JD, opens prepare flow, logs application | 1, 2 | Apply from LinkedIn, it appears in the tracker |
| 4 | **Email sync**: read application confirmation / interview / rejection emails (Gmail API, read-only) → create or update tracker entries | 2, 5 | Rejection email moves card to "Rejected" |
| 5 | **Follow-ups & dashboard**: reminders after 7–10 days, kanban board, weekly stats | 6 | "3 follow-ups due today" |
| 6 | Job discovery (JSearch / Greenhouse / Lever) with fit scores | 7 | Daily ranked internships |

## Phase 4 — Rapid prototyping rules

- Each sprint ends end-to-end working, even if rough; verify in the real running app.
- Reuse existing tailoring (`backend/tailor.py`, `routers/resume.py`) and tracker (`routers/applications.py`) code.
- Keep SQLite; cut scope before cutting the end-to-end flow.
- Never invent experience in resumes or cover letters.
