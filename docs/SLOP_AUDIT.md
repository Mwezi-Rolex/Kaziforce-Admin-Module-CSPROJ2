# Frontend slop audit

Inventory written in the audit pass and **applied in the removal pass**; the Status column records the outcome per row. No audit row was deleted, so the original reasoning stays reviewable.

- Scope: `src/` excluding `src/imports/` and `src/legacy/`, plus `index.html` and the
  `.figma/make/site.json` file that fills its title/description slots.
- Basis: every line number is from `HEAD`/working tree at branch
  `chore/declutter-pamojaview`. Line numbers are single lines or inclusive ranges.
- Lens: `emil-design-eng` (copy is an unseen detail; every element must earn its
  place), with the `break-ui` catalogue (§States, §Collections, §Numbers) used to
  separate empty states and placeholders that carry information from filler.
- Router answer from `ask-emil` is recorded in the session report.
- Nothing here is a requirement. The follow-up pass decides; this file only ranks
  the candidates and names the ones with a layout or test consequence.

## Totals

| Category | Items |
| --- | --- |
| A. Needless taglines and marketing copy | 37 |
| B. Emoji used as icons | 6 |
| C. Arrow and chevron glyphs | 14 |
| D. Unclear or icon-only glyphs | 8 |
| E. Placeholders and build-facing copy | 12 |
| F. Keep-list (looks decorative, carries information) | 31 |
| **Total rows** | **108** |

Status summary: **73 done, 35 kept, 0 deferred**, counted from the Status column with a Node one-liner after the pass. Every "kept" is either category F or a row whose audit action said keep; the login hint is marked done because it was rewritten, and kept in shortened form for the checklist reason in its row.

Test consequences are marked **[TEST]** and name the file. Items that altered a
layout if deleted outright were marked **[LAYOUT]**; the two containers that lost
content (`.kz-rail-foot`, `.kz-console-footer`) were re-flowed in this pass rather
than left with gaps.

---

## A. Needless taglines and marketing copy

Rule applied: if the line restates what the page or product already says, or is a
slogan the operator only reads once, it goes. Product facts stay.

