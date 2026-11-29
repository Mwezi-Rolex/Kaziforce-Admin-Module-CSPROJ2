# Handover: Kaziforce Admin and Moderation console

Written 23 November 2026 for whoever takes the project next (a person or a new
agent session). It states what exists, what was verified, what is unfinished,
and where the traps are. Evidence labels follow `docs/FINAL_RECONCILIATION.md`:
**O** rerun in this workspace, **D** output from the deployed VM, **R** earlier
reference record, **F** hosted adaptation, **A** author-supplied, **U** unverified.

## 1. What this is

A capstone (ICS 410X, Computer Science Project II): the **Admin and Moderation
console subset** of a digital workforce marketplace platform. It is not the
whole platform SRS. Product name in the interface is Kaziforce. Report prose
says "the industry partner" or "the platform", never the product name.

Stack: Vite 8 + React 19 + TypeScript + Tailwind 4 (`src/`); Express 5 +
TypeScript API (`server/`); PostgreSQL with two roles; Python FastAPI model
service with a scikit-learn Random Forest (`ml/`); Nginx and systemd on Azure
(`deploy/`).

Guarantees the panel probes. Never weaken them:
1. The application role `kaziforce_app` has only SELECT and INSERT on `audit_log`.
2. Every protected route checks its permission before the handler.
3. A Viewer cannot export the audit CSV (403 from the server, control hidden).
4. The model only suggests ("Suggestion only") and fails safe ("Suggestion unavailable").

## 2. Where everything is

| What | Where |
|---|---|
| Main project (**O**) | `C:\Users\smmwe\Documents\OpenCode Projects\CS Project II v2` |
| GitHub remote | `https://github.com/Samuel-M-M/Test-repo-csprojii.git`; `master` was at `166f6f1` and equal to `origin/master` on 23 Nov |
| Reference copy (**R**) | `C:\Users\smmwe\Documents\GLM Projects\Kaziforce` (older; its own remote; do not edit) |
| Hosted design adaptation (**F**) | `C:\Users\smmwe\Documents\Figma\CS Project II v3` (Next.js + Payload; a different implementation; read only) |
| Restyle working copy | `C:\Users\smmwe\Documents\OpenCode Projects\Kaziforce-restyle` (exists; the restyle was later merged into O) |
| Backup folder | `C:\Users\smmwe\Documents\Kaziforce-backup-2026-11-20` |
| Live site | `https://kaziforce-demo.spaincentral.cloudapp.azure.com` |

Read first, in this order: `BRIEF.md`, `AGENTS.md`, `docs/PROGRESS.md`,
`docs/DECISIONS.md` (D-001 to about D-100), `docs/OPEN_QUESTIONS.md`,
`docs/FINAL_RECONCILIATION.md`, `docs/draft/DISCREPANCIES.md`.

Authority order: `BRIEF.md` and the owner's decisions, then `AGENTS.md`, then
the supervisor documents in `src/imports/` (read only), then the templates
digested in `docs/digest/`.

Never edit: `src/imports/`, any `.docx` or `.pdf` original, `src/legacy/`.

## 3. State of the code (23 Nov)

`master` contains, on top of the 20 Nov submission build: the Figma Make
restyle (F palette and self-hosted fonts, four-item rail with a header
settings control, horizontal account record, confirmation on every decision,
image-heavy landing and sign-in, live dashboard analytics from
`/api/v1/analytics/dashboard`); the bug fixes recorded in
`docs/SEMANTIC_MODEL.md` §8; the CSV date and formula-injection fixes
(DISCREPANCIES rows 18 and 19); migration `010_perf_indexes.sql`; the
vocabulary single-sourcing refactor and file-length gate
(`scripts/check-file-length.mjs`); the security audit
(`docs/SECURITY_AUDIT.md`); the performance baseline (`docs/PERFORMANCE.md`);
the test review (`docs/TEST_CLAIMS.md`); and hardened deploy artifacts
(`docs/OPERATIONS.md`, backup timer, fail2ban, journald limits, Nginx edge
rate limits).

The branches `audit/semantic-model`, `fix/*`, `perf/*`, `refactor/deepen-modules`,
`security/audit`, `test/behaviour`, `ops/production-readiness`,
`restyle/image-heavy` and `feat/dashboard-analytics` still exist locally. Their
commits appear in `master`'s history; this was not checked branch by branch.

**Not verified by me after those changes (U):** the frontend type check, the
frontend tests, the build, the API test count and the model tests. The last
figures I reran myself were on 20 Nov (**O**): Jest 86/86 three times, Vitest 7,
pytest 7, both `tsc --noEmit` exit 0, build JS 386.76 kB. The API suite has
grown since, so those numbers are out of date. A verification run on 23 Nov
stalled during `pnpm install` and produced no results.

