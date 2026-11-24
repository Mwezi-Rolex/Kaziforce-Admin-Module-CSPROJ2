// Builds the final documentation .docx from content modules.
// Template-following mode: Times New Roman 12pt, 1.5 line spacing, Heading1 14pt bold centered.
import {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell,
  AlignmentType, HeadingLevel, PageNumber, Footer, PageBreak, TableOfContents,
  SectionType, NumberFormat, WidthType, ShadingType, VerticalAlign, BorderStyle,
} from "docx";
import fs from "fs";
import path from "path";
import { imageSize } from "image-size";

import { frontBefore, frontAfter, titlePage } from "./content-front.mjs";
import { blocks as ch12 } from "./content-ch1-2.mjs";
import { blocks as ch34 } from "./content-ch3-4.mjs";
import { blocks as ch5 } from "./content-ch5.mjs";
import { blocks as tail } from "./content-tail.mjs";

const MEDIA = path.resolve(process.argv[2] || "../media");
const OUT = process.argv[3] || "out.docx";
const FONT = "Times New Roman";

// ---------- inline **bold** / *italic* parser ----------
function runs(text, base = {}) {
  const out = [];
  let bold = base.bold ?? false;
  let italics = base.italics ?? false;
  let buf = "";
  const src = String(text);
  let i = 0;
  const flush = () => { if (buf) { out.push(new TextRun({ text: buf, bold, italics, size: base.size ?? 24, font: FONT, color: "000000" })); buf = ""; } };
  while (i < src.length) {
    if (src.startsWith("**", i)) { flush(); bold = !bold; i += 2; continue; }
    if (src[i] === "*" && !src.startsWith("**", i)) { flush(); italics = !italics; i += 1; continue; }
    buf += src[i]; i += 1;
  }
  flush();
  return out.filter(r => r);
}

// ---------- block builders ----------
let h1Count = { front: 0, body: 0 };

function h1(text, isFirst) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    alignment: AlignmentType.CENTER,
    pageBreakBefore: !isFirst,
    spacing: { before: 240, after: 240, line: 360 },
    children: [new TextRun({ text, bold: true, size: 28, font: FONT, color: "000000" })],
  });
}
function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 280, after: 120, line: 360 },
    children: [new TextRun({ text, bold: true, size: 24, font: FONT, color: "000000" })],
  });
}
function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 200, after: 80, line: 360 },
    children: [new TextRun({ text, bold: true, size: 24, font: FONT, color: "000000" })],
  });
}
function body(text, opts = {}) {
  return new Paragraph({
    alignment: opts.align ?? AlignmentType.JUSTIFIED,
    spacing: { after: 120, line: 360 },
    indent: opts.indent ? { left: 360 } : undefined,
    children: runs(text, opts),
  });
}

const CELL_MARGIN = { top: 60, bottom: 60, left: 100, right: 100 };
const B = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const TABLE_BORDERS = { top: B, bottom: B, left: B, right: B, insideHorizontal: B, insideVertical: B };

function tableBlock(blk) {
  const nCols = blk.header.length;
  const widths = blk.widths ?? Array(nCols).fill(100 / nCols);
  const fontSize = blk.small ? 18 : 20;
  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: blk.header.map((h, i) => new TableCell({
      width: { size: widths[i], type: WidthType.PERCENTAGE },
      shading: { fill: "EFEFEF", type: ShadingType.CLEAR, color: "auto" },
      margins: CELL_MARGIN,
      verticalAlign: VerticalAlign.CENTER,
      children: [new Paragraph({
        alignment: AlignmentType.CENTER, spacing: { line: 276 },
        children: runs(h, { bold: true, size: fontSize }),
      })],
    })),
  });
  const rows = blk.rows.map(cells => new TableRow({
    cantSplit: blk.cantSplit !== false,
    children: cells.map((c, i) => new TableCell({
      width: { size: widths[i], type: WidthType.PERCENTAGE },
      margins: CELL_MARGIN,
      verticalAlign: VerticalAlign.CENTER,
      children: [new Paragraph({
        alignment: blk.centerCols?.includes(i) ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { line: 276 },
        children: runs(c, { size: fontSize }),
      })],
    })),
  }));
  const t = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: TABLE_BORDERS,
    rows: [headerRow, ...rows],
  });
  const caption = new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 120, after: 240, line: 360 },
    keepLines: true,
    children: runs(blk.caption, {}),
  });
  return [t, caption];
}

function figBlock(blk) {
  const file = path.join(MEDIA, blk.file);
  const buf = fs.readFileSync(file);
  const dim = imageSize(buf);
  let wCm = blk.widthCm ?? 15.2;
  let hCm = wCm * dim.height / dim.width;
  const MAXH = 21;
  if (hCm > MAXH) { hCm = MAXH; wCm = hCm * dim.width / dim.height; }
  const pxW = Math.round(wCm / 2.54 * 96);
  const pxH = Math.round(hCm / 2.54 * 96);
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 60 },
      keepNext: true,
      children: [new ImageRun({ type: "png", data: buf, transformation: { width: pxW, height: pxH } })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240, line: 360 },
      children: runs(blk.caption, {}),
    }),
  ];
}