| file:line | current text or glyph | proposed action | Status | reason |
| --- | --- | --- | --- | --- |
| `src/app/layouts/ConsoleLayout.tsx:76-80` | "Trust is built. / *One decision at a time.*" | delete | done | Slogan repeated on the dashboard hero and the console footer; the rail needs the room for the operator card. **[LAYOUT]** rail foot loses ~40 px. |
| `src/app/layouts/ConsoleLayout.tsx:82` | "A fairer digital workforce starts with accountable governance." | delete | done | Second slogan directly under the first; no information. |
| `src/app/layouts/ConsoleLayout.tsx:147-149` | "🛡 *Accountability, by design.*" | delete | done | Third slogan, this one in the footer; the right-hand footer line carries the real fact (UTC). **[LAYOUT]** footer left cell empties — drop the whole `<p>` or move UTC left. |
| `src/app/layouts/ConsoleLayout.tsx:150` | "Operator actions are recorded · All times UTC" | replace with "All times UTC" | done | "Actions are recorded" is already stated in the audit screens and the ledger notice. |
| `src/app/layouts/PublicLayout.tsx:29` | "Kaziforce · admin & moderation module · capstone build" | replace with "Kaziforce · admin and moderation module" | done | "capstone build" is build-facing, not product. |
| `src/features/landing/LandingPage.tsx:41-44` | kicker "The people behind the platform" | delete | done | Generic label above a stock portrait; the image and heading carry it. **[LAYOUT]** story overlay loses its top kicker. |
| `src/features/landing/LandingPage.tsx:46-50` | "Good work starts / with *trust.*" | delete | done | Slogan duplicated verbatim in the dashboard hero. |
| `src/features/landing/LandingPage.tsx:51-54` | "Every thoughtful review. Every fair decision. / A stronger digital workforce for Africa." | delete | done | Three fragment sentences inside the image; no unique fact. |
| `src/features/landing/LandingPage.tsx:62-65` | kicker "At a glance" | delete | done | Filler label over a facts band that needs no introduction. |
| `src/features/landing/LandingPage.tsx:66-68` | "Governance you can *check,* not just trust." | delete | done | Slogan; the three facts below are the actual content. |
| `src/features/landing/LandingPage.tsx:91-93` | "From report to record, *one considered path.*" | delete | done | Slogan on top of three numbered steps that already show the path. |
| `src/features/landing/LandingPage.tsx:135-138` | kicker "Human decisions. Lasting accountability." | delete | done | Two slogans in a kicker; the paragraph below says the same. |
| `src/features/landing/LandingPage.tsx:139-143` | "Trust is the product. / The ledger is *the proof.*" | delete | done | Slogan; "Nothing is decided by the model, and nothing disappears from the record" is the substance and stays. |
| `src/features/landing/LandingPage.tsx:160-162` | "Three levels of authority, *one record.*" | delete | done | Tier names and descriptions follow; the count is in them. |
| `src/features/landing/LandingPage.tsx:200-203` | "Ready to see governance *that holds?*" | delete | done | Question-form slogan above a one-line instruction. |
| `src/features/landing/LandingPage.tsx:210-218` | closing brand block ("Kaziforce" + "Governance console") | delete | done | Repeats the page header 1,000 px above and the footer 200 px below. |
| `src/features/auth/LoginPage.tsx:74-78` | "Welcome back. / *Make a difference.*" | replace with "Operator sign in" | done | The h1 must exist, but "welcome back / make a difference" says nothing the form does not; "Operator sign in" matches the form's accessible name. |
| `src/features/auth/LoginPage.tsx:79-82` | "A safer marketplace starts with the people who care for it. Sign in to your workspace." | delete | done | Slogan plus an instruction the button repeats. |
| `src/features/auth/LoginPage.tsx:149-152` | kicker "The people behind the platform" | delete | done | Same kicker as the landing; repeats within one route pair. |
| `src/features/auth/LoginPage.tsx:154-158` | "A safer marketplace / starts with *you.*" | delete | done | Slogan on the photo panel. |
| `src/features/auth/LoginPage.tsx:159-162` | "Human decisions. Lasting accountability. / A stronger digital workforce for Africa." | delete | done | Fragment slogans; identical to the landing copy. |
| `src/features/dashboard/DashboardPage.tsx:32` | eyebrow "Your daily overview" | delete | done | The h1 already greets the operator; "daily" is not a promise the screen keeps. |
| `src/features/dashboard/DashboardPage.tsx:41` | "A clear view of your workspace. A considered approach to every decision." | delete | done | Two-clause slogan between the heading and the hero image. |
| `src/features/dashboard/DashboardPage.tsx:48-51` | kicker "People first. Always." | delete | done | Slogan inside the hero image. |
| `src/features/dashboard/DashboardPage.tsx:52-56` | "Good work starts / with *trust.*" | delete | done | Slogan, third occurrence on the site. |
| `src/features/dashboard/DashboardPage.tsx:57` | "Creating a safer, fairer marketplace for Africa's digital workforce." | delete | done | Slogan; nothing measurable. |
| `src/features/dashboard/DashboardPage.tsx:62` | "BUILT AROUND REAL PEOPLE" | delete | done | All-caps third slogan in the same band. |
| `src/features/dashboard/DashboardPage.tsx:68` | "Purposeful tools. Clear responsibilities." | delete | done | Slogan beside "Your control centre". |
| `src/features/dashboard/DashboardPage.tsx:76` | "Review account history and manage access with care." | delete | done | Card description; the card title and destination label suffice. |
| `src/features/dashboard/DashboardPage.tsx:84` | "Review flagged content. Keep human judgment at the centre." | delete | done | Same; "Keep human judgment at the centre" is a slogan. |
| `src/features/dashboard/DashboardPage.tsx:92` | "Follow every operator action through a read-only audit trail." | delete | done | Same. |
| `src/features/dashboard/DashboardPage.tsx:214` | "A traceable record of operator decisions." | delete | done | Restates "Recent audit activity" one line above. |
| `src/features/users/UsersPage.tsx:164-166` | "Search · view · status control · role map" | delete | done | Feature list with a mangled term ("role map"); the toolbar shows the controls. |
| `src/features/users/UsersPage.tsx:415-417` | "Role assignment and permanent bans are not available to this operator role." | delete | done | Duplicate: lines 391-395 and 396-400 already say this inside the record band. |
| `src/features/moderation/QueuePage.tsx:234-235` | "…as specified in the activity diagram." | replace with "…with a permanent account ban." | done | "Activity diagram" is build vocabulary; the rule itself is the information. |
| `src/features/settings/SettingsPage.tsx:69-71` | "Configuration changes are audited" | delete | done | Every confirm dialog and the About panel repeat it. |
| `.figma/make/site.json:2` | "Manage user accounts and content moderation efficiently in a digital workforce marketplace, ensuring compliance and governance for African emerging markets." | replace with "Admin and moderation console for a digital workforce marketplace." | done | SEO description written as marketing; "efficiently / ensuring compliance" are unmeasured claims. Fills `index.html` metadata only, no layout. |

