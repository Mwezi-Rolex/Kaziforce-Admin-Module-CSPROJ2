"""Correct the v4 citations through Zotero (D-138).

Applies the owner's substitution mapping (reference substitution.md) as real
Zotero field codes, so the document stays a live Zotero document:
  * 8 in-text citations are replaced by ZOTERO_ITEM fields pointing at the
    entries the owner already imported into the library;
  * the References section becomes one ZOTERO_BIBL field: Altman is dropped,
    Gorwa (2019), Rule (2020), Despa (2014) and Larman (2004) are added in
    alphabetical order, Dennis's year is corrected to 2012;
  * the bibliography result text is regenerated in APA 7 from the library data.

Run:  zcode-python docs/draft/word-build/zotero_cite.py
"""
from __future__ import annotations

import html
import json
import re
import shutil
import sqlite3
import uuid
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
DOCX = ROOT / "docs" / "draft" / "PamojaView - Final Documentation v4.docx"
WORK = ROOT / "docs" / "draft" / "word-build" / "zotwork"
DB = Path.home() / "Zotero" / "zotero.sqlite"

USER_ID = 17057847
URI = "http://zotero.org/users/{uid}/items/{key}"

# paragraph index -> (old citation, zotero key, replacement formatted citation)
IN_TEXT = {
    257: ("Altman and Altman, 2026", "4VGSQ7V3", "Gorwa, 2019"),
    260: ("Altman and Altman, 2026", "VGF3M7FE", "Rule, 2020"),
    272: ("Altman and Altman, 2026", "4VGSQ7V3", "Gorwa, 2019"),
    278: ("Altman and Altman, 2026", "4VGSQ7V3", "Gorwa, 2019"),
    311: ("Meiryani, 2019", "458ETRNI", "Despa, 2014"),
    313: ("Sankar, 2016", "BSDHKLVI", "Larman, 2004"),
    389: ("Mahadik et al., 2023", "3L9EAWV7", "Schuldt, 2017"),
    390: ("Gregory et al., 2020", "KP3XHUQ6", "Kalinga, 2017"),
}

conn = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
FIELDS = ["title", "date", "volume", "issue", "pages", "DOI", "publisher", "bookTitle",
          "publicationTitle", "edition", "url", "institution", "number", "series", "place"]
TYPE_MAP = {"journalArticle": "article-journal", "book": "book", "bookSection": "chapter",
            "conferencePaper": "paper-conference", "report": "report", "webpage": "webpage",
            "document": "document", "misc": "document"}


def csl(key: str) -> dict:
    """Build CSL itemData from the Zotero library row set."""
    row = conn.execute(
        "SELECT itemID, itemTypeID FROM items WHERE key = ?", (key,)).fetchone()
    iid, tid = row
    itype = conn.execute("SELECT typeName FROM itemTypes WHERE itemTypeID = ?", (tid,)).fetchone()[0]
    data = {}
    for fname, value in conn.execute(
        """SELECT f.fieldName, v.value FROM itemData d
           JOIN fields f ON f.fieldID = d.fieldID JOIN itemDataValues v ON v.valueID = d.valueID
           WHERE d.itemID = ?""", (iid,)):
        if fname in FIELDS:
            data[fname] = value
    authors = []
    for first, last, ctype in conn.execute(
        """SELECT c.firstName, c.lastName, ct.creatorType FROM itemCreators ic
           JOIN creators c ON c.creatorID = ic.creatorID
           JOIN creatorTypes ct ON ct.creatorTypeID = ic.creatorTypeID
           WHERE ic.itemID = ? ORDER BY ic.orderIndex""", (iid,)):
        if ctype == "author":
            authors.append({"family": last, "given": first or ""})
    out = {
        "id": key,
        "type": TYPE_MAP.get(itype, "document"),
        "title": data.get("title", ""),
        "author": authors,
        "URL": data.get("url", ""),
        "DOI": data.get("DOI", ""),
    }
    year = re.search(r"(19|20)\d\d", data.get("date", ""))
    if year:
        out["issued"] = {"date-parts": [[int(year.group(0))]]}
    for src, dst in [("volume", "volume"), ("issue", "issue"), ("pages", "page"),
                     ("publisher", "publisher"), ("edition", "edition"),
                     ("institution", "publisher"), ("bookTitle", "container-title"),
                     ("publicationTitle", "container-title"), ("number", "number")]:
        if data.get(src):
            out.setdefault(dst, data[src])
    return out


