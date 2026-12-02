# GitHub handover — Kaziforce (23 November 2026)

Companion to `docs/HANDOVER.md` (the general owner handover). This document
covers the GitHub side only: which remote holds what, what has changed since
the last push, the pre-push checks with their real output, and the exact
commands to run. The push itself is the owner's action (project rule: agents
never push).

## 1. The two GitHub remotes — and why they differ

O (this project) has two remotes. They hold **two unrelated git lineages** of
the Kaziforce project. Do not merge them together.

| Remote | Repo | Contents | Current tip |
|---|---|---|---|
| `origin` | `https://github.com/Samuel-M-M/Test-repo-csprojii.git` | The delivered project's own lineage (this `master`). Pushed incrementally during the build. | `166f6f1` (was equal to local `master` on 23 Nov; `master` is now 2 commits ahead — see §4) |
| `mwezi` | `https://github.com/Mwezi-Rolex/Kaziforce-Admin-Module-CSPROJ2.git` | The **earlier, original build** (the `GLM Projects\Kaziforce` clone lineage: baseline 29 Oct → git-prep commits, tip 20 Nov). Its history has **no common ancestor** with this `master`. | `a5df558` |

Verified (23 Nov):

```
git merge-base master mwezi/main   -> (none — unrelated histories)
git rev-list --count origin/master..master  -> 2
git rev-list --count mwezi/main..master     -> 70
```

**Consequence:** this `master` fast-forwards to `origin` (the Test repo) but
cannot fast-forward to `mwezi`'s `main`. Pushing there means a new branch, not
a fast-forward, and merging the two lineages would need
`--allow-unrelated-histories` — do not do that silently (see §5, option B).

## 2. What is on `master` but not yet pushed (the 70 commits)

Since the Test repo's last push (`166f6f1`), `master` carries the whole
post-submission arc:

- **Restyle (D-072):** `restyle/image-heavy` — F palette and self-hosted
  fonts, four-item rail with header settings control, dashboard bands,
  horizontal account record, confirm-every-decision, image-heavy landing and
  sign-in (Pexels photography credited); plus live dashboard analytics from
  `/api/v1/analytics/dashboard` (`02998df`).
- **SEMANTIC_MODEL remediation (D-073…D-081):** pager on users/queue/audit,
  export cap with `X-Total-Matching-Rows`, `/export.csv` path fix, session
  token scope, same-value settings 409, CSV formula-injection guard, CSV Date
  cells ISO.
- **Security audit** (`docs/SECURITY_AUDIT.md`: 3 medium, 2 needs-validation),
  **performance baseline** (`docs/PERFORMANCE.md`, migration 010, route-level
  code splitting), **test review** (`docs/TEST_CLAIMS.md`: 149 behavioural
  claims), **ops hardening** (`docs/OPERATIONS.md`, backup timer, fail2ban,
  journald limits, Nginx edge limits, installer hardening).
- **Vocabulary single-sourcing refactor** (D-086…D-090) and file-length gate
  (`scripts/check-file-length.mjs`).
- **Final documentation** (D-099…D-101): final-documentation Word doc, prose
  revision, LF-archive verification for `git archive` deployment.

Full list: `git log --oneline 166f6f1..master` (70 lines).

The two commits since `origin` was last synced (23 Nov):

```
0216a56 docs(deploy): record LF-archive verification for D-101
4853c49 fix(deploy): force LF endings for shell/config files in git archive [D-101]
```

## 3. Pre-push checks (run 23 Nov, quoted)

Commands run in O on Node 22 (`npx -y node@22` on PATH), pnpm 10.34.3.

- `git status` → clean except untracked `docs/HANDOVER.md`,
  `docs/GITHUB_HANDOVER.md` and `.zcode/` (do not commit `.zcode/`).
- Tracked banned paths (`git ls-files`): `docs/digest/*`, `docs/TRACEABILITY.md`,
  `src/imports/*` are tracked — **pre-existing in this lineage's history**
  (the delivered repo), not added by the 70 commits; `server/.env`,
  `server/.pgdata`, `ml/.venv`, `ml/models` are **not** tracked; no new file
  over 5 MB in the 70-commit diff.
- Secret scan over `git diff origin/master..master`: no password, token,
  connection string or key material (only the standard demo-credential wording
  in seed/docs, as before).

Test results (run 23 Nov on Node 22, pnpm 10.34.3, against the local 5433
cluster; quoted):

```
npx --yes pnpm@10.34.3 typecheck
  -> exit 0

npx --yes pnpm@10.34.3 test
  -> Test Files  5 passed (5)
     Tests       15 passed (15)

npx --yes pnpm@10.34.3 build
  -> success. Route-level chunks; totals:
     index-*.js   364.07 kB (gzip 112.37 kB)  + per-page chunks 0.1–11.4 kB
     index-*.css   55.24 kB (gzip  11.60 kB)

cd server; npm test
  -> Test Suites  19 passed (19)
     Tests        133 passed (133)

cd ml; .venv/Scripts/python -m pytest tests/
  -> 7 passed in 6.55s
```