function renderBlocks(blocks, kind) {
  const out = [];
  let firstH1Seen = false;
  for (const blk of blocks) {
    switch (blk.t) {
      case "h1": {
        const isFirst = kind === "body" ? h1Count.body++ === 0 : h1Count.front++ === 0;
        out.push(h1(blk.text, isFirst));
        break;
      }
      case "h2": out.push(h2(blk.text)); break;
      case "h3": out.push(h3(blk.text)); break;
      case "h4": out.push(new Paragraph({
        heading: HeadingLevel.HEADING_4,
        spacing: { before: 160, after: 80, line: 360 },
        children: [new TextRun({ text: blk.text, bold: true, italics: true, size: 24, font: FONT, color: "000000" })],
      })); break;
      case "p": out.push(body(blk.text)); break;
      case "pl": out.push(body(blk.text, { align: AlignmentType.LEFT })); break;
      case "pc": out.push(body(blk.text, { align: AlignmentType.CENTER })); break;
      case "pb": out.push(body(blk.text, { bold: true })); break;
      case "table": out.push(...tableBlock(blk)); break;
      case "fig": out.push(...figBlock(blk)); break;
      case "pagebreak": out.push(new Paragraph({ children: [new PageBreak()] })); break;
      default: throw new Error("unknown block type " + blk.t);
    }
  }
  return out;
}

// ---------- footers ----------
function pageFooter() {
  return new Footer({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ children: [PageNumber.CURRENT], size: 22, font: FONT, color: "000000" })],
    })],
  });
}

// ---------- title page children ----------
function titleChildren() {
  const c = titlePage;
  const kids = [];
  const push = (text, size, bold, before, after) => kids.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: before ?? 0, after: after ?? 0, line: 360 },
    children: [new TextRun({ text, size, bold, font: FONT, color: "000000" })],
  }));
  push(c.title, 30, true, 1200, 480);
  push(c.student, 26, true, 720, 240);
  push(c.admission, 26, true, 0, 240);
  push(c.classLine, 26, true, 0, 240);
  push(c.supervisor, 26, true, 360, 480);
  push(c.submission, 24, true, 960, 480);
  push(c.school, 26, true, 480, 120);
  push(c.university, 26, true, 0, 120);
  push(c.city, 26, true, 0, 480);
  push(c.date, 26, true, 720, 0);
  return kids;
}

// ---------- assemble ----------
const bodyChildren = [
  ...renderBlocks(ch12, "body"),
  ...renderBlocks(ch34, "body"),
  ...renderBlocks(ch5, "body"),
  ...renderBlocks(tail, "body"),
];

const frontBeforeRendered = renderBlocks(frontBefore, "front");
const frontAfterRendered = renderBlocks(frontAfter, "front");

const tocBlock = [
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 240, after: 240, line: 360 },
    children: [new TextRun({ text: "Table of Contents", bold: true, size: 28, font: FONT, color: "000000" })],
  }),
  new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-3" }),
  new Paragraph({
    spacing: { before: 200 },
    children: [new TextRun({
      text: "Note: This Table of Contents is generated via field codes. To ensure page number accuracy after editing, please right-click the TOC and select \u201cUpdate Field\u201d.",
      italics: true, size: 18, color: "888888", font: FONT,
    })],
  }),
  new Paragraph({ children: [new PageBreak()] }),
];

const doc = new Document({
  creator: "Samuel Mugabi Mwesigwa",
  title: "A Web-based Admin and Moderation Module for a Digital Workforce Marketplace Platform",
  styles: {
    default: {
      document: {
        run: { font: FONT, size: 24, color: "000000" },
        paragraph: { spacing: { line: 360, after: 120 } },
      },
    },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 28, bold: true, color: "000000" },
        paragraph: { spacing: { before: 240, after: 240, line: 360 }, alignment: AlignmentType.CENTER, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 24, bold: true, color: "000000" },
        paragraph: { spacing: { before: 280, after: 120, line: 360 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 24, bold: true, color: "000000" },
        paragraph: { spacing: { before: 200, after: 80, line: 360 }, outlineLevel: 2 } },
      { id: "Heading4", name: "Heading 4", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 24, bold: true, italics: true, color: "000000" },
        paragraph: { spacing: { before: 160, after: 80, line: 360 }, outlineLevel: 3 } },
    ],
  },
  features: { updateFields: true },
  sections: [
    { // Section 1: title page — no footer, no page numbers
      properties: {
        page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } },
      },
      children: titleChildren(),
    },
    { // Section 2: front matter — lowercase roman numerals
      properties: {
        type: SectionType.NEXT_PAGE,
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 },
          pageNumbers: { start: 1, formatType: NumberFormat.LOWER_ROMAN },
        },
      },
      footers: { default: pageFooter() },
      children: [...frontBeforeRendered, ...tocBlock, ...frontAfterRendered],
    },
    { // Section 3: body — arabic numerals restarting at 1
      properties: {
        type: SectionType.NEXT_PAGE,
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 },
          pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL },
        },
      },
      footers: { default: pageFooter() },
      children: bodyChildren,
    },
  ],
});

const buf = await Packer.toBuffer(doc);
fs.writeFileSync(OUT, buf);
console.log("wrote", OUT, buf.length, "bytes");
