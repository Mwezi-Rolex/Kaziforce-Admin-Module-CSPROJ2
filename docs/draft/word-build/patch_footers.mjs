// Post-process footers: add explicit PAGE format switches per section
// (front matter -> lowercase roman, body -> arabic) and strip empty pgNumType.
import fs from "fs";
import { execSync } from "child_process";

const FILE = process.argv[2] || "out.docx";
const TMP = "pp_tmp";
execSync(`rm -rf ${TMP} "-p" && mkdir ${TMP}`);
execSync(`cd ${TMP} && unzip -q -o ../${FILE}`);

// 1. document.xml: find sectPr blocks in order, collect footerReference r:ids
const doc = fs.readFileSync(`${TMP}/word/document.xml`, "utf8");
const sectPrs = [...doc.matchAll(/<w:sectPr[^>]*>[\s\S]*?<\/w:sectPr>/g)].map(m => m[0]);
console.log("sections found:", sectPrs.length);
const footerIds = sectPrs.map(s => [...s.matchAll(/<w:footerReference[^>]*r:id="([^"]+)"/g)].map(m => m[1])).flat();
console.log("footer refs in order:", footerIds.join(", "));

// 2. rels: map rId -> footer file
const rels = fs.readFileSync(`${TMP}/word/_rels/document.xml.rels`, "utf8");
const map = {};
for (const m of rels.matchAll(/<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g)) map[m[1]] = m[2];

// Section order: [title (no footer), front matter (roman), body (arabic)]
// footerIds[0] belongs to the front-matter section, footerIds[1] to the body.
const fmtFor = (i) => (i === 0 ? "roman" : "arabic");
footerIds.forEach((rid, i) => {
  const target = map[rid];
  if (!target) { console.log("no target for", rid); return; }
  const f = `${TMP}/word/${target}`;
  let xml = fs.readFileSync(f, "utf8");
  const fmt = fmtFor(i);
  xml = xml.replace(/(<w:instrText[^>]*>)\s*PAGE\s*(<\/w:instrText>)/g, `$1 PAGE \\* ${fmt} \\* MERGEFORMAT $2`);
  fs.writeFileSync(f, xml);
  console.log(`patched ${target} -> \\* ${fmt}`);
});

// 3. strip empty pgNumType (title section)
let doc2 = doc.replace(/<w:pgNumType\/>/g, "");
fs.writeFileSync(`${TMP}/word/document.xml`, doc2);

// 4. repack
execSync(`cd ${TMP} && rm -f ../${FILE} && zip -q -r -X ../${FILE} '[Content_Types].xml' _rels docProps word customXml 2>/dev/null || zip -q -r -X ../${FILE} .`);
execSync(`rm -rf ${TMP}`);
console.log("repacked", FILE);