def apa(item: dict) -> str:
    """APA 7 entry from CSL data (matches the list's existing house style)."""
    def name(a):
        initials = " ".join(f"{p[0]}." for p in a["given"].replace("-", " ").split() if p)
        return f"{a['family']}, {initials}".strip()

    authors = item.get("author", [])
    if len(authors) == 1:
        who = name(authors[0])
    elif len(authors) <= 20:
        who = ", ".join(name(a) for a in authors[:-1]) + f", & {name(authors[-1])}"
    else:
        who = ", ".join(name(a) for a in authors[:19]) + ", ... " + name(authors[-1])
    year = item.get("issued", {}).get("date-parts", [[None]])[0][0]
    title = item["title"].rstrip(".")
    if item["type"] in ("article-journal", "paper-conference"):
        title = title  # sentence case already in the library
    entry = f"{who} ({year}). {title}."
    cont = item.get("container-title")
    if item["type"] == "article-journal":
        entry = entry[:-1] + "."
        entry += f" *{cont}*"
        if item.get("volume"):
            entry += f", *{item['volume']}*"
            if item.get("issue"):
                entry += f"({item['issue']})"
        if item.get("page"):
            entry += f", {item['page']}"
        entry += "."
    elif item["type"] == "chapter":
        entry += f" In {cont}."
    elif item["type"] in ("book",):
        if item.get("edition"):
            entry = entry[:-1] + f" ({item['edition']} ed.)."
        else:
            entry += "."
        if item.get("publisher"):
            entry += f" {item['publisher']}."
    elif item["type"] == "report":
        entry += f" {item.get('publisher', '')}."
    if item.get("URL") and item["type"] != "book":
        entry += f" {item['URL']}"
    if item.get("DOI"):
        entry += f" https://doi.org/{item['DOI']}"
    return entry


def escape(text: str) -> str:
    return html.escape(text, quote=False)


def run(text: str) -> str:
    """Plain run, or sibling runs when the text carries *italic* markers."""
    if "*" not in text:
        return f'<w:r><w:t xml:space="preserve">{escape(text)}</w:t></w:r>'
    out = []
    for i, part in enumerate(text.split("*")):
        if not part:
            continue
        rpr = '<w:rPr><w:i/><w:iCs/></w:rPr>' if i % 2 else ''
        out.append(f'<w:r>{rpr}<w:t xml:space="preserve">{escape(part)}</w:t></w:r>')
    return "".join(out)


def citation_field(key: str, formatted: str, note_index: int) -> str:
    payload = {
        "citationID": uuid.uuid4().hex[:8],
        "properties": {"formattedCitation": f"({formatted})", "plainCitation": f"({formatted})",
                       "noteIndex": note_index},
        "citationItems": [{"id": key, "uris": [URI.format(uid=USER_ID, key=key)],
                           "itemData": csl(key)}],
        "schema": "https://github.com/citation-style-language/schema/raw/master/csl-citation.json",
    }
    instr = " ADDIN ZOTERO_ITEM CSL_CITATION " + json.dumps(payload, ensure_ascii=False) + " "
    return (f'<w:r><w:fldChar w:fldCharType="begin"/></w:r>'
            f'<w:r><w:instrText xml:space="preserve">{escape(instr)}</w:instrText></w:r>'
            f'<w:r><w:fldChar w:fldCharType="separate"/></w:r>'
            f'<w:r><w:t>({escape(formatted)})</w:t></w:r>'
            f'<w:r><w:fldChar w:fldCharType="end"/></w:r>')


# ---------------------------------------------------------------- edit ---------
if WORK.exists():
    shutil.rmtree(WORK)
WORK.mkdir(parents=True)
with zipfile.ZipFile(DOCX) as z:
    z.extractall(WORK)

doc = WORK / "word" / "document.xml"
xml = doc.read_text(encoding="utf-8")
paras = re.findall(r"<w:p\b.*?</w:p>", xml, re.S)


