"""Patch footer PAGE fields with explicit format switches and strip empty
pgNumType. Python version (shell-robust on Windows)."""
import zipfile, re, shutil, sys

src = sys.argv[1] if len(sys.argv) > 1 else "out.docx"
dst = src + ".tmp"

zin = zipfile.ZipFile(src)
doc = zin.read("word/document.xml").decode("utf8")

sectprs = re.findall(r"<w:sectPr[^>]*>[\s\S]*?</w:sectPr>", doc)
fids = []
for s in sectprs:
    fids += re.findall(r'<w:footerReference[^>]*r:id="([^"]+)"', s)
print("footer refs in order:", fids)

rels = zin.read("word/_rels/document.xml.rels").decode("utf8")
rmap = dict(re.findall(r'<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"', rels))

# Section order: [title (no footer), front matter (roman), body (arabic)]
fmts = {}
for i, rid in enumerate(fids):
    tgt = rmap.get(rid)
    if not tgt:
        continue
    fmts["word/" + tgt.lstrip("/").replace("\\", "/")] = "roman" if i == 0 else "arabic"

def sub_page(xml, fmt):
    def repl(m):
        return m.group(1) + " PAGE \\* " + fmt + " \\* MERGEFORMAT " + m.group(2)
    return re.sub(r"(<w:instrText[^>]*>)\s*PAGE\s*(</w:instrText>)", repl, xml)

doc2 = doc.replace("<w:pgNumType/>", "")

with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        if item.filename == "word/document.xml":
            data = doc2.encode("utf8")
        elif item.filename in fmts:
            data = sub_page(data.decode("utf8"), fmts[item.filename]).encode("utf8")
        zout.writestr(item, data)
zin.close()
shutil.move(dst, src)
print("patched:", fmts)
