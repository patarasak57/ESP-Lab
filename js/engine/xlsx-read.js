// =============================================================
// xlsx-read.js — อ่านไฟล์ .xlsx ในเบราว์เซอร์ (ใช้กับไฟล์ที่เว็บนี้ส่งออก และไฟล์ที่ถูกเปิดแล้วบันทึกซ้ำใน Excel)
// รองรับ zip แบบไม่บีบอัดและแบบ deflate (ผ่าน DecompressionStream), shared strings, inline strings
// คืนค่า: { sheets: { ชื่อชีต: [[แถว...]] }, meta: { sharedStrings, appName, creator } }
// =============================================================

async function unzip(buf) {
  const u8 = new Uint8Array(buf);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  // หา End of Central Directory จากท้ายไฟล์
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("ไม่ใช่ไฟล์ zip/xlsx");
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  const files = new Map();
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error("โครงสร้าง zip ไม่ถูกต้อง");
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nameLen));
    const lName = dv.getUint16(local + 26, true);
    const lExtra = dv.getUint16(local + 28, true);
    const start = local + 30 + lName + lExtra;
    files.set(name, { method, data: u8.subarray(start, start + csize) });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return {
    names: [...files.keys()],
    async text(name) {
      const f = files.get(name);
      if (!f) return null;
      if (f.method === 0) return dec.decode(f.data);
      if (f.method !== 8) throw new Error(`ไม่รองรับการบีบอัดแบบ ${f.method}`);
      if (typeof DecompressionStream === "undefined") throw new Error("เบราว์เซอร์นี้เปิดไฟล์ Excel ที่ถูกบีบอัดไม่ได้ ลองใช้ Chrome, Edge, Firefox หรือ Safari รุ่นใหม่");
      const stream = new Blob([f.data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return new Response(stream).text();
    },
  };
}

const parseXml = (text) => {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.getElementsByTagName("parsererror").length) throw new Error("XML ในไฟล์เสีย");
  return doc;
};
const byTag = (node, tag) => [...node.getElementsByTagNameNS("*", tag)];
const colIndex = (ref) => {
  const letters = /^[A-Z]+/.exec(ref)?.[0] ?? "A";
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};
const resolvePath = (target) => (target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\//, "")}`);

export async function readXlsx(buf) {
  const zip = await unzip(buf);
  const shared = [];
  const ssText = await zip.text("xl/sharedStrings.xml");
  if (ssText) {
    for (const si of byTag(parseXml(ssText), "si")) shared.push(byTag(si, "t").map((t) => t.textContent).join(""));
  }
  const wb = parseXml(await zip.text("xl/workbook.xml") ?? "");
  const rels = parseXml(await zip.text("xl/_rels/workbook.xml.rels") ?? "");
  const relMap = new Map(byTag(rels, "Relationship").map((r) => [r.getAttribute("Id"), r.getAttribute("Target")]));

  const sheets = {};
  for (const s of byTag(wb, "sheet")) {
    const rid = s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id") ?? s.getAttribute("r:id");
    const target = relMap.get(rid);
    if (!target) continue;
    const xml = await zip.text(resolvePath(target));
    if (!xml) continue;
    const rows = [];
    for (const row of byTag(parseXml(xml), "row")) {
      const r = Number(row.getAttribute("r")) - 1;
      const cells = [];
      for (const c of byTag(row, "c")) {
        const t = c.getAttribute("t");
        const v = byTag(c, "v")[0]?.textContent;
        let val = null;
        if (t === "s") val = shared[Number(v)] ?? "";
        else if (t === "inlineStr") val = byTag(c, "t").map((x) => x.textContent).join("");
        else if (t === "str" || t === "e") val = v ?? "";
        else if (t === "b") val = v === "1";
        else if (v !== undefined && v !== "") val = Number(v);
        cells[colIndex(c.getAttribute("r") ?? "")] = val;
      }
      rows[Number.isFinite(r) && r >= 0 ? r : rows.length] = cells;
    }
    sheets[s.getAttribute("name")] = rows;
  }

  const app = await zip.text("docProps/app.xml");
  const core = await zip.text("docProps/core.xml");
  return {
    sheets,
    meta: {
      sharedStrings: !!ssText,
      appName: app ? byTag(parseXml(app), "Application")[0]?.textContent ?? "" : "",
      creator: core ? byTag(parseXml(core), "creator")[0]?.textContent ?? "" : "",
    },
  };
}

/** เลขวันที่ของ Excel → Date (เวลาท้องถิ่น) */
export function fromExcelDate(v) {
  if (v instanceof Date) return v;
  if (typeof v === "number" && Number.isFinite(v)) {
    const ms = (v - 25569) * 86400000;
    const d = new Date(ms);
    return new Date(ms + d.getTimezoneOffset() * 60000);
  }
  if (typeof v === "string" && v.trim()) {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}
