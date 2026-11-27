"""Builds the final defense deck from the CS Project II slide guide (Tab 5).

Usage: python build_presentation.py <out.pptx>
No project dependency: python-pptx is installed with `pip --user` (D-120).
"""
import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

FOREST = RGBColor(0x10, 0x3E, 0x32)
INK = RGBColor(0x17, 0x3E, 0x32)
LIME = RGBColor(0xD1, 0xF7, 0x7B)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
PALE = RGBColor(0xF2, 0xF6, 0xEC)
GREY = RGBColor(0x4A, 0x5C, 0x53)


def box(slide, x, y, w, h, text, size=20, color=INK, bold=False, fill=None,
        align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP):
    shape = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    if fill is not None:
        shape.fill.solid()
        shape.fill.fore_color.rgb = fill
        shape.line.fill.background()
    tf = shape.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = Inches(0.12)
    tf.margin_right = Inches(0.12)
    tf.margin_top = Inches(0.06)
    tf.margin_bottom = Inches(0.06)
    lines = text.split('\n')
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.text = line
        p.alignment = align
        p.space_after = Pt(6)
        for run in p.runs:
            run.font.size = Pt(size)
            run.font.bold = bold
            run.font.color.rgb = color
            run.font.name = 'Calibri'
    return shape


def bg(slide, color):
    slide.background.fill.solid()
    slide.background.fill.fore_color.rgb = color


def title(slide, text):
    box(slide, 0.6, 0.35, 12.1, 0.8, text, size=30, color=WHITE, bold=True)


def notes(slide, text):
    slide.notes_slide.notes_text_frame.text = text


def component(slide, x, y, w, h, label, detail):
    shp = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    shp.fill.solid()
    shp.fill.fore_color.rgb = WHITE
    shp.line.color.rgb = LIME
    shp.line.width = Pt(2)
    tf = shp.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.12)
    tf.margin_right = Inches(0.12)
    tf.margin_top = Inches(0.08)
    p = tf.paragraphs[0]
    p.text = label
    p.runs[0].font.size = Pt(18)
    p.runs[0].font.bold = True
    p.runs[0].font.color.rgb = INK
    p2 = tf.add_paragraph()
    p2.text = detail
    p2.runs[0].font.size = Pt(12)
    p2.runs[0].font.color.rgb = GREY
    return shp


