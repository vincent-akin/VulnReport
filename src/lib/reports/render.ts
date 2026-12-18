import { Document, Footer, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, WidthType } from "docx";
import ExcelJS from "exceljs";
import PptxGenJS from "pptxgenjs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { buildDoc, type Doc, type Snap } from "./model";
const col = (d: Doc) => (d.brand?.color && /^#[0-9a-fA-F]{6}$/.test(d.brand.color) ? d.brand.color : "#06174a");
const hex = (c: string) => { const n = parseInt(c.slice(1), 16); return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
export const FORMATS = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation", csv: "text/csv", html: "text/html" } as const;
export type Format = keyof typeof FORMATS;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const cell = (v: string) => /^[=+\-@\t\r]/.test(v) ? "'" + v : v; // neutralize spreadsheet formula injection
const head = (s: Snap) => ["ID", "Finding", "CVE", "Host", "Port", "CVSS", "Severity", "Status"];
const frows = (s: Snap) => s.findings.map(f => [f.id, f.title, f.cve ?? "", f.host, f.port.replace(/^:/, ""), f.cvss == null ? "" : String(f.cvss), f.severity, f.status]);
export function toCsv(s: Snap) { return [head(s), ...frows(s)].map(r => r.map(c => `"${cell(c).replace(/"/g, '""')}"`).join(",")).join("\r\n"); }
export function toHtml(d: Doc) {
  const sec = d.sections.map(x => `<h2>${esc(x.heading)}</h2>${x.paras.map(p => `<p>${esc(p)}</p>`).join("")}${x.table ? `<table><tr>${x.table.head.map(h => `<th>${esc(h)}</th>`).join("")}</tr>${x.table.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>` : ""}`).join("");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>${esc(d.title)}</title><style>:root{--a:${col(d)}}h1,h2{color:var(--a)}h1{border-bottom:3px solid var(--a)}footer{margin-top:2rem;color:#666;font-size:12px}body{font:14px system-ui;max-width:900px;margin:2rem auto;padding:0 1rem}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:6px;text-align:left}</style><h1>${esc(d.brand?.name ? d.brand.name + " | " : "")}${esc(d.title)}</h1><p>${esc(d.subtitle)}</p>${sec}${d.brand?.footer ? `<footer>${esc(d.brand.footer)}</footer>` : ""}</html>`;
}
export async function toPdf(d: Doc) {
  const pdf = await PDFDocument.create(), font = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = 595, H = 842, M = 50; let page = pdf.addPage([W, H]), y = H - M;
  const clean = (s: string) => s.replace(/[^\x20-\x7e]/g, "?");
  const line = (t: string, size = 10, f = font) => { const words = clean(t).split(" "); let cur = "";
    const flush = () => { if (y < M + size) { page = pdf.addPage([W, H]); y = H - M; } page.drawText(cur, { x: M, y, size, font: f, color: size >= 13 ? A : rgb(.05, .1, .3) }); y -= size + 4; cur = ""; };
    for (const w of words) { const next = cur ? cur + " " + w : w; if (f.widthOfTextAtSize(next, size) > W - 2 * M && cur) { flush(); cur = w; } else cur = next; } if (cur) flush(); };
  const A = hex(col(d)); if (d.brand?.name) line(d.brand.name, 11, bold); line(d.title, 18, bold); line(d.subtitle); y -= 8;
  for (const s of d.sections) { y -= 6; line(s.heading, 13, bold); s.paras.forEach(p => line(p)); if (s.table) { line(s.table.head.join(" | "), 9, bold); s.table.rows.forEach(r => line(r.join(" | "), 9)); } }
  if (d.brand?.footer) pdf.getPages().forEach(p => p.drawText(clean(d.brand!.footer!).slice(0, 110), { x: M, y: 25, size: 8, font, color: rgb(.4, .4, .4) }));
  return pdf.save();
}
export async function toDocx(d: Doc) {
  const kids: (Paragraph | Table)[] = [new Paragraph({ text: d.title, heading: HeadingLevel.TITLE }), new Paragraph(d.subtitle)];
  for (const s of d.sections) { kids.push(new Paragraph({ text: s.heading, heading: HeadingLevel.HEADING_1 })); s.paras.forEach(p => kids.push(new Paragraph(p)));
    if (s.table) kids.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [s.table.head, ...s.table.rows].map((r, i) => new TableRow({ tableHeader: i === 0, children: r.map(c => new TableCell({ children: [new Paragraph({ text: c })] })) })) })); }
  return Packer.toBuffer(new Document({ sections: [{ footers: d.brand?.footer ? { default: new Footer({ children: [new Paragraph(d.brand.footer)] }) } : undefined, children: kids }] }));
}
export async function toXlsx(s: Snap) {
  const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("Findings"); ws.addRow(head(s)).font = { bold: true }; frows(s).forEach(r => ws.addRow(r.map(cell)));
  ws.columns.forEach(c => (c.width = 22)); const sm = wb.addWorksheet("Summary"); sm.addRow(["Assessment", s.assessment]); sm.addRow(["Generated", s.generatedAt]); sm.addRow(["Findings", s.findings.length]);
  return Buffer.from(await wb.xlsx.writeBuffer());
}
export async function toPptx(d: Doc) {
  const p = new PptxGenJS(); let sl = p.addSlide(); sl.addText(d.title, { x: .5, y: 1.5, w: 9, fontSize: 28, bold: true, color: col(d).slice(1) }); if (d.brand?.name) sl.addText(d.brand.name, { x: .5, y: .5, fontSize: 14 }); sl.addText(d.subtitle, { x: .5, y: 2.6, fontSize: 14 });
  for (const s of d.sections) { sl = p.addSlide(); sl.addText(s.heading, { x: .5, y: .3, w: 9, fontSize: 22, bold: true });
    if (s.paras.length) sl.addText(s.paras.slice(0, 3).join("\n").slice(0, 700), { x: .5, y: 1, w: 9, h: 1.6, fontSize: 12, valign: "top" });
    if (s.table) sl.addTable([s.table.head, ...s.table.rows.slice(0, 10)].map((r, i) => r.map(c => ({ text: c.slice(0, 60), options: { bold: i === 0, fontSize: 9 } }))), { x: .5, y: s.paras.length ? 2.7 : 1, w: 9 }); }
  return (await p.write({ outputType: "nodebuffer" })) as Buffer;
}
export async function render(format: Format, s: Snap): Promise<Uint8Array> {
  const d = buildDoc(s);
  switch (format) { case "csv": return new TextEncoder().encode(toCsv(s)); case "html": return new TextEncoder().encode(toHtml(d)); case "pdf": return toPdf(d); case "docx": return toDocx(d); case "xlsx": return toXlsx(s); case "pptx": return toPptx(d); }
}