**Count: 37** (five are partial replacements that keep a fragment; the rest are deletes).

---

## B. Emoji used as icons

All are `aria-hidden`, so removal is an accessibility no-op. The text beside each
stays. Removing them also removes the platform-dependent emoji rendering (colour
emoji in a monochrome UI).

| file:line | current text or glyph | proposed action | Status | reason |
| --- | --- | --- | --- | --- |
| `src/app/layouts/ConsoleLayout.tsx:85` | 🔒 before "Session access" | delete | done | Lock says nothing the words do not; the card itself is listed for removal in E. |
| `src/app/layouts/ConsoleLayout.tsx:131` | 🛡 before the role name | delete | done | Shield is a security cliché; role word is right there. |
| `src/app/layouts/ConsoleLayout.tsx:138` | ⚙ before "System Settings" | delete | done | gear is legible but clashes with the other emoji; text label present. |
| `src/app/layouts/ConsoleLayout.tsx:148` | 🛡 before "*Accountability, by design.*" | delete | done | Second shield on one screen. |
| `src/features/dashboard/DashboardPage.tsx:38` | 🗓 before the date | delete | done | Calendar emoji adds nothing to an already formatted date. |
| `src/features/dashboard/DashboardPage.tsx:241` | 🔒 before "Read-only record · INSERT-only audit model" | delete | done | Lock is wrong anyway — INSERT-only is not a lock, it is an append rule. |

**Count: 6.**

---

## C. Arrow and chevron glyphs

Every glyph here is `aria-hidden` inside a control that already has a text label,
so no accessible name changes. The one exception is the pager, whose button names
contain the arrow — removing the glyph still leaves "Next", which is what the
tests match (`tests/pager.test.tsx:92`).

