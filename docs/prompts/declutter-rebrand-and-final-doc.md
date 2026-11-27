# Prompt series: remove slop, populate lists, rebrand to PamojaView, finish the Word document

Six prompts, run **one at a time, in order**, each in a fresh agent session with
the project as the workspace. Paste the shared preamble (section 0) at the top
of every prompt. Each prompt ends with a report; read it before you send the
next one.

**Skills.** Each prompt names the skills it needs. The agent loads a skill by
reading its `SKILL.md` under `.zcode/skills/<name>/` (installed from
`emilkowalski/skills` and `dmmulroy/anti-slop`, pinned in `skills-lock.json`)
and follows it for that step. If a named skill is missing, the agent says so and
continues without it. It must not install a replacement.

| # | Prompt | Skills | Touches |
|---|---|---|---|
| 1 | Slop inventory (read-only) | `ask-emil`, `emil-design-eng`, `break-ui` | Nothing; writes `docs/SLOP_AUDIT.md` |
| 2 | Remove the slop | `emil-design-eng` | `src/`, `tests/` |
| 2b | Optional: code-level slop lint | `install-anti-slop` | Lint config, one dependency |
| 3 | Rename the frontend brand to PamojaView | none | `src/`, `index.html`, `tests/` |
| 4 | Populate the empty lists with seed data | `break-ui` | `server/src/seed/`, local database |
| 5 | Recapture screenshots and wireframes | none | `docs/draft/screenshots/`, `docs/draft/wireframes/`, draft markdown |
| 6 | Complete the Word document | the agent's docx skill, `i-have-adhd` (handover list only) | A new `.docx` in `docs/draft/` |

**Order.** Prompt 2 deletes a lot of text that contains the brand name, so it
runs before the rename. Prompts 5 and 6 come last because they photograph and
describe the finished interface.

**Not used:** `animate`, `choreograph`, `gestures`, `apple-design`,
`mobile-native`, `animation-vocabulary`, `animation-performance`,
`improve-animations`, `find-animation-opportunities`, `review-animations`,
`remove-animations`. None of these tasks adds or changes motion.

**What "empty lists" means here.** It covers two things:
- **Interface lists** that render empty or nearly empty with the current seed
  data (prompt 4). Examples: the escalation lane (Figure 5.4), "No reported
  flags in this record", and a 14-day trend that is mostly zero.
- **Document lists** that are incomplete (prompt 6). The List of Figures and
  the List of Tables in the Chapter 5 Update each name only two items.

---

## 0. Shared preamble (paste at the top of every prompt)

```text
Project: the Admin and Moderation console (capstone).
Workspace: C:\Users\smmwe\Documents\OpenCode Projects\CS Project II v2
Shell: PowerShell on Windows. Use Node 22 (prefix with npx -y node@22 if
node --version shows 20).
Stack: Vite + React 19 + TypeScript + Tailwind 4 (src/), Express 5 API
(server/), PostgreSQL (local disposable cluster in server/.pgdata on port
5433), FastAPI model service (ml/).

Read first: AGENTS.md, BRIEF.md, docs/PROGRESS.md (latest entry),
docs/DECISIONS.md (last 10 entries), docs/OPEN_QUESTIONS.md.

Skills: when this prompt names a skill, read .zcode/skills/<name>/SKILL.md
in full before the step that uses it, follow it, and say in the report which
parts you applied. If the file is missing, say so and continue without it.

Rules for this session:
1. Work on branch chore/declutter-pamojaview (create it from master if it
   doesn't exist). Commit once at the end as
   <type>(<area>): <summary> [REQ-ID or D-number]. Never push, deploy, or
   touch the Azure VM.
2. Keep these guarantees intact: the app database role has only SELECT and
   INSERT on audit_log; every protected endpoint checks its permission before
   the handler; a Viewer gets 403 on the audit CSV export and sees no export
   control; the model only suggests and the UI shows "Suggestion unavailable"
   when the service is down.
3. Never edit src/imports/ or any existing .docx or .pdf file.
4. Log every decision in docs/DECISIONS.md with the next free D-number. A
   decision that overrides a document must name that document and section.
5. No new dependency without a one-line reason in docs/DECISIONS.md.
6. Never claim a result you didn't produce. Every number names the command that
   produced it. Anything else is "not measured".
7. Accessibility (FWED): every control keeps a visible text label or an
   accessible name; keep 4.5:1 text contrast; don't remove focus styles.
8. Before you finish, run and quote the summary lines of:
   npx --yes pnpm@10.34.3 typecheck
   npx --yes pnpm@10.34.3 test
   npx --yes pnpm@10.34.3 build
   cd server; npm test
   Compare the test counts with the latest docs/PROGRESS.md entry. A test may
   change only if it asserted copy that this prompt removed or renamed; never
   weaken an assertion about behaviour or permissions.
9. Append a PROGRESS.md entry (Done / Next / Blockers).
10. Report: what changed (one line per file), requirement IDs or D-numbers,
    commands and results, what you didn't do and why, what to check first.
```

