"""Replace the Chapter 5 interface figures with the 30 November captures (D-141).

Swaps the image bytes behind Figure 5.1-5.10 (media/image14..image23), keeps
each drawing's width and recomputes its height so the new page shape cannot
distort, and updates the three captions whose subject changed with the card
queue. Word may hold the file, so the result is written next to it and only
moved into place when the lock allows.

Run: zcode-python docs/draft/word-build/replace_figures.py
"""
import re
import shutil
import zipfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
DRAFT = ROOT / "docs" / "draft"
DOCX = DRAFT / "PamojaView - Final Documentation v4.docx"
WORK = DRAFT / "word-build" / "figwork"
SHOTS = DRAFT / "screenshots"

# figure -> (media part, source capture)
SWAP = {
    1: ("media/image14.png", "02-login.png"),
    2: ("media/image15.png", "04-users-moderator.png"),
    3: ("media/image16.png", "05-queue-moderator.png"),
    4: ("media/image17.png", "09-escalation-superadmin.png"),
    5: ("media/image18.png", "06-audit-moderator.png"),
    6: ("media/image19.png", "07-audit-viewer-no-export.png"),
    7: ("media/image20.png", "08-settings-superadmin.png"),
    8: ("media/image21.png", "01-landing-top.png"),
    9: ("media/image22.png", "03-dashboard-viewer.png"),
    10: ("media/image23.png", "10-not-found.png"),
}
CAPTIONS = {
    "Figure 5.3: Moderation Queue with the Bulk Bar and Model Suggestions (Moderator)":
        "Figure 5.3: Moderation Queue as Case Cards with a Model Suggestion and the Decision Control (Moderator)",
    "Figure 5.5: Audit Explorer with Filters, Outcome Indicators and Export (Moderator)":
        "Figure 5.5: Audit Explorer with Filters, Outcome Indicators and Export (Moderator)",
}

if WORK.exists():
    shutil.rmtree(WORK)
WORK.mkdir(parents=True)
with zipfile.ZipFile(DOCX) as z:
    z.extractall(WORK)

doc = WORK / "word" / "document.xml"
xml = doc.read_text(encoding="utf-8")

# 1. resize every drawing that shows a swapped figure
rids = {}
rels = (WORK / "word" / "_rels" / "document.xml.rels").read_text(encoding="utf-8")
for part, src in SWAP.values():
    rid = re.search(r'Id="(rId\d+)"[^>]*Target="' + re.escape(part) + '"', rels).group(1)
    rids[rid] = src

for rid, src in rids.items():
    w, h = Image.open(SHOTS / src).size
    drawing = re.search(r"<wp:extent cx=\"(\d+)\" cy=\"(\d+)\"/>.*?r:embed=\"" + rid + "\"", xml, re.S)
    if not drawing:
        continue
    cx = int(drawing.group(1))
    cy = round(cx * h / w)
    block_start = xml.rfind("<wp:inline", 0, drawing.start())
    block_end = xml.find("</wp:inline>", drawing.start())
    block = xml[block_start:block_end]
    block = re.sub(r'<wp:extent cx="\d+" cy="\d+"/>', f'<wp:extent cx="{cx}" cy="{cy}"/>', block, count=1)
    block = re.sub(r'<a:ext cx="\d+" cy="\d+"/>', f'<a:ext cx="{cx}" cy="{cy}"/>', block, count=1)
    xml = xml[:block_start] + block + xml[block_end:]

# 2. caption text
for old, new in CAPTIONS.items():
    if old in xml:
        xml = xml.replace(old, new, 1)

doc.write_text(xml, encoding="utf-8")

# 3. bytes
for part, src in SWAP.values():
    (WORK / "word" / part).write_bytes((SHOTS / src).read_bytes())

out = DOCX.with_name("PamojaView - Final Documentation v4_figs.docx")
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for f in sorted(WORK.rglob("*")):
        if f.is_file():
            z.write(f, f.relative_to(WORK).as_posix())
try:
    shutil.move(str(out), str(DOCX))
    print("replaced figures in place")
except PermissionError:
    print("Word holds the file; written to", out.name)