| file:line | current text or glyph | proposed action | Status | reason |
| --- | --- | --- | --- | --- |
| `src/components/ui/Pager.tsx:18` | "← Previous" | delete glyph, keep "Previous" | done | Button label is the word. **[TEST]** `tests/pager.test.tsx:92,106,118` match `/Next/` only, so safe either way. |
| `src/components/ui/Pager.tsx:24` | "Next →" | delete glyph, keep "Next" | done | Same. |
| `src/features/auth/LoginPage.tsx:130` | "→" in the submit button | delete | done | The button is the only control in the form. |
| `src/features/auth/LoginPage.tsx:139` | "← Back to overview" | delete | done | Underlined link, direction obvious from "Back". |
| `src/features/landing/LandingPage.tsx:28` | "→" in "Enter your workspace" | delete | done | Primary CTA. |
| `src/features/landing/LandingPage.tsx:207` | "→" in "Operator sign in" | delete | done | Same CTA repeated in the closing band. |
| `src/features/dashboard/DashboardPage.tsx:59` | "→" in "Explore the audit trail" | delete | done | CTA. |
| `src/features/dashboard/DashboardPage.tsx:104-106` | "↗ ………" in the card corner | delete | done | A second arrow on the same card as line 111, and a diagonal one: two directions for one destination. |
| `src/features/dashboard/DashboardPage.tsx:111` | "→" after the destination name | delete | done | The card link already names the screen. |
| `src/features/NotFoundPage.tsx:19` | "→" in "Overview" | delete | done | Single primary button. |
| `src/features/users/UsersPage.tsx:386` | "Permanently ban →" | delete | done | Text label is complete; the arrow implies navigation but the button opens a dialog. |
| `src/app/layouts/ConsoleLayout.tsx:121-123` | "›" breadcrumb separator | replace with "/" | done | `›` at 10 px reads as decoration; a slash is the console convention and survives the mono font. |
| `src/features/audit/AuditPage.tsx:79` | "Export CSV ↓" | delete glyph | done | "Export CSV" is the accessible name the test matches (`tests/audit-export.test.tsx:73`) and the download attribute supplies the meaning. |
| `src/features/moderation/QueuePage.tsx:228` | "Escalation review ·" (middot in a span, nothing after it) | delete | done | Fixed separator with no second part — it looks like content is missing. |

**Count: 14** rows; the last one is the stray middot, not an arrow.

---

## D. Unclear or icon-only glyphs

"Unclear" means a first-time operator cannot guess the meaning before reading the
label; "icon-only" means no text. Each row says which.

| file:line | current text or glyph | proposed action | Status | reason |
| --- | --- | --- | --- | --- |
| `src/app/layouts/ConsoleLayout.tsx:11-15` + `:67-69` | nav glyphs ▦ ◎ ≡ ◫ | delete all four, keep the text labels | done | Not icon-only (each item has a label), but nothing maps ▦→dashboard, ◎→users, ≡→queue, ◫→audit. Four glyphs that need four explanations are noise. **[LAYOUT]** 20 px nav indent returns to 0. |
| `src/app/layouts/ConsoleLayout.tsx:117-119` | ▦ at the head of the breadcrumb | delete | done | Repeats the dashboard nav glyph — and the breadcrumb is wrong on every page that is not the dashboard. |
| `src/app/layouts/ConsoleLayout.tsx:98-108` | "⎋" sign-out button | replace with "Sign out" text (or keep the glyph plus `title`) | done | Icon-only: `⎋` (U+238B) is rare and renders differently per OS. The accessible name exists (`aria-label`), sighted users get nothing. |
| `src/features/users/UsersPage.tsx:279-281` | "×" close-record button | replace with "Close" text (or keep `×`, the one glyph everybody knows) | done | Icon-only; has `aria-label` so a11y is intact. `×` is the least-bad glyph in the app; listed for consistency, not urgency. |
| `src/features/dashboard/DashboardPage.tsx:74, 82, 90` | card glyphs ◎ ≡ ◫ | delete | done | Duplicate of the nav glyphs (see row 1), so they inherit the same unreadability. |
| `src/features/dashboard/DashboardPage.tsx:205` | "◉" before the live-counts footnote | delete | done | Filled-circle outline; carries no meaning next to the words. |
| `src/features/moderation/QueuePage.tsx:248` | "All flag_status values" | replace with "All statuses" | done | `flag_status` is the column name; operators do not know the schema. Not an icon, but the same failure: the control is unreadable without key knowledge. |
| `src/features/dashboard/DashboardPage.tsx:159` | "Operator decisions · 7 days" | keep; no change | kept — action says keep | Borderline: readable. Listed so the follow-up pass does not machine-delete every card label with a middot. |