Note: `docs/HANDOVER.md` §3 listed these as unverified (U) because the 23 Nov
verification run stalled at `pnpm install`; the run above completed them. The
server suite needs a local PostgreSQL on 127.0.0.1:5433 (per §6 of that
document). The suite has grown since 20 Nov (86 -> 133 tests), so the old 86
figure must not be quoted anywhere.

## 4. Push procedure (owner runs these)

### 4.1 Update the Test repo (fast-forward, 2 commits)

```powershell
cd "C:\Users\smmwe\Documents\OpenCode Projects\CS Project II v2"
git push origin master
```

`origin/master` (`166f6f1`) is an ancestor of `master` (`0216a56`), so this is
a fast-forward. LFS objects travel with the push (git-lfs 3.6.1 is installed;
40 files are LFS-tracked: 11 in `docs/`, 13 in `public/`, 16 in `src/`).

If the push reports LFS failures, run `git lfs push origin master` and retry.

### 4.2 The capstone repo (`mwezi`) — a decision, not a default

`Mwezi-Rolex/Kaziforce-Admin-Module-CSPROJ2` currently hosts the **older
original build** (unrelated history, tip `a5df558` from 20 Nov). Options:

- **A (recommended):** leave it untouched for now; the Test repo is the
  canonical home of the delivered project. Record the choice in
  `docs/DECISIONS.md` and say in the report which repository the work lives
  in.
- **B:** hand the delivered build to the capstone repo as a **branch for
  review**, without touching its `main`:

  ```powershell
  git push mwezi master:delivered-2026-11-23
  git lfs push mwezi delivered-2026-11-23   # if not sent with the push
  ```

  Then decide on the remote (or in a PR) what to do about its `main`.
  Do **not** force-push `main` (project rule, and it would erase the old
  lineage) and do **not** merge with `--allow-unrelated-histories` without an
  explicit decision, because the result would interleave two builds of the
  same screens under the same paths.

### 4.3 Sync O back down

After 4.1 (or a later push), O is current. If you choose option B and later
change `mwezi`'s `main`, treat any divergence from then on as a normal
fast-forward/merge decision — not as unrelated histories.

## 5. Verify on GitHub after the push

1. The branch tip shows `0216a56` (or the new branch tip for option B).
2. `docs/draft/screenshots/*.png` and `public/` images render (LFS objects
   uploaded; raw view shows images, not pointer text).
3. `server/.env` and `server/.pgdata` are **absent** from the tree.
4. Open the repo settings → confirm no unexpected secrets scan findings.
5. Optional: tag the delivered state, e.g.
   `git tag v2.0-restyle-2026-11-23 master && git push origin v2.0-restyle-2026-11-23`
   — no tag existed at last check (`docs/HANDOVER.md` §7).

## 6. What must not go up

- `server/.env`, `server/.pgdata*`, `ml/.venv`, `ml/models/`, `.zcode/`,
  `node_modules/`, `dist/` — all gitignored; verify with `git status`.
- The local demo operator passwords (printed by `npm run seed`); they appear
  in `server/src/seed/seed.ts` by design (local development only) but must
  never be pasted into a commit message, issue, PR or chat.
- Scratch files listed in `docs/HANDOVER.md` §6 (`%TEMP%\kz_setup`,
  `C:\Users\smmwe\kz_*.ps1`/`.txt`).

## 7. The restyle working copy (W) — disposition

`C:\Users\smmwe\Documents\OpenCode Projects\Kaziforce-restyle` contains
branch `restyle/figma-make` (10 commits from base `2676015`) and
`kaziforce-restyle.bundle` — an **alternative** restyle built before
`restyle/image-heavy` was merged into `master`. Its content is superseded by
`master`'s restyle plus the later fixes. Options:

- Leave the bundle in W for the record (it is self-contained).
- Push it to the Test repo as a comparison branch:
  `git push origin restyle/figma-make` (same lineage as `master`, fits
  cleanly). It will **conflict** if merged — do not merge it.
- Delete W after the bundle is archived elsewhere.

## 8. First hour (GitHub only)

1. Run §4.1; quote the push output into `docs/PROGRESS.md`.
2. Run the §5 verifications.
3. Decide option A or B for `mwezi`; record it in `docs/DECISIONS.md`.
4. Re-read `docs/HANDOVER.md` §5 before the redeploy — the pushed code is the
   redeploy source.

## 9. Canonical repository correction — 1 December 2026

Sections 1–8 preserve the earlier handover state. The owner subsequently
selected `https://github.com/Mwezi-Rolex/Kaziforce-Admin-Module-CSPROJ2` as the
canonical repository and requested publication to its `main` branch. No push,
PR, tag, repository-setting change or GitHub Actions run was performed by the
agent.

Evidence in this working copy shows `mwezi/main` at `310f0ff` and local `main`
at `0b3e0a2`; `mwezi/main` is an ancestor of local `main`. Local `main` now
contains the feature tip `bec374c` plus the scoped release-preparation commit;
`feat/visual-upgrade` remains at `bec374c`. The working tree also contains
unrelated report and deliverable changes, so only explicitly scoped files may
be staged. The owner still must push the prepared state, verify the workflow,
and create a tag if desired.