## 4. The deployed site

| Item | Value |
|---|---|
| Host | Azure for Students VM `kaziforce-vm`, region Spain Central, Ubuntu 24.04.5 LTS, 2 vCPU, 3.8 GiB, 29 GB disk |
| Address | DNS label above; public IP `158.158.162.247` (static, if it was created as such) |
| Inbound | NSG: 22 from the owner's IP only, 80 and 443 from anywhere; `ufw`: OpenSSH and Nginx Full |
| Installed by | `deploy/azure-vm-install.sh` at commit `f7c13fc` |
| HTTPS | Let's Encrypt via `certbot --nginx`, expires 2027-02-19, auto-renewal timer set |
| Verified (**D**) | 21 Nov: install exit 0; four health checks OK; audit grants `update/delete/truncate = f`; smoke test **13 passed, 0 failed, 0 skipped**. Raw transcript: `docs/draft/evidence/vm-deployment-2026-11-21.md` |
| **Version running now** | The build from 21 Nov: the **old design**, without the restyle, migration 010 or any later fix. Redeployment was not completed |

Layout on the VM: code in `/opt/kaziforce`, static files in
`/var/www/kaziforce`, secrets in `/etc/kaziforce/api.env` (root:kaziforce 0640)
and `/root/kaziforce-operator-passwords.txt` (root only). Services:
`kaziforce-api`, `kaziforce-model` (both loopback only), Nginx, PostgreSQL.
Sign-in passwords exist only on the VM. Read them with
`sudo cat /root/kaziforce-operator-passwords.txt`. Never paste them into a
document, a commit or a chat.

Cost control: auto-shutdown was recommended at 23:00 Nairobi time. If the VM is
stopped, start it from the portal before any demo. Use **Stop** (deallocate) so
compute billing stops. The Azure student credit is limited.

## 5. How to redeploy the new design (not yet done)

> **24 November update.** The redeploy and the move to the PamojaView address now
> have their own runbook: `docs/REDEPLOY_PAMOJAVIEW.md`, with
> `deploy/package-bundle.ps1` to build the upload bundles. Nothing in it has been run
> against the VM. The steps below are the older version and still name the old
> address.

Everything runs on Node 22. The machine's default is v20.15.1, so prefix with
`npx -y node@22` or put a Node 22 on PATH.

1. **Laptop, project root.** `npx --yes pnpm@10.34.3 install --frozen-lockfile`,
   then `typecheck`, `test`, `build`, and `cd server; npm test`. Stop if any
   fails. The API tests need a local PostgreSQL on port 5433 (see §6).
2. **Package.** `git archive --format=tar.gz -o kaziforce-src.tgz HEAD` and
   `tar -czf kaziforce-dist.tgz -C dist .`. Build `dist/` on the laptop: the root
   `package.json` pins a Windows-only build binding, and images are in Git LFS, so
   `git archive` carries pointers, not pictures. The local build copies the real
   files.
3. **Upload.** `scp -i %USERPROFILE%\.ssh\kaziforce-vm-key.pem` both files to
   `azureuser@kaziforce-demo.spaincentral.cloudapp.azure.com:~/`.
4. **VM.** Unpack into a fresh `~/kaziforce-bundle` (`dist/` inside it), then
   `sudo DOMAIN=kaziforce-demo.spaincentral.cloudapp.azure.com bash ~/kaziforce-bundle/deploy/azure-vm-install.sh 2>&1 | tee ~/install.log`.
   It keeps the existing passwords and data, applies migration 010, rebuilds the
   API and restarts the services.
5. **Smoke test.** `sudo bash -c 'set -a; . /root/kaziforce-operator-passwords.txt; set +a; BASE_URL=https://kaziforce-demo.spaincentral.cloudapp.azure.com /opt/kaziforce/deploy/smoke-test.sh'`.
   Expect 13 passed, 0 failed, 0 skipped. Hard-refresh the browser (Ctrl+F5).

**Known trap.** The VM's Nginx file now contains certbot's HTTPS blocks, so the
installer leaves it untouched and prints a note. The new security-header include,
the login and CSV edge rate limits and the JSON access log
(`deploy/nginx/kaziforce.conf`, `kaziforce-headers.conf`) will **not** apply
unless merged by hand (see `docs/OPERATIONS.md`). The site works without them.
The installer does copy `kaziforce-headers.conf` to `/etc/nginx/`.

**Second trap.** The new installer enables the backup timer, fail2ban and
unattended upgrades. Check `systemctl status kaziforce-backup.timer` and
`systemctl status fail2ban` afterwards. None of these has run on the real VM
(**U**).

## 6. Local development

