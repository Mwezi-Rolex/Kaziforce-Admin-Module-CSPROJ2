"""Build the PamojaView defense deck inside the green/black minimalist template.

Clone & fill (D-131): keep template pages 0 (cover), 6 (problem), 7 (objectives),
13 (numbered rows -> architecture), 12 (results -> demonstration) and 15 (thank
you); delete the other ten; reorder to [0, 6, 7, 13, 12, 15]; replace the
placeholder text with the defense content within each box's budget; carry the
speaker notes over from the existing defense deck verbatim.

Run:  zcode-python docs/draft/presentation-build/build_green_defense.py
"""
from pptx import Presentation
from pptx.util import Emu
from pptx.oxml.ns import qn

TEMPLATE = "presentation-build/template-green.pptx"
OUT = "PamojaView - Final Defense (Green Minimalist).pptx"
OLD = "PamojaView - Final Defense.pptx"

KEEP = {0, 6, 7, 12, 13, 15}

prs = Presentation(TEMPLATE)
old = list(Presentation(OLD).slides)

# --- delete unused template slides, highest index first ----------------------
def delete_slide(prs, idx):
    sld = list(prs.slides._sldIdLst)[idx]
    prs.part.drop_rel(sld.get(qn("r:id")))
    prs.slides._sldIdLst.remove(sld)

for i in sorted(set(range(16)) - KEEP, reverse=True):
    delete_slide(prs, i)

# --- reorder: survivors are [0, 6, 7, 12, 13, 15] -> [0, 6, 7, 13, 12, 15] ---
# i.e. swap positions 3 and 4 (architecture before demonstration).
lst = prs.slides._sldIdLst
elems = list(lst)
lst.remove(elems[4])
lst.insert(3, elems[4])

slides = list(prs.slides)
assert len(slides) == 6

# --- helpers -----------------------------------------------------------------
def iter_tf(shapes):
    for s in shapes:
        if s.shape_type == 6:
            yield from iter_tf(s.shapes)
        elif s.has_text_frame:
            yield s, s.text_frame

def norm(s):
    return s.replace("\x0b", "").replace("\r", "").strip()

def replace_in_paragraph(p, new_text):
    runs = p.runs
    if not runs:
        p.add_run().text = new_text
        return
    runs[0].text = new_text
    for r in runs[1:]:
        r._r.getparent().remove(r._r)

def apply(slide, mapping):
    m = {norm(k): v for k, v in mapping.items()}
    hit = set()
    for sh, tf in iter_tf(slide.shapes):
        full = "\n".join(p.text for p in tf.paragraphs)
        if norm(full) in m:
            parts = m[norm(full)].split("\n")
            for i, p in enumerate(tf.paragraphs):
                replace_in_paragraph(p, parts[i] if i < len(parts) else "")
            hit.add(norm(full))
            continue
        for p in tf.paragraphs:
            if norm(p.text) in m:
                replace_in_paragraph(p, m[norm(p.text)])
                hit.add(norm(p.text))
    missed = set(m) - hit
    if missed:
        raise SystemExit(f"unmatched placeholders: {missed}")

def set_notes(slide, text):
    slide.notes_slide.notes_text_frame.text = text

# --- slide 1: cover (template 0) ----------------------------------------------
apply(slides[0], {
    "Thesis Defense": "PamojaView",
    # 28pt in an 11.39in box: fits ~55 chars on one line (orig 36)
    "Presented to the Faculty of Business": "Admin and Moderation Module · Capstone Defense",
    "Written by Samira hadid": "Samuel Mugabi Mwesigwa · 167999",
    "Student ID: 1234567890": "Supervisor: Dr Dickson Owour",
    "Borcelle University": "Strathmore University",  # box widened below
})
for sh, tf in iter_tf(slides[0].shapes):
    if norm(tf.text) == "Strathmore University":
        sh.width = Emu(int(3.6 * 914400))  # 2.72in box held 19 chars; 21 needs 3.4in
set_notes(slides[0], old[0].notes_slide.notes_text_frame.text)

# --- slide 2: problem and justification (template 6) ---------------------------
apply(slides[1], {
    # 64pt heading in a 5.89in box: 25 chars need ~11in — widened below
    "Problem Statement": "Problem and Justification",
    "The Big Picture": "The problem",
    "Critical Issue": "Why it matters",
})
# slide 6 has three identical 158-char lorem bodies: one intro body under the
# heading (top) and the two card bodies (bottom, left = problem list,
# right = why it matters). Scope them by row then column.
bodies = [sh for sh in slides[1].shapes if sh.has_text_frame and norm(sh.text_frame.text).startswith("Lorem ipsum")]
assert len(bodies) == 3, f"expected 3 lorem bodies, got {len(bodies)}"
bodies.sort(key=lambda s: (Emu(s.top).inches, Emu(s.left).inches))
body_texts = [
    "Who is affected: platform operators and the workers whose income depends on their account standing.",
    "No operator-facing control of accounts. No structured process for flagged content. "
    "No non-repudiable record of decisions. A wrong decision can cut a worker's income.",
    "Platforms in high-informality markets act as their own regulators; no tool combined a queue, "
    "role-based access control and an immutable ledger in one console.",
]
for sh, t in zip(bodies, body_texts):
    replace_in_paragraph(sh.text_frame.paragraphs[0], t)