**Count: 8** (three glyph rows cover eight glyph sites in the nav and cards).

---

## E. Placeholders and build-facing copy

Test applied from the `break-ui` catalogue: does the text do work in the
zero/one/huge states, or does it describe how the build was made?

| file:line | current text or glyph | proposed action | Status | reason |
| --- | --- | --- | --- | --- |
| `src/features/console/PlaceholderScreen.tsx:5-15` | whole file, and no route imports it | delete file | done | Dead component. Its "Under construction — Phase 3, slice {slice}" text ships to nobody, and its props (`area`, `slice`) are named after the build plan. Verified with `grep -rn "PlaceholderScreen" src`: one hit, the definition. |
| `src/app/layouts/ConsoleLayout.tsx:54-57` | status dot + "Marketplace workspace" | delete | done | The dot is a live indicator with no live source behind it, and the setting is the whole product — every screen is the marketplace workspace. |
| `src/app/layouts/ConsoleLayout.tsx:127-129` | "Sample workspace · saved records" | delete | done | "saved records" is true of any database; "sample" is covered by "Demo" (which is itself deleted below, so keep one demo disclosure — see note). |
| `src/app/layouts/ConsoleLayout.tsx:83-89` | "Session access / Demo" card, role, "Access is verified on the server." | delete whole card | done | Role is shown again at lines 87, 96 and 131. "Verified on the server" is architecture, not interface. **[LAYOUT]** rail foot loses ~90 px; the operator block directly below stays. |
| `src/features/auth/LoginPage.tsx:133-137` | "Demo operators are seeded by the server seed script … `npm run seed` and are for local use only." | replace with "Demo operators are seeded by the server; passwords are in the seed output." | done — hint kept: BROWSER_CHECKLIST 25 | Drops the npm command and the local-only caveat from the sign-in screen. |
| `src/features/landing/LandingPage.tsx:190-192` | "Portraits are illustrative (Pexels); the demo operators are seeded separately." | delete | done | Alt text already says "Illustrative portrait…"; the Pexels credit lives in `public/images/CREDITS.md`. |
| `src/features/landing/LandingPage.tsx:204` | "Sign in with a demo operator, or bring the marketplace reports." | replace with "Sign in with a demo operator." | done | "bring the marketplace reports" is hand-waving. |
| `src/features/settings/SettingsPage.tsx:160-166` | "About these keys" panel naming "the source documentation", `sample.*`, `docs/OPEN_QUESTIONS.md` OQ-2 | replace with one sentence: "Keys are prefixed `sample.*` because the source documents name none (OQ-2)." | done | Three sentences of provenance; the path to a markdown file is not useful in a browser. **[LAYOUT]** panel shrinks to one line. |
| `src/features/users/UsersPage.tsx:173` | placeholder "Search by account ID, email, or name" | keep as hint | kept — action says keep | Has an `aria-label`, so the placeholder is not the label (the rule in the brief), but it names the three searchable fields and is the only such hint. |
| `src/features/audit/AuditPage.tsx:100` | placeholder "Filter by actor / operator ID" | delete | done | Duplicates its own `aria-label` word for word. |
| `src/app/layouts/ConsoleLayout.tsx:50-51` | "Kaziforce" + "Governance console" | keep | kept — action says keep | Product name and descriptor at the top of the rail is the one place they earn space. |
| `src/app/layouts/ConsoleLayout.tsx:32` | fallback page title "Workspace" | keep | kept — action says keep | Only shows for unknown `/console/*` paths; better than a blank breadcrumb. |

**Count: 12.**

Note for the follow-up pass: with rows 2, 3, 4 and the `Demo` chip gone, the console
has no demo disclosure at all. The seed note on the login screen (row 5) is the
survivor, and it is the right place for it.

