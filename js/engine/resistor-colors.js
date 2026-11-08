// =============================================================
// resistor-colors.js — รหัสสีตัวต้านทาน (ใช้ทั้งโมเดล 3 มิติและเครื่องมือ 2 มิติ)
// ไม่ขึ้นกับ three.js เพื่อให้หน้าเครื่องมือโหลดเบา
// =============================================================
export const RESISTOR_COLORS = [
  { name: "ดำ", en: "black", hex: "#1b1b1b", digit: 0, mult: 1 },
  { name: "น้ำตาล", en: "brown", hex: "#7a4a22", digit: 1, mult: 10, tol: 1 },
  { name: "แดง", en: "red", hex: "#d42a2a", digit: 2, mult: 100, tol: 2 },
  { name: "ส้ม", en: "orange", hex: "#ef7a1a", digit: 3, mult: 1e3 },
  { name: "เหลือง", en: "yellow", hex: "#f2cf1d", digit: 4, mult: 1e4 },
  { name: "เขียว", en: "green", hex: "#2e9a45", digit: 5, mult: 1e5, tol: 0.5 },
  { name: "น้ำเงิน", en: "blue", hex: "#2558c9", digit: 6, mult: 1e6, tol: 0.25 },
  { name: "ม่วง", en: "violet", hex: "#8040c0", digit: 7, mult: 1e7, tol: 0.1 },
  { name: "เทา", en: "gray", hex: "#8a8a8a", digit: 8, mult: 1e8, tol: 0.05 },
  { name: "ขาว", en: "white", hex: "#f4f4f4", digit: 9, mult: 1e9 },
];
export const GOLD = { name: "ทอง", en: "gold", hex: "#c9a23a", mult: 0.1, tol: 5 };
export const SILVER = { name: "เงิน", en: "silver", hex: "#b8bcc2", mult: 0.01, tol: 10 };

export const DIGIT_COLORS = RESISTOR_COLORS;
export const MULT_COLORS = [...RESISTOR_COLORS, GOLD, SILVER];
export const TOL_COLORS = [...RESISTOR_COLORS.filter((c) => c.tol !== undefined), GOLD, SILVER];

export const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];

/** แปลงค่าความต้านทานเป็นแถบสี 4 แถบ (2 หลัก + ตัวคูณ + ±5%) */
export function resistorBands(ohms) {
  if (!(ohms > 0)) throw new Error("ค่าความต้านทานต้องมากกว่า 0");
  let exp = Math.floor(Math.log10(ohms)) - 1;
  let two = Math.round(ohms / 10 ** exp);
  if (two >= 100) { two = Math.round(two / 10); exp++; }
  const d1 = Math.floor(two / 10), d2 = two % 10;
  const mult = exp >= 0 ? RESISTOR_COLORS[exp] : exp === -1 ? GOLD : SILVER;
  return [RESISTOR_COLORS[d1], RESISTOR_COLORS[d2], mult, GOLD];
}

/** ค่าที่แถบสีแทน (รองรับ 4 และ 5 แถบ) → { ohms, tol } */
export function bandsValue(bands) {
  const digits = bands.slice(0, bands.length - 2);
  const mult = bands[bands.length - 2];
  const tol = bands[bands.length - 1];
  const base = digits.reduce((n, c) => n * 10 + c.digit, 0);
  return { ohms: +(base * mult.mult).toPrecision(6), tol: tol.tol };
}

export function formatOhms(ohms) {
  const f = (v) => +v.toPrecision(3);
  if (ohms >= 1e6) return `${f(ohms / 1e6)} MΩ`;
  if (ohms >= 1e3) return `${f(ohms / 1e3)} kΩ`;
  return `${f(ohms)} Ω`;
}

/** ค่ามาตรฐาน E12 ที่ใกล้ที่สุดซึ่ง ≥ ohms */
export function e12AtLeast(ohms) {
  for (let d = Math.floor(Math.log10(ohms)) - 1; d < 9; d++) {
    for (const b of E12) { const v = b * 10 ** d; if (v >= ohms - 1e-9) return +v.toPrecision(3); }
  }
  return ohms;
}

/** SVG ของตัวต้านทานพร้อมแถบสี */
export function resistorSvg(bands, { width = 300, title = "" } = {}) {
  const n = bands.length;
  const body = n === 5 ? "#8fb3d9" : "#dcc69c";
  const xs = n === 5 ? [92, 116, 140, 164, 214] : [96, 124, 152, 206];
  return `<svg viewBox="0 0 300 90" width="${width}" role="img" aria-label="${title || "ตัวต้านทาน แถบสี " + bands.map((b) => b.name).join(" ")}" class="resistor-svg">
    <line x1="0" y1="45" x2="300" y2="45" stroke="#9aa1a8" stroke-width="5" stroke-linecap="round"/>
    <path d="M62 20 Q62 12 76 12 L98 12 Q106 12 110 18 L190 18 Q194 12 202 12 L224 12 Q238 12 238 20 L238 70 Q238 78 224 78 L202 78 Q194 78 190 72 L110 72 Q106 78 98 78 L76 78 Q62 78 62 70 Z"
      fill="${body}" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/>
    ${bands.map((b, i) => {
      const tall = xs[i] < 112 || xs[i] > 188;
      const y = tall ? 12 : 18, h = tall ? 66 : 54;
      return `<rect x="${xs[i] - 6}" y="${y}" width="13" height="${h}" fill="${b.hex}" stroke="rgba(0,0,0,.18)"/>`;
    }).join("")}
    <path d="M70 22 Q150 16 230 22" stroke="rgba(255,255,255,.35)" stroke-width="4" fill="none" stroke-linecap="round"/>
  </svg>`;
}
