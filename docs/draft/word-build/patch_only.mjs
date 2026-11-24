import fs from 'fs'
const TMP='pp_tmp'
const doc=fs.readFileSync(`${TMP}/word/document.xml`,'utf8')
const sectPrs=[...doc.matchAll(/<w:sectPr[^>]*>[\s\S]*?<\/w:sectPr>/g)].map(m=>m[0])
const footerIds=sectPrs.map(s=>[...s.matchAll(/<w:footerReference[^>]*r:id="([^"]+)"/g)].map(m=>m[1])).flat()
const rels=fs.readFileSync(`${TMP}/word/_rels/document.xml.rels`,'utf8')
const map={};for(const m of rels.matchAll(/<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g))map[m[1]]=m[2]
footerIds.forEach((rid,i)=>{const t=map[rid];if(!t)throw new Error('no target '+rid);const f=`${TMP}/word/${t}`;let x=fs.readFileSync(f,'utf8');const fmt=i===0?'roman':'arabic';x=x.replace(/(<w:instrText[^>]*>)\s*PAGE\s*(<\/w:instrText>)/g,`$1 PAGE \* ${fmt} \* MERGEFORMAT $2`);fs.writeFileSync(f,x);console.log('patched',t,fmt)})
fs.writeFileSync(`${TMP}/word/document.xml`,doc.replace(/<w:pgNumType\/>/g,''))
