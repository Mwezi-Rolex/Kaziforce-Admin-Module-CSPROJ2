# Final Defense Script — PamojaView Admin and Moderation Module

Use with `PamojaView - Final Defense.pptx` and the report `PamojaView - Final Documentation v3.docx`.
The allocation follows the CS Project II slide guide: about **3 minutes of slides** and **12 minutes of
demonstration and evidence** inside a 15-minute slot, then questions. Adjust to the panel's timing.

> Open two browsers before you start: one signed in as a lower-privilege account and one as a Super
> Admin. Keep demo credentials in a password manager or the VM's root-only file. Never paste them into
> chat or into the slides. Have a tested local build ready as backup if the live site is slow.

## Part 1 — Slide script (0:00–3:00)

### Slide 1 — Cover (0:00–0:30)

"Good morning. I am Samuel Mugabi Mwesigwa, admission 167999, class ICS 4.1D. This is the final defense
of the PamojaView admin and moderation module, a capstone supervised by Dr Dickson Owour. I will use
about three minutes to set up the problem and the architecture, then demonstrate the running system and
the evidence behind it."

### Slide 2 — Problem and justification (0:30–1:00)

"The setting is a digital workforce marketplace. Operators had no single place to control participant
accounts, work through flagged content and keep a non-repudiable record of what they decided. That
matters because moderation here is worker management: a false positive can cut a worker's income. The
review found fragmentation — community tools lacked immutable records, access-control systems sat apart
from moderation, and machine-learning flagging assumed labelled history a new platform does not have.
This project puts the three capabilities in one operator console."

### Slide 3 — Objective and research question (1:00–1:30)

"The approved main objective was a role-based administration and content moderation architecture. The
research question asks how one console can enforce role-based access, keep a human in the loop and
preserve an immutable decision record. I answer it with one workflow: sign in, decide a flag, then read
the record that decision wrote."

### Slide 4 — Architecture (1:30–2:15)

"Trace a request with me. The browser sends a session cookie; Nginx terminates TLS and applies security
headers and edge rate limits; the Express API verifies the token and checks a permission held in the
database before the handler runs; PostgreSQL stores the state and the audit event. The model service
sits on loopback and is not routed through Nginx, so it cannot be reached from the internet. The design
decision that matters is the two-role database separation: the runtime role has only SELECT and INSERT
on the audit ledger, so even a buggy application cannot rewrite a recorded decision."

### Slide 5 — Demonstration and evidence (2:15–3:00)

"I will switch to the live site now. I will sign in as a moderator, escalate a flag through the two-step
confirmation, and open the audit explorer to show the event that decision wrote. I will also show the
edge case: a Viewer has no export control, and a direct export request returns 403. The deployment smoke
test reported 13 passes and no failures on 27 November; the automated suites reported 133, 16 and 7
passes. The limits to keep in view are that browser and screen-reader checks are not yet executed and
that the model metrics measure fit to synthetic data."

## Part 2 — Demonstration and evidence (3:00–15:00)

### 3:00–4:00 — Public shell and sign-in

1. Open `https://pamojaview.spaincentral.cloudapp.azure.com`. Point out the landing page, the sign-in
   page and the not-found route.
2. Sign in as the **Viewer** in browser one and as the **Super Admin** in browser two.
3. Say: "The role comes from the signed session, not from a control on the page." Show that the Viewer's
   rail has no System Settings entry and no CSV export control.

### 4:00–5:30 — User management and role gating

1. In the Super Admin browser, open User Control Centre. Search for an account, open its record and
   point out the account details and relationship-history panels.
2. Show that the Viewer cannot suspend: sign in as a lower tier or use the recorded test evidence if a
   live refusal would disturb data. State the observed result: Viewer suspension, ban, decisions and
   download are refused with HTTP 403 and an `Authorization Denied` audit event.

### 5:30–7:30 — Moderation workflow and the audit record

1. In the Moderator browser, open the queue. Point out severity order, the "Suggestion only" column and
   the escalation lane.
2. Select a seeded flag, press Escalate and complete the **two-step confirmation**. Read the dialog: it
   names the action, the target and that the decision is recorded in the immutable audit log. Cancel once
   first and show that nothing changes.
3. Open Audit Explorer and locate the `Content Escalated` event. Point out the actor, action, outcome,
   source address and correlation id.

### 7:30–9:00 — Audit export and the Viewer refusal

1. As Moderator, open the CSV export and describe the eleven columns. Do not download repeatedly; the
   edge limiter allows 6 per minute.
2. As Viewer, show that the control is absent. State the server-side check: a direct request returns
   403 naming the required `audit.export` permission. This was re-verified in the 27 November smoke test.

### 9:00–10:15 — Dashboard and the model fail-safe

1. Open the dashboard. Name the four live aggregates and the 14-day trend; every card is a raw count
   from the database, not a projection.
2. Point out "Suggestion only". Explain that the model never changes a flag, account or setting. If the
   model service is down the queue still works and shows "Suggestion unavailable" — a tested fail-safe.

### 10:15–11:15 — Settings

1. As Super Admin, open System Settings and show the key/value entries and the feature toggle.
2. State that every change is audited with its previous and new value, and that the Viewer and Moderator
   roles are refused the endpoint. Do not change a production setting during the demo.

