# Word report build pipeline

Sources of the script that builds `docs/draft/PamojaView - Final Documentation*.docx`.
It is a temporary build, not a skill. It was kept at `%TEMP%\ch5work`; this folder
saves it in the repository so it survives a clean-up of the temp folder.

| File | Role |
|---|---|
| `build.mjs` | Builds the `.docx` with docx-js from the content modules. Usage: `node build.mjs <media-dir> <out.docx>` |
| `content-front.mjs`, `content-ch1-2.mjs`, `content-ch3-4.mjs`, `content-ch5.mjs`, `content-tail.mjs` | The report text, as blocks (`h2`, `p`, `fig`, `table`, `pl` for list entries) |
| `patch_footers.py` | Sets roman page numbers on the front matter and arabic on the body (PAGE field switches), strips empty `pgNumType` |
| `apply-visual-edits.mjs`, `apply-list-fix.mjs` | One-off edits made on 24 November 2026 for the visual upgrade (D-112, D-113). Already applied; they stop with an error if run again |
| `render_formulas.py` | Renders the equation blocks in `docs/draft/ml-formulas.tex` (the single source) to `docs/draft/ml-figures/eq-5-*.png` at 300 dpi (D-126). Run with any Python that has matplotlib |
| `insert_ml_section.py` | One-off insert of Equations 5.1–5.8, the Figure 5.11–5.17 placeholders and their List of Figures entries into v4.docx, via the docx skill's Document library (D-127). Already applied; rerunning would duplicate them |
| `sync_references_v4.py` | One-off sync of v4.docx's References section with the rebuilt reference list (D-129): inserts the missing entries verbatim from v3's list at their alphabetical positions and swaps the closing note. Already applied and verified; rerun only if the two lists drift apart again |
| `make_gantt.py`, `package.json` | Gantt chart image and the two dependencies (`docx`, `image-size`) |

## The media folder is not in the repository

`build.mjs` reads figures from `<media-dir>`. Rebuild it like this:

| In the media folder | Comes from |
|---|---|
| `screens/01-landing.png` to `10-not-found.png` | `docs/draft/screenshots/` |
| `screens/01-landing-top.png` | the top 1700 px of `01-landing.png` (the full page is too tall for one Word page) |
| `image9.png` to `image13.png` | the wireframes: `wf-4-6-login` to `wf-4-10-audit` in `docs/draft/wireframes/` |
| `image1.png` to `image8.png`, `image14.png` | diagrams from the Chapter 5 Update (`src/imports/image*.png`, same numbering) |
| `gantt-new.png` | `make_gantt.py` |

## Steps

1. `npm install` in a folder holding `package.json` (Node 22).
2. `node build.mjs <media-dir> out.docx`
3. `python patch_footers.py out.docx`
4. Remove the ZIP's folder entries (the docx skill's rule): rewrite the archive without entries that end in `/`.
5. Open in Word: select all, press F9 so the table of contents and the lists of figures and tables take their page numbers.

## What was not done

- The table of contents is a field that Word fills when it opens the file. No page numbers were computed here, because LibreOffice, which the docx skill uses to render and count pages, is not installed on this machine.
- The docx skill's schema validator (`scripts/office/validate.py`) needs `defusedxml`, which was not installed. Instead, every XML part was parsed for well-formedness and the figure, table and list counts were checked by script. That is weaker than the schema check.
