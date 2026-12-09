// =============================================================
// sim-convert.js — แปลงฉากจำลอง 3 มิติของบท ESP32 ให้ใช้บอร์ด Arduino UNO R3
//
// ESP32 เสียบคร่อมเบรดบอร์ด ส่วน UNO วางบนโต๊ะด้านหลังเบรดบอร์ด จึง:
//   1) หาว่ารูไหนของเบรดบอร์ดเคยต่อกับขา ESP32 ขาใด (ตาม circuit.board.row / flip / dual)
//   2) สายที่ปลายอยู่ในแถวของขานั้น → ย้ายปลายสายไปเสียบหัวต่อ UNO ขาที่ตรงกัน ("U:D2")
//      ถ้าแถวนั้นมีขาชิ้นส่วนเสียบอยู่ด้วย → เพิ่มสายจาก UNO มาเสียบรูที่ขา ESP32 เคยอยู่แทน
//   3) แปลงเลขขาในชิ้นส่วน อินพุต เส้นทางกระแส และสคริปต์จำลองตาม pinMap
//
// pinMap: { เลข GPIO ของ ESP32: เลขขา UNO } เช่น { 25: 9, 34: "A0" } (ขาที่ไม่ระบุใช้เลขเดิม)
// =============================================================
import { ESP32_PINS } from "../../engine/esp32-pins.js";

const UNO_GPIO = (v) => (typeof v === "string" ? 14 + Number(v.slice(1)) : v);   // "A0" → 14
const unoPinId = (n) => (n >= 14 && n <= 19 ? `A${n - 14}` : `D${n}`);
// ฟังก์ชันของตัวจำลองที่รับเลขขาเป็นพารามิเตอร์แรก
const PIN_FNS = new Set(["pinMode", "digitalWrite", "digitalRead", "analogRead", "analogWrite", "touchRead", "dhtReadTemp", "dhtReadHum",
  "tone", "noTone", "pulseIn", "servoAttach", "servoWrite", "servoAngle", "servoAttached", "setInput", "getInput", "pinState", "ledcAttach", "ledcWrite"]);