### 11:15–13:30 — Evidence

Show these lines from the report or a prepared evidence file, not from memory:

| Evidence | Command or source | Observed result |
|---|---|---|
| Deployed smoke test | `smoke-test.sh` on the HTTPS origin, 27 Nov 2026 | 13 passed, 0 failed, 0 skipped |
| Server suite | `cd server && npm test` | 133 passed / 133 |
| Frontend suite | `pnpm test` | 16 passed / 16 |
| Model suite | `pytest ml/tests` | 7 passed / 7 |
| HTTPS certificate | `sudo certbot certificates` | pamojaview certificate, expiry 25 Feb 2027 |
| Live headers | `curl -sI https://.../api/v1/health` | 200 plus five security headers |
| Audit immutability | smoke test check 4 | UPDATE, DELETE and TRUNCATE refused; SELECT allowed |

### 13:30–15:00 — Close

"All three tiers, the moderation workflow, the immutable record and the fail-safe are working on the
deployed site. The console implements the admin and moderation subset, not the whole marketplace. The
remaining checks are a full browser pass, a screen-reader pass and a repository release tag. I am ready
for questions."

## Part 3 — Anticipated questions

**Why only the console, not the whole platform?**
The brief scoped the build to the Admin and Moderation console with a public shell. Fifty-five SRS
identifiers plus 29 console requirements are in scope; 1,540 SRS identifiers describe other platform
modules and are reported as out of scope rather than silently dropped.

**Why can operators not create or delete accounts?**
Accounts originate in the marketplace platform. This console reviews and changes the state of existing
accounts — view, search, filter, suspend, ban and assign role. Creating and deleting accounts was
excluded by the brief, so no half-implemented form exists.

**How is role-based access enforced?**
A permission matrix is held in the database. Every protected route declares a required permission, and
middleware checks it against the verified session before the handler runs. A refusal returns 403 and
writes an `Authorization Denied` event. The role is re-read from the database on each request, so a
suspension takes effect immediately.

**What makes the audit log immutable?**
Two database roles separate ownership from runtime access. The runtime role holds SELECT and INSERT on
`audit_log` and no UPDATE, DELETE or TRUNCATE. Adversarial tests and the deployment smoke test issue all
three destructive statements as that role and record the refusals. This is database enforcement, not a
UI convention.

**Did the machine-learning component make any decision?**
No. It suggests a severity, an action and a confidence score, labelled "Suggestion only". A human
operator decides. Each audit entry records the model version and whether the operator followed or
overrode the suggestion. The model service binds to loopback and is not published through Nginx.

**Are the model metrics real-world results?**
No. Live platform data is under NDA, so training uses a synthetic generator with a fixed seed and
documented label noise. The held-out scores in Table 5.8 measure fit to that generator, not moderation
performance. Against the majority-class baseline, severity macro-F1 was 0.6170 versus 0.2244; on the
action task logistic regression was slightly ahead of the Random Forest. Both baselines are in the same
table.

**How was the system deployed and verified?**
Manually, from the `feat/visual-upgrade` build, using the runbook and installer on an Azure VM
(Ubuntu 24.04.5, Spain Central) behind Nginx with certbot TLS. The 27 November redeploy changed the DNS
name to `pamojaview.spaincentral.cloudapp.azure.com`, replaced the certificate and passed the 13-check
HTTPS smoke test. Security headers, edge rate limits and JSON access logging were merged into the
certbot-managed Nginx file and verified with `nginx -t` and a live header request.

**What happens if the model service is down or slow?**
The console continues to work. The Node client has a short timeout and returns "Suggestion available:
false"; the queue renders, decisions work and audit writes are unaffected. A test covers this over HTTP.

**What about security headers and rate limits?**
The five headers are included both at server level and inside each location that sets its own header,
which fixes Nginx's `add_header` inheritance rule. Edge limits throttle sign-in to 10 per minute and CSV
export to 6 per minute per client IP; the API also has its own in-process limiter. The live API response
was checked with `curl -sI`.

**Were browsers and accessibility fully tested?**
No. The checklist is prepared in `docs/BROWSER_CHECKLIST.md` but not executed, so no cross-browser claim
is made. Contrast was measured and corrected and keyboard paths were built, but no screen-reader pass
was run. Test coverage percentage is not measured and is not claimed.

**How is the release identified?**
The deployed bundle's SHA-256 values are in the redeploy runbook; the repository records the code
commits and the feature-branch workflow. Two remotes are configured. Tagging the exact deployed commit
and pushing the release remain operator actions, and the report says so rather than implying a tag exists.

**What would you do next?**
Prioritised: collect real labelled decisions and evaluate the model against them; add passkeys for
phishing-resistant sign-in; complete the browser and screen-reader passes; and define audit retention
with the industry partner. These are extensions, not unfinished work from the approved scope.

## Operator notes (not for the panel)

- Demo accounts and passwords stay in the password manager or the VM's root-only file. They were pasted
  into a chat during screenshot capture on 27 November and must be rotated after the panel (D-119).
- If the live site is slow, use the tested local build and say plainly that it is the local fallback.
- Rollback is documented in `docs/REDEPLOY_PAMOJAVIEW.md` section 7; migrations are additive.
- Do not claim coverage, load or cross-browser results. They were not measured.
