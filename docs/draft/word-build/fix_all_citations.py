"""Make every in-text citation a Zotero field and rebuild the bibliography (D-140).

The first refresh (D-138/139) proved the point: Zotero regenerates the
bibliography from FIELD citations only, so the still-plain citations fell off
the list. This converts all of them to fields with numeric library ids and
rewrites the bibliography to the full cited set in APA.

Run: zcode-python docs/draft/word-build/fix_all_citations.py
"""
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
DB = Path("C:/Users/smmwe/AppData/Local/Temp/zcopy.sqlite")
UID = 17057847

PLAIN = {
    "Ferraiolo and Kuhn, 1992": (33, "KC8EZE26"),
    "Ferraiolo et al., 2001": (8, "MKU2JN2G"),
    "Han et al., 2024": (24, "8PK422SI"),
    "ISS African Futures, 2025": (9, "8JETJHQU"),
    "ILO, 2021": (13, "2EXV2UDB"),
    "ILO, 2024": (14, "TNUAC6WL"),
    "Ticona, 2022": (20, "MRVKXF36"),
    "Gorwa et al., 2020": (11, "684JBSH3"),
    "Chen, 1976": (34, "XWFZ33MB"),
    "Ramakrishnan et al., 2019": (21, "K5JIMD3I"),
    "Rumbaugh et al., 2003": (2, "ZVPVVHZV"),
    "Yavuz, 2018": (18, "J4UTEQJK"),
}
ALREADY = {
    "Gorwa, 2019": (108, "4VGSQ7V3"), "Rule, 2020": (118, "VGF3M7FE"),
    "Despa, 2014": (106, "458ETRNI"), "Larman, 2004": (112, "BSDHKLVI"),
    "Schuldt, 2017": (127, "3L9EAWV7"), "Kalinga, 2017": (126, "KP3XHUQ6"),
    "Shobhit, 2025": (120, "M9T3AG7U"), "Jones et al., 2015": (111, "47PP3AYZ"),
    "Provos & Mazières, 1999": (116, "H4KCFEQS"),
    "PostgreSQL Global Development Group, n.d.": (115, "P84XY27Z"),
}
conn = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
TYPES = {"journalArticle": "article-journal", "book": "book", "bookSection": "chapter",
         "conferencePaper": "paper-conference", "report": "report", "webpage": "webpage",
         "document": "document"}


def csl(iid):
    key, tid = conn.execute("SELECT key, itemTypeID FROM items WHERE itemID = ?", (iid,)).fetchone()
    itype = conn.execute("SELECT typeName FROM itemTypes WHERE itemTypeID = ?", (tid,)).fetchone()[0]
    data = dict(conn.execute(
        "SELECT f.fieldName, v.value FROM itemData d JOIN fields f ON f.fieldID=d.fieldID "
        "JOIN itemDataValues v ON v.valueID=d.valueID WHERE d.itemID = ?", (iid,)))
    authors = []
    for first, last, ct in conn.execute(
            "SELECT c.firstName, c.lastName, ct.creatorType FROM itemCreators ic "
            "JOIN creators c ON c.creatorID=ic.creatorID "
            "JOIN creatorTypes ct ON ct.creatorTypeID=ic.creatorTypeID "
            "WHERE ic.itemID = ? ORDER BY ic.orderIndex", (iid,)):
        if ct == "author":
            authors.append({"family": last, "given": first or ""})
    out = {"id": iid, "type": TYPES.get(itype, "document"), "title": data.get("title", ""),
           "URL": data.get("url", ""), "DOI": data.get("DOI", "")}
    if authors:
        out["author"] = authors
    year = re.search(r"(19|20)\d\d", data.get("date", ""))
    if year:
        out["issued"] = {"date-parts": [[int(year.group(0))]]}
    for src, dst in [("volume", "volume"), ("issue", "issue"), ("pages", "page"),
                     ("publisher", "publisher"), ("edition", "edition"), ("institution", "publisher"),
                     ("bookTitle", "container-title"), ("publicationTitle", "container-title")]:
        if data.get(src):
            out.setdefault(dst, data[src])
    return out