// text: [[เดิม, ใหม่]] แทนข้อความที่สคริปต์พิมพ์ออก Serial/LCD • lines: { เลขบรรทัด: action } เขียนขั้นตอนใหม่ (ใช้เลขขา UNO)
// script: สคริปต์ใหม่ทั้งชุด (ใช้เลขขา UNO) สำหรับบทที่เขียนโค้ดใหม่
// merge: { shift } รวมเบรดบอร์ด 2 แผ่นของบท ESP32 เป็นแผ่นเดียว (UNO ไม่ได้เสียบคร่อมบอร์ด จึงไม่ต้องใช้ 2 แผ่น)
//   ชิ้นส่วนบนแผ่น 1 เลื่อนแถวไป shift แถว เพื่อไม่ให้ชนกับชิ้นส่วนของแผ่น 2
export function unoSim(base, { pinMap = {}, power = {}, camera, edit, text = [], lines = {}, script, merge } = {}) {
  if (!base) return null;
  const mapG = (g) => (typeof g === "number" ? UNO_GPIO(pinMap[g] ?? g) : g);
  const c = structuredCloneLite(base.circuit ?? {});
  const row0 = c.board?.row ?? 5;
  const flip = !!c.board?.flip;
  const dual = (c.breadboard?.count ?? 1) === 2;

  // ---------- 1) รู → ขา ESP32 ----------
  const HOLE = /^(?:([12]):)?([a-j])(\d+)$/;
  function espPinAt(ref) {
    const m = HOLE.exec(ref);
    if (!m) return null;
    const plate = m[1] ?? "1", col = m[2], row = Number(m[3]);
    const left = "abcde".includes(col);
    let side;
    if (dual) side = plate === "1" && !left ? "R" : plate === "2" && left ? "L" : null;
    else if (m[1] === "2") side = null;
    else side = flip ? (left ? "L" : "R") : (left ? "R" : "L");
    if (!side) return null;
    const index = flip ? row0 + 14 - row : row - row0;
    if (index < 0 || index > 14) return null;
    const pin = ESP32_PINS.find((p) => p.side === side && p.index === index);
    if (!pin) return null;
    // รูที่ขา ESP32 เสียบอยู่จริง: dual = 1:j / 2:a, เดี่ยว = b / j
    const pinCol = dual ? (side === "R" ? "j" : "a") : (left ? "b" : "j");
    const pre = dual ? `${plate}:` : "";
    return { pin, strip: `${pre}${left ? "L" : "R"}${row}`, pinHole: `${pre}${pinCol}${row}` };
  }

  let gndNext = 0;
  const GNDS = ["GND2", "GND3", "GND1"];
  function unoPinFor(espPin) {
    if (espPin.gpio !== null && espPin.gpio !== undefined) return unoPinId(mapG(espPin.gpio));
    if (espPin.label === "GND") return GNDS[gndNext++ % GNDS.length];
    if (espPin.label === "3V3") return power["3V3"] ?? "5V";
    if (espPin.label === "VIN") return "5V";
    return null;
  }

  // ---------- 2) รวบรวมการใช้งานแต่ละแถว ----------
  const strips = new Map();   // strip → { esp, wires:[{w, end}], parts: n, pinHole }
  const use = (ref) => {
    const hit = typeof ref === "string" ? espPinAt(ref) : null;
    if (!hit) return null;
    if (!strips.has(hit.strip)) strips.set(hit.strip, { esp: hit.pin, wires: [], parts: 0, pinHole: hit.pinHole });
    return strips.get(hit.strip);
  };
  for (const w of c.wires ?? []) for (const end of ["from", "to"]) use(w[end])?.wires.push({ w, end });
  const holeFields = (p) => [p.from, p.to, p.anode, p.cathode, p.plus, p.minus, p.at, ...(p.pins ?? [])].filter((h) => typeof h === "string");
  for (const p of c.parts ?? []) for (const h of holeFields(p)) { const s = use(h); if (s) s.parts++; }

  const extraWires = [];
  for (const [key, s] of strips) {
    const uno = unoPinFor(s.esp);
    if (!uno) { s.dead = true; continue; }
    const many = s.wires.length > 1 && s.esp.label !== "GND";
    if (!s.parts && !many) {
      // ย้ายปลายสายไปเสียบที่ UNO
      s.wires.forEach(({ w, end }, i) => { w[end] = `U:${i === 0 ? uno : unoPinFor(s.esp)}`; });
      s.uno = `U:${uno}`;
    } else {
      // แถวมีขาชิ้นส่วนอยู่ → เดินสายจาก UNO มาที่รูที่ขา ESP32 เคยเสียบ
      const id = `uw_${key.replace(/\W/g, "")}`;
      extraWires.push({ id, from: `U:${uno}`, to: s.pinHole, color: wireColor(s.esp) });
      s.uno = `U:${uno}`;
      s.bridge = id;
    }
  }
  c.wires = [...(c.wires ?? []), ...extraWires];

  // ---------- 3) เลขขาในชิ้นส่วน / เส้นทางกระแส / อินพุต ----------
  for (const p of c.parts ?? []) {
    if (typeof p.gpio === "number") p.gpio = mapG(p.gpio);
    else if (p.gpio && typeof p.gpio === "object") for (const k of Object.keys(p.gpio)) p.gpio[k] = mapG(p.gpio[k]);
  }
  for (const f of c.flows ?? []) {
    if (typeof f.gpio === "number") f.gpio = mapG(f.gpio);
    f.path = f.path.flatMap((ref) => {
      const hit = typeof ref === "string" ? espPinAt(ref) : null;
      const s = hit && strips.get(hit.strip);
      if (!s || s.dead) return [ref];
      return s.bridge ? [s.uno, s.bridge, ref] : [s.uno];
    });
  }
  c.board = { type: "uno", at: { row: row0 + 7 } };
  if (merge && dual) mergePlates(c, merge.shift ?? 0);

  const relabel = (t) => (typeof t === "string" ? t.replace(/\bD(\d{1,2})\b/g, (m, n) => unoPinId(mapG(Number(n)))).replace(/GPIO (\d+)/g, (m, n) => unoPinId(mapG(Number(n)))) : t);
  const out = {
    ...base,
    camera: camera ?? defaultCamera(base.camera),
    circuit: c,
    watch: (base.watch ?? []).map(mapG),
    inputs: (base.inputs ?? []).map((i) => ({ ...i, gpio: mapG(i.gpio), label: relabel(i.label) })),
    labels: base.labels && {
      ...base.labels,
      pins: (base.labels.pins ?? []).map((id) => {
        const p = ESP32_PINS.find((x) => x.id === id);
        if (!p) return null;
        return p.gpio !== null ? unoPinId(mapG(p.gpio)) : p.label === "GND" ? "GND2" : p.label === "3V3" ? (power["3V3"] ?? "5V") : p.label === "VIN" ? "5V" : null;
      }).filter(Boolean),
    },
    script: script ?? (base.script && wrapScript(base.script, mapG, text, lines)),
  };
  if (edit) edit(out);
  return out;
}