---

## F. Keep-list

Looks decorative or redundant, but carries information a real user needs in a real
state, or states a guarantee the panel probes. Do not delete these in the follow-up
pass.

| file:line | current text or glyph | proposed action | Status | reason |
| --- | --- | --- |
| `src/features/moderation/QueuePage.tsx:34-37` | "Suggestion unavailable" | The ML fail-safe signal. If the model service is down the queue must say so per row; three tests assert it (`tests/moderation-ui.test.tsx:25,29,98`). | | kept — keep-list (F)
| `src/features/moderation/QueuePage.tsx:40-42` | "Suggestion only" | Tells the operator the model does not decide. Two tests assert it (`tests/moderation-ui.test.tsx:17,26`). | | kept — keep-list (F)
| `src/features/moderation/QueuePage.tsx:317` | "No flagged items match." + "Try clearing the severity or status filter." | Empty state that names the filters, which is exactly what produced the empty list. | | kept — keep-list (F)
| `src/features/moderation/QueuePage.tsx:209` | "Rule-based priority queue" | Says how the default order is produced; an operator otherwise assumes sort order is theirs. | | kept — keep-list (F)
| `src/features/moderation/QueuePage.tsx:210` | "Decision authority active" / "Read-only operator view" | Per-role state at the top of the screen, before the operator clicks anything. | | kept — keep-list (F)
| `src/features/moderation/QueuePage.tsx:233-236` | escalation lane note | Explains why the lane exists and the two possible outcomes; nobody arrives already knowing. | | kept — keep-list (F)
| `src/features/users/UsersPage.tsx:207-210` | "No accounts match." + hint | Empty state naming search and state filter. | | kept — keep-list (F)
| `src/features/users/UsersPage.tsx:403-410` | "Select an account to view its authorized controls." + "No create, delete, or arbitrary update controls" | The zero state of the record band, and the scope fact (no CRUD) that the record band cannot show by itself. | | kept — keep-list (F)
| `src/features/users/UsersPage.tsx:391-400` | role-limit notes | Explain why buttons are missing rather than leaving a gap per role. | | kept — keep-list (F)
| `src/features/audit/AuditPage.tsx:137-140` | "No audit events match." + hint | Empty state naming the date range and filters. | | kept — keep-list (F)
| `src/features/audit/AuditPage.tsx:126-128` | "Append-only · server-generated timestamp · no update or delete privileges" | The audit guarantee, visible above the table. | | kept — keep-list (F)
| `src/features/audit/AuditPage.tsx:177-181` | Viewer export restriction note | Explains the missing button and that the block is server-side; the panel probes this. | | kept — keep-list (F)
| `src/features/dashboard/DashboardPage.tsx:178-181` | "No audit events in the last 14 days." + hint | Zero state for the trend; asserted by `tests/dashboard-analytics.test.tsx:130`. | | kept — keep-list (F)
| `src/features/dashboard/DashboardPage.tsx:204-207` | "Live counts · computed from the database · no derived or projected figures" | The no-fabricated-metrics rule in one line, under the numbers. | | kept — keep-list (F)
| `src/features/dashboard/DashboardPage.tsx:240-242` | "Read-only record · INSERT-only audit model" | Distinguishes the ledger from a mutable table under the recent-activity list. | | kept — keep-list (F)
| `src/features/dashboard/DashboardPage.tsx:125` | "Live data" pill | Says the figures are current, not a snapshot; asserted by `tests/dashboard-analytics.test.tsx:77`. | | kept — keep-list (F)
| `src/features/dashboard/DashboardPage.tsx:122-124` | "Dashboard analytics" + "Live counts from the platform database." | Section name and the source of the numbers. | | kept — keep-list (F)
| `src/features/settings/SettingsPage.tsx:87-90` | "No configuration keys are defined." + hint | Empty state that names the cause (unseeded database). | | kept — keep-list (F)
| `src/features/settings/SettingsPage.tsx:68` | kicker "Super Admin only" / "Read-only view" | Role state for the whole screen. | | kept — keep-list (F)
| `src/components/ui/ConfirmDialog.tsx:48` | "Step {n} of 2 · confirmation required" | The dialog needs to say it will take two clicks; without it the second step is a surprise. | | kept — keep-list (F)
| `src/components/ui/ConfirmDialog.tsx:51` | "You are about to finalize: {target}." | Names the exact record at the point of no return. | | kept — keep-list (F)
| `src/components/ui/Pager.tsx:20-22` | "Page {page} of {pages} · {total} total" | Position and size of the list; three tests match `Page 1 of 3`. | | kept — keep-list (F)
| `src/components/ui/primitives.tsx:20` | "●" inside every pill | Status colour lives on the dot; the word alone would lose the scan cue. | | kept — keep-list (F)
| `src/index.css:165` | 6 px lime dot in `.kz-kicker` | Marks the kicker as a label; after the A deletions it is the only thing distinguishing a kicker from body text. | | kept — keep-list (F)
| `src/features/landing/LandingPage.tsx:69-80` | three facts: "3 permission tiers", "Every action recorded", "One immutable record" | The only measurable claims on the page. | | kept — keep-list (F)
| `src/features/landing/LandingPage.tsx:94-124` | "Step 01/02/03" + titles + descriptions | Sequence numbers do work (order matters) and each step describes a real part of the flow. | | kept — keep-list (F)
| `src/features/landing/LandingPage.tsx:163-189` | tier names + one-line permissions | States the RBAC model; the panel will ask what each tier can do. | | kept — keep-list (F)
| `src/features/landing/LandingPage.tsx:12-16` | kicker "Admin & moderation module" | Names the product on first paint; the h1 replacement needs it. | | kept — keep-list (F)
| `src/features/auth/LoginPage.tsx:70-73` | kicker "Operator access" | Labels the region above the form. | | kept — keep-list (F)
| `src/features/auth/LoginPage.tsx:92, 110` | "Email" / "Password" labels | Real labels (not placeholders), required by the a11y rule. | | kept — keep-list (F)
| `src/features/NotFoundPage.tsx:14-16` | "The address may be mistyped, or the page may have moved." | Two causes for a 404; the alternative is a bare error code. | | kept — keep-list (F)

