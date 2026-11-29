# Visual direction: landing page and console

Branch `feat/visual-upgrade`. Decision D-112 in `docs/DECISIONS.md`.

## References and what each contributes

| Reference | Taken | Left out |
|---|---|---|
| NextHire (light, pastel) | Overlaid stat cards on the hero; three-step "how it works" as a sequence; portrait cards for people | Floating avatar cluster, diagonal marquee, hexagon crop (decoration with no information) |
| HirePro (dark green, lime) | Dark green section with a photograph beside a numbered list; closing band with a very large wordmark | Invented performance numbers, testimonials, colour-coded stat badges; the mixed photo/solid/lime bento for the area cards (the owner later asked for photographs on all five, D-122/D-123) |
| Verve Talent (editorial) | Full-bleed hero photograph with the headline over a scrim; photo cards with text over the image; FAQ accordion | Corner arrow icons (removed by the declutter prompt), model-agency imagery |

The palette stays as built: forest `#103e32`, ink `#173e32`, lime `#d1f77b`, olive `#44663b`, page `#f7f9f6`.
Type stays: Newsreader for display, DM Sans for text, DM Mono for small data labels.

## Rules applied

- **Mode.** The landing page is Persuade; the console is Operate (impeccable's modes). The console gets photographic page heads and overlays but keeps table and form density unchanged.
- **Real content only.** Every number and sentence on the landing page restates a fact already in the build or in `docs/DECISIONS.md`. No invented metrics, testimonials or logos.
- **Overlays carry information.** A scrim exists to make text legible over a photograph (4.5:1 against the darkest part of the overlay text). Text over photographs sits on a gradient scrim or a glass card, never directly on the image.
- **No arrow glyphs, emoji or icon-only controls** (declutter series, D-104). The accordion marker is a CSS plus/minus drawn with gradients and always sits beside the question text.
- **Motion.** One hero entrance on load. Hover: photo zoom to 1.03, press scale 0.96. All of it is switched off under `prefers-reduced-motion`.
- **Photographs.** Eleven Pexels-licensed files in `public/images/` (credits in `public/images/CREDITS.md`). The two card photographs for Moderation Queue and System Settings were added at the owner's request on 29 November (D-123).

## Skills used and where they did not fit

| Skill | Used for |
|---|---|
| `impeccable` | Mode selection, craft floor, slop detector on the finished UI |
| `frontend-design` | Avoiding the listed generic tells (single italic accent word, eyebrow above every heading, identical rounded cards) |
| `design-taste-frontend` | Plain copy, equal content edges, one hero entrance, hover layer, real photographs |
| `make-interfaces-feel-better` | Concentric radii, image outlines, tabular numbers, `text-wrap`, press scale, specific transition properties |
| `web-design-guidelines` | Final audit of the changed files |
| `theme-factory`, `canvas-design` | Read; no new theme or artwork was needed |

Not applied: the taste skill's starter template and checker pipeline, and its "no text under images" rule.
This is an existing React application, and the references and the user ask for text over photographs, so the build keeps its own structure and adopts the skill's principles only.

## Screens changed

Landing, sign-in, console page heads (users, queue, audit, settings), dashboard hero and shortcut cards.
Table, form, dialog and permission logic are untouched.