def apa(iid):
    item = csl(iid)

    def nm(a):
        ini = " ".join(f"{p[0]}." for p in a["given"].replace("-", " ").split() if p)
        return f"{a['family']}, {ini}".strip()

    au = item.get("author", [])
    if len(au) == 1:
        who = nm(au[0])
    elif au:
        who = ", ".join(nm(a) for a in au[:-1]) + f", & {nm(au[-1])}"
    else:
        who = item["title"].split(". ")[0]
    who = who.rstrip(".").rstrip(",")
    year = (item.get("issued", {}).get("date-parts", [[None]])[0][0]) or "n.d."
    title = item["title"].rstrip(".")
    stop = "" if title[-1:] in "?!" else "."
    e = f"{who}. ({year}). {title}{stop}"
    cont = item.get("container-title")
    if cont in (None, "None", ""):
        cont = None
    if iid == 33:
        cont = "Proceedings of the 15th National Computer Security Conference"
    if iid == 116:
        cont = "Proceedings of the 1999 USENIX Annual Technical Conference (FREENIX Track)"
    if item["type"] == "article-journal":
        e = f"{who}. ({year}). {title}{stop} *{cont}*"
        if item.get("volume"):
            e += f", *{item['volume']}*" + (f"({item['issue']})" if item.get("issue") else "")
        if item.get("page"):
            e += f", {item['page']}"
        e += "."
    elif item["type"] == "chapter":
        e += f" In {cont}."
    elif item["type"] == "paper-conference":
        e = f"{who}. ({year}). {title}{stop} *{cont}*" + (f", {item['page']}." if item.get("page") else ".")
    elif item["type"] == "book":
        e = f"{who}. ({year}). *{title}*" + (f" ({item['edition']} ed.)." if item.get("edition") else ".")
        if item.get("publisher"):
            e += f" {item['publisher']}."
    elif item["type"] == "report":
        e += f" {item.get('publisher', '')}."
    if item.get("DOI"):
        e += f" https://doi.org/{item['DOI']}"
    elif item.get("URL") and item["type"] != "book":
        e += f" {item['URL']}"
    return e


def esc(t):
    return html.escape(t, quote=False)


def run(t):
    if "*" not in t:
        return f'<w:r><w:t xml:space="preserve">{esc(t)}</w:t></w:r>'
    out = []
    for i, part in enumerate(t.split("*")):
        if part:
            rpr = "<w:rPr><w:i/><w:iCs/></w:rPr>" if i % 2 else ""
            out.append(f'<w:r>{rpr}<w:t xml:space="preserve">{esc(part)}</w:t></w:r>')
    return "".join(out)


def field(iid, key, display, idx):
    payload = {
        "citationID": uuid.uuid4().hex[:8],
        "properties": {"formattedCitation": f"({display})", "plainCitation": f"({display})",
                       "noteIndex": idx},
        "citationItems": [{"id": iid, "uris": [f"http://zotero.org/users/{UID}/items/{key}"],
                           "itemData": csl(iid)}],
        "schema": "https://github.com/citation-style-language/schema/raw/master/csl-citation.json",
    }
    instr = " ADDIN ZOTERO_ITEM CSL_CITATION " + json.dumps(payload, ensure_ascii=False) + " "
    return ('<w:r><w:fldChar w:fldCharType="begin"/></w:r>'
            f'<w:r><w:instrText xml:space="preserve">{esc(instr)}</w:instrText></w:r>'
            '<w:r><w:fldChar w:fldCharType="separate"/></w:r>'
            f'<w:r><w:t>({esc(display)})</w:t></w:r>'
            '<w:r><w:fldChar w:fldCharType="end"/></w:r>')


if WORK.exists():
    shutil.rmtree(WORK)
WORK.mkdir(parents=True)
with zipfile.ZipFile(DOCX) as z:
    z.extractall(WORK)