function mergePlates(c, shift) {
  const fix = (ref) => {
    if (typeof ref !== "string") return ref;
    let m = /^1:([a-j])(\d+)$/.exec(ref);
    if (m) return `${m[1]}${Number(m[2]) + shift}`;
    // รางไฟไม่เลื่อนแถว (รางต่อถึงกันตลอดแนว และบางแถวของรางไม่มีรู)
    m = /^1:([AJ][+-]):(\d+)$/.exec(ref);
    if (m) return `${m[1]}:${m[2]}`;
    return ref.replace(/^2:/, "");
  };
  for (const p of c.parts ?? []) for (const k of ["from", "to", "anode", "cathode", "plus", "minus", "at"]) if (typeof p[k] === "string") p[k] = fix(p[k]);
  for (const p of c.parts ?? []) if (Array.isArray(p.pins)) p.pins = p.pins.map(fix);
  for (const w of c.wires ?? []) { w.from = fix(w.from); w.to = fix(w.to); }
  for (const f of c.flows ?? []) f.path = f.path.map(fix);
  c.breadboard = { ...c.breadboard, count: 1 };
}

function wireColor(p) {
  if (p.label === "GND") return "black";
  if (p.kind === "power") return "red";
  return "orange";
}

// สคริปต์จำลองเรียก sim.digitalWrite(25, …) ด้วยเลขขา ESP32 → แปลงเป็นเลขขา UNO ก่อนส่งให้ตัวจำลอง
function wrapScript(script, mapG, text, lines) {
  const wrap = (steps) => steps?.map((s) => {
    if (s.line in lines) return { ...s, action: lines[s.line] };
    return s.action ? { ...s, action: (sim) => s.action(proxy(sim, mapG, text)) } : s;
  });
  return { ...script, setup: wrap(script.setup), loop: wrap(script.loop) };
}
const PRINT_FNS = new Set(["serialPrint", "serialPrintln", "lcdPrint", "oledPrint"]);
function proxy(sim, mapG, text) {
  const swap = (v) => (typeof v === "string" ? text.reduce((acc, [a, b]) => acc.split(a).join(b), v) : v);
  return new Proxy(sim, {
    get(t, k) {
      const v = t[k];
      if (typeof v !== "function") return v;
      if (PIN_FNS.has(k)) return (g, ...a) => v.call(t, mapG(g), ...a);
      if (PRINT_FNS.has(k)) return (x, ...a) => v.call(t, swap(x), ...a);
      return v.bind(t);
    },
  });
}

// มุมกล้องเดิมมองเฉพาะเบรดบอร์ด → ถอยออกและยกสูงขึ้นให้เห็นบอร์ด UNO ด้านหลังด้วย
function defaultCamera(cam) {
  const pos = cam?.position ?? [8, 92, 92], tgt = cam?.target ?? [4, 0, 2];
  return { position: [pos[0], pos[1] * 1.3 + 20, pos[2] * 1.05 + 10], target: [tgt[0], tgt[1] - 4, tgt[2] - 32] };
}

// คัดลอกข้อมูลวงจร (ไม่มีฟังก์ชัน) แบบลึก
function structuredCloneLite(v) {
  return JSON.parse(JSON.stringify(v));
}