**Count: 31.**

---

## Not changed, but seen

- `index.html:2-10` has no static `<title>`/`lang`; both are comment slots filled by
  `.figma/make/site.json` at build time. Verified in 022-loop build output
  (`dist/index.html` carries the real title and `lang="en"`). No action needed, but
  the follow-up pass should not "fix" empty slots by hand-hardcoding a second copy.
- `src/index.css` `.kz-rail-trust`, `.kz-rail-copy`, `.kz-rail-session*` become
  unused once the A/E rows in `ConsoleLayout.tsx` are removed. The follow-up pass
  should delete those rules in the same commit so the stylesheet does not keep
  dead selectors.
- No emoji, arrows or glyphs exist in `src/lib/`, `src/app/SessionContext.tsx` or
  `src/app/guards.tsx`; their copy is functional or an error message.

---

## Code-level (deferred)

Installed and run in the same session as this section (D-105): vendored plugin at
`tools/oxlint/anti-slop`, `oxlint@1.95.0` + `@oxlint/plugins@1.95.0`, config
`.oxlintrc.json`, script `pnpm lint:slop` (`oxlint src server/src`).

Scope of fixes: only the eleven files prompt 2 changed. Those eleven now report
**0 warnings, 0 errors** (`oxlint` on the file list, 1.95.0). Everything below is
the remainder — **289 findings across 31 files**, ranked by what the rule protects.
`src/legacy/` is linted because the command names `src`, but it is outside prompt
2's scope and its 23 findings sit in the last group.

