// =============================================================
// kit.js — ตัวช่วยเขียนบทเซนเซอร์จากชุดคิต (บทฉบับ UNO ที่ไม่มีต้นฉบับ ESP32)
//
// วงจรมาตรฐานของบทกลุ่มนี้: UNO วางหลังเบรดบอร์ด (แถว 12) โมดูลเซนเซอร์เสียบหัวเข็มที่คอลัมน์ j
// สายจาก UNO มาเสียบคอลัมน์ g แถวเดียวกับขาโมดูล (f–j ต่อถึงกัน) • LED อยู่ฝั่ง a–e ใช้ราง − ฝั่ง a
// =============================================================

/** เลขบรรทัด (เริ่มที่ 1) ของบรรทัดแรกที่มีข้อความ text — ใช้ผูกคำอธิบายและสคริปต์จำลองกับโค้ด
 *  เพื่อให้แก้โค้ดแล้วเลขบรรทัดไม่เพี้ยน (หาไม่เจอหรือเจอซ้ำ = แจ้งข้อผิดพลาด) */
export function lineFinder(src) {
  const lines = src.split("\n");
  return (text, nth = 1) => {
    let seen = 0;
    for (let i = 0; i < lines.length; i++) if (lines[i].includes(text) && ++seen === nth) return i + 1;
    throw new Error(`ไม่พบบรรทัดที่มี "${text}" (ครั้งที่ ${nth})`);
  };
}

const COLORS = { VCC: "red", GND: "black", DO: "yellow", OUT: "yellow", AO: "green", CLK: "blue", DAT: "yellow", RST: "purple", S: "green", "+": "red", "-": "black" };

/**
 * สร้างวงจร: modules = [{ id, variant, name, row (ขาแรก), pinNames: ["VCC", "GND", "DO", "AO"],
 *                          pins: [ขา UNO ของแต่ละขาโมดูล เช่น "5V", "GND2", "D2", "A0" หรือ null = ไม่ต่อ] }]
 * leds = [{ id, pin (ขาดิจิทัล), row, color }] • gndRow = แถวรางไฟ − ที่สาย GND จาก UNO มาเสียบ
 * คืน { circuit, wiringTable }
 */
export function kitCircuit({ modules, leds = [], rows = 30, gndRow = 26 }) {
  const parts = [];
  const wires = [];
  const flows = [];
  const table = [];
  for (const [n, m] of modules.entries()) {
    const mPins = m.pins.map((_, i) => `j${m.row + i}`);
    parts.push({ id: m.id, type: "module", variant: m.variant, threshold: m.threshold, pins: mPins });
    table.push({ device: m.name, pin: m.pinNames.join(" / "), to: mPins.join(" / ") });
    m.pins.forEach((uno, i) => {
      if (!uno) return;                         // ขาที่ไม่ได้ใช้ (เช่น DO ของบทที่อ่านแค่ AO)
      const row = m.row + i;
      const kind = m.pinNames[i];
      const color = COLORS[kind] ?? "orange";
      wires.push({ id: `m${n}_${i}`, from: `U:${uno}`, to: `g${row}`, color, height: 10 + i * 2 });
      table.push({ device: `สาย${WIRE_TH[color]}`, pin: `ขา ${unoLabel(uno)} ของ UNO`, to: `g${row} (${kind})`, wire: WIRE_HEX[color] });
    });
  }
  if (leds.length) {
    if (gndRow % 6 === 3) throw new Error(`gndRow ${gndRow}: แถวนี้ไม่มีรูบนรางไฟ`);
    wires.push({ id: "gnd", from: "U:GND1", to: `A-:${gndRow}`, color: "black", height: 6 });
    for (const l of leds) {
      const k = l.row + 4;
      if (k % 6 === 3 || k === gndRow) throw new Error(`LED ${l.id}: ราง − แถว ${k} ใช้ไม่ได้`);
      parts.push(
        { id: `${l.id}_r`, type: "resistor", ohms: 220, from: `c${l.row}`, to: `c${l.row + 3}` },
        { id: l.id, type: "led", color: l.color, anode: `d${l.row + 3}`, cathode: `d${k}`, gpio: l.pin },
      );
      wires.push(
        { id: `${l.id}_w`, from: `U:D${l.pin}`, to: `a${l.row}`, color: "orange" },
        { id: `${l.id}_k`, from: `b${k}`, to: `A-:${k}`, color: "black" },
      );
      flows.push({ gpio: l.pin, path: [`U:D${l.pin}`, `${l.id}_w`, `a${l.row}`, `${l.id}_r`, l.id, `${l.id}_k`, "gnd", "U:GND1"] });
      table.push(
        { device: "ตัวต้านทาน 220 Ω", pin: "2 ขา", to: `c${l.row} → c${l.row + 3}` },
        { device: `LED ${LED_TH[l.color] ?? ""}`.trim(), pin: "ขายาว (+) / ขาสั้น (−)", to: `d${l.row + 3} / d${k}` },
        { device: "สายส้ม", pin: `ขา ${l.pin} ของ UNO`, to: `a${l.row}`, wire: WIRE_HEX.orange },
        { device: "สายดำ", pin: `b${k}`, to: "ราง − ฝั่ง a", wire: WIRE_HEX.black },
      );
    }
    table.push({ device: "สายดำ", pin: "ขา GND (ข้างขา 13) ของ UNO", to: "ราง − ฝั่ง a", wire: WIRE_HEX.black });
  }
  return {
    circuit: { breadboard: { rows }, board: { type: "uno", at: { row: 12 } }, parts, wires, flows },
    wiringTable: table,
  };
}

const unoLabel = (p) => (/^GND/.test(p) ? "GND" : p.replace(/^D/, ""));
const WIRE_TH = { red: "แดง", black: "ดำ", yellow: "เหลือง", green: "เขียว", blue: "น้ำเงิน", purple: "ม่วง", orange: "ส้ม" };
const WIRE_HEX = { red: "#e5484d", black: "#222222", yellow: "#f2c21b", green: "#30a46c", blue: "#3e63dd", purple: "#8e4ec6", orange: "#f08a24" };
const LED_TH = { red: "แดง", green: "เขียว", yellow: "เหลือง", blue: "น้ำเงิน" };

export const KIT_CAMERA = { position: [10, 200, 215], target: [8, 0, 12] };
