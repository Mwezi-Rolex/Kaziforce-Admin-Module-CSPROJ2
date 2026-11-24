# anti-slop plugin provenance

- Installed: 2026-11-24, by `node .zcode/skills/install-anti-slop/scripts/install.mjs`
  from the skill's bundled `assets/anti-slop` snapshot in this repository.
- Upstream repository / commit: **unknown**. The bundled skill ships no commit pin
  for the plugin root and the rule files carry no version marker, so the snapshot
  is identified only by the skill bundle it came from. The one place a commit is
  recorded is the vendored ESLint Stylistic rule:
  `vendor/eslint-stylistic/UPSTREAM.md` (commit `435c3ea0…`), retained verbatim.
- Runtime API: `@oxlint/plugins` and `oxlint`, both pinned to `1.95.0` in the root
  `package.json` (exact, so the pair upgrades together).
- Entry points: `index.ts` (generic rules); `effect/index.ts` is present but not
  registered, because this project does not depend on Effect.
- Local deviations from the bundle: none in rule source. Repository-specific
  choices live in `.oxlintrc.json` (ignores, plugin registration, rule set) and in
  the application code (the `SAFETY:` comments the rules require).
- Updating: follow `.zcode/skills/install-anti-slop/references/update.md`; never
  replace this directory wholesale.

The vendored `vendor/eslint-stylistic/LICENSE` must travel with the copy.