- Local database: a disposable PostgreSQL cluster in `server/.pgdata` on
  127.0.0.1:5433 (gitignored), created on 20 Nov. Start it with
  `& "C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe" -D server\.pgdata -o "-p 5433 -c listen_addresses=127.0.0.1" -w start`.
  `server/.env` already points at it and is gitignored. The Windows PostgreSQL 18
  service on port 5432 belongs to the owner and the R copy; do not migrate it.
- Run everything: `API_PORT=3100 MODEL_PORT=8100 PORT=8543 API_ORIGIN=http://localhost:3100 npm run dev:all`
  (frontend 8543, API 3100, model 8100). Plain `npm run dev:all` uses 3000, 8443
  and 8000.
- Demo sign-ins (local only): `viewer@`, `moderator@`, `superadmin.pamoja@gmail.com`.
  The passwords are printed by `npm run seed` and listed in `server/src/seed/seed.ts`.
  They are refused in production.
- Python: `ml/.venv`, `requirements.txt` pinned. Models in `ml/models/` are
  regenerated, not committed (23.5 MB + 3.4 MB).
- `npx --yes pnpm@10.34.3 install` may prompt to rebuild `node_modules`. A
  verification run on 23 Nov may have left `node_modules` partly installed. Rerun
  `install --frozen-lockfile` before trusting any result.
- Clean-up: scratch files from this work are in `%TEMP%\kz_setup` (screenshot
  scripts, raw logs; the seed log there contains the local demo passwords) and
  `C:\Users\smmwe\kz_*.ps1`/`kz_*.txt`. Delete them when finished.

## 7. Outstanding work

**Report (owner's items, `docs/draft/chapters-1-4-changes.md`):**
- Retake the ten screenshots from the restyled app and update Appendix 3, the
  figures in Chapter 5, and DISCREPANCIES row 16 (visual direction, now resolved
  by decision D-072) and row 19.
- Update Chapter 5 and Appendix 2 for the new test counts, migration 010, the
  restyle, the analytics endpoint and the deployment of the new build. Quote
  command output; do not carry old numbers forward.
- Execute `docs/BROWSER_CHECKLIST.md` in Chrome, Firefox and Edge. Only browsers
  actually tested may be named. Headless Chrome used for screenshots is a
  capture, not a test.
- Screen-reader pass: not done.
- About 25 in-text citations still read `[reference needed]`
  (`docs/draft/references.md`, Section B).
- Chapters 1 to 4 stay an action list; do not rewrite them.
- Repository tag: none existed at last check; the remote exists.

**Deployment:** the redeploy in §5; merge the Nginx changes by hand; run
`certbot renew --dry-run`; sign in once in a browser as each role on the live
site.

**Not measured, so say so in the report:** coverage (one baseline exists in
`docs/TEST_CLAIMS.md`; quote it with its command and commit only), load on the
VM, uptime, screen-reader results.

## 8. Decisions and constraints a new owner must respect

- Accounts are reviewed and state-controlled only: no create or delete.
- CSV export: Moderator and Super Admin only (BRIEF override of Chapter 3).
- Passkeys, MFA and SSO are out of scope (Future Works).
- Model metrics come only from `ml/reports/metrics.json` and are always labelled
  a fit to synthetic data. No hand-typed metrics.
- Tense: present for what the system is, past for what was done, future only in
  Future Works.
- No secrets in the repository. `server/.env`, `server/.pgdata` and the VM's
  password files must never be committed or pasted.
- Do not add dependencies without a one-line reason in `docs/DECISIONS.md`.
- Never push or force-push without the owner's say-so.
- D-071 (Azure region and DNS), D-072 (restyle after the freeze) and the later
  D-073 to D-100 explain the changes since submission.

## 9. Known defects and risks

- Two defects from 20 Nov (CSV timestamp quoting, account-record layout at 1440 px)
  were fixed on `fix/open-defects` (commit `d4ff42b`). Confirm in the running
  app, not only in the commit message.
- `docs/SECURITY_AUDIT.md` reports three medium findings and two needs-validation
  items. Read it before the panel.
- Untracked `.zcode/` folder in the working tree is from another tool; do not
  commit it.
- Tool habit for agents on this machine: the PowerShell tool echoes the command
  instead of its output, so write results to a file and read the file. Several
  checks in this project were lost to that.

## 10. First hour for the next owner

1. Read the five files in §2, then `docs/SEMANTIC_MODEL.md` and `docs/OPERATIONS.md`.
2. `git status`, `git log --oneline -15`, confirm the branch is `master`.
3. Reinstall dependencies and run the four checks (§5 step 1). Record the real
   numbers in `docs/PROGRESS.md`.
4. Start the VM if stopped, and confirm the live site still answers over HTTPS.
5. Redeploy (§5), run the smoke test, then retake the screenshots against the live
   or local build and update the report.