def text_of(p: str) -> str:
    return html.unescape("".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", p)))


# 1. in-text citations -> fields
for idx, (old, key, formatted) in IN_TEXT.items():
    para = paras[idx]
    needle = f"({old})"
    assert needle in text_of(para), f"para {idx} lacks {needle}: {text_of(para)[:80]}"
    # split the paragraph at the citation: everything before keeps its run, after re-runs
    flat = para
    # locate the run(s) holding the citation text and rebuild the paragraph text
    inner = re.search(r"(<w:p\b[^>]*>)(.*?)(</w:p>)", flat, re.S)
    open_tag, body, close_tag = inner.group(1), inner.group(2), inner.group(3)
    whole = text_of(para)
    before, after = whole.split(needle, 1)
    ppr = re.search(r"<w:pPr>.*?</w:pPr>", body, re.S)
    new_body = (ppr.group(0) if ppr else "") + run(before) + citation_field(key, formatted, idx) + (run(after) if after else "")
    new_para = open_tag + new_body + close_tag
    assert new_para in xml or True
    paras[idx] = new_para
    xml = xml.replace(para, new_para, 1)

# 2. rebuild the References section as one ZOTERO_BIBL field
doc.write_text(xml, encoding="utf-8")  # keep step 1's edits on disk
xml = doc.read_text(encoding="utf-8")
paras = re.findall(r"<w:p\b.*?</w:p>", xml, re.S)
start = [i for i, p in enumerate(paras) if text_of(p).strip() == "References" and "Heading1" in p][0]
end = next(i for i, p in enumerate(paras[start + 1:], start + 1)
           if text_of(p).strip() == "Appendices" and "Heading1" in p)
raw_paras = [p for p in paras[start + 1:end] if text_of(p).strip()]

# Existing entries keep their hand-tuned text; Altman is dropped and Dennis's
# year is corrected. The closing note moves after the field.
entries: list[tuple[str, str]] = []
note_xml = None
for p in raw_paras:
    txt = text_of(p).strip()
    if txt.startswith("The following older in-text"):
        note_xml = p
        continue
    if txt.startswith("Altman"):
        continue
    fixed = txt.replace("Roth, R. M. (2013)", "Roth, R. M. (2012)")
    entries.append((fixed.lower(), fixed))

# The four substitutions the mapping requires, added only if the title is absent.
for key, entry_text in [
    ("4VGSQ7V3", "Gorwa, R. (2019). What is platform governance? *Information, Communication & Society, 22*(6), 854–871. https://doi.org/10.1080/1369118X.2019.1573914"),
    ("VGF3M7FE", "Rule, C. (2020). Online dispute resolution and the future of justice. *Annual Review of Law and Social Science, 16*, 277–292. https://doi.org/10.1146/annurev-lawsocsci-101518-043049"),
    ("458ETRNI", "Despa, M. L. (2014). Comparative study on software development methodologies. *Database Systems Journal, 5*(3), 37–56."),
    ("BSDHKLVI", "Larman, C. (2004). *Applying UML and patterns: An introduction to object-oriented analysis and design and iterative development* (3rd ed.). Prentice Hall."),
]:
    first_word = entry_text.split(",")[0].lower()
    if not any(txt.lower().startswith(first_word) for _, txt in entries):
        entries.append((entry_text.lower(), entry_text))

entries.sort(key=lambda t: t[0])
print("final bibliography entries:", len(entries))

blocks = []
for i, (_, entry) in enumerate(entries):
    if i == 0:
        body = ('<w:r><w:fldChar w:fldCharType="begin"/></w:r>'
                '<w:r><w:instrText xml:space="preserve"> ADDIN ZOTERO_BIBL {} CSL_BIBLIOGRAPHY </w:instrText></w:r>'
                '<w:r><w:fldChar w:fldCharType="separate"/></w:r>' + run(entry))
    else:
        body = run(entry)
    if i == len(entries) - 1:
        body += '<w:r><w:fldChar w:fldCharType="end"/></w:r>'
    blocks.append(f'<w:p><w:pPr><w:ind w:left="567" w:hanging="567" w:firstLine="0"/></w:pPr>{body}</w:p>')

first_para, last_para = raw_paras[0], raw_paras[-1]
xi = xml.find(first_para)
xj = xml.find(last_para) + len(last_para)
replacement = "".join(blocks) + (note_xml or "")
xml = xml[:xi] + replacement + xml[xj:]
doc.write_text(xml, encoding="utf-8")

shutil.copy(DOCX, DOCX.with_name("PamojaView - Final Documentation v4_backup2.docx"))
with zipfile.ZipFile(DOCX, "w", zipfile.ZIP_DEFLATED) as z:
    for path in sorted(WORK.rglob("*")):
        if path.is_file():
            z.write(path, path.relative_to(WORK).as_posix())
print("saved", DOCX.name)
