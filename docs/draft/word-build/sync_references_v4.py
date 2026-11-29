"""Sync the References section of `PamojaView - Final Documentation v4.docx`
with the rebuilt reference list (D-130).

v3 was rebuilt from the updated `docs/draft/references.md` (D-126) and carries
the complete 29-entry list; v4 still has the original 20 entries. This script
copies the missing entry paragraphs (verbatim XML, so formatting matches)
into v4 at the correct alphabetical positions and replaces the closing
`[reference needed]` note with the rebuilt one. The 20 shared entries already
match, so they are left untouched.

Run:  PYTHONPATH=<docx skill root> python sync_references_v4.py
(from anywhere; paths are resolved from this file).
"""
from __future__ import annotations

import html
import os
import re
import sys
import zipfile
from pathlib import Path

SKILL_ROOT = Path(os.environ["DOCX_SKILL_ROOT"])
sys.path.insert(0, str(SKILL_ROOT))
from scripts.document import Document  # noqa: E402

ROOT = Path(__file__).resolve().parents[3]
DRAFT = ROOT / "docs" / "draft"
V3 = DRAFT / "PamojaView - Final Documentation v3.docx"
WORK = DRAFT / "word-build" / "v4work"


def ref_paragraphs(docx_path: Path) -> list[str]:
    """Raw XML of the paragraphs between the References heading and Appendices.

    Both markers are matched on Heading1 style — the TOC also contains plain
    paragraphs whose visible text is exactly 'References'/'Appendices'."""
    import html

    xml = zipfile.ZipFile(docx_path).read("word/document.xml").decode("utf-8")
    paras = re.findall(r"<w:p\b.*?</w:p>", xml, re.S)

    def text(p: str) -> str:
        # Entities decoded, matching what the parsed DOM returns for the same run.
        return html.unescape("".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", p)))

    def is_heading1(p: str, label: str) -> bool:
        style = re.search(r'<w:pStyle w:val="([^"]+)"', p)
        return bool(style and "Heading1" in style.group(1)) and text(p).strip() == label

    start = next(i for i, p in enumerate(paras) if is_heading1(p, "References"))
    out = []
    for p in paras[start + 1 :]:
        if is_heading1(p, "Appendices"):
            break
        if text(p).strip():
            out.append(p)
    return out


def para_text(node) -> str:
    """Visible text of a paragraph. Text nodes can be split around entity
    references (minidom parses &amp; into text + entity + text), so each w:t
    is re-serialised and unescaped instead of reading only firstChild."""
    import html
    joined = "".join(t.toxml() for t in node.getElementsByTagName("w:t"))
    return html.unescape(re.sub(r"<[^>]+>", "", joined))


v3_entries = ref_paragraphs(V3)
print(f"v3 reference paragraphs: {len(v3_entries)}")

doc = Document(str(WORK))
editor = doc["word/document.xml"]

# v4's current entry nodes, in order: every w:p after the References Heading1
# that carries text, up to the Appendices Heading1 (inclusive-boundary excluded).
all_paras = list(editor.dom.getElementsByTagName("w:p"))
heading_idx = next(
    i
    for i, p in enumerate(all_paras)
    if "Heading1" in (re.search(r'<w:pStyle w:val="([^"]+)"', p.toxml()).group(1) if re.search(r'<w:pStyle w:val="([^"]+)"', p.toxml()) else "")
    and para_text(p).strip() == "References"
)
v4_entries = []
for p in all_paras[heading_idx + 1 :]:
    style = re.search(r'<w:pStyle w:val="([^"]+)"', p.toxml())
    if style and "Heading1" in style.group(1):
        break  # Appendices heading — end of the reference list
    if para_text(p).strip():
        v4_entries.append(p)

def key(node) -> str:
    return para_text(node).strip()[:28]

def norm(text: str) -> str:
    """Comparison key: whitespace-collapsed prefix of the visible text."""
    return " ".join(text.split())[:24]


v3_texts = [html.unescape("".join(t for t in re.findall(r"<w:t[^>]*>([^<]*)</w:t>", e))) for e in v3_entries]
v3_keys = [norm(t) for t in v3_texts]
v4_keys = [norm(para_text(p)) for p in v4_entries]
print("v4 entries before:", len(v4_entries))

# Merge v3's ordered list into v4's: shared entries advance the pointer; a
# missing entry is inserted between the previous node and the next existing
# one. Consecutive missing entries chain after each other, so order holds.
pointer = 0
last_inserted = None
inserted = 0
for entry_xml, k in zip(v3_entries, v3_keys):
    if pointer < len(v4_entries) and v4_keys[pointer] == k:
        pointer += 1  # already present, in position
        last_inserted = None
        continue
    # Missing in v4: insert it before the next existing entry (or chain after
    # the previously inserted one, so consecutive inserts keep their order).
    # The pointer stays on the anchor entry — only matches advance it.
    if last_inserted is not None:
        last_inserted = editor.insert_after(last_inserted, entry_xml)[0]
    elif pointer < len(v4_entries):
        last_inserted = editor.insert_before(v4_entries[pointer], entry_xml)[0]
    else:
        last_inserted = editor.insert_after(v4_entries[-1], entry_xml)[0]
    inserted += 1
    print(f"  inserted: {k}")

# The closing note differs between the builds: v4 still says the substituted
# sources "remain to be supplied". Drop it — v3's rebuilt note was inserted by
# the loop above (it sits after the last entry in v3's list).
old_note = next(
    (p for p in v4_entries if para_text(p).strip().startswith("The following sources are cited in the text")),
    None,
)
if old_note is not None:
    old_note.parentNode.removeChild(old_note)
    print("  removed v4's outdated closing note")

doc.save()
print(f"inserted {inserted} entries; saved.")