for sh, tf in iter_tf(slides[1].shapes):
    if norm(tf.text) == "Problem and Justification":
        sh.width = Emu(int(12.0 * 914400))
set_notes(slides[1], old[1].notes_slide.notes_text_frame.text)

# --- slide 3: objectives and design (template 7) -------------------------------
apply(slides[2], {
    "Research Objectives": "Objectives and Design",
    "The First Step": "Main objective",
    "We Try to Investigate": "The research question",
    "Great Teamwork": "The method",
    "We Analyze The Insight": "What was built",
})
# four identical 124-char lorem bodies; scope by column then row
# (left-top = objective, right-top = question, left-bottom = method, right-bottom = built).
cards = [sh for sh in slides[2].shapes if sh.has_text_frame and norm(sh.text_frame.text).startswith("Lorem ipsum")]
assert len(cards) == 4, f"expected 4 lorem bodies, got {len(cards)}"
cards.sort(key=lambda s: (Emu(s.left).inches, Emu(s.top).inches))
texts = [
    "Design and implement a role-based administration and content moderation architecture for the platform.",
    "How can one console enforce access control, keep a human in the loop and preserve an immutable record?",
    "Design-and-build methodology: requirements walk, vertical slices per module, automated tests per slice.",
    "A deployed console: moderation queue, user control, audit explorer, settings and an advisory model service.",
]
for sh, t in zip(cards, texts):
    replace_in_paragraph(sh.text_frame.paragraphs[0], t)
set_notes(slides[2], old[2].notes_slide.notes_text_frame.text)

# --- slide 4: architecture (template 13) ----------------------------------------
apply(slides[3], {
    # 64pt heading in an 11.08in box: 19 chars ≈ 10.3in — fits
    "Recommendations": "System Architecture",
    "The Best Outcome": "The request path",
    "Our Best Solution": "The design decision",
})
rows = [sh for sh in slides[3].shapes if sh.has_text_frame and norm(sh.text_frame.text).startswith("Lorem ipsum")]
assert len(rows) == 2, f"expected 2 lorem bodies, got {len(rows)}"
rows.sort(key=lambda s: Emu(s.top).inches)
replace_in_paragraph(rows[0].text_frame.paragraphs[0],
    "Browser SPA → Nginx (TLS, security headers, edge rate limits) → Express API (JWT verify, "
    "permission check) → PostgreSQL (users, flags, content, audit_log). The FastAPI model service "
    "is advisory and loopback-only.")
replace_in_paragraph(rows[1].text_frame.paragraphs[0],
    "Two database roles: the runtime role can only SELECT and INSERT on audit_log, so no application "
    "defect can rewrite a recorded decision. The model never changes state — the moderator does.")
set_notes(slides[3], old[3].notes_slide.notes_text_frame.text)

# --- slide 5: demonstration (template 12) ---------------------------------------
apply(slides[4], {
    "Research Results": "Demonstration",
})
for sh, tf in iter_tf(slides[4].shapes):
    if norm(tf.text).startswith("Sed et erat"):
        replace_in_paragraph(tf.paragraphs[0],
            "I sign in as a Moderator, escalate a flag through the two-step confirmation, then read the "
            "audit event it writes. Evidence (27 Nov 2026): smoke 13/0 on the HTTPS origin; server "
            "133/133; frontend 16/16; model 7/7.")
set_notes(slides[4], old[4].notes_slide.notes_text_frame.text)

# --- slide 6: thank you (template 15) --------------------------------------------
apply(slides[5], {
    "Do you have any question? Feel free to ask.": "Questions are welcome.",
    "Written by Samira hadid": "Samuel Mugabi Mwesigwa · 167999",
    "Student ID: 1234567890": "BICS 4D · December 2026",
    "Borcelle University": "Strathmore University",
})
set_notes(slides[5],
    "Thank the panel and open the floor. The full report, the repository and the appendices back "
    "every figure shown; the 12-minute demonstration follows this slide.")

prs.save(OUT)
print(f"saved {OUT} with {len(prs.slides._sldIdLst)} slides")
