// =============================================================
// highlight.js — syntax highlight สำหรับโค้ด Arduino (C++) แบบเบา ๆ เขียนเอง
// คืนค่าเป็น array ของ HTML ทีละบรรทัด (เพื่อให้ไฮไลต์บรรทัดที่กำลังรันได้)
// =============================================================
const KEYWORDS = new Set(("if else for while do switch case default break continue return " +
  "const static volatile struct class public private new delete sizeof true false nullptr " +
  "include define").split(" "));
const TYPES = new Set(("void int long short char float double bool boolean byte word unsigned signed " +
  "uint8_t uint16_t uint32_t int8_t int16_t int32_t size_t String auto").split(" "));
const CONSTS = new Set(("HIGH LOW INPUT OUTPUT INPUT_PULLUP INPUT_PULLDOWN LED_BUILTIN " +
  "A0 T0 T1 T2 T3 T4 T5 T6 T7 T8 T9 Serial").split(" "));

const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const span = (cls, s) => `<span class="tok-${cls}">${esc(s)}</span>`;

// ลำดับสำคัญ: comment → string → preprocessor → number → identifier
const TOKEN = /(\/\/.*$)|(\/\*.*?(?:\*\/|$))|("(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?)|(^\s*#\s*\w+)|(\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?[fFuUlL]*\b)|([A-Za-z_]\w*)/g;

export function highlightLines(source) {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  let inBlock = false;
  return lines.map((line) => {
    let out = "";
    let rest = line;
    // ต่อจาก block comment ของบรรทัดก่อน
    if (inBlock) {
      const end = rest.indexOf("*/");
      if (end === -1) return span("comment", rest);
      out += span("comment", rest.slice(0, end + 2));
      rest = rest.slice(end + 2);
      inBlock = false;
    }
    let last = 0;
    rest.replace(TOKEN, (m, lc, bc, str, pre, num, id, offset) => {
      out += esc(rest.slice(last, offset));
      last = offset + m.length;
      if (lc) out += span("comment", m);
      else if (bc) { out += span("comment", m); if (!m.endsWith("*/")) inBlock = true; }
      else if (str) out += span("string", m);
      else if (pre) out += span("pre", m);
      else if (num) out += span("number", m);
      else if (id) {
        const nextChar = rest.slice(offset + m.length).trimStart()[0];
        if (KEYWORDS.has(m)) out += span("keyword", m);
        else if (TYPES.has(m)) out += span("type", m);
        else if (CONSTS.has(m) || /^[A-Z][A-Z0-9_]+$/.test(m)) out += span("const", m);
        else if (nextChar === "(") out += span("func", m);
        else out += esc(m);
      }
      return m;
    });
    out += esc(rest.slice(last));
    return out;
  });
}