### P1 — contract erosion in the API layer (15 findings)

These are the rules' main value: they mark where a value's shape stops being
evidenced and starts being guessed.

| file:line | rule | what it is | suggested action |
| --- | --- | --- | --- |
| `server/src/services/roleService.ts:14` | `no-unknown-returns` | function returns `unknown` to its caller | name the row type it returns |
| `server/src/middleware/errors.ts:24` | `no-unknown-parameters` | `err` parameter is unparsed | `unknown` + narrowing helper, or `Error` |
| `server/src/lib/csv.ts:8` | `no-unknown-parameters` | `value` parameter is unparsed | union of the CSV column types |
| `server/src/lib/csv.ts:16` | `no-runtime-typeof` | `typeof` narrows a union | parse to the column type before formatting |
| `server/src/services/modelClient.ts:66` | `no-runtime-typeof` | response shape checked by `typeof` | validate the suggestion payload once |
| `server/src/routes/audit.ts:137` (×2) | `no-unsafe-dictionary-type` | query-builder dictionary of `unknown` | typed parameter map |
| `server/src/lib/api.ts:7, 22` | `no-unsafe-dictionary-type` | request options dictionary | interface with known keys |
| `server/src/lib/types.ts:59` | `no-unsafe-dictionary-type` | `Record<string, unknown>` in a domain type | narrow to the settings value union |
| `server/src/lib/useApi.ts:6` | `no-unsafe-dictionary-type` | generic dictionary | typed meta rather than an open record |
| `server/src/services/auditLogger.ts:29` | `no-unsafe-dictionary-type` | metadata dictionary | `AuditMetadata` alias |

### P2 — typing evidence (10 findings)

| file:line | rule | suggested action |
| --- | --- | --- |
| `server/src/seed/seed.ts:26, 50, 56, 84` | `no-known-value-widening` | `satisfies` on the literals; keep the named matrix type for iteration |
| `server/src/routes/moderation.ts:86, 91` | `no-known-value-widening` | `satisfies Record<Decision, FlagStatus>` / `…, string>` |
| `server/src/routes/audit.ts:8` | `no-unused-vars` | delete the unused `AUDIT_OUTCOMES` import |
| `src/legacy/ExportApp.tsx:113` (×2) | `no-unused-vars` | drop `onNotice`, `onBan` from the signature |

### P3 — assertion justifications (15 findings)

Every `as` in the untouched files. Each needs a one-line `SAFETY:` comment directly
above it, as done for the prompt-2 files. Distribution:
`server/src/middleware/auth.ts` 1, `server/src/middleware/errors.ts` 1,
`server/src/routes/audit.ts` 1, `server/src/routes/moderation.ts` 1,
`server/src/seed/seed.ts` 1, `server/src/services/auditLogger.ts` 1,
`server/src/services/modelClient.ts` 3, `server/src/services/roleService.ts` 1,
`server/src/lib/api.ts` 2, `src/legacy/ExportApp.tsx` 3.

### P4 — readable spacing (251 findings)

Mechanical and autofixable, but touching 31 files, so it was left out of this pass
to keep the diff reviewable. Per file (top): `server/src/routes/moderation.ts` 39,
`server/src/routes/users.ts` 32, `server/src/seed/seed.ts` 24,
`server/src/routes/audit.ts` 21, `src/legacy/ExportApp.tsx` 17,
`server/src/routes/settings.ts` 11, `server/src/services/authService.ts` 11,
`server/src/lib/vocabulary.ts` 9. Autofix with
`pnpm exec oxlint --fix src server/src` (verify the second run reports 0).

### P5 — legacy only (deferred, outside prompt 2)

`src/legacy/ExportApp.tsx`: one `no-array-filter-map` at line 106, plus the
unused parameters and three assertion comments counted above. The file is not
mounted by `App.tsx`; it is reference material.