---

## 1. Slop inventory (read-only)

```text
<shared preamble>

Goal: list every piece of slop in the frontend so prompt 2 can remove it. Change
no code in this session.

Skills: start with ask-emil and ask it which of the installed skills fit
"remove decorative copy, emoji, arrow glyphs and unclear icons from an admin
console". Report its answer. Then use emil-design-eng as the review lens, and
break-ui's catalogue to judge which empty-state and placeholder copy is
genuine and which is filler.

Scope: src/ excluding src/imports/ and src/legacy/. Also check index.html.

Classify each finding into one of these categories:
A. Needless taglines and marketing copy. Starting points: "Trust is built. One
   decision at a time.", "Accountability, by design.", "A clear view of your
   workspace. A considered approach to every decision.", "Good work starts with
   trust.", "From report to record, one considered path.", "Purposeful tools.
   Clear responsibilities.", "Built around real people", the landing and
   dashboard hero banners, and the footer line "... capstone build".
B. Emoji used as icons: 🔒 🛡 ⚙ 🗓 and any others.
C. Arrow glyphs in buttons and links: → ← ↗ › ‹ (Pager, Login, Landing,
   Dashboard, NotFound, UsersPage "Permanently ban →", ConsoleLayout
   breadcrumb).
D. Unclear icons: glyphs whose meaning a first-time operator can't tell. This
   includes the sidebar nav glyphs and the icon-only control next to the
   operator name. For each, say whether it is icon-only (no text label).
E. Placeholders: stub screens (PlaceholderScreen.tsx and every route that uses
   it), "Sample workspace · saved records", "Marketplace workspace", the
   "Session access / Demo" card, the "Role pill", and any text that describes
   the build instead of the product. Input placeholder attributes count only
   when they replace a missing label.
F. Keep-list: copy that looks decorative but carries information, such as
   empty states that tell the operator what to do, the "Suggestion only" label,
   and the read-only/INSERT-only audit notice. Say why each one stays.

Write docs/SLOP_AUDIT.md as one table per category with these columns: file:line,
current text or glyph, proposed action (delete / replace with "<text>" / keep),
and reason. Mark any item whose removal would change a layout or a test, and
name the test. Give the totals per category at the top, counted from your
table.
```

## 2. Remove the slop

```text
<shared preamble>

Goal: apply docs/SLOP_AUDIT.md. Use emil-design-eng for the details of what
replaces each removed element (spacing, alignment, hover and focus states).

1. Delete category A taglines and banners. Where a banner held the page's only
   heading, keep a plain page title. Don't add new copy to fill the space;
   close the gap in the layout instead.
2. Delete category B emoji. If an emoji was the only label, replace it with
   text.
3. Remove category C arrow glyphs and keep the words ("Previous", "Next",
   "Sign in", "Overview", "Permanently ban"). Breadcrumb separators become a
   plain "/" or CSS, not a glyph.
4. For category D: give every icon-only control a visible text label (for
   example the sign-out control becomes "Sign out"). Remove a nav icon if the
   text already says the same thing. Keep an icon only if it is standard and
   paired with text.
5. For category E: delete stub screens and their routes if no nav item reaches
   them. If one is reachable, stop and list it instead of deleting it. Remove
   build-describing labels. Keep the demo-credentials hint on the login page
   only if BRIEF.md or docs/BROWSER_CHECKLIST.md depends on it, and say which.
6. Leave category F untouched.
7. Delete CSS, assets and imports that nothing uses any more, such as the hero
   images and the kz- classes of removed elements. Check with grep that each
   removed class or asset is unreferenced before you delete it.
8. Update the tests that asserted removed copy. Add one Vitest check that the
   rendered console shell and the dashboard contain no emoji and none of the
   glyphs → ← ↗ › ‹.

Log the removals in docs/DECISIONS.md as one entry. It overrides the Figma
export (AGENTS.md source-of-truth item 4) by user decision. Then update
docs/SLOP_AUDIT.md with a Status column (done / kept / deferred, with reason).
```

