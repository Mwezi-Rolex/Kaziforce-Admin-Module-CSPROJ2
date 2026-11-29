# Prompt for the final defense slide outline and notes

Copy the block below into the chatbot together with your presentation template/theme.

```markdown
Create a 5-slide final defense deck for a CS Project II capstone project. Use the presentation template and theme I supply as the single source of visual style: layout, typography, colours, icons and graphics must come from that theme. Do not introduce a new palette, logo, font or decorative element. The slides must be readable from the back of a room: strong text/background contrast, one idea per slide, and only the short on-slide text given below. Put the fuller explanation in each slide's speaker notes, not on the slide.

Context: the project is PamojaView, a web-based Admin and Moderation console for a digital workforce marketplace. The defense gives about 3 minutes to these slides, followed by a 12-minute live demonstration and evidence, then questions. Do not invent dates, numbers, citations or metrics; use only the values supplied here. Do not use emoji, arrow glyphs or icon-only controls.

Produce exactly 5 slides, in this order, with the on-slide text and speaker notes below.

## Slide 1 — Cover

On slide:
A Web-based Admin and Moderation Module
for a Digital Workforce Marketplace Platform

PamojaView — Final Project Defense (Capstone)

Samuel Mugabi Mwesigwa | Admission 167999 | Class ICS 4.1D
Supervisor: Dr Dickson Owour
Strathmore University | November 2026

Speaker notes (0:00–0:30):
"Good morning. I am Samuel Mugabi Mwesigwa. This is the final defense of the PamojaView admin and moderation module, a capstone project supervised by Dr Dickson Owour. The presentation takes about three minutes; the rest of the time I will demonstrate the running system and the evidence behind it."

## Slide 2 — Problem and Justification

On slide:
Problem and Justification

Who is affected: platform operators and the workers whose income depends on their account standing.

The problem
- No operator-facing control of participant accounts
- No structured process for flagged content
- No non-repudiable record of administrative decisions
- A wrong decision can cut a worker's income

Why it matters
Platforms in high-informality markets act as their own regulators; external regulation alone does not close the gap.
The review found no tool that combined a moderation queue, role-based access control and an immutable audit ledger in one operator console.

Speaker notes (0:30–1:00):
"The setting is a digital workforce marketplace. Operators had no single place to manage accounts, work through flagged content and record what they decided. That matters because moderation here is worker management: a false positive can remove someone's income. The literature review found fragmentation: community tools lacked immutable records, access-control systems sat apart from moderation, and ML flagging assumed labelled history a new platform does not have. This project closes that specific gap."

## Slide 3 — Objective and Research Question

On slide:
Objective and Research Question

Main objective: design and implement a role-based administration and content moderation architecture for a digital workforce marketplace.

Research question: how can one operator console enforce role-based access, human-in-the-loop moderation and an immutable decision record?

The demo answers it with one workflow: sign in, decide a flag, then read the record that the decision wrote.

Speaker notes (1:00–1:30):
"The approved main objective was to design and implement a role-based administration and content moderation architecture. The research question asks how one console can enforce access control, keep a human in the loop and preserve an immutable record. I will show that with a single workflow: sign in as a moderator, make a moderation decision, and then read the audit entry the decision produced."

## Slide 4 — System Architecture

On slide:
System Architecture — One Request Through the Stack

One labelled architecture diagram with these components, connected left to right:
Browser SPA (React pages; session in an httpOnly cookie) → Nginx (TLS, security headers, edge rate limits) → Express API (JWT verify, permission check, handlers) → PostgreSQL (users, flags, content, audit_log).
Show the Model service (FastAPI, loopback only; advisory) as a separate component feeding the API, not routed through Nginx.

Design decision that matters: two database roles. The runtime role can only SELECT and INSERT on audit_log, so no application defect can rewrite a recorded decision. The model never changes state; it only suggests.

Speaker notes (1:30–2:15):
"Trace a request with me. The browser sends a session cookie; Nginx terminates TLS and applies the security headers and edge limits; the Express API verifies the token and checks the permission held in the database before the handler runs; PostgreSQL stores the state and the audit event. The model service sits on loopback and never appears in Nginx, so it cannot be reached from the internet. The key design decision is the two-role database separation: the application role has only SELECT and INSERT on the audit ledger, which makes the record immutable even if the application has a bug."

## Slide 5 — Demonstration and Evidence

On slide:
Demonstration — A Moderator Decision and Its Record

Scenario: escalate a flag, then read the audit trail it writes.

Workflow
1. Sign in as Moderator on the live site
2. Open the moderation queue and select a flag
3. Escalate it through the two-step confirmation
4. Open Audit Explorer and find the event
5. Edge case: a Viewer requesting CSV export gets 403

Measured evidence
- Smoke test on the HTTPS origin: 13 passed, 0 failed, 0 skipped (27 Nov 2026)
- Server suite: 133 passed / 133; frontend: 16 / 16; model: 7 / 7 (27 Nov 2026)
- Deployed at pamojaview.spaincentral.cloudapp.azure.com; certificate valid to 25 Feb 2027

Limitation: browser checks and screen-reader testing are not executed; model metrics fit synthetic data, not real moderation.

Speaker notes (2:15–3:00):
"I will switch to the live site now. I sign in as a moderator, open the queue, select a flag and escalate it through the confirmation dialog, then open the audit explorer and show the event that decision wrote. I will also show the edge case: a viewer has no export control, and a direct export request returns 403. The deployment smoke test reported 13 passes with no failures on 27 November; the automated suites reported 133, 16 and 7 passes. The limitation to keep in view is that browser and screen-reader checks are not yet executed, and the model metrics measure fit to synthetic data."

Output requirements:
- Return a slide-by-slide outline with the exact on-slide text and the speaker notes for each slide.
- Keep the slide count at 5 and the order unchanged.
- Mark which element on each slide is the diagram, if any, so I can place the theme's own graphic assets.
- Do not add a title slide beyond slide 1, a thank-you slide, an agenda slide or a references slide.
- Do not change any number, date, role name or address.
```