doc = WORK / "word" / "document.xml"
xml = doc.read_text(encoding="utf-8")
paras = re.findall(r"<w:p\b[ >].*?</w:p>", xml, re.S)
tx = lambda x: html.unescape("".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", x)))
head = [i for i, p in enumerate(paras) if tx(p).strip() == "References" and "Heading1" in p][0]

# 1+2. one pass: every citation occurrence in every paragraph becomes a field.
# Paragraphs are re-rendered from their text, so a paragraph carrying several
# citations keeps them all (splitting on one needle lost the others).
ALL = {**ALREADY, **PLAIN}
needles = sorted(ALL, key=len, reverse=True)
pat = re.compile("|".join(re.escape(f"({n})") for n in needles))
lookup = {f"({n})": v for n, v in ALL.items()}
count = 0
for para in re.findall(r"<w:p\b[ >].*?</w:p>", xml, re.S):
    if "<w:fldCharType" in para:
        pass
        continue
    whole = tx(para)
    if not pat.search(whole):
        continue
    ot = para[: para.index(">") + 1]
    ppr = re.search(r"<w:pPr>.*?</w:pPr>", para, re.S)
    out, pos = [ppr.group(0) if ppr else ""], 0
    for m in pat.finditer(whole):
        out.append(run(whole[pos:m.start()]))
        iid, key = lookup[m.group(0)]
        display = m.group(0)[1:-1]
        out.append(field(iid, key, display, count))
        count += 1
        pos = m.end()
    out.append(run(whole[pos:]))
    xml = xml.replace(para, ot + "".join(out) + "</w:p>", 1)
print("citation fields written:", count)

# 3. bibliography over the whole cited set
cited = [iid for iid, _ in list(PLAIN.values()) + list(ALREADY.values())]
seen, entries = set(), []
for i in cited:
    e = apa(i)
    tag = e[:30].lower()
    if tag in seen:
        continue
    seen.add(tag)
    entries.append(e)
entries.sort(key=lambda s: (s.split(",")[0].lower(), s.lower()))
paras = re.findall(r"<w:p\b[ >].*?</w:p>", xml, re.S)
start = [i for i, p in enumerate(paras) if tx(p).strip() == "References" and "Heading1" in p][0]
end = next(i for i, p in enumerate(paras[start + 1:], start + 1)
           if tx(p).strip() == "Appendices" and "Heading1" in p)
old_idx = [i for i in range(start + 1, end) if tx(paras[i]).strip()]
old = [paras[i] for i in old_idx]
blocks = []
for i, e in enumerate(entries):
    body = run(e)
    if i == 0:
        body = ('<w:r><w:fldChar w:fldCharType="begin"/></w:r>'
                '<w:r><w:instrText xml:space="preserve"> ADDIN ZOTERO_BIBL {} CSL_BIBLIOGRAPHY </w:instrText></w:r>'
                '<w:r><w:fldChar w:fldCharType="separate"/></w:r>' + body)
    if i == len(entries) - 1:
        body += '<w:r><w:fldChar w:fldCharType="end"/></w:r>'
    blocks.append(f'<w:p><w:pPr><w:ind w:left="567" w:hanging="567" w:firstLine="0"/></w:pPr>{body}</w:p>')
xi, xj = xml.find(old[0]), xml.find(old[-1]) + len(old[-1])
assert xml.count(old[0]) >= 1
xml = xml[:xi] + "".join(blocks) + xml[xj:]
# drop any surviving straggler paragraphs from the old list between xj and Appendices
paras = re.findall(r"<w:p\b[ >].*?</w:p>", xml, re.S)
start = [i for i, p in enumerate(paras) if tx(p).strip() == "References" and "Heading1" in p][0]
end = next(i for i, p in enumerate(paras[start + 1:], start + 1)
           if tx(p).strip() == "Appendices" and "Heading1" in p)
allowed = {e.replace('*', '') for e in entries}
keep = [q for q in paras[start + 1:end] if tx(q).strip() in allowed]
if keep:
    xi = xml.find(paras[start + 1])
    xj = xml.find(paras[end])
    xml = xml[:xi] + "".join(keep) + xml[xj:]
print("bibliography entries:", len(entries))

doc.write_text(xml, encoding="utf-8")
out = DOCX.with_name("PamojaView - Final Documentation v4_zotero.docx")
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for f in sorted(WORK.rglob("*")):
        if f.is_file():
            z.write(f, f.relative_to(WORK).as_posix())
try:
    shutil.copy(out, DOCX)
    out.unlink()
    print("saved over", DOCX.name)
except PermissionError:
    print("Word holds the file; written to", out.name)