def arrow(slide, x1, y1, x2, y2):
    line = slide.shapes.add_connector(1, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    line.line.color.rgb = LIME
    line.line.width = Pt(2.5)
    return line


def build(out):
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    # Slide 1 - cover
    s = prs.slides.add_slide(blank)
    bg(s, FOREST)
    box(s, 0.8, 1.0, 11.7, 1.6,
        'A Web-based Admin and Moderation Module\nfor a Digital Workforce Marketplace Platform',
        size=34, color=WHITE, bold=True)
    box(s, 0.8, 2.9, 11.7, 0.6, 'PamojaView - Final Project Defense (Capstone)', size=24, color=LIME, bold=True)
    box(s, 0.8, 4.0, 11.7, 2.0,
        'Samuel Mugabi Mwesigwa  |  Admission 167999  |  Class ICS 4.1D\n'
        'Supervisor: Dr Dickson Owour\n'
        'Strathmore University  |  November 2026',
        size=20, color=WHITE)
    notes(s, 'Good morning. I am Samuel Mugabi Mwesigwa. This is the final defense of the PamojaView admin and moderation module, a capstone project supervised by Dr Dickson Owour. The presentation takes about three minutes; the rest of the time I will demonstrate the running system and the evidence behind it.')

    # Slide 2 - problem and justification
    s = prs.slides.add_slide(blank)
    bg(s, PALE)
    title(s, 'Problem and Justification')
    box(s, 0.8, 1.3, 11.7, 0.7, 'Who is affected: platform operators and the workers whose income depends on their account standing.', size=21, color=INK)
    box(s, 0.8, 2.2, 5.6, 3.6,
        'The problem\n'
        '- No operator-facing control of participant accounts\n'
        '- No structured process for flagged content\n'
        '- No non-repudiable record of administrative decisions\n'
        '- A wrong decision can cut a worker\'s income',
        size=19, color=INK, fill=WHITE)
    box(s, 6.7, 2.2, 5.8, 3.6,
        'Why it matters\n'
        'Platforms in high-informality markets act as their own regulators; external regulation alone does not close the gap.\n'
        'The review found no tool that combined a moderation queue, role-based access control and an immutable audit ledger in one operator console.',
        size=19, color=INK, fill=WHITE)
    notes(s, 'The setting is a digital workforce marketplace. Operators had no single place to manage accounts, work through flagged content and record what they decided. That matters because moderation here is worker management: a false positive can remove someone\'s income. The literature review found fragmentation: community tools lacked immutable records, access-control systems sat apart from moderation, and ML flagging assumed labelled history a new platform does not have. This project closes that specific gap.')

    # Slide 3 - objectives and research question
    s = prs.slides.add_slide(blank)
    bg(s, PALE)
    title(s, 'Objective and Research Question')
    box(s, 0.8, 1.4, 11.7, 1.1,
        'Main objective: design and implement a role-based administration and content moderation architecture for a digital workforce marketplace.',
        size=22, color=INK, fill=WHITE)
    box(s, 0.8, 2.8, 11.7, 1.4,
        'Research question: how can one operator console enforce role-based access, human-in-the-loop moderation and an immutable decision record?',
        size=22, color=INK, fill=WHITE)
    box(s, 0.8, 4.6, 11.7, 1.2,
        'The demo answers it with one workflow: sign in, decide a flag, then read the record that the decision wrote.',
        size=20, color=FOREST, bold=True)
    notes(s, 'The approved main objective was to design and implement a role-based administration and content moderation architecture. The research question asks how one console can enforce access control, keep a human in the loop and preserve an immutable record. I will show that with a single workflow: sign in as a moderator, make a moderation decision, and then read the audit entry the decision produced.')

    # Slide 4 - architecture
    s = prs.slides.add_slide(blank)
    bg(s, PALE)
    title(s, 'System Architecture - One Request Through the Stack')
    component(s, 0.6, 1.6, 2.5, 1.5, 'Browser SPA', 'React pages; session in an httpOnly cookie')
    component(s, 3.5, 1.6, 2.5, 1.5, 'Nginx', 'TLS, security headers, edge rate limits')
    component(s, 6.4, 1.6, 2.5, 1.5, 'Express API', 'JWT verify, permission check, handlers')
    component(s, 9.3, 1.6, 3.0, 1.5, 'PostgreSQL', 'users, flags, content, audit_log')
    arrow(s, 3.05, 2.35, 3.45, 2.35)
    arrow(s, 6.0, 2.35, 6.35, 2.35)
    arrow(s, 8.9, 2.35, 9.25, 2.35)
    component(s, 6.4, 3.6, 2.5, 1.3, 'Model service', 'FastAPI, loopback only; advisory')
    arrow(s, 7.65, 3.6, 7.65, 3.15)
    box(s, 0.8, 5.3, 11.7, 1.4,
        'Design decision that matters: two database roles. The runtime role can only SELECT and INSERT on audit_log, so no application defect can rewrite a recorded decision. The model never changes state; it only suggests.',
        size=18, color=INK, fill=WHITE)
    notes(s, 'Trace a request with me. The browser sends a session cookie; Nginx terminates TLS and applies the security headers and edge limits; the Express API verifies the token and checks the permission held in the database before the handler runs; PostgreSQL stores the state and the audit event. The model service sits on loopback and never appears in Nginx, so it cannot be reached from the internet. The key design decision is the two-role database separation: the application role has only SELECT and INSERT on the audit ledger, which makes the record immutable even if the application has a bug.')

    # Slide 5 - demonstration and measured evidence
    s = prs.slides.add_slide(blank)
    bg(s, PALE)
    title(s, 'Demonstration - A Moderator Decision and Its Record')
    box(s, 0.8, 1.25, 11.7, 0.7, 'Scenario: escalate a flag, then read the audit trail it writes.', size=21, color=FOREST, bold=True)
    box(s, 0.8, 2.05, 5.6, 3.3,
        'Workflow\n'
        '1. Sign in as Moderator on the live site\n'
        '2. Open the moderation queue and select a flag\n'
        '3. Escalate it through the two-step confirmation\n'
        '4. Open Audit Explorer and find the event\n'
        '5. Edge case: a Viewer requesting CSV export gets 403',
        size=18, color=INK, fill=WHITE)
    box(s, 6.7, 2.05, 5.8, 3.3,
        'Measured evidence\n'
        '- Smoke test on the HTTPS origin: 13 passed, 0 failed, 0 skipped (27 Nov 2026)\n'
        '- Server suite: 133 passed / 133; frontend: 16 / 16; model: 7 / 7 (27 Nov 2026)\n'
        '- Deployed at pamojaview.spaincentral.cloudapp.azure.com; certificate valid to 25 Feb 2027',
        size=18, color=INK, fill=WHITE)
    box(s, 0.8, 5.6, 11.7, 0.8,
        'Limitation: browser checks and screen-reader testing are not executed; model metrics fit synthetic data, not real moderation.',
        size=17, color=INK)
    notes(s, 'I will switch to the live site now. I sign in as a moderator, open the queue, select a flag and escalate it through the confirmation dialog, then open the audit explorer and show the event that decision wrote. I will also show the edge case: a viewer has no export control, and a direct export request returns 403. The deployment smoke test reported 13 passes with no failures on 27 November; the automated suites reported 133, 16 and 7 passes. The limitation to keep in view is that browser and screen-reader checks are not yet executed, and the model metrics measure fit to synthetic data.')

    prs.save(out)
    print('wrote', out, 'slides:', len(prs.slides._sldIdLst))


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else 'defense.pptx')
