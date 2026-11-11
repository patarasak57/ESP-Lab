// =============================================================
// adapt.js — สร้างบทฉบับ Arduino UNO R3 จากบทฉบับ ESP32
// เลขบทในข้อความเดิมแปลงเป็นเลขฉบับ UNO อัตโนมัติ ข้อความใหม่ให้เขียน "บทที่ #4" (เลขฉบับ UNO)
// เขียนเฉพาะจุดที่ต่าง: replace = แทนข้อความ (ทุกข้อต้องเจออย่างน้อย 1 ครั้ง ไม่งั้นแจ้งข้อผิดพลาด
// เพื่อไม่ให้ฉบับ UNO เพี้ยนเงียบ ๆ เมื่อบทต้นฉบับถูกแก้), ค่าอื่นใน over แทนที่ทั้งก้อน
// ฉบับ UNO ไม่ใช้ฉากจำลอง 3 มิติของ ESP32 (sim = null) เพราะโมเดลเป็นบอร์ด ESP32
// =============================================================

// เลขบท ESP32 → เลขบทฉบับ UNO (บทที่ไม่มีในฉบับ UNO จะแจ้งข้อผิดพลาด ให้เขียนข้อความใหม่ในบทนั้นเอง)
export const UNO_ID = {
  "02": "01", "03": "02", "04": "03", "05": "04", "06": "05", "07": "06", "09": "07", "10": "08", "11": "09",
  "12": "10", "13": "11", "14": "12", "15": "13", "16": "14", "18": "15", "19": "16", "20": "17", "21": "18", "22": "19",
};

// แทนข้อความที่ใช้ร่วมกันทุกบท (ไม่บังคับว่าต้องเจอ) ทำหลังข้อความเฉพาะของบท
const COMMON = [
  ["ESP32 DevKit V1 × 1", "Arduino UNO R3 + สาย USB × 1"],
  [/GPIO (\d+)/, (m, n) => `D${n}`],
  ["ขา GPIO", "ขาดิจิทัล"],
];

export function adapt(base, { replace = [], edit, ...over }) {
  const hits = replace.map(() => 0);
  const unmapped = new Set();
  // ข้อความที่เขียนใหม่ใช้ "บทที่ #4" = เลขบทฉบับ UNO แล้ว (ไม่แปลงซ้ำ)
  const renumber = (s) => s.replace(/บทที่ (\d+)/g, (m, n) => {
    const id = UNO_ID[String(n).padStart(2, "0")];
    if (!id) { unmapped.add(n); return m; }
    return `บทที่ ${Number(id)}`;
  }).replace(/(บทที่ |และ |, )#(\d{1,2})(?![0-9a-fA-F])/g, "$1$2");
  const common = (s) => COMMON.reduce((acc, [from, to]) => (from instanceof RegExp
    ? acc.replace(new RegExp(from.source, "g"), to) : acc.split(from).join(to)), s);
  const swap = (s) => replace.reduce((acc, [from, to], i) => {
    if (from instanceof RegExp) {
      const re = new RegExp(from.source, from.flags.includes("g") ? from.flags : from.flags + "g");
      return acc.replace(re, (...m) => { hits[i]++; return typeof to === "function" ? to(...m) : m[0].replace(new RegExp(from.source, from.flags.replace("g", "")), to); });
    }
    const parts = acc.split(from);
    hits[i] += parts.length - 1;
    return parts.join(to);
  }, s);
  const walk = (v) => {
    if (typeof v === "string") return renumber(common(swap(v)));
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype) {
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    }
    return v;
  };
  // ส่วนที่ over เขียนใหม่ทั้งก้อน (เช่น code) ไม่ต้องแปลงข้อความ
  const rest = Object.fromEntries(Object.entries(base).filter(([k]) => k !== "sim" && !(k in over)));
  const out = { ...walk(rest), sim: null, board: "uno", ...over };
  const missing = replace.filter((_, i) => hits[i] === 0).map(([f]) => String(f).slice(0, 60));
  if (unmapped.size) throw new Error(`บท UNO ${over.id ?? base.id}: อ้างถึงบทที่ ${[...unmapped].join(", ")} ซึ่งไม่มีในฉบับ UNO`);
  if (missing.length) throw new Error(`บท UNO ${over.id ?? base.id}: ไม่พบข้อความที่จะแทน → ${missing.join(" | ")}`);
  if (edit) edit(out);
  return out;
}