## 2b. Optional: code-level slop lint

Send this one only if you also want code slop (dead code, comments that
restate code) caught by a linter.

```text
<shared preamble>

Skill: install-anti-slop. Follow its SKILL.md to vendor the anti-slop Oxlint
plugins into this project. Before installing, read what it writes. Log the new
dev dependency in docs/DECISIONS.md with a one-line reason. If it would replace
an existing lint config instead of adding to it, stop and report.

Run it once over src/ and server/src/. Report the findings ranked by value. Fix
only the findings in files that prompt 2 changed, and list the rest in
docs/SLOP_AUDIT.md under "Code-level (deferred)".
```

## 3. Rename the frontend brand to PamojaView

```text
<shared preamble>

Goal: the interface shows "PamojaView" wherever it showed the product name
"Kaziforce". This is a user decision; log it in docs/DECISIONS.md as overriding
the Figma export brand.

In scope (visible frontend only):
- Brand text in src/ (ConsoleLayout rail, PublicLayout header and footer,
  LoginPage, LandingPage, NotFoundPage), the logo letter mark ("K" becomes
  "P"), index.html <title> and meta tags, the web manifest and favicon text if
  present, and the comment header in src/index.css.
- Spelling: "PamojaView", one word, capital P and V, everywhere. No
  "Pamoja View", "Pamojaview" or "PAMOJAVIEW". Uppercase CSS styles are fine.

Out of scope (don't change, and list each in the report with its reason):
- Demo account emails (viewer@ / moderator@ / superadmin@kaziforce.local).
  They are backend seed data, and changing them breaks sign-in and the tests.
- CSS class prefixes (kz-), database names and roles (kaziforce_owner,
  kaziforce_app), server/, deploy/ (systemd units, Nginx, hostname),
  package.json names, ml/.
- src/imports/, the supervisor documents, and anything in docs/ other than
  DECISIONS.md and PROGRESS.md. Prompts 5 and 6 handle the report.

Steps:
1. Search case-insensitively for "kaziforce" across src/, index.html,
   public/ and tests/. List every hit as in-scope or out-of-scope before you
   change anything.
2. Replace the in-scope hits. Put the brand string in one exported constant
   (for example src/app/brand.ts) and import it, instead of repeating it.
3. Update the tests that assert the old brand text.
4. Search again and quote the remaining hits. Every one must be on the
   out-of-scope list.
```

## 4. Populate the empty lists with seed data

```text
<shared preamble>

Goal: every list in the console shows realistic content with the demo seed,
while the empty states stay correct when a list really is empty. Use break-ui
to test each list with both full and worst-case data.

Data rules:
- All data is synthetic. Use example.com accounts, invented names, and a fixed
  random seed so every run produces the same rows.
- Data goes in through server/src/seed/ only, never through manual SQL inserts
  or UI clicks.
- Seeded audit events are marked as seed data in a way the Audit Explorer can
  show (for example actor "seed" or a metadata flag), so nobody mistakes them
  for real operator actions. Document the marking in docs/DECISIONS.md.

Lists to fill (check each in the running app):
1. Escalation review lane (Super Admin): at least 3 escalated flags, so that
   Overrule and Uphold-and-ban are visible.
2. Moderation queue: at least 12 flags across all severities and statuses, so
   that the pager and the bulk bar both show.
3. User Control Centre record panel: some accounts with reported flags and
   owned content, and at least one suspended and one terminated account.
4. Dashboard: audit events spread over the last 14 days, so that the trend is
   not mostly zero, and a recent-activity list of real-looking events.
5. Audit Explorer: enough rows for at least two pages.
6. System Settings: check that the sample keys render.

Database:
1. The dashboard shows "Test Event" and "Export Probe ..." rows, which suggests
   the API tests write to the development database. Check server/tests and the
   Jest setup. If they do, point them at a separate test database, configured
   by environment variable, and log the change.
2. audit_log is INSERT-only, so a clean demo needs a fresh database. First back
   up the current one with pg_dump to server/.pgdata-backup-<date>.sql (this
   path is gitignored; check that it is). Then recreate the database and run
   npm run migrate and npm run seed in server/. If the backup fails, stop.
3. Start Postgres with the command in docs/HANDOVER.md §6 if it isn't already
   listening on 5433.

break-ui pass: for each list, report how it renders with (a) the new seed,
(b) zero rows, and (c) the worst cases from break-ui's catalogue (long emails,
long names, large counts). Fix overflow defects you find. This includes the
known clip of the moderation queue's Actions column at 1440 px. Don't change
anything else in the layout.

Report the row counts per table after seeding, from a SQL count you ran.
```

## 5. Recapture screenshots and wireframes

```text
<shared preamble>

Goal: the report's figures show the decluttered PamojaView interface with
populated lists.

1. Start the stack: Postgres (docs/HANDOVER.md §6), then npm run dev:all.
   Confirm that http://localhost:3000/api/v1/health returns 200.
2. Install puppeteer-core in $env:TEMP\ch5-capture, not in the repo. Then
   run:
   $env:CAPTURE_DEPS="$env:TEMP\ch5-capture"; node docs/draft/evidence/capture-screenshots.mjs
   Update the script's selectors if prompts 2 to 4 changed labels. The script
   rewrites docs/draft/evidence/o-screenshot-register.json.
3. Open every PNG and check by eye: the PamojaView brand, no emoji or arrow
   glyphs, the escalation lane populated, the Actions column not clipped. List
   each check and its result.
4. Update docs/draft/evidence/build-wireframes.mjs: brand "PamojaView", no
   taglines or banners, and layouts that match the new screens. Run it and
   check the five PNGs.
5. In docs/draft/chapter-5-implementation-and-testing.md, update the capture
   date, the Figure 5.3 and 5.4 text (remove the "[student to confirm]" note
   if the lane is now populated), and the defect table. In the opening
   evidence note, change the sentence about the interface brand to
   "PamojaView". Prose still calls the organisation "the industry partner"
   (AGENTS.md documentation rules).
```

## 6. Complete the Word document

```text
<shared preamble>

Goal: a complete final Word document. This prompt overrides AGENTS.md
("never edit the Word files") by user decision, within these limits:
- Write a NEW file: docs/draft/PamojaView - Final Documentation.docx. Never
  modify "Chapter 5 Update - Final Documentation.docx" or anything in
  src/imports/. Log the override in docs/DECISIONS.md.
- Build it the same way D-099 and D-100 did, with your docx skill (docx-js,
  then add_toc_placeholders, then the roman/arabic footer PAGE field patch,
  then the postcheck). If you have no docx skill, stop and say so. Don't
  hand-write OOXML as a fallback without asking.
- Formatting follows D-099: Times New Roman 12 pt, 1.5 spacing, Heading 1
  14 pt bold centred, roman front matter and arabic body, and the styles from
  the student's own docx.

Content sources, in priority order: docs/draft/*.md (chapters 1–4 changes,
chapter 5, chapter 6, appendices, references, DISCREPANCIES), the evidence in
docs/draft/evidence/, and the Chapter 5 Update conversion in src/imports/ for
the chapters the drafts don't replace.

Complete these:
1. List of Figures: every figure in the document, with its number and caption,
   including the new screenshots (5.1–5.10) and wireframes (4.6–4.10).
2. List of Tables: every table in the document, with its number and caption.
3. List of Abbreviations: every abbreviation used in the body (JWT, RBAC, CSV,
   SPA, ...). Add missing ones and drop unused ones.
4. Replace the old figure images with the PNGs from prompt 5.
5. Fill each [reference needed] only from references already in the project
   documents or in docs/draft/references.md. If none fits, leave the marker.
   Never invent a citation.
6. Product name: "PamojaView" for the interface; "the industry partner" or
   "the platform" for the organisation.
7. Tense: present tense for what the system is, past tense for what was done,
   future tense only in Future Work.

Don't fabricate. Test counts, versions and metrics must cite the command that
produced them, as in the existing chapter 5. Mark anything without a source
"not measured" or "[student to confirm]".

You can't complete these, so list them for the student:
- Updating the TOC, List of Figures and List of Tables page numbers (open in
  Word, select all, press F9).
- The Turn-It-In report appendix.
- Signatures on the declaration and approval page.

Skill: use i-have-adhd only for the final handover list in your report. Put the
smallest next action first, number the steps, and give a time estimate for
each.

Verification: report the page count, the number of figures and tables found
in the document compared with the entries in each list (they must match), and
a search showing that "Kaziforce" appears only where it names a source
document title (for example Kaziforce_SRS_v2). Quote the postcheck output.
```

---

## After the series

Review the branch diff, then merge `chore/declutter-pamojaview` into `master`
yourself. Redeploying the renamed build to the VM is a separate step and is
not part of this series: follow `docs/DEPLOY.md`.
