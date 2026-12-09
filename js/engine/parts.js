// =============================================================
// parts.js — ชิ้นส่วน 3 มิติแบบ procedural (สร้างจาก geometry ของ Three.js ไม่ใช้ไฟล์ .glb)
// หน่วย: มิลลิเมตร  แกน: x = ความยาว, y = ขึ้นบน, z = ความกว้าง
//
// ทุกฟังก์ชันสร้างชิ้นส่วนคืนค่า "part" รูปแบบเดียวกัน:
//   {
//     kind:      "esp32" | "led" | ...,
//     object:    THREE.Group           ← ใส่ลงฉากด้วย view.add(part.object)
//     pickables: [{ mesh, info }]      ← ลงทะเบียนด้วย view.registerPickable(mesh, info)
//     pins:      [{ id, data, top, tip }]  (ถ้ามี) ตำแหน่งปลายขาในพิกัดของ part
//     ...ฟังก์ชันเปลี่ยนสถานะเฉพาะชิ้น เช่น setOnboardLed()
//   }
// ดูวิธีเพิ่มชิ้นส่วนใหม่ใน README
// =============================================================
import * as THREE from "three";
import { ESP32_PINS } from "./esp32-pins.js";
import { UNO_PINS } from "./uno-pins.js";
import { resistorBands, formatOhms, GOLD } from "./resistor-colors.js";
export { RESISTOR_COLORS, GOLD, SILVER, resistorBands, formatOhms } from "./resistor-colors.js";

// ---------------- ตัวช่วยกลาง ----------------
const matCache = new Map();
/** วัสดุที่ใช้ซ้ำ (ลดจำนวน material ที่ต้องคอมไพล์) */
export function material(name) {
  if (matCache.has(name)) return matCache.get(name);
  const M = (o) => new THREE.MeshStandardMaterial(o);
  const defs = {
    pcbBlack:   () => M({ color: 0x15171a, roughness: 0.55, metalness: 0.05 }),
    pcbModule:  () => M({ color: 0x1c2333, roughness: 0.5 }),
    shield:     () => M({ color: 0xc9cdd3, roughness: 0.32, metalness: 1 }),
    gold:       () => M({ color: 0xd9a93a, roughness: 0.28, metalness: 1 }),
    solder:     () => M({ color: 0xd5d8dd, roughness: 0.22, metalness: 1 }),
    plastic:    () => M({ color: 0x141414, roughness: 0.7 }),
    chip:       () => M({ color: 0x1b1b1d, roughness: 0.45 }),
    capTan:     () => M({ color: 0xb48a5a, roughness: 0.6 }),
    silver:     () => M({ color: 0xb8bcc2, roughness: 0.35, metalness: 0.9 }),
  };
  const m = (defs[name] ?? (() => M({ color: 0xff00ff })))();
  matCache.set(name, m);
  return m;
}

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof mat === "string" ? material(mat) : mat);
  m.position.set(x, y, z);
  return m;
}

function roundedRect(w, d, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** แผ่น PCB มุมมน หนา t จุดศูนย์กลางที่ y = 0 */
function pcbSlab(w, d, t, r, mat) {
  const g = new THREE.ExtrudeGeometry(roundedRect(w, d, r), { depth: t, bevelEnabled: false, curveSegments: 4 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -t / 2, 0);
  return new THREE.Mesh(g, typeof mat === "string" ? material(mat) : mat);
}

/** แผ่นภาพวาดจาก canvas วางราบบนผิว (ใช้ทำลายสกรีน) */
function decal(canvas, w, d, y, { anisotropy = 4 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.renderOrder = 1;
  return mesh;
}

/** กล่องโปร่งใสสำหรับรับการแตะ (ใหญ่กว่าชิ้นจริงเพื่อให้แตะด้วยนิ้วง่าย) — ไม่ถูกวาด */
const hitMat = new THREE.MeshBasicMaterial({ visible: false });
function hitBox(w, h, d, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hitMat);
  m.position.set(x, y, z);
  m.visible = false;
  return m;
}

/** โหลดฟอนต์ที่ใช้วาดลายสกรีนก่อนสร้างชิ้นส่วน (ไม่งั้นจะได้ฟอนต์สำรอง) */
export async function preloadPartFonts() {
  try {
    await Promise.all([
      document.fonts.load('600 40px "IBM Plex Mono"'),
      document.fonts.load('600 40px "IBM Plex Sans Thai"'),
    ]);
  } catch { /* ใช้ฟอนต์สำรอง */ }
}

const coarse = () => matchMedia("(pointer: coarse)").matches;

// =============================================================
// ESP32 DevKit V1 (30 ขา)
// =============================================================
export const ESP32_DIMS = {
  length: 51.5, width: 28.3, thickness: 1.6,
  pitch: 2.54, rowZ: 12.7, pinX0: -16.0,
  pinTop: 1.3, pinTip: -8.2,
};

/**
 * @param {object} o
 *   position: [x,y,z]   ตำแหน่งจุดศูนย์กลาง PCB
 *   rotationY: number   หมุนรอบแกนตั้ง (เรเดียน)
 *   color: number       สี PCB (ค่าเริ่มต้นดำ)
 */
export function createESP32DevKit(o = {}) {
  const D = ESP32_DIMS;
  const L = D.length, W = D.width, T = D.thickness;
  const top = T / 2;
  const g = new THREE.Group();
  g.name = "ESP32 DevKit V1";
  const pickables = [];
  const pick = (mesh, info) => { pickables.push({ mesh, info }); return mesh; };

  // ---------- PCB ----------
  const pcbMat = o.color ? new THREE.MeshStandardMaterial({ color: o.color, roughness: 0.55 }) : material("pcbBlack");
  const pcb = pcbSlab(L, W, T, 1.2, pcbMat);
  g.add(pcb);
  pick(pcb, {
    type: "component", id: "pcb", priority: 0,
    title: "แผงวงจร (PCB)",
    desc: "แผ่นวงจรพิมพ์ของบอร์ด ESP32 DevKit V1 รวมชิป ESP32 วงจรจ่ายไฟ และวงจรแปลง USB เป็น Serial ไว้ในแผ่นเดียว ขนาดประมาณ 51.5 × 28.3 มม.",
  });

  const pinX = (i) => D.pinX0 + i * D.pitch;
  const rowZ = (side) => (side === "L" ? D.rowZ : -D.rowZ);

  // ---------- ลายสกรีน (canvas) ----------
  const S = coarse() ? 28 : 40; // px ต่อ มม.
  const cv = document.createElement("canvas");
  cv.width = Math.round(L * S);
  cv.height = Math.round(W * S);
  const c = cv.getContext("2d");
  const px = (x) => (x + L / 2) * S;
  const pz = (z) => (z + W / 2) * S;
  c.fillStyle = "#e9edf0";
  c.strokeStyle = "#e9edf0";
  c.lineWidth = 0.18 * S;
  c.textAlign = "center";
  c.textBaseline = "middle";
  // กรอบหัวเข็ม
  for (const side of ["L", "R"]) {
    const z = rowZ(side);
    c.strokeRect(px(pinX(0) - 1.35), pz(z - 1.35), (14 * D.pitch + 2.7) * S, 2.7 * S);
  }
  // ชื่อขา (หมุนตั้ง อ่านจากขอบบอร์ดเข้าด้านใน)
  c.font = `600 ${0.95 * S}px "IBM Plex Mono", ui-monospace, monospace`;
  for (const p of ESP32_PINS) {
    const z = rowZ(p.side);
    c.save();
    c.translate(px(pinX(p.index)), pz(z + (p.side === "L" ? -2.55 : 2.55)));
    c.rotate(-Math.PI / 2);
    c.fillText(p.label, 0, 0);
    c.restore();
  }
  // ข้อความอื่น ๆ
  c.font = `600 ${1.15 * S}px "IBM Plex Mono", ui-monospace, monospace`;
  c.fillText("ESP32 DEVKIT V1", px(8.5), pz(-6.6));
  c.font = `600 ${0.9 * S}px "IBM Plex Mono", ui-monospace, monospace`;
  c.fillText("EN", px(21.2), pz(5.6));
  c.fillText("BOOT", px(21.2), pz(-5.4));
  c.fillText("PWR", px(15.4), pz(4.2));
  c.fillText("IO2", px(15.4), pz(-4.2));
  // กรอบพอร์ต USB
  c.lineWidth = 0.14 * S;
  c.strokeRect(px(21.6), pz(-4.2), 4.3 * S, 8.4 * S);
  g.add(decal(cv, L, W, top + 0.01));

  // ---------- โมดูล ESP-WROOM-32 ----------
  const modLen = 25.5, modW = 18, modX = -L / 2 - 1.2 + modLen / 2;
  const mod = box(modLen, 0.8, modW, "pcbModule", modX, top + 0.4, 0);
  g.add(mod);
  const shieldLen = 17.6, shieldX = modX + modLen / 2 - shieldLen / 2 - 0.5;
  const shield = box(shieldLen, 2.4, 15.6, "shield", shieldX, top + 0.8 + 1.2, 0);
  g.add(shield);
  // ข้อความบนฝาชิลด์
  {
    const cs = document.createElement("canvas");
    const s = 32;
    cs.width = shieldLen * s; cs.height = 15.6 * s;
    const k = cs.getContext("2d");
    k.fillStyle = "rgba(60,64,70,0.75)";
    k.textAlign = "center";
    k.textBaseline = "middle";
    k.font = `600 ${1.7 * s}px "IBM Plex Mono", monospace`;
    k.fillText("ESP32-WROOM-32", cs.width / 2, cs.height * 0.38);
    k.font = `500 ${1.05 * s}px "IBM Plex Mono", monospace`;
    k.fillText("Wi-Fi + Bluetooth", cs.width / 2, cs.height * 0.56);
    k.fillText("240 MHz · Dual Core", cs.width / 2, cs.height * 0.68);
    k.strokeStyle = "rgba(60,64,70,0.5)";
    k.lineWidth = 0.12 * s;
    k.strokeRect(0.8 * s, 0.8 * s, cs.width - 1.6 * s, cs.height - 1.6 * s);
    const d = decal(cs, shieldLen, 15.6, top + 0.8 + 2.4 + 0.01);
    d.position.x = shieldX;
    g.add(d);
  }
  // เสาอากาศลายวงจร (meander) บนส่วนที่ยื่นออกมา
  {
    const antLen = modLen - shieldLen - 1.0;
    const cs = document.createElement("canvas");
    const s = 32;
    cs.width = antLen * s; cs.height = modW * s;
    const k = cs.getContext("2d");
    k.strokeStyle = "#c79a3a";
    k.lineWidth = 0.55 * s;
    k.lineJoin = "round";
    k.beginPath();
    const x0 = 1.0 * s, x1 = cs.width - 1.2 * s, zTop = 2 * s, zBot = cs.height - 2 * s;
    const n = 5;
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      if (i === 0) k.moveTo(x, zBot);
      k.lineTo(x, i % 2 ? zTop : zBot);
      if (i < n) k.lineTo(x + (x1 - x0) / n, i % 2 ? zTop : zBot);
    }
    k.stroke();
    const d = decal(cs, antLen, modW, top + 0.8 + 0.01);
    d.position.x = modX - modLen / 2 + antLen / 2 + 0.2;
    g.add(d);
  }
  const modHit = hitBox(modLen, 3.6, modW, modX, top + 1.8, 0);
  g.add(modHit);
  pick(modHit, {
    type: "component", id: "module", priority: 2,
    title: "โมดูล ESP32-WROOM-32",
    desc: "หัวใจของบอร์ด ภายใต้ฝาโลหะมีชิป ESP32 (ซีพียู 2 แกน 240 MHz, RAM 520 KB) และหน่วยความจำแฟลช 4 MB ส่วนที่ยื่นออกมามีลายทองเป็นเสาอากาศ Wi-Fi/Bluetooth — ไม่ควรวางโลหะทับเสาอากาศ",
  });

  // ---------- พอร์ต micro-USB ----------
  const usb = box(5.6, 2.8, 7.6, "shield", L / 2 - 2.8 + 1.2, top + 1.4, 0);
  g.add(usb);
  g.add(box(0.3, 1.5, 6.2, "plastic", L / 2 + 1.25, top + 1.4, 0));
  pick(usb, {
    type: "component", id: "usb", priority: 2,
    title: "พอร์ต micro-USB",
    desc: "เสียบสายเข้าคอมพิวเตอร์เพื่อจ่ายไฟ 5 V และอัปโหลดโปรแกรม ใช้สายที่ส่งข้อมูลได้ (บางเส้นชาร์จไฟได้อย่างเดียว)",
  });

  // ---------- ชิป USB-to-Serial ----------
  const usbChip = box(5, 0.9, 5, "chip", 9, top + 0.45, -2.6);
  g.add(usbChip);
  pick(usbChip, {
    type: "component", id: "usbserial", priority: 2,
    title: "ชิปแปลง USB เป็น Serial",
    desc: "แปลงสัญญาณ USB จากคอมพิวเตอร์เป็น UART (ขา TX0/RX0) ให้ ESP32 คุยกับ Arduino IDE และ Serial Monitor ได้ ถ้าคอมพิวเตอร์ไม่เห็นพอร์ต อาจต้องติดตั้งไดรเวอร์ของชิปนี้",
  });

  // ---------- เรกูเลเตอร์ 3.3 V ----------
  const reg = new THREE.Group();
  reg.add(box(6.5, 1.6, 3.5, "chip", 0, 0.8, 0));
  reg.add(box(3.2, 0.25, 1.6, "silver", 0, 0.12, -2.4));
  for (const dx of [-2.3, 0, 2.3]) reg.add(box(0.7, 0.25, 1.4, "silver", dx, 0.12, 2.3));
  reg.position.set(4.5, top, 7.2);
  g.add(reg);
  const regHit = hitBox(7, 2.4, 6.5, 4.5, top + 1, 7.2);
  g.add(regHit);
  pick(regHit, {
    type: "component", id: "regulator", priority: 2,
    title: "เรกูเลเตอร์แรงดัน 3.3 V",
    desc: "ลดแรงดัน 5 V จาก USB หรือขา VIN ให้เหลือ 3.3 V คงที่สำหรับ ESP32 และขา 3V3 เพราะ ESP32 ทนแรงดันได้ไม่เกิน 3.6 V",
  });

  // ---------- ปุ่ม EN / BOOT ----------
  const mkButton = (id, z, title, desc) => {
    const b = new THREE.Group();
    b.add(box(4.2, 1.4, 3.2, "silver", 0, 0.7, 0));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.8, 16), material("plastic"));
    cap.position.y = 1.8;
    b.add(cap);
    b.position.set(21.2, top, z);
    g.add(b);
    const h = hitBox(5, 3.5, 4.2, 21.2, top + 1.2, z);
    g.add(h);
    pick(h, { type: "component", id, priority: 3, title, desc });
    return cap;
  };
  mkButton("btn-en", 8.0, "ปุ่ม EN (รีเซ็ต)",
    "กดเพื่อรีเซ็ตบอร์ด โปรแกรมจะเริ่มทำงานใหม่ตั้งแต่ setup() — ปุ่มนี้ต่อกับขา EN");
  mkButton("btn-boot", -8.0, "ปุ่ม BOOT",
    "กดค้างขณะรีเซ็ตเพื่อเข้าโหมดอัปโหลดโปรแกรม (ดึง GPIO0 ลง LOW) บอร์ดส่วนใหญ่เข้าโหมดนี้อัตโนมัติ แต่ถ้าอัปโหลดไม่ผ่าน ให้กดค้างตอนขึ้น Connecting…");

  // ---------- LED บนบอร์ด ----------
  const mkLed = (color, z) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xdddddd, emissive: color, emissiveIntensity: 0, roughness: 0.3 });
    const led = box(1.6, 0.6, 0.9, m, 17.3, top + 0.3, z);
    g.add(led);
    return { mesh: led, mat: m };
  };
  const pwrLed = mkLed(0xff2a2a, 4.2);
  const ioLed = mkLed(0x2a7bff, -4.2);
  const ioLight = new THREE.PointLight(0x3a86ff, 0, 18, 2);
  ioLight.position.set(17.3, top + 2, -4.2);
  g.add(ioLight);
  const pwrLight = new THREE.PointLight(0xff3b3b, 0, 12, 2);
  pwrLight.position.set(17.3, top + 2, 4.2);
  g.add(pwrLight);
  const ledHitP = hitBox(3, 2, 2.6, 17.3, top + 0.6, 4.2);
  const ledHitI = hitBox(3, 2, 2.6, 17.3, top + 0.6, -4.2);
  g.add(ledHitP, ledHitI);
  pick(ledHitP, { type: "component", id: "led-pwr", priority: 3, title: "LED แสดงไฟเลี้ยง (สีแดง)", desc: "ติดเมื่อบอร์ดได้รับไฟ ใช้ตรวจว่าสาย USB จ่ายไฟเข้าบอร์ดแล้ว" });
  pick(ledHitI, { type: "component", id: "led-io2", priority: 3, title: "LED บนบอร์ด (สีน้ำเงิน, GPIO 2)", desc: "ต่อกับขา GPIO 2 สั่งติด/ดับด้วย digitalWrite(2, HIGH/LOW) ได้ทันทีโดยไม่ต้องต่ออุปกรณ์เพิ่ม" });

  // ---------- อุปกรณ์ SMD เล็ก ๆ เพื่อความสมจริง ----------
  const smd = [
    [2.5, -4, "capTan"], [2.5, -6.5, "chip"], [12.5, 2.8, "capTan"], [12.5, 5, "chip"],
    [-0.2, 3, "capTan"], [-0.2, -3, "capTan"], [14.6, -8.2, "chip"], [14.6, 8.4, "chip"],
    [6.5, 2.2, "capTan"], [18.6, 1.3, "chip"], [18.6, -1.3, "chip"],
  ];
  for (const [x, z, m] of smd) {
    const r = box(1.6, 0.5, 0.8, m, x, top + 0.25, z);
    if (Math.abs(z) > 6) r.rotation.y = Math.PI / 2;
    g.add(r);
  }

  // ---------- หัวเข็ม (pin header) ----------
  const nPins = ESP32_PINS.length;
  for (const side of ["L", "R"]) {
    g.add(box(14 * D.pitch + D.pitch, 2.5, D.pitch, "plastic", pinX(7), -top - 1.25, rowZ(side)));
  }
  const pinLen = D.pinTop - D.pinTip;
  const pinsMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.64, pinLen, 0.64), material("gold"), nPins);
  const padMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 20), material("gold"), nPins);
  const solderGeo = new THREE.SphereGeometry(0.72, 14, 8);
  solderGeo.scale(1, 0.55, 1);
  const solderMesh = new THREE.InstancedMesh(solderGeo, material("solder"), nPins);
  // วงไฮไลต์ (สำหรับตัวกรองขา)
  const markerMat = new THREE.MeshBasicMaterial({ color: 0x3cc6c9, transparent: true, opacity: 0.9, depthWrite: false });
  const markerMesh = new THREE.InstancedMesh(new THREE.TorusGeometry(1.35, 0.26, 8, 28), markerMat, nPins);
  markerMesh.renderOrder = 2;

  const pins = [];
  const m4 = new THREE.Matrix4();
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const markerMatrix = [];
  ESP32_PINS.forEach((p, i) => {
    const x = pinX(p.index), z = rowZ(p.side);
    m4.makeTranslation(x, (D.pinTop + D.pinTip) / 2, z); pinsMesh.setMatrixAt(i, m4);
    m4.makeTranslation(x, top + 0.06, z); padMesh.setMatrixAt(i, m4);
    m4.makeTranslation(x, top + 0.3, z); solderMesh.setMatrixAt(i, m4);
    const mm = new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, top + 0.25, z);
    markerMatrix.push(mm);
    markerMesh.setMatrixAt(i, hidden);

    const hit = hitBox(D.pitch, 7, 3.6, x, -1.5, z);
    g.add(hit);
    pick(hit, { type: "pin", id: p.id, pin: p, priority: 10 });
    pins.push({
      id: p.id, data: p, instance: i,
      top: new THREE.Vector3(x, D.pinTop, z),   // ปลายขาด้านบน (ใช้วางป้ายชื่อ)
      tip: new THREE.Vector3(x, D.pinTip, z),   // ปลายขาด้านล่าง (ใช้ต่อสาย/เสียบเบรดบอร์ด)
      label: new THREE.Vector3(x, top + 0.6, z + (p.side === "L" ? 4.6 : -4.6)), // ตำแหน่งป้ายชื่อด้านนอก
    });
  });
  for (const im of [pinsMesh, padMesh, solderMesh, markerMesh]) {
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    g.add(im);
  }
  markerMesh.frustumCulled = false;

  // วงสว่างของขาที่ถูกเลือก
  const selRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.32, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd479, depthTest: false, transparent: true }),
  );
  selRing.rotation.x = Math.PI / 2;
  selRing.renderOrder = 3;
  selRing.visible = false;
  g.add(selRing);

  // ---------- วางตำแหน่ง ----------
  if (o.position) g.position.set(...o.position);
  if (o.rotationY) g.rotation.y = o.rotationY;

  // ---------- สถานะ ----------
  const api = {
    kind: "esp32",
    object: g,
    pickables,
    pins,
    pinById: (id) => pins.find((p) => p.id === id) ?? null,
    pinByGpio: (gpio) => pins.find((p) => p.data.gpio === gpio) ?? null,

    /** แสดงวงไฮไลต์ที่ขาตาม id ที่ให้ (array ว่าง = ซ่อนทั้งหมด) */
    setMarkers(ids, color = 0x3cc6c9) {
      const set = new Set(ids);
      markerMat.color.set(color);
      pins.forEach((p) => markerMesh.setMatrixAt(p.instance, set.has(p.id) ? markerMatrix[p.instance] : hidden));
      markerMesh.instanceMatrix.needsUpdate = true;
    },

    /** ไฮไลต์ขาที่เลือก (null = ยกเลิก) */
    setSelected(id) {
      const p = id ? api.pinById(id) : null;
      selRing.visible = !!p;
      if (p) selRing.position.set(p.top.x, top + 0.35, p.top.z);
    },

    /** ความสว่าง LED บนบอร์ด GPIO 2 (0–1) */
    setOnboardLed(level) {
      const v = Math.max(0, Math.min(1, level));
      ioLed.mat.emissiveIntensity = v * 4;
      ioLed.mat.color.setScalar(0.85 + v * 0.15);
      ioLight.intensity = v * 60;
    },

    /** บอร์ดได้รับไฟหรือไม่ (LED สีแดง) */
    setPower(on) {
      pwrLed.mat.emissiveIntensity = on ? 3 : 0;
      pwrLight.intensity = on ? 25 : 0;
    },
  };
  api.setPower(o.powered ?? true);
  api.setOnboardLed(0);
  return api;
}

// =============================================================
// เงาสัมผัสพื้นแบบนุ่ม (ราคาถูก ไม่ใช้ shadow map)
// =============================================================
export function createSoftShadow(w, d, { y = 0, opacity = 0.35 } = {}) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const k = cv.getContext("2d");
  const grd = k.createRadialGradient(64, 64, 8, 64, 64, 64);
  grd.addColorStop(0, "rgba(0,0,0,1)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  k.fillStyle = grd;
  k.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(cv);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  return m;
}

// =============================================================
// สีแถบตัวต้านทาน
// =============================================================
// (ข้อมูลรหัสสีอยู่ใน resistor-colors.js)

// =============================================================
// เบรดบอร์ด (ครึ่งแผ่น) — ชื่อรู: "a1".."j30" และรางไฟ "A+:5", "A-:5", "J+:5", "J-:5"
// แถว (row) เรียงตามแกน x, คอลัมน์ a–j ตามแกน z (a อยู่ฝั่ง -z)
// รูในแถวเดียวกัน a–e ต่อถึงกัน, f–j ต่อถึงกัน, รางไฟต่อถึงกันตลอดแนว
// =============================================================
const COLS = "abcdefghij";
const COL_UNITS = { a: 0, b: 1, c: 2, d: 3, e: 4, f: 7, g: 8, h: 9, i: 10, j: 11 };
const RAILS = { "A-": -2, "A+": -3, "J-": 13, "J+": 14 }; // หน่วยเป็น pitch (เทียบ a = 0)

export function createBreadboard(o = {}) {
  const rows = o.rows ?? 30;
  const P = 2.54;
  const H = 8.5;
  const zOf = (u) => (u - 5.5) * P;
  const xOf = (r) => (r - (rows + 1) / 2) * P;
  const railHas = (r) => r % 6 !== 3; // รางไฟเว้นช่องทุก 6 รู
  const len = rows * P + 6;
  const wid = (17 + 2) * P + 4;

  const g = new THREE.Group();
  g.name = "Breadboard";
  const body = box(len, H, wid, new THREE.MeshStandardMaterial({ color: 0xf1f0ea, roughness: 0.85 }), 0, -H / 2, 0);
  g.add(body);
  // ร่องกลาง
  g.add(box(len - 2, 0.6, 2.2, new THREE.MeshStandardMaterial({ color: 0xc9c8c1, roughness: 0.9 }), 0, -0.25, zOf(5.5)));

  // รูทั้งหมด (InstancedMesh เดียว)
  const holes = new Map();
  for (let r = 1; r <= rows; r++) {
    for (const c of COLS) holes.set(`${c}${r}`, new THREE.Vector3(xOf(r), 0, zOf(COL_UNITS[c])));
    for (const [rail, u] of Object.entries(RAILS)) if (railHas(r)) holes.set(`${rail}:${r}`, new THREE.Vector3(xOf(r), 0, zOf(u)));
  }
  const holeMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.05, 0.08, 1.05),
    new THREE.MeshBasicMaterial({ color: 0x2a2a2a }), holes.size);
  let k = 0;
  const m4 = new THREE.Matrix4();
  for (const v of holes.values()) { m4.makeTranslation(v.x, 0.02, v.z); holeMesh.setMatrixAt(k++, m4); }
  holeMesh.computeBoundingSphere();
  g.add(holeMesh);

  // เส้นสีรางไฟ + ตัวเลข/ตัวอักษร (canvas)
  const S = coarse() ? 14 : 20;
  const cv = document.createElement("canvas");
  cv.width = Math.round(len * S); cv.height = Math.round(wid * S);
  const c = cv.getContext("2d");
  const px = (x) => (x + len / 2) * S, pz = (z) => (z + wid / 2) * S;
  const stripe = (u, color) => { c.fillStyle = color; c.fillRect(px(xOf(1) - 1.5), pz(zOf(u)) - 0.18 * S, (rows - 1 + 3) * P * S, 0.36 * S); };
  stripe(-1.35, "#2f6fd6"); stripe(-3.65, "#d63a2f"); stripe(12.35, "#2f6fd6"); stripe(14.65, "#d63a2f");
  c.fillStyle = "#7c7c76";
  c.textAlign = "center"; c.textBaseline = "middle";
  c.font = `600 ${1.1 * S}px "IBM Plex Mono", monospace`;
  for (const ch of COLS) {
    c.fillText(ch, px(xOf(0) + 0.4), pz(zOf(COL_UNITS[ch])));
    c.fillText(ch, px(xOf(rows + 1) - 0.4), pz(zOf(COL_UNITS[ch])));
  }
  c.font = `500 ${0.95 * S}px "IBM Plex Mono", monospace`;
  for (let r = 1; r <= rows; r++) {
    if (r === 1 || r % 5 === 0) {
      c.fillText(String(r), px(xOf(r)), pz(zOf(-0.85)));
      c.fillText(String(r), px(xOf(r)), pz(zOf(11.85)));
    }
  }
  c.font = `700 ${1.4 * S}px "IBM Plex Mono", monospace`;
  for (const [txt, u, col] of [["−", -2, "#2f6fd6"], ["+", -3, "#d63a2f"], ["−", 13, "#2f6fd6"], ["+", 14, "#d63a2f"]]) {
    c.fillStyle = col;
    c.fillText(txt, px(xOf(0) + 0.2), pz(zOf(u)));
  }
  g.add(decal(cv, len, wid, 0.03));

  const hit = hitBox(len, H, wid, 0, -H / 2, 0);
  g.add(hit);

  /** รูที่ต่อถึงกันทางไฟฟ้ากับรูนี้ */
  function connectedHoles(id) {
    const rail = id.match(/^([AJ][+-]):(\d+)$/);
    if (rail) return [...holes.keys()].filter((h) => h.startsWith(rail[1] + ":"));
    const m = id.match(/^([a-j])(\d+)$/);
    if (!m) return [id];
    const half = "abcde".includes(m[1]) ? "abcde" : "fghij";
    return [...half].map((ch) => ch + m[2]);
  }

  /** หาชื่อรูที่ใกล้จุด (พิกัดของ part) ที่สุด */
  function nearestHole(local) {
    let best = null, bd = Infinity;
    for (const [id, v] of holes) {
      const d = (v.x - local.x) ** 2 + (v.z - local.z) ** 2;
      if (d < bd) { bd = d; best = id; }
    }
    return bd < 2.2 ** 2 ? best : null;
  }

  const api = {
    kind: "breadboard",
    object: g,
    rows,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "breadboard", part: "breadboard", priority: 0,
      title: "เบรดบอร์ด",
      desc: "แผ่นทดลองวงจรแบบไม่ต้องบัดกรี รู a–e ในแถวเดียวกันต่อถึงกัน (f–j ก็เช่นกัน) ส่วนรางไฟ + และ − ด้านข้างต่อถึงกันตลอดแนว" } }],
    holes,
    /** ตำแหน่งรูในพิกัดของเบรดบอร์ด (ผิวบน) */
    hole(id) {
      const v = holes.get(id);
      if (!v) throw new Error(`ไม่มีรู "${id}" บนเบรดบอร์ด`);
      return v.clone();
    },
    connectedHoles,
    nearestHole,
    xOfRow: xOf,
    zOfCol: (ch) => zOf(COL_UNITS[ch]),
  };
  if (o.position) g.position.set(...o.position);
  return api;
}

// =============================================================
// LED 5 มม. — ขาแอโนด (+, ยาว) และแคโทด (−) ลงที่จุด a และ k
// =============================================================
export const LED_COLORS = {
  red:    { hex: 0xff2a2a, name: "แดง",  vf: 2.0 },
  green:  { hex: 0x22e05a, name: "เขียว", vf: 2.2 },
  blue:   { hex: 0x2f7bff, name: "น้ำเงิน", vf: 3.0 },
  yellow: { hex: 0xffd21f, name: "เหลือง", vf: 2.1 },
  white:  { hex: 0xf4f7ff, name: "ขาว",  vf: 3.0 },
};

let glowTex = null;
function getGlowTexture() {
  if (glowTex) return glowTex;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 64;
  const k = cv.getContext("2d");
  const grd = k.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.25, "rgba(255,255,255,0.55)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  k.fillStyle = grd;
  k.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(cv);
  return glowTex;
}

/**
 * @param o.color  "red" | "green" | "blue" | "yellow" | "white"
 * @param o.a      THREE.Vector3 ตำแหน่งที่ขาแอโนดลง (พิกัดของ parent)
 * @param o.k      THREE.Vector3 ตำแหน่งที่ขาแคโทดลง
 */
export function createLED(o = {}) {
  const spec = LED_COLORS[o.color ?? "red"] ?? LED_COLORS.red;
  const a = o.a ?? new THREE.Vector3(0, 0, 0);
  const k = o.k ?? new THREE.Vector3(2.54, 0, 0);
  const span = a.distanceTo(k);
  const g = new THREE.Group();
  g.name = `LED ${spec.name}`;
  const baseY = 5;      // ความสูงฐาน LED เหนือผิวเบรดบอร์ด
  const leg = material("silver");

  // ขา (เริ่มที่ผิว ลึกลงในรู 2 มม.)
  const legGeo = new THREE.CylinderGeometry(0.25, 0.25, baseY + 2, 6);
  const legA = new THREE.Mesh(legGeo, leg); legA.position.set(0, baseY / 2 - 1, 0);
  const legK = new THREE.Mesh(legGeo, leg); legK.position.set(span, baseY / 2 - 1, 0);
  // ขาแอโนดยาวกว่า: ทำรอยหักงอเล็กน้อย
  const kink = box(0.5, 0.5, 1.2, leg, 0, baseY * 0.55, 0.45);
  g.add(legA, legK, kink);

  const cx = span / 2;
  const epoxy = new THREE.MeshPhysicalMaterial({
    color: spec.hex, transparent: true, opacity: 0.82, roughness: 0.15, transmission: 0,
    emissive: spec.hex, emissiveIntensity: 0.05, clearcoat: 1,
  });
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 1, 24), epoxy);
  flange.position.set(cx, baseY + 0.5, 0);
  const bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 5, 24), epoxy);
  bodyMesh.position.set(cx, baseY + 3.5, 0);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), epoxy);
  dome.position.set(cx, baseY + 6, 0);
  g.add(flange, bodyMesh, dome);

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: getGlowTexture(), color: spec.hex, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  glow.position.set(cx, baseY + 4.5, 0);
  glow.scale.setScalar(16);
  g.add(glow);
  const light = new THREE.PointLight(spec.hex, 0, 45, 2);
  light.position.set(cx, baseY + 5, 0);
  g.add(light);

  const hit = hitBox(span + 6, baseY + 9, 7, cx, (baseY + 7) / 2, 0);
  g.add(hit);

  // วางให้ขา a อยู่ที่จุด a และหันไปทาง k
  g.position.copy(a);
  g.rotation.y = -Math.atan2(k.z - a.z, k.x - a.x);

  let level = 0;
  const api = {
    kind: "led",
    object: g,
    color: o.color ?? "red",
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "led", part: "led", priority: 4,
      title: `LED สี${spec.name}`,
      desc: `ไดโอดเปล่งแสง ขายาวคือแอโนด (+) ขาสั้นคือแคโทด (−) กระแสไหลได้ทางเดียวจาก + ไป − แรงดันตกคร่อมประมาณ ${spec.vf} V ต้องต่อตัวต้านทานจำกัดกระแสเสมอ` } }],
    /** จุดตามเส้นทางกระแส (พิกัด parent): ขา + → ตัว LED → ขา − */
    flowPoints() {
      g.updateMatrix();
      return [
        new THREE.Vector3(0, 0.4, 0), new THREE.Vector3(0, baseY, 0),
        new THREE.Vector3(cx, baseY + 3, 0),
        new THREE.Vector3(span, baseY, 0), new THREE.Vector3(span, 0.4, 0),
      ].map((p) => p.applyMatrix4(g.matrix));
    },
    /** ความสว่าง 0–1 */
    setLevel(v) {
      level = Math.max(0, Math.min(1, v));
      epoxy.emissiveIntensity = 0.05 + level * 2.6;
      epoxy.opacity = 0.82 + level * 0.15;
      glow.material.opacity = level * 0.85;
      glow.scale.setScalar(10 + level * 14);
      light.intensity = level * 900;
    },
    get level() { return level; },
  };
  return api;
}

// =============================================================
// ตัวต้านทาน — วางนอนระหว่างจุด p0 และ p1, แถบสีตรงตามค่า
// =============================================================
export function createResistor(o = {}) {
  const ohms = o.ohms ?? 220;
  const p0 = o.p0 ?? new THREE.Vector3(0, 0, 0);
  const p1 = o.p1 ?? new THREE.Vector3(10.16, 0, 0);
  const span = p0.distanceTo(p1);
  const g = new THREE.Group();
  g.name = `Resistor ${formatOhms(ohms)}`;
  const h = 2.6;          // ความสูงแกนตัวต้านทาน
  const bodyLen = 6.2;

  // ตัว (lathe ให้มีปลายพอง)
  const prof = [];
  const R = 1.15;
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const y = (t - 0.5) * bodyLen;
    const bulge = Math.abs(t - 0.5) > 0.32 ? 0.18 : 0;
    const end = Math.sin(Math.min(1, Math.min(t, 1 - t) * 14) * Math.PI / 2);
    prof.push(new THREE.Vector2((R + bulge) * end + 0.001, y));
  }
  const bodyGeo = new THREE.LatheGeometry(prof, 24);
  bodyGeo.rotateZ(-Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ color: 0xd9c49b, roughness: 0.6 }));
  body.position.set(span / 2, h, 0);
  g.add(body);

  const bands = resistorBands(ohms);
  const bandX = [-1.9, -0.95, 0, 2.0];
  bands.forEach((b, i) => {
    const r = Math.abs(bandX[i]) > 1.8 ? R + 0.2 : R + 0.03;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.55, 24),
      new THREE.MeshStandardMaterial({ color: b.hex, roughness: 0.5, metalness: b === GOLD ? 0.7 : 0 }));
    band.rotation.z = Math.PI / 2;
    band.position.set(span / 2 + bandX[i], h, 0);
    g.add(band);
  });

  // ขา: แนวนอนจากตัวไปถึงจุดหัก แล้วลงรู
  const wire = material("silver");
  const horiz = new THREE.CylinderGeometry(0.25, 0.25, span, 6);
  const hz = new THREE.Mesh(horiz, wire);
  hz.rotation.z = Math.PI / 2;
  hz.position.set(span / 2, h, 0);
  const vert = new THREE.CylinderGeometry(0.25, 0.25, h + 2, 6);
  const v0 = new THREE.Mesh(vert, wire); v0.position.set(0, h / 2 - 1, 0);
  const v1 = new THREE.Mesh(vert, wire); v1.position.set(span, h / 2 - 1, 0);
  g.add(hz, v0, v1);

  const hit = hitBox(span + 2, h + 3, 4, span / 2, h / 2 + 0.5, 0);
  g.add(hit);

  g.position.copy(p0);
  g.rotation.y = -Math.atan2(p1.z - p0.z, p1.x - p0.x);

  return {
    kind: "resistor",
    object: g,
    ohms,
    bands,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "resistor", part: "resistor", priority: 4,
      title: `ตัวต้านทาน ${formatOhms(ohms)}`,
      desc: `แถบสี: ${bands.map((b) => b.name).join(" – ")} จำกัดกระแสในวงจร ต่อกลับด้านได้ (ไม่มีขั้ว)` } }],
    flowPoints() {
      g.updateMatrix();
      return [
        new THREE.Vector3(0, 0.4, 0), new THREE.Vector3(0, h, 0),
        new THREE.Vector3(span, h, 0), new THREE.Vector3(span, 0.4, 0),
      ].map((p) => p.applyMatrix4(g.matrix));
    },
  };
}

// =============================================================
// สายจัมเปอร์ — เส้นโค้ง TubeGeometry ระหว่าง 2 จุด พร้อมหัวพลาสติก
// =============================================================
export const WIRE_COLORS = {
  red: 0xe5484d, black: 0x26282c, yellow: 0xf2c21b, green: 0x2fa84f,
  blue: 0x2f6fd6, orange: 0xf08a24, white: 0xeeeeee, purple: 0x8e4ec6,
};

export function createWire(o = {}) {
  const p0 = o.p0.clone(), p1 = o.p1.clone();
  const color = typeof o.color === "string" ? (WIRE_COLORS[o.color] ?? new THREE.Color(o.color).getHex()) : (o.color ?? WIRE_COLORS.red);
  const g = new THREE.Group();
  g.name = "Wire";
  const head = 5.5;
  const dist = p0.distanceTo(p1);
  const h = (o.height ?? 4 + dist * 0.16) + head;
  const dir = p1.clone().sub(p0);
  const a = p0.clone().setY(p0.y + head);
  const b = p1.clone().setY(p1.y + head);
  const curve = new THREE.CatmullRomCurve3([
    a,
    a.clone().add(new THREE.Vector3(0, (h - head) * 0.7, 0)).addScaledVector(dir, 0.12),
    p0.clone().lerp(p1, 0.5).setY(Math.max(p0.y, p1.y) + h),
    b.clone().add(new THREE.Vector3(0, (h - head) * 0.7, 0)).addScaledVector(dir, -0.12),
    b,
  ], false, "centripetal");
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.62, 8, false), mat);
  g.add(tube);
  const housing = material("plastic");
  for (const p of [p0, p1]) {
    g.add(box(2.3, head, 2.3, housing, p.x, p.y + head / 2, p.z));
    const pinMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 2, 6), material("silver"));
    pinMesh.position.set(p.x, p.y - 0.8, p.z);
    g.add(pinMesh);
  }
  return {
    kind: "wire",
    object: g,
    pickables: [],
    curve,
    flowPoints() {
      return [p0.clone().setY(p0.y + 0.4), ...curve.getPoints(40), p1.clone().setY(p1.y + 0.4)];
    },
  };
}

// =============================================================
// ปุ่มกด (tactile switch 6×6 มม.) — วางคร่อมร่องกลาง ขา 4 ขาที่มุม a และ b
// ขาสองขาที่อยู่แถวเดียวกันต่อถึงกันเสมอ กดแล้วแถวหนึ่งต่อกับอีกแถว
// =============================================================
export function createPushButton(o = {}) {
  const a = o.a, b = o.b;
  const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
  const g = new THREE.Group();
  g.name = "Push button";
  const legs = [[a.x, a.z], [a.x, b.z], [b.x, a.z], [b.x, b.z]];
  for (const [x, z] of legs) {
    g.add(box(0.7, 3.2, 0.35, "silver", x, 0.4, z));
    // ขาหักเข้าหาตัวปุ่ม
    const dx = cx - x, dz = cz - z, len = Math.hypot(dx, dz);
    const bar = box(len * 0.55, 0.3, 0.7, "silver", x + dx * 0.27, 1.8, z + dz * 0.27);
    bar.rotation.y = -Math.atan2(dz, dx);
    g.add(bar);
  }
  const bw = Math.min(6.2, Math.abs(b.x - a.x) + 1.4), bd = Math.min(6.2, Math.abs(b.z - a.z) - 1);
  g.add(box(bw, 3.3, bd, "chip", cx, 2.1, cz));
  g.add(box(bw, 0.3, bd, "silver", cx, 3.9, cz));
  const capMat = new THREE.MeshStandardMaterial({ color: o.color ?? 0xd8323a, roughness: 0.45 });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 1.8, 24), capMat);
  const upY = 4.8, downY = 4.15;
  cap.position.set(cx, upY, cz);
  g.add(cap);
  const hit = hitBox(bw + 4, 8, bd + 4, cx, 3.5, cz);
  g.add(hit);
  const info = {
    type: "component", id: o.id ?? "button", part: "button", priority: 6,
    title: "ปุ่มกด (Tactile switch)",
    desc: "กดค้างที่ปุ่มในฉาก หรือปุ่มใต้ฉาก เพื่อจำลองการกด ขา 4 ขาต่อกันเป็น 2 คู่ กดแล้วทั้งสองคู่ถึงกัน",
    onPress: null, // sim-panel กำหนดให้
  };
  let pressed = false;
  return {
    kind: "button",
    object: g,
    pickables: [{ mesh: hit, info }],
    info,
    get pressed() { return pressed; },
    setPressed(v) {
      pressed = !!v;
      cap.position.y = pressed ? downY : upY;
      capMat.emissive.setHex(pressed ? 0x551010 : 0x000000);
    },
    flowPoints() {
      return [new THREE.Vector3(a.x, 0.4, a.z), new THREE.Vector3(cx, 4, cz), new THREE.Vector3(b.x, 0.4, b.z)];
    },
  };
}

// =============================================================
// ตัวต้านทานปรับค่าได้ (VR / Potentiometer) 3 ขา — legs: [ขา 1, ขากลาง (wiper), ขา 3]
// =============================================================
export function createPotentiometer(o = {}) {
  const [l0, l1, l2] = o.legs;
  const g = new THREE.Group();
  g.name = "Potentiometer";
  const cx = l1.x, cz = l1.z;
  for (const p of [l0, l1, l2]) {
    g.add(box(0.8, 4, 0.4, "silver", p.x, 1.2, p.z));
    const dx = cx - p.x;
    if (Math.abs(dx) > 0.1) g.add(box(Math.abs(dx) * 0.6, 0.4, 0.8, "silver", p.x + dx * 0.3, 3.1, p.z));
  }
  const body = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 5, 28), new THREE.MeshStandardMaterial({ color: 0x2b5fa8, roughness: 0.5 }));
  body.position.set(cx, 5.6, cz);
  g.add(body);
  g.add(box(9.4, 0.6, 9.4, "silver", cx, 3.3, cz));
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 3, 16), material("silver"));
  shaft.position.set(cx, 9.3, cz);
  g.add(shaft);
  const knob = new THREE.Group();
  knob.position.set(cx, 12.4, cz);
  const knobMesh = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4, 4.5, 24), new THREE.MeshStandardMaterial({ color: 0x1f2328, roughness: 0.6 }));
  knob.add(knobMesh);
  knob.add(box(0.7, 0.3, 3, new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 2.3, -1.9));
  g.add(knob);
  const hit = hitBox(11, 17, 11, cx, 7, cz);
  g.add(hit);
  let value = 0.5;
  const api = {
    kind: "pot",
    object: g,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "pot", part: "pot", priority: 5,
      title: `ตัวต้านทานปรับค่าได้ (VR) ${o.label ?? "10 kΩ"}`,
      desc: "ขาซ้ายและขวาต่อ 3.3 V กับ GND ขากลาง (wiper) เลื่อนไปตามแถบความต้านทานเมื่อหมุนลูกบิด จึงได้แรงดัน 0–3.3 V ใช้ slider ใต้ฉากเพื่อหมุน" } }],
    /** v: 0–1 → หมุนลูกบิด −135° ถึง +135° */
    setValue(v) {
      value = Math.max(0, Math.min(1, v));
      knob.rotation.y = Math.PI * 0.75 - value * Math.PI * 1.5;
    },
    get value() { return value; },
    flowPoints() { return [l0.clone().setY(0.4), new THREE.Vector3(cx, 4, cz), l2.clone().setY(0.4)]; },
  };
  api.setValue(o.value ?? 0.5);
  return api;
}

// =============================================================
// LDR (ตัวต้านทานแปรค่าตามแสง) 2 ขา
// =============================================================
export function createLDR(o = {}) {
  const a = o.a, b = o.b;
  const g = new THREE.Group();
  g.name = "LDR";
  const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2, top = 6;
  for (const p of [a, b]) {
    g.add(box(0.45, top + 2, 0.45, "silver", p.x, top / 2 - 1, p.z));
    const dx = cx - p.x, dz = cz - p.z;
    const bar = box(Math.hypot(dx, dz) * 0.7, 0.4, 0.45, "silver", p.x + dx * 0.35, top - 0.2, p.z + dz * 0.35);
    bar.rotation.y = -Math.atan2(dz, dx);
    g.add(bar);
  }
  // หน้าตัดรับแสง: ลายเส้นคดเคี้ยวของสารแคดเมียมซัลไฟด์
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const k = cv.getContext("2d");
  k.fillStyle = "#e7c27a"; k.beginPath(); k.arc(64, 64, 64, 0, Math.PI * 2); k.fill();
  k.strokeStyle = "#a2482a"; k.lineWidth = 9; k.lineJoin = "round"; k.beginPath();
  for (let i = 0; i < 6; i++) { const y = 22 + i * 17; k.moveTo(i % 2 ? 26 : 34, y); k.lineTo(i % 2 ? 94 : 102, y); }
  k.stroke();
  k.lineWidth = 6; k.strokeStyle = "#c9c9c9"; k.beginPath(); k.arc(64, 64, 60, 0, Math.PI * 2); k.stroke();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 1.8, 28), [
    new THREE.MeshStandardMaterial({ color: 0xc9c9c9, roughness: 0.4 }),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }),
    new THREE.MeshStandardMaterial({ color: 0xc9c9c9 }),
  ]);
  body.position.set(cx, top + 0.9, cz);
  g.add(body);
  const hit = hitBox(Math.abs(b.x - a.x) + 6, top + 6, 7, cx, top / 2 + 1, cz);
  g.add(hit);
  return {
    kind: "ldr",
    object: g,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "ldr", part: "ldr", priority: 5,
      title: "LDR (ตัวต้านทานแปรค่าตามแสง)",
      desc: "ความต้านทานลดลงเมื่อได้รับแสงมาก: ในที่มืดหลายร้อย kΩ ในที่สว่างเหลือราว 1 kΩ ไม่มีขั้ว เสียบด้านไหนก็ได้ ใช้ slider ใต้ฉากเพื่อปรับความสว่าง" } }],
    flowPoints() { return [a.clone().setY(0.4), new THREE.Vector3(cx, top, cz), b.clone().setY(0.4)]; },
  };
}

// =============================================================
// แผ่นโลหะสำหรับเซนเซอร์สัมผัส (ฟอยล์/เหรียญติดปลายสาย)
// =============================================================
export function createTouchPad(o = {}) {
  const p = o.at;
  const g = new THREE.Group();
  g.name = "Touch pad";
  const h = 9;
  g.add(box(0.5, h + 2, 0.5, "silver", p.x, h / 2 - 1, p.z));
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xd0d4da, roughness: 0.25, metalness: 1 });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 0.6, 32), plateMat);
  plate.position.set(p.x, h, p.z);
  g.add(plate);
  const hit = hitBox(14, 6, 14, p.x, h, p.z);
  g.add(hit);
  const info = {
    type: "component", id: o.id ?? "touchpad", part: "touchpad", priority: 6,
    title: "แผ่นโลหะสำหรับสัมผัส",
    desc: "ต่อสายจากขา Touch ไปยังแผ่นโลหะ (ฟอยล์อะลูมิเนียม เหรียญ หรือสายเปลือย) นิ้วของเราทำหน้าที่เป็นตัวเก็บประจุเพิ่มเมื่อแตะ กดค้างที่แผ่นนี้เพื่อจำลองการแตะ",
    onPress: null,
  };
  let touched = false;
  return {
    kind: "touchpad",
    object: g,
    pickables: [{ mesh: hit, info }],
    info,
    setPressed(v) {
      touched = !!v;
      plateMat.emissive.setHex(touched ? 0x1d6f72 : 0x000000);
      plate.position.y = touched ? h - 0.4 : h;
    },
    get pressed() { return touched; },
    flowPoints() { return [p.clone().setY(0.4), new THREE.Vector3(p.x, h, p.z)]; },
  };
}

// =============================================================
// Piezo buzzer (แบบ passive) 2 ขา — a = ขา +, b = ขา −
// =============================================================
export function createPiezo(o = {}) {
  const a = o.a, b = o.b;
  const g = new THREE.Group();
  g.name = "Piezo";
  const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
  for (const p of [a, b]) g.add(box(0.5, 4, 0.5, "silver", p.x, 1, p.z));
  const body = new THREE.Group();
  body.position.set(cx, 3, cz);
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 7.5, 32), new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.55 }));
  shell.position.y = 3.75;
  body.add(shell);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.2, 16), new THREE.MeshBasicMaterial({ color: 0x050505 }));
  hole.position.y = 7.55;
  body.add(hole);
  // เครื่องหมาย + ด้านบน
  const plus = new THREE.MeshBasicMaterial({ color: 0xdddddd });
  const px = (a.x - cx) * 0.55, pz = (a.z - cz) * 0.55;
  body.add(box(2.2, 0.15, 0.5, plus, px, 7.55, pz), box(0.5, 0.15, 2.2, plus, px, 7.55, pz));
  g.add(body);
  // วงคลื่นเสียง
  const rings = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(6, 0.35, 6, 40),
      new THREE.MeshBasicMaterial({ color: 0x3cc6c9, transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = Math.PI / 2;
    m.position.set(cx, 11.5, cz);
    m.userData.phase = i / 3;
    g.add(m);
    return m;
  });
  const hit = hitBox(14, 13, 14, cx, 6, cz);
  g.add(hit);
  let freq = 0, t = 0;
  return {
    kind: "piezo",
    object: g,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "piezo", part: "piezo", priority: 5,
      title: "Piezo buzzer (แบบ passive)",
      desc: "แผ่นเพียโซสั่นตามสัญญาณที่ส่งเข้ามา ความถี่สูง = เสียงแหลม ความถี่ต่ำ = เสียงทุ้ม ขายาว (+) ต่อขา GPIO ขาสั้นต่อ GND" } }],
    get freq() { return freq; },
    setTone(f) {
      freq = f;
      if (!f) { rings.forEach((r) => (r.material.opacity = 0)); body.position.y = 3; }
    },
    /** เรียกทุกเฟรมขณะมีเสียง */
    tick(dt) {
      if (!freq) return false;
      t += dt * (0.6 + Math.min(1.4, freq / 800));
      for (const r of rings) {
        const k = (t + r.userData.phase) % 1;
        r.scale.setScalar(0.6 + k * 1.6);
        r.material.opacity = (1 - k) * 0.7;
      }
      body.position.y = 3 + Math.sin(t * 90) * 0.08;
      return true;
    },
    flowPoints() { return [a.clone().setY(0.4), new THREE.Vector3(cx, 6, cz), b.clone().setY(0.4)]; },
  };
}

// =============================================================
// Servo SG90 — ตัวอยู่นอกเบรดบอร์ด (at) มีสาย 3 เส้นมาเสียบที่ pins = [GND, VCC, SIG]
// o.bin = true → มีถังขยะที่ฝาเปิดตามมุมเซอร์โว (บทถังขยะอัตโนมัติ)
// o.gate = true → ไม้กั้นลายแดง-ขาว 0° = ปิด (แนวนอน) 90° = ยกตั้งขึ้น (บทที่จอดรถอัจฉริยะ)
// =============================================================
export function createServo(o = {}) {
  const at = o.at;
  const g = new THREE.Group();
  g.name = "Servo SG90";
  const blue = new THREE.MeshStandardMaterial({ color: 0x2f6fd6, roughness: 0.5 });
  const servo = new THREE.Group();
  servo.position.copy(at);
  servo.add(box(23, 22.5, 12.2, blue, 0, 11.25, 0));
  servo.add(box(32.5, 2.5, 12.2, blue, 0, 16, 0));
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 5.8, 4, 24), blue);
  dome.position.set(6, 24.5, 0);
  servo.add(dome);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 3.2, 16), new THREE.MeshStandardMaterial({ color: 0xeeeeee }));
  shaft.position.set(6, 27.6, 0);
  servo.add(shaft);
  // แขน (horn)
  const horn = new THREE.Group();
  horn.position.set(6, 29.5, 0);
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.4 });
  horn.add(box(19, 1.6, 4, white, 7, 0, 0));
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 2, 20), white);
  horn.add(hub);
  servo.add(horn);
  // ไม้โปรแทรกเตอร์ใต้แขน: 0° ขวา, 90° หน้า, 180° ซ้าย
  if (!o.bin && !o.gate) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    const k = cv.getContext("2d");
    k.translate(128, 128);
    k.fillStyle = "rgba(255,255,255,0.82)";
    k.beginPath(); k.arc(0, 0, 124, 0, Math.PI); k.closePath(); k.fill();
    k.strokeStyle = "#333"; k.lineWidth = 2;
    for (let d = 0; d <= 180; d += 15) {
      const r = d % 45 ? 108 : 96, a = (d * Math.PI) / 180;
      k.beginPath(); k.moveTo(Math.cos(a) * 122, Math.sin(a) * 122); k.lineTo(Math.cos(a) * r, Math.sin(a) * r); k.stroke();
    }
    k.fillStyle = "#c62828"; k.font = "bold 22px sans-serif"; k.textAlign = "center"; k.textBaseline = "middle";
    for (const d of [0, 45, 90, 135, 180]) { const a = (d * Math.PI) / 180; k.fillText(`${d}°`, Math.cos(a) * 78, Math.sin(a) * 78); }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    plate.rotation.x = -Math.PI / 2;
    plate.position.set(6, 26.7, 0);
    servo.add(plate);
  }
  g.add(servo);

  // สาย 3 เส้น: น้ำตาล (GND), แดง (VCC), ส้ม (SIG)
  const colors = [0x6b3a1e, 0xd8322a, 0xf08a24];
  const start = new THREE.Vector3(at.x - 11.5, at.y + 8, at.z);
  o.pins.forEach((p, i) => {
    const s = start.clone().add(new THREE.Vector3(0, i * 1.1, 0));
    const top = p.clone().setY(p.y + 5.5);
    const curve = new THREE.CatmullRomCurve3([
      s, s.clone().add(new THREE.Vector3(-8, 4, 0)),
      s.clone().lerp(top, 0.5).setY(Math.max(s.y, top.y) + 10),
      top.clone().add(new THREE.Vector3(0, 6, 0)), top,
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.55, 6, false), new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.6 })));
  });
  // หัวต่อ 3 ช่อง
  const mid = o.pins[1];
  const hdir = o.pins[2].clone().sub(o.pins[0]);
  const housing = box(Math.max(2.4, hdir.length() + 2.4), 5.5, 2.5, "plastic", mid.x, mid.y + 2.75, mid.z);
  housing.rotation.y = -Math.atan2(hdir.z, hdir.x);
  g.add(housing);

  // ถังขยะ (ตัวเลือก)
  let lid = null;
  if (o.bin) {
    const binMat = new THREE.MeshStandardMaterial({ color: 0x3d9a5b, roughness: 0.6 });
    const bw = 42, bh = 40, bd = 32;
    const bc = new THREE.Vector3(at.x - 34, at.y, at.z);
    for (const [w, h, d, x, z] of [[bw, bh, 2, 0, bd / 2], [bw, bh, 2, 0, -bd / 2], [2, bh, bd, bw / 2, 0], [2, bh, bd, -bw / 2, 0]]) {
      g.add(box(w, h, d, binMat, bc.x + x, bc.y + h / 2, bc.z + z));
    }
    g.add(box(bw, 2, bd, binMat, bc.x, bc.y + 1, bc.z));
    const lidPivot = new THREE.Group();
    lidPivot.position.set(bc.x, bc.y + bh + 1, bc.z - bd / 2);
    const lidMesh = box(bw + 4, 2.2, bd + 4, new THREE.MeshStandardMaterial({ color: 0x2e7d46, roughness: 0.5 }), 0, 0, bd / 2);
    lidPivot.add(lidMesh);
    g.add(lidPivot);
    lid = lidPivot;
    // สัญลักษณ์รีไซเคิลบนตัวถัง
    const cv = document.createElement("canvas");
    cv.width = cv.height = 128;
    const k = cv.getContext("2d");
    k.fillStyle = "#ffffff"; k.font = "bold 84px sans-serif"; k.textAlign = "center"; k.textBaseline = "middle";
    k.fillText("♻", 64, 70);
    const tex = new THREE.CanvasTexture(cv);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    sign.position.set(bc.x, bc.y + bh / 2, bc.z + bd / 2 + 1.1);
    g.add(sign);
  }

  // ไม้กั้น (ตัวเลือก): หมุนรอบแกนหน้า-หลังที่ปลายแกนเซอร์โว
  let gate = null;
  if (o.gate) {
    gate = new THREE.Group();
    gate.position.set(at.x + 6, at.y + 33, at.z + 2);
    const red = new THREE.MeshStandardMaterial({ color: 0xd8322a, roughness: 0.5 });
    const wht = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.5 });
    for (let i = 0; i < 8; i++) gate.add(box(9, 3, 3, i % 2 ? wht : red, 4.5 + i * 9, 0, 0));
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 4, 20), red);
    hub.rotation.x = Math.PI / 2;
    gate.add(hub);
    g.add(gate);
  }

  const hit = hitBox(34, 32, 16, at.x, at.y + 16, at.z);
  g.add(hit);
  let current = 90, target = 90;
  const apply = () => {
    horn.rotation.y = (-current * Math.PI) / 180; // 0° = ขวา, 90° = หันเข้าหากล้อง, 180° = ซ้าย (ตรงกับไม้โปรแทรกเตอร์)
    if (lid) lid.rotation.x = (-Math.min(current, 110) * Math.PI) / 180;
    if (gate) gate.rotation.z = (Math.min(current, 90) * Math.PI) / 180;
  };
  const api = {
    kind: "servo",
    object: g,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "servo", part: "servo", priority: 5,
      title: o.gate ? "เซอร์โว SG90 + ไม้กั้นทางเข้า" : "เซอร์โวมอเตอร์ SG90",
      desc: "มอเตอร์ที่หมุนไปยังมุม 0–180° ตามความกว้างพัลส์ที่ส่งมาทุก 20 ms สายน้ำตาล = GND, แดง = ไฟเลี้ยง 5 V, ส้ม = สัญญาณ" } }],
    get angle() { return current; },
    setTarget(a) { target = a; },
    /** หมุนเข้าหามุมเป้าหมายด้วยความเร็วประมาณ 600°/s (SG90 ≈ 0.1 s ต่อ 60°) */
    tick(dt) {
      if (Math.abs(target - current) < 0.5) { current = target; apply(); return false; }
      const step = 600 * dt;
      current += Math.sign(target - current) * Math.min(step, Math.abs(target - current));
      apply();
      return true;
    },
  };
  apply();
  return api;
}

// =============================================================
// เซนเซอร์อัลตราโซนิก HC-SR04 — pins = [VCC, TRIG, ECHO, GND] เรียงในแนวแถว หน้าเซนเซอร์หันไปทาง +z
// =============================================================
export function createUltrasonic(o = {}) {
  const pins = o.pins;
  const g = new THREE.Group();
  g.name = "HC-SR04";
  const cx = (pins[0].x + pins[3].x) / 2, cz = pins[0].z;
  const dir = pins[3].x > pins[0].x ? 1 : -1;
  for (const p of pins) g.add(box(0.64, 7, 0.64, "gold", p.x, 1.5, p.z));
  g.add(box(10.2, 2.5, 2.5, "plastic", cx, 3.5, cz));
  const pcbY = 4.8, pcbH = 20;
  const pcb = box(45, pcbH, 1.6, new THREE.MeshStandardMaterial({ color: 0x1f5fbf, roughness: 0.55 }), cx, pcbY + pcbH / 2, cz);
  g.add(pcb);
  const silver = material("shield");
  const mesh = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.9 });
  for (const sx of [-13.5, 13.5]) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 12, 32, 1, true), silver);
    can.rotation.x = Math.PI / 2;
    can.position.set(cx + sx, pcbY + pcbH / 2 + 1, cz + 6.8);
    g.add(can);
    const grill = new THREE.Mesh(new THREE.CircleGeometry(7.8, 32), mesh);
    grill.position.set(cx + sx, pcbY + pcbH / 2 + 1, cz + 12.7);
    g.add(grill);
  }
  // ป้ายชื่อขาบน PCB
  const cv = document.createElement("canvas");
  cv.width = 450; cv.height = 200;
  const k = cv.getContext("2d");
  k.fillStyle = "#fff"; k.font = "bold 26px monospace"; k.textAlign = "center";
  k.fillText("HC-SR04", 225, 34);
  k.font = "bold 20px monospace";
  ["VCC", "TRIG", "ECHO", "GND"].forEach((t, i) => k.fillText(t, 225 + (dir * (i - 1.5) * 25.4), 188));
  const tex = new THREE.CanvasTexture(cv);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(45, 20), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  label.position.set(cx, pcbY + pcbH / 2, cz + 0.85);
  g.add(label);

  // ลำคลื่นและวัตถุ (มือ) ตามระยะที่ตั้ง — 1 cm = 1.2 หน่วยในฉาก
  const SCALE = 1.2;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x3cc6c9, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }));
  beam.rotation.x = Math.PI / 2;
  g.add(beam);
  const hand = new THREE.Mesh(new THREE.BoxGeometry(22, 26, 6), new THREE.MeshStandardMaterial({ color: 0xe0ac86, roughness: 0.7 }));
  g.add(hand);
  const yC = pcbY + pcbH / 2 + 1, z0 = cz + 12.7;
  const hit = hitBox(46, 26, 16, cx, yC, cz + 6);
  g.add(hit);
  let dist = 50;
  const api = {
    kind: "ultrasonic",
    object: g,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "us", part: "ultrasonic", priority: 5,
      title: "เซนเซอร์อัลตราโซนิก HC-SR04",
      desc: "ลำโพงซ้าย (T) ส่งคลื่นเสียง 40 kHz ที่หูไม่ได้ยิน แล้วไมโครโฟนขวา (R) รอฟังเสียงสะท้อน ขา ECHO เป็น HIGH นานเท่ากับเวลาเดินทางไป–กลับ ใช้ slider ใต้ฉากเลื่อนวัตถุ" } }],
    /** ระยะวัตถุ (cm) */
    setValue(cm) {
      dist = cm;
      const len = Math.max(1, cm * SCALE);
      beam.scale.set(4 + len * 0.12, len, 4 + len * 0.12);
      beam.position.set(cx, yC, z0 + len / 2);
      hand.position.set(cx, yC, z0 + len + 3);
      hand.visible = cm < 120;
    },
    get distance() { return dist; },
  };
  api.setValue(o.distance ?? 50);
  return api;
}

// =============================================================
// จอ LCD 16×2 แบบ I²C — pins = [GND, VCC, SDA, SCL] เรียงในแนวแถว หน้าจอหันไปทาง +z
// setText(["บรรทัด 1", "บรรทัด 2"]) แสดงข้อความ (รองรับอักษร ASCII เหมือนจอจริง)
// =============================================================
export function createLCD(o = {}) {
  const pins = o.pins;
  const g = new THREE.Group();
  g.name = "LCD 16x2 I2C";
  const cx = (pins[0].x + pins[3].x) / 2, cz = pins[0].z;
  for (const p of pins) g.add(box(0.64, 7, 0.64, "gold", p.x, 1.5, p.z));
  g.add(box(10.2, 2.5, 2.5, "plastic", cx, 3.5, cz));
  const W = 80, H = 36, y0 = 5;
  g.add(box(W, H, 1.6, new THREE.MeshStandardMaterial({ color: 0x1d7f43, roughness: 0.6 }), cx, y0 + H / 2, cz));
  g.add(box(71, 24, 6, new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.5 }), cx, y0 + H / 2, cz + 3.8));
  // บอร์ดแปลง I²C ด้านหลัง
  g.add(box(42, 19, 1.6, material("plastic"), cx, y0 + 10, cz - 4));
  const cv = document.createElement("canvas");
  cv.width = 640; cv.height = 160;
  const k = cv.getContext("2d");
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(64, 16), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.set(cx, y0 + H / 2, cz + 6.85);
  g.add(screen);
  let backlight = true, lines = ["", ""];
  function draw() {
    k.fillStyle = backlight ? "#3b74e0" : "#1d2f5a";
    k.fillRect(0, 0, 640, 160);
    // ช่องตัวอักษร 16 × 2
    for (let r = 0; r < 2; r++) for (let c = 0; c < 16; c++) {
      k.fillStyle = "rgba(255,255,255,0.06)";
      k.fillRect(8 + c * 39.5, 12 + r * 74, 35, 62);
    }
    k.fillStyle = backlight ? "#f2f6ff" : "#8090b0";
    k.font = "bold 50px 'IBM Plex Mono', monospace";
    k.textBaseline = "middle";
    for (let r = 0; r < 2; r++) {
      const s = (lines[r] ?? "").replace(/[^\x20-\x7e]/g, "?").padEnd(16).slice(0, 16);
      for (let c = 0; c < 16; c++) k.fillText(s[c], 12 + c * 39.5, 45 + r * 74);
    }
    tex.needsUpdate = true;
  }
  draw();
  const hit = hitBox(W, H, 12, cx, y0 + H / 2, cz + 2);
  g.add(hit);
  return {
    kind: "lcd",
    object: g,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "lcd", part: "lcd", priority: 5,
      title: "จอ LCD 16×2 แบบ I²C",
      desc: "แสดงตัวอักษร 2 บรรทัด บรรทัดละ 16 ตัว ใช้สายเพียง 4 เส้น: GND, VCC (5 V), SDA → GPIO 21, SCL → GPIO 22 ตั้งค่าและสั่งงานด้วยไลบรารี LiquidCrystal_I2C (แสดงภาษาไทยไม่ได้)" } }],
    /** lines: array ของข้อความ 2 บรรทัด */
    setText(l) { lines = [...l]; draw(); },
    setBacklight(on) { backlight = !!on; draw(); },
  };
}

// =============================================================
// LED RGB แบบแคโทดร่วม 4 ขา — legs = [R, K (ร่วม, ยาวสุด), G, B]
// setChannel("r" | "g" | "b", 0–1) ผสมสีให้อัตโนมัติ เช่น แดง + เขียว = เหลือง
// =============================================================
export function createRGBLed(o = {}) {
  const legs = o.legs;
  const g = new THREE.Group();
  g.name = "RGB LED";
  const baseY = 5.5;
  const cx = (legs[0].x + legs[3].x) / 2, cz = (legs[0].z + legs[3].z) / 2;
  legs.forEach((p, i) => {
    const len = baseY + 2 + (i === 1 ? 0.8 : 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, len, 6), material("silver"));
    leg.position.set(p.x, len / 2 - 2, p.z);
    g.add(leg);
    const dx = cx - p.x, dz = cz - p.z;
    if (Math.hypot(dx, dz) > 0.2) {
      const bar = box(Math.hypot(dx, dz) * 0.75, 0.4, 0.45, "silver", p.x + dx * 0.37, baseY - 0.3, p.z + dz * 0.37);
      bar.rotation.y = -Math.atan2(dz, dx);
      g.add(bar);
    }
  });
  const epoxy = new THREE.MeshPhysicalMaterial({
    color: 0xf2f2f2, transparent: true, opacity: 0.88, roughness: 0.55, emissive: 0x000000, emissiveIntensity: 1, clearcoat: 0.6,
  });
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 1, 24), epoxy);
  flange.position.set(cx, baseY + 0.5, cz);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 5, 24), epoxy);
  body.position.set(cx, baseY + 3.5, cz);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), epoxy);
  dome.position.set(cx, baseY + 6, cz);
  g.add(flange, body, dome);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: getGlowTexture(), color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  glow.position.set(cx, baseY + 4.5, cz);
  glow.scale.setScalar(20);
  g.add(glow);
  const light = new THREE.PointLight(0xffffff, 0, 45, 2);
  light.position.set(cx, baseY + 5, cz);
  g.add(light);
  const hit = hitBox(Math.abs(legs[3].x - legs[0].x) + 6, baseY + 9, 7, cx, (baseY + 7) / 2, cz);
  g.add(hit);
  const lv = { r: 0, g: 0, b: 0 };
  const col = new THREE.Color();
  function apply() {
    const m = Math.max(lv.r, lv.g, lv.b);
    col.setRGB(lv.r, lv.g * 0.85, lv.b);
    epoxy.emissive.copy(col).multiplyScalar(2.2);
    epoxy.color.setRGB(0.95 - m * 0.3 + lv.r * 0.3, 0.95 - m * 0.3 + lv.g * 0.3, 0.95 - m * 0.3 + lv.b * 0.3);
    glow.material.color.copy(col);
    glow.material.opacity = m * 0.85;
    light.color.copy(col);
    light.intensity = m * 900;
  }
  return {
    kind: "rgb",
    object: g,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "rgb", part: "rgb", priority: 4,
      title: "LED RGB (แคโทดร่วม)",
      desc: "LED 3 สีในตัวเดียว ขายาวที่สุดคือขาร่วม (−) ต่อ GND อีก 3 ขาคือ แดง เขียว น้ำเงิน แต่ละขาต้องมีตัวต้านทานของตัวเอง เปิดหลายสีพร้อมกันจะได้สีผสม เช่น แดง + เขียว = เหลือง" } }],
    setChannel(ch, v) { lv[ch] = Math.max(0, Math.min(1, v)); apply(); },
    get levels() { return { ...lv }; },
  };
}

// =============================================================
// จอ OLED 0.96" 128×64 (SSD1306, I²C) — pins = [GND, VCC, SCL, SDA] เรียงในแนวแถว หน้าจอหันไปทาง +z
// render(ops) วาดภาพจากรายการคำสั่ง (text / rect / line / circle) แบบพิกเซลขาวดำจริง
// =============================================================
export function createOLED(o = {}) {
  const pins = o.pins;
  const g = new THREE.Group();
  g.name = "OLED 128x64";
  const cx = (pins[0].x + pins[3].x) / 2, cz = pins[0].z;
  for (const p of pins) g.add(box(0.64, 7, 0.64, "gold", p.x, 1.5, p.z));
  g.add(box(10.2, 2.5, 2.5, "plastic", cx, 3.5, cz));
  const W = 27, H = 28, y0 = 5;
  g.add(box(W, H, 1.6, new THREE.MeshStandardMaterial({ color: 0x1b3d8f, roughness: 0.55 }), cx, y0 + H / 2, cz));
  g.add(box(25, 15, 1.2, new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.2, metalness: 0.2 }), cx, y0 + H / 2 + 1, cz + 1.3));
  // ป้ายขาบน PCB
  const lc = document.createElement("canvas");
  lc.width = 270; lc.height = 40;
  const lk = lc.getContext("2d");
  lk.fillStyle = "#fff"; lk.font = "bold 10px monospace"; lk.textAlign = "center";
  ["GND", "VCC", "SCL", "SDA"].forEach((t, i) => lk.fillText(t, 135 + (i - 1.5) * 25.4 * (pins[3].x > pins[0].x ? 1 : -1), 28));
  const lt = new THREE.CanvasTexture(lc);
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(27, 4), new THREE.MeshBasicMaterial({ map: lt, transparent: true }));
  lbl.position.set(cx, y0 + 3, cz + 0.85);
  g.add(lbl);

  // หน้าจอพิกเซล 128×64
  const cv = document.createElement("canvas");
  cv.width = 128; cv.height = 64;
  const k = cv.getContext("2d", { willReadFrequently: true });
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(22, 11), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.set(cx, y0 + H / 2 + 1, cz + 1.95);
  g.add(screen);
  const PIX = [150, 220, 255]; // สีพิกเซลติด (ฟ้าอมขาว)

  function render(ops = []) {
    k.fillStyle = "#000"; k.fillRect(0, 0, 128, 64);
    k.fillStyle = "#fff"; k.strokeStyle = "#fff"; k.lineWidth = 1;
    k.textBaseline = "top";
    for (const op of ops) {
      if (op.t === "text") {
        k.font = `${7 * op.size}px "IBM Plex Mono", monospace`;
        [...op.s].forEach((ch, i) => k.fillText(ch, op.x + i * 6 * op.size, op.y + 0.5 * op.size));
      } else if (op.t === "rect") {
        if (op.fill) k.fillRect(op.x, op.y, op.w, op.h);
        else k.strokeRect(op.x + 0.5, op.y + 0.5, op.w - 1, op.h - 1);
      } else if (op.t === "line") {
        k.beginPath(); k.moveTo(op.x0 + 0.5, op.y0 + 0.5); k.lineTo(op.x1 + 0.5, op.y1 + 0.5); k.stroke();
      } else if (op.t === "circle") {
        k.beginPath(); k.arc(op.x + 0.5, op.y + 0.5, op.r, 0, Math.PI * 2);
        op.fill ? k.fill() : k.stroke();
      }
    }
    // ตัดเป็นขาวดำจริง (ไม่มีเทา) แบบจอ OLED
    const img = k.getImageData(0, 0, 128, 64);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const on = d[i] > 110;
      d[i] = on ? PIX[0] : 4; d[i + 1] = on ? PIX[1] : 6; d[i + 2] = on ? PIX[2] : 10; d[i + 3] = 255;
    }
    k.putImageData(img, 0, 0);
    tex.needsUpdate = true;
  }
  render([]);
  const hit = hitBox(W, H, 8, cx, y0 + H / 2, cz + 1);
  g.add(hit);
  return {
    kind: "oled",
    object: g,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "oled", part: "oled", priority: 5,
      title: "จอ OLED 0.96\" 128×64 (SSD1306)",
      desc: "จอพิกเซลขาวดำ 128 × 64 จุด สว่างในตัวไม่ต้องมีไฟพื้นหลัง ใช้ไฟ 3.3 V ต่อ I²C เพียง 2 สาย (SDA → GPIO 21, SCL → GPIO 22) แอดเดรสมักเป็น 0x3C" } }],
    render,
  };
}

// =============================================================
// สายหลายเส้นจากตัวอุปกรณ์นอกเบรดบอร์ดมาเสียบรู (ใช้ร่วมกันหลายชิ้นส่วน)
// =============================================================
function cableTo(g, start, pins, colors) {
  pins.forEach((p, i) => {
    const s = start.clone().add(new THREE.Vector3(i * 1.4, 0, 0));
    const top = p.clone().setY(p.y + 5.5);
    const curve = new THREE.CatmullRomCurve3([
      s, s.clone().lerp(top, 0.3).setY(Math.max(s.y, top.y) + 6),
      s.clone().lerp(top, 0.7).setY(Math.max(s.y, top.y) + 10),
      top.clone().add(new THREE.Vector3(0, 5, 0)), top,
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.55, 6, false), new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.6 })));
    g.add(box(2.3, 5.5, 2.3, "plastic", p.x, p.y + 2.75, p.z));
  });
}

// =============================================================
// DHT22 / DHT11 — pins = [VCC, DATA, NC, GND] เรียงในแนวแถว ตะแกรงหันไปทาง +z
// o.model = "DHT11": ตัวสีฟ้าเล็กกว่า (ชุดคิตของห้องแล็บ)
// =============================================================
export function createDHT22(o = {}) {
  const pins = o.pins;
  const dht11 = o.model === "DHT11";
  const g = new THREE.Group();
  g.name = dht11 ? "DHT11" : "DHT22";
  const cx = (pins[0].x + pins[3].x) / 2, cz = pins[0].z;
  for (const p of pins) g.add(box(0.6, 6, 0.4, "silver", p.x, 1, p.z));
  const y0 = 3.5, W = dht11 ? 12 : 15.1, H = dht11 ? 15.5 : 25, T = dht11 ? 5.5 : 7.7;
  const face = dht11 ? "#3b8fd6" : "#f4f4ef";
  const cv = document.createElement("canvas");
  cv.width = 151; cv.height = 250;
  const k = cv.getContext("2d");
  k.fillStyle = face; k.fillRect(0, 0, 151, 250);
  k.fillStyle = dht11 ? "#1d4f7a" : "#3a3a3a";
  const rows = dht11 ? 7 : 9;
  for (let r = 0; r < rows; r++) for (let c = 0; c < 6; c++) k.fillRect(18 + c * 20, 16 + r * (dht11 ? 22 : 19), 12, dht11 ? 13 : 11);
  k.fillStyle = dht11 ? "#ffffff" : "#3a3a3a";
  k.font = "bold 20px monospace"; k.textAlign = "center"; k.fillText(dht11 ? "DHT11" : "DHT22", 75, 222);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const side = new THREE.MeshStandardMaterial({ color: dht11 ? 0x3b8fd6 : 0xf0f0ea, roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, T), [side, side, side, side, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }), side]);
  body.position.set(cx, y0 + H / 2, cz + 1);
  g.add(body);
  const hit = hitBox(W + 2, H + 4, T + 4, cx, y0 + H / 2, cz + 1);
  g.add(hit);
  return {
    kind: "dht",
    object: g,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "dht", part: "dht", priority: 5,
      title: dht11 ? "เซนเซอร์ DHT11" : "เซนเซอร์ DHT22 (AM2302)",
      desc: dht11
        ? "วัดอุณหภูมิ 0–50 °C (±2 °C) และความชื้นสัมพัทธ์ 20–80% (±5%) ความละเอียด 1 หน่วย ส่งข้อมูลดิจิทัลผ่านสายเส้นเดียว ขาจากซ้าย: VCC, DATA, ไม่ใช้, GND (แบบโมดูล 3 ขาให้ดูชื่อขาบนแผ่น)"
        : "วัดอุณหภูมิ −40 ถึง 80 °C (±0.5 °C) และความชื้นสัมพัทธ์ 0–100% (±2–5%) ส่งข้อมูลดิจิทัลผ่านสายเส้นเดียว อ่านได้ไม่เร็วกว่าทุก 2 วินาที ขาจากซ้าย: VCC, DATA, ไม่ใช้, GND" } }],
  };
}

// =============================================================
// เซนเซอร์ความชื้นดินแบบ capacitive ปักในกระถาง — pins = [GND, VCC, AOUT]
// setValue(0–1): ดินเปียกขึ้น สีเข้มขึ้น ใบไม้เขียวขึ้น
// =============================================================
export function createSoilSensor(o = {}) {
  const at = o.at;
  const g = new THREE.Group();
  g.name = "Soil sensor";
  const potH = 26;
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(20, 15, potH, 32), new THREE.MeshStandardMaterial({ color: 0xb5623a, roughness: 0.8 }));
  pot.position.set(at.x, at.y + potH / 2, at.z);
  g.add(pot);
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 1 });
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(18.5, 18.5, 1.5, 32), soilMat);
  soil.position.set(at.x, at.y + potH - 0.2, at.z);
  g.add(soil);
  // ต้นไม้เล็ก ๆ
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x6f8f3a, roughness: 0.7 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 16, 8), new THREE.MeshStandardMaterial({ color: 0x4f7a34 }));
  stem.position.set(at.x - 9, at.y + potH + 8, at.z - 3);
  g.add(stem);
  for (const [dx, dy, dz, r] of [[-4, 15, 0, 4.2], [4, 12, 1.5, 3.8], [0, 18, -1.5, 3.4]]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), leafMat);
    leaf.scale.y = 0.55;
    leaf.position.set(at.x - 9 + dx, at.y + potH + dy, at.z - 3 + dz);
    g.add(leaf);
  }
  // แผ่นเซนเซอร์ปักดิน: capacitive = แผ่นดำเคลือบ, resistive = ขาโลหะ 2 แฉก (YL-69) + บอร์ด LM393 วางข้างกระถาง
  const resistive = o.probe === "resistive";
  let start;
  if (resistive) {
    const pcb = new THREE.MeshStandardMaterial({ color: 0x1f4fa8, roughness: 0.6 });
    g.add(box(20, 10, 1.6, pcb, at.x + 6, at.y + potH + 16, at.z + 2));
    for (const dx of [-5, 5]) g.add(box(3.2, 34, 0.8, new THREE.MeshStandardMaterial({ color: 0xd9c27a, metalness: 0.8, roughness: 0.35 }), at.x + 6 + dx, at.y + potH + 0, at.z + 2));
    g.add(box(4, 3, 3, "plastic", at.x + 6, at.y + potH + 22, at.z + 2));
    // บอร์ด LM393 ข้างกระถาง (สายจากหัววัด 2 เส้น)
    const bx = at.x + 30, bz = at.z + 14;
    g.add(box(14, 1.6, 30, pcb, bx, at.y + 1, bz));
    g.add(box(5, 1.6, 5, "chip", bx, at.y + 2.6, bz + 2));
    g.add(box(6, 4, 6, new THREE.MeshStandardMaterial({ color: 0x2a5fd0, roughness: 0.4 }), bx, at.y + 3.8, bz - 7));
    for (const [dz, col] of [[-12, 0xd8322a], [-9, 0xf2c21b]]) {
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(at.x + 6, at.y + potH + 22, at.z + 2), new THREE.Vector3(at.x + 20, at.y + potH + 14, at.z + 8), new THREE.Vector3(bx, at.y + 6, bz + dz)]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.5, 6, false), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })));
    }
    start = new THREE.Vector3(bx, at.y + 3, bz + 14);
  } else {
    const probe = box(14, 32, 1.6, new THREE.MeshStandardMaterial({ color: 0x16181b, roughness: 0.5 }), at.x + 6, at.y + potH + 8, at.z + 2);
    g.add(probe);
    g.add(box(10, 6, 2.6, "chip", at.x + 6, at.y + potH + 19, at.z + 3));
    start = new THREE.Vector3(at.x + 4, at.y + potH + 24, at.z + 2);
  }
  cableTo(g, start, o.pins, [0x26282c, 0xd8322a, 0xf2c21b]);
  const hit = hitBox(42, potH + 30, 42, at.x, at.y + (potH + 30) / 2, at.z);
  g.add(hit);
  const dry = new THREE.Color(0xa98a5e), wet = new THREE.Color(0x2e2115);
  const leafDry = new THREE.Color(0xa59a3f), leafWet = new THREE.Color(0x2f8f3f);
  return {
    kind: "soil",
    object: g,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "soil", part: "soil", priority: 3,
      ...(resistive ? {
        title: "เซนเซอร์ความชื้นดินแบบ resistive (YL-69 + LM393)",
        desc: "ขาโลหะ 2 แฉกวัดความต้านทานของดิน ดินเปียกนำไฟฟ้าดี ทำให้แรงดันที่ขา AO ต่ำลง: ดินแห้ง = ค่าสูง, ดินเปียก = ค่าต่ำ บอร์ด LM393 มีขา VCC, GND, DO, AO สาย: ดำ GND, แดง VCC 5 V, เหลือง AO (ไม่ใช้ DO) ขาโลหะผุกร่อนถ้าจ่ายไฟค้างไว้นาน",
      } : {
        title: "เซนเซอร์ความชื้นดินแบบ capacitive",
        desc: "วัดความจุไฟฟ้าของดินซึ่งเปลี่ยนตามปริมาณน้ำ ไม่มีโลหะสัมผัสดินจึงไม่ผุกร่อน ให้แรงดันแอนะล็อก: ดินแห้ง = แรงดันสูง, ดินเปียก = แรงดันต่ำ สาย: ดำ GND, แดง VCC 3.3 V, เหลือง AOUT",
      }) } }],
    setValue(v) {
      soilMat.color.copy(dry).lerp(wet, v);
      leafMat.color.copy(leafDry).lerp(leafWet, v);
    },
  };
}

// =============================================================
// โมดูลรีเลย์ 1 ช่อง + หลอดไฟ 5 V และรางถ่าน — pins = [IN, VCC, GND]
// setEnergized(true): คอยล์ทำงาน ไฟแสดงสถานะติด หลอดสว่าง
// =============================================================
export function createRelay(o = {}) {
  const at = o.at;
  const g = new THREE.Group();
  g.name = "Relay module";
  g.add(box(50, 1.6, 26, new THREE.MeshStandardMaterial({ color: 0x1f4fa8, roughness: 0.6 }), at.x, at.y + 5, at.z));
  for (const [x, z] of [[-22, -10], [22, -10], [-22, 10], [22, 10]]) g.add(box(2, 5, 2, "silver", at.x + x, at.y + 2.5, at.z + z));
  // ตัวรีเลย์
  const coilMat = new THREE.MeshStandardMaterial({ color: 0x2a5fd0, roughness: 0.4 });
  g.add(box(19, 15.5, 15, coilMat, at.x + 2, at.y + 13.5, at.z));
  // ขั้วต่อสาย 3 ช่อง (COM, NO, NC)
  g.add(box(9, 10, 15, new THREE.MeshStandardMaterial({ color: 0x2d6fd0, roughness: 0.5 }), at.x + 20, at.y + 10.5, at.z));
  // ไฟแสดงสถานะ
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x552222, emissive: 0xff2222, emissiveIntensity: 0, roughness: 0.3 });
  g.add(box(2, 1, 1.2, ledMat, at.x - 16, at.y + 6.3, at.z + 8));
  const start = new THREE.Vector3(at.x - 24, at.y + 7, at.z);
  cableTo(g, start, o.pins, [0xf08a24, 0xd8322a, 0x26282c]);

  // รางถ่าน + หลอดไฟ (วงจรฝั่งโหลด แยกจาก ESP32)
  const lampX = at.x + 62;
  g.add(box(40, 14, 20, material("plastic"), lampX - 6, at.y + 7, at.z + 24));
  for (const dx of [-14, -2, 10]) {
    const cell = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 10, 16), new THREE.MeshStandardMaterial({ color: 0xc9a23a, metalness: 0.6, roughness: 0.4 }));
    cell.rotation.x = Math.PI / 2;
    cell.position.set(lampX - 6 + dx, at.y + 14, at.z + 24);
    g.add(cell);
  }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(9, 11, 8, 20), material("silver"));
  base.position.set(lampX, at.y + 4, at.z - 6);
  g.add(base);
  const bulbMat = new THREE.MeshPhysicalMaterial({ color: 0xf6f0d8, transparent: true, opacity: 0.75, roughness: 0.15, emissive: 0xffc860, emissiveIntensity: 0, clearcoat: 1 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(12, 24, 16), bulbMat);
  bulb.position.set(lampX, at.y + 19, at.z - 6);
  g.add(bulb);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: getGlowTexture(), color: 0xffc860, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.copy(bulb.position);
  glow.scale.setScalar(60);
  g.add(glow);
  const light = new THREE.PointLight(0xffc860, 0, 140, 2);
  light.position.copy(bulb.position);
  g.add(light);
  // สายฝั่งโหลด
  const loadWire = (pts, color) => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, 0.7, 6, false), new THREE.MeshStandardMaterial({ color })));
  loadWire([[at.x + 22, at.y + 15, at.z + 3], [at.x + 34, at.y + 24, at.z + 12], [lampX - 22, at.y + 12, at.z + 24]], 0xd8322a);
  loadWire([[at.x + 22, at.y + 15, at.z - 3], [at.x + 36, at.y + 22, at.z - 8], [lampX - 9, at.y + 6, at.z - 6]], 0xd8322a);
  loadWire([[lampX + 9, at.y + 6, at.z - 6], [lampX + 24, at.y + 8, at.z + 8], [lampX + 14, at.y + 9, at.z + 24]], 0x26282c);

  const hit = hitBox(54, 26, 30, at.x, at.y + 12, at.z);
  g.add(hit);
  let on = false;
  return {
    kind: "relay",
    object: g,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "relay", part: "relay", priority: 4,
      title: "โมดูลรีเลย์ 1 ช่อง",
      desc: "สวิตช์ไฟฟ้าที่ควบคุมด้วยแรงดันต่ำ คอยล์ดูดหน้าสัมผัสจนได้ยินเสียงคลิก ทำให้ขั้ว COM ต่อกับ NO ฝั่งโหลดแยกทางไฟฟ้าจาก ESP32 โมดูลส่วนใหญ่ทำงานเมื่อขา IN เป็น LOW (active LOW)" } }],
    get energized() { return on; },
    /** คืน true เมื่อสถานะเปลี่ยน (ใช้เล่นเสียงคลิก) */
    setEnergized(v) {
      const n = !!v;
      if (n === on) return false;
      on = n;
      ledMat.emissiveIntensity = on ? 3 : 0;
      bulbMat.emissiveIntensity = on ? 2.4 : 0;
      glow.material.opacity = on ? 0.75 : 0;
      light.intensity = on ? 3500 : 0;
      return true;
    },
  };
}

// =============================================================
// PIR HC-SR501 — pins = [VCC, OUT, GND] เรียงในแนวแถว แผ่น PCB วางนอน โดมอยู่ด้านบน
// setPressed(true): มีคนเคลื่อนไหว (แสดงหุ่นคนหน้าเซนเซอร์)
// =============================================================
export function createPIR(o = {}) {
  const pins = o.pins;
  const g = new THREE.Group();
  g.name = "PIR HC-SR501";
  const mid = pins[1];
  const y = 10, cz = mid.z - 10;
  for (const p of pins) g.add(box(0.64, y + 2, 0.64, "gold", p.x, y / 2 - 1, p.z));
  g.add(box(32, 1.6, 24, new THREE.MeshStandardMaterial({ color: 0x1d7f43, roughness: 0.6 }), mid.x, y, cz));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(11.5, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: 0xf6f6f0, roughness: 0.55, clearcoat: 0.4 }));
  dome.position.set(mid.x, y + 0.8, cz);
  g.add(dome);
  // ตัวปรับค่า 2 ตัว
  for (const dx of [-11, 11]) {
    const trim = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 2.5, 12), new THREE.MeshStandardMaterial({ color: 0xe9c46a }));
    trim.position.set(mid.x + dx, y - 2, cz + 7);
    g.add(trim);
  }
  // หุ่นคน
  const person = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0x3f7fd0, roughness: 0.7 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(6, 18, 4, 12), skin);
  torso.position.y = 17;
  const head = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe0ac86, roughness: 0.7 }));
  head.position.y = 34;
  person.add(torso, head);
  person.position.set(mid.x + 4, -8.5, cz + 58);
  person.visible = false;
  g.add(person);
  const hit = hitBox(34, 22, 26, mid.x, y + 6, cz);
  g.add(hit);
  const info = {
    type: "component", id: o.id ?? "pir", part: "pir", priority: 5,
    title: "เซนเซอร์ตรวจจับการเคลื่อนไหว PIR (HC-SR501)",
    desc: "จับรังสีอินฟราเรดจากความร้อนร่างกายที่เคลื่อนที่ ขา OUT ให้ 3.3 V (HIGH) เมื่อพบการเคลื่อนไหว ใช้ไฟเลี้ยง 5 V มีตัวปรับระยะและเวลาหน่วง กดค้างที่โดมเพื่อจำลองคนเดินผ่าน",
    onPress: null,
  };
  let on = false;
  return {
    kind: "pir",
    object: g,
    info,
    pickables: [{ mesh: hit, info }],
    get pressed() { return on; },
    setPressed(v) { on = !!v; person.visible = on; },
  };
}

// =============================================================
// Keypad แบบเมมเบรน 4×4 — pins = [R1, R2, R3, R4, C1, C2, C3, C4], at = ตำแหน่งบนโต๊ะ
// แต่ละปุ่มกดได้ในฉาก: keys[].info.onPress กำหนดโดย sim-panel
// =============================================================
const KEY_LAYOUT = ["1", "2", "3", "A", "4", "5", "6", "B", "7", "8", "9", "C", "*", "0", "#", "D"];
export function createKeypad(o = {}) {
  const at = o.at;
  const g = new THREE.Group();
  g.name = "Keypad 4x4";
  const y0 = at.y + 1;
  g.add(box(69, 1.2, 77, new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.7 }), at.x, y0, at.z));
  const pickables = [];
  const keys = KEY_LAYOUT.map((ch, i) => {
    const c = i % 4, r = (i - c) / 4;
    const x = at.x + (c - 1.5) * 16.2, z = at.z + (r - 1.5) * 17.5;
    const letter = c === 3;
    const cv = document.createElement("canvas");
    cv.width = cv.height = 64;
    const k = cv.getContext("2d");
    k.fillStyle = letter ? "#c94f4f" : "#e8e8e4"; k.fillRect(0, 0, 64, 64);
    k.fillStyle = letter ? "#fff" : "#1b1d21"; k.font = "bold 40px sans-serif"; k.textAlign = "center"; k.textBaseline = "middle";
    k.fillText(ch, 32, 34);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const side = new THREE.MeshStandardMaterial({ color: letter ? 0x9e3c3c : 0xc9c9c4, roughness: 0.6 });
    const keyMesh = new THREE.Mesh(new THREE.BoxGeometry(13, 1.6, 13), [side, side, new THREE.MeshBasicMaterial({ map: tex }), side, side, side]);
    keyMesh.position.set(x, y0 + 1.3, z);
    g.add(keyMesh);
    const hit = hitBox(15.5, 4, 16.5, x, y0 + 1.5, z);
    g.add(hit);
    const info = {
      type: "component", id: `key-${ch}`, part: "keypad", priority: 7,
      title: `ปุ่ม ${ch} บน Keypad`,
      desc: letter ? "คอลัมน์ที่ 4 (A–D) ไม่ได้ต่อสายในบทนี้ ปุ่มนี้จึงไม่มีผล" : "กดเพื่อส่งตัวอักษรนี้เข้าโปรแกรม",
      onPress: null,
    };
    pickables.push({ mesh: hit, info });
    return {
      ch, info, active: !letter,
      setDown(d) { keyMesh.position.y = y0 + (d ? 0.8 : 1.3); },
    };
  });
  const colors = [0xd8322a, 0xf08a24, 0xf2c21b, 0x2fa84f, 0x2f6fd6, 0x8e4ec6, 0x8a8a8a, 0xeeeeee];
  cableTo(g, new THREE.Vector3(at.x - 6, y0 + 1, at.z - 38), o.pins, colors);
  return { kind: "keypad", object: g, pickables, keys };
}

// =============================================================
// เครื่องอ่าน RFID RC522 — pins = [SDA, SCK, MOSI, MISO, IRQ, GND, RST, 3.3V], at = ตำแหน่งบนโต๊ะ
// showCard(สี): แสดงบัตรลอยเหนือเสาอากาศ, hideCard()
// =============================================================
export function createRC522(o = {}) {
  const at = o.at;
  const g = new THREE.Group();
  g.name = "RFID RC522";
  const y = at.y + 6;
  g.add(box(60, 1.6, 40, new THREE.MeshStandardMaterial({ color: 0x1f5fbf, roughness: 0.55 }), at.x, y, at.z));
  for (const [x, z] of [[-27, -17], [27, -17], [-27, 17], [27, 17]]) g.add(box(2, 6, 2, "silver", at.x + x, at.y + 3, at.z + z));
  g.add(box(7, 1, 7, "chip", at.x - 14, y + 1.2, at.z - 12));
  // ลายเสาอากาศ
  const cv = document.createElement("canvas");
  cv.width = 300; cv.height = 200;
  const k = cv.getContext("2d");
  k.strokeStyle = "#e4c465"; k.lineWidth = 5;
  for (let i = 0; i < 4; i++) { k.strokeRect(70 + i * 12, 30 + i * 12, 200 - i * 24, 140 - i * 24); }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const ant = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  ant.rotation.x = -Math.PI / 2;
  ant.position.set(at.x, y + 0.85, at.z);
  g.add(ant);
  cableTo(g, new THREE.Vector3(at.x - 10, y + 1, at.z - 19), o.pins, [0xf2c21b, 0x2f6fd6, 0x2fa84f, 0x8e4ec6, 0x8a8a8a, 0x26282c, 0xf08a24, 0xd8322a]);
  const cardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const card = new THREE.Mesh(new THREE.BoxGeometry(54, 0.8, 34), cardMat);
  card.position.set(at.x + 4, y + 18, at.z + 2);
  card.rotation.z = 0.12;
  card.visible = false;
  g.add(card);
  const hit = hitBox(62, 12, 42, at.x, y + 2, at.z);
  g.add(hit);
  return {
    kind: "rc522",
    object: g,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "rc522", part: "rc522", priority: 4,
      title: "เครื่องอ่าน RFID RC522",
      desc: "ส่งคลื่นวิทยุ 13.56 MHz ไปกระตุ้นบัตรในระยะราว 3–5 ซม. บัตรไม่มีแบตเตอรี่ ใช้พลังงานจากคลื่นตอบกลับเลข UID สื่อสารกับ ESP32 ผ่าน SPI ใช้ไฟ 3.3 V เท่านั้น" } }],
    showCard(color) { cardMat.color.set(color); card.visible = true; },
    hideCard() { card.visible = false; },
  };
}

// =============================================================
// เราเตอร์ Wi-Fi — วางหลังเบรดบอร์ด แสดงวงคลื่นเมื่อเชื่อมต่อ และแพ็กเก็ตวิ่งไป–กลับกับเสาอากาศ ESP32
// setLink(bool), setRouterOn(bool), sendPacket(), linkTo(Vector3 ตำแหน่งเสาอากาศบนบอร์ด)
// =============================================================
export function createRouter(o = {}) {
  const at = o.at;
  const g = new THREE.Group();
  g.name = "Wi-Fi router";
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.5 });
  g.add(box(60, 14, 40, bodyMat, at.x, at.y + 7, at.z));
  for (const dx of [-24, 24]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 34, 10), material("plastic"));
    ant.position.set(at.x + dx, at.y + 30, at.z - 16);
    ant.rotation.z = dx < 0 ? 0.12 : -0.12;
    g.add(ant);
  }
  const ledMats = [0, 1, 2].map((i) => {
    const m = new THREE.MeshStandardMaterial({ color: 0x223322, emissive: 0x22e05a, emissiveIntensity: 0, roughness: 0.4 });
    g.add(box(3, 1.4, 1, m, at.x - 12 + i * 12, at.y + 8, at.z + 20.3));
    return m;
  });
  // วงคลื่น
  const rings = [0, 1, 2].map((i) => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(10, 0.4, 6, 40),
      new THREE.MeshBasicMaterial({ color: 0x3cc6c9, transparent: true, opacity: 0, depthWrite: false }));
    r.rotation.x = Math.PI / 2;
    r.position.set(at.x, at.y + 18, at.z);
    r.userData.phase = i / 3;
    g.add(r);
    return r;
  });
  // แพ็กเก็ตข้อมูล
  const packetMat = new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, depthWrite: false });
  const lostMat = new THREE.MeshBasicMaterial({ color: 0xe5484d, transparent: true, depthWrite: false });
  const packets = [0, 1, 2, 3, 4, 5].map(() => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), packetMat);
    p.visible = false;
    g.add(p);
    return p;
  });
  const hit = hitBox(62, 40, 42, at.x, at.y + 18, at.z);
  g.add(hit);
  let linked = false, powered = true, t = 0, target = null;
  const live = [];
  const origin = new THREE.Vector3(at.x, at.y + 18, at.z);
  // ก้อนเมฆ = บริการบนอินเทอร์เน็ต (MQTT broker, ntfy, Google) — แพ็กเก็ตวิ่งผ่านเราเตอร์ไปถึงเมฆ
  const cloudPos = o.cloud ? new THREE.Vector3(at.x + 62, at.y + 62, at.z - 8) : null;
  if (cloudPos) {
    const m = new THREE.MeshStandardMaterial({ color: 0xdfe9f5, roughness: 0.8 });
    for (const [dx, dy, r] of [[-16, 0, 13], [0, 6, 17], [17, 0, 13], [0, -4, 15]]) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m);
      s.position.set(cloudPos.x + dx, cloudPos.y + dy, cloudPos.z);
      g.add(s);
    }
  }
  const b = new THREE.Vector3();
  function applyLeds() {
    ledMats[0].emissiveIntensity = powered ? 2 : 0;
    ledMats[1].emissiveIntensity = powered ? 2 : 0;
    ledMats[2].emissiveIntensity = powered && linked ? 2.6 : 0;
    if (!linked) rings.forEach((r) => (r.material.opacity = 0));
  }
  applyLeds();
  return {
    kind: "router",
    object: g,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "router", part: "router", priority: 3,
      title: "เราเตอร์ Wi-Fi",
      desc: "ศูนย์กลางของเครือข่าย แจก IP ให้อุปกรณ์ที่เชื่อมต่อ ESP32 และมือถือต้องต่อเราเตอร์เดียวกันจึงคุยกันได้ ESP32 รองรับเฉพาะ Wi-Fi 2.4 GHz" } }],
    linkTo(v) { target = v.clone(); },
    setLink(v) { linked = !!v; applyLeds(); },
    setRouterOn(v) { powered = !!v; applyLeds(); },
    /** แพ็กเก็ตวิ่ง: toBoard = true จากเราเตอร์ไปบอร์ด */
    sendPacket(toBoard = true, lost = false) {
      const p = packets.find((x) => !x.visible);
      if (!p || !target) return;
      p.visible = true;
      p.material = lost ? lostMat : packetMat;
      live.push({ p, k: 0, toBoard, lost });
    },
    tick(dt) {
      t += dt * 0.5;
      if (linked) for (const r of rings) {
        const k = (t + r.userData.phase) % 1;
        r.scale.setScalar(0.5 + k * 2.6);
        r.material.opacity = (1 - k) * 0.55;
      }
      for (let i = live.length - 1; i >= 0; i--) {
        const a = live[i];
        a.k += dt * 2.2;
        // แพ็กเก็ตที่หาย (สีแดง) หายไปกลางทาง
        if (a.k >= (a.lost ? 0.5 : 1)) { a.p.visible = false; live.splice(i, 1); continue; }
        const far = cloudPos ?? origin;
        const from = a.toBoard ? far : target, to = a.toBoard ? target : far;
        if (cloudPos) {
          // โค้งผ่านเราเตอร์: board ↔ router ↔ cloud
          const u = a.k, w = 1 - u;
          b.copy(from).multiplyScalar(w * w).addScaledVector(origin, 2 * u * w).addScaledVector(to, u * u);
          a.p.position.copy(b);
        } else {
          a.p.position.lerpVectors(from, to, a.k);
          a.p.position.y += Math.sin(a.k * Math.PI) * 14;
        }
      }
      return linked || live.length > 0;
    },
  };
}

// =============================================================
// Arduino UNO R3 — วางบนโต๊ะข้างเบรดบอร์ด ต่อสายจัมเปอร์ตัวผู้เสียบลงหัวต่อตัวเมีย
// แกน: x = ความยาว (พอร์ต USB อยู่ด้าน −x), z = ความกว้าง (หัวต่อดิจิทัลอยู่ด้าน −z)
// =============================================================
export const UNO_DIMS = { length: 68.58, width: 53.34, thickness: 1.6, headerH: 8.5, pitch: 2.54 };

export function createUnoR3(o = {}) {
  const D = UNO_DIMS;
  const L = D.length, W = D.width, T = D.thickness;
  const top = T / 2;
  const g = new THREE.Group();
  g.name = "Arduino UNO R3";
  const pickables = [];
  const pick = (mesh, info) => { pickables.push({ mesh, info }); return mesh; };
  const mx = (m) => (m - 1350) * 0.0254;   // mil → x
  const mz = (m) => (1050 - m) * 0.0254;   // mil → z

  // ---------- PCB ----------
  const pcb = pcbSlab(L, W, T, 1.5, new THREE.MeshStandardMaterial({ color: 0x00818a, roughness: 0.5, metalness: 0.05 }));
  g.add(pcb);
  pick(pcb, {
    type: "component", id: "pcb", priority: 0,
    title: "บอร์ด Arduino UNO R3",
    desc: "บอร์ดไมโครคอนโทรลเลอร์ยอดนิยม ใช้ชิป ATmega328P ทำงานที่ 5 V ขนาด 68.6 × 53.3 มม. มีขาดิจิทัล 14 ขา (PWM 6 ขา) และขาแอนะล็อก 6 ขา",
  });

  // ---------- ลายสกรีน ----------
  const S = coarse() ? 24 : 34;
  const cv = document.createElement("canvas");
  cv.width = Math.round(L * S);
  cv.height = Math.round(W * S);
  const c = cv.getContext("2d");
  const px = (x) => (x + L / 2) * S;
  const pz = (z) => (z + W / 2) * S;
  c.fillStyle = "#f2f6f7";
  c.strokeStyle = "#f2f6f7";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `600 ${1.05 * S}px "IBM Plex Mono", ui-monospace, monospace`;
  for (const p of UNO_PINS) {
    const isTop = p.my > 1000;
    c.save();
    c.translate(px(mx(p.mx)), pz(mz(p.my) + (isTop ? 3.4 : -3.4)));
    c.rotate(-Math.PI / 2);
    c.textAlign = isTop ? "right" : "left";
    c.fillText(p.label, 0, 0);
    c.restore();
  }
  c.font = `700 ${2.6 * S}px "IBM Plex Sans Thai", sans-serif`;
  c.fillText("UNO", px(19), pz(-3));
  c.font = `600 ${1.5 * S}px "IBM Plex Mono", monospace`;
  c.fillText("DIGITAL (PWM~)", px(mx(1900)), pz(mz(2000) + 9.5));
  c.fillText("POWER", px(mx(1350)), pz(mz(100) - 9.5));
  c.fillText("ANALOG IN", px(mx(2250)), pz(mz(100) - 9.5));
  c.font = `600 ${1.1 * S}px "IBM Plex Mono", monospace`;
  c.fillText("L", px(-6), pz(-17.6)); c.fillText("TX", px(-6), pz(-15.6)); c.fillText("RX", px(-6), pz(-13.6));
  c.fillText("ON", px(24.5), pz(-12.7)); c.fillText("RESET", px(-21.5), pz(-17));
  c.fillStyle = "#0c3f45";
  for (const [hx, hz] of [[-19.1, -24.1], [-20.3, 24.1], [32.3, -16.5], [32.3, 11.4]]) {
    c.beginPath(); c.arc(px(hx), pz(hz), 1.6 * S, 0, Math.PI * 2); c.fill();
  }
  g.add(decal(cv, L, W, top + 0.01));

  // ---------- หัวต่อตัวเมีย ----------
  const headerMat = material("plastic");
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x050505 });
  const runs = [
    { from: 840, n: 10, my: 2000 }, { from: 1900, n: 8, my: 2000 },
    { from: 1000, n: 8, my: 100 }, { from: 2000, n: 6, my: 100 },
  ];
  for (const r of runs) {
    const len = r.n * D.pitch;
    g.add(box(len, D.headerH, D.pitch, headerMat, mx(r.from) + len / 2 - D.pitch / 2, top + D.headerH / 2, mz(r.my)));
  }
  const holes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 1), holeMat, UNO_PINS.length);
  const m4 = new THREE.Matrix4();
  const pins = [];
  UNO_PINS.forEach((p, i) => {
    const x = mx(p.mx), z = mz(p.my);
    m4.makeTranslation(x, top + D.headerH + 0.03, z);
    holes.setMatrixAt(i, m4);
    const hit = hitBox(D.pitch, D.headerH + 2, 3.2, x, top + D.headerH / 2, z);
    g.add(hit);
    pick(hit, { type: "pin", id: p.id, pin: p, priority: 10 });
    const isTop = p.my > 1000;
    pins.push({
      id: p.id, data: p, instance: i,
      top: new THREE.Vector3(x, top + D.headerH, z),     // ปากรูหัวต่อ (เสียบสายจัมเปอร์)
      tip: new THREE.Vector3(x, top + D.headerH, z),
      label: new THREE.Vector3(x, top + D.headerH + 1, z + (isTop ? -3.6 : 3.6)),
    });
  });
  holes.instanceMatrix.needsUpdate = true;
  g.add(holes);

  // ---------- พอร์ต USB-B และแจ็ก DC ----------
  const usb = box(16, 11, 12, "silver", -L / 2 + 8 - 6.2, top + 5.5, mz(1500));
  g.add(usb);
  g.add(box(0.4, 7, 8, "plastic", -L / 2 - 6.25, top + 5.5, mz(1500)));
  pick(usb, { type: "component", id: "usb", priority: 2, title: "พอร์ต USB-B",
    desc: "เสียบสาย USB แบบสี่เหลี่ยม (สายเครื่องพิมพ์) เข้าคอมพิวเตอร์ เพื่อจ่ายไฟ 5 V และอัปโหลดโปรแกรม" });
  const dc = box(13.5, 11, 9, "plastic", -L / 2 + 6.75 - 2, top + 5.5, mz(375));
  g.add(dc);
  pick(dc, { type: "component", id: "dc", priority: 2, title: "แจ็ก DC",
    desc: "รับไฟจากอะแดปเตอร์ 7–12 V เมื่อใช้งานโดยไม่ต่อคอมพิวเตอร์ เรกูเลเตอร์บนบอร์ดจะลดเหลือ 5 V" });

  // ---------- ชิป ATmega328P (DIP-28 บนซ็อกเก็ต) ----------
  const chipX = mx(1900), chipZ = mz(700);
  g.add(box(36.5, 1.6, 8.8, "plastic", chipX, top + 0.8, chipZ));
  const chip = box(35.4, 3.6, 7.4, "chip", chipX, top + 3.4, chipZ);
  g.add(chip);
  {
    const cs = document.createElement("canvas");
    const s = 30;
    cs.width = 35.4 * s; cs.height = 7.4 * s;
    const k = cs.getContext("2d");
    k.fillStyle = "rgba(220,224,228,0.85)";
    k.textAlign = "center";
    k.textBaseline = "middle";
    k.font = `600 ${2.2 * s}px "IBM Plex Mono", monospace`;
    k.fillText("ATMEGA328P", cs.width / 2, cs.height / 2);
    const d = decal(cs, 35.4, 7.4, top + 5.21);
    d.position.set(chipX, 0, chipZ);
    d.position.y = top + 5.21;
    g.add(d);
  }
  for (let i = 0; i < 14; i++) for (const sz of [-1, 1]) g.add(box(0.5, 1.2, 0.9, "silver", chipX - 16.5 + i * 2.54, top + 2.2, chipZ + sz * 4.1));
  pick(chip, { type: "component", id: "mcu", priority: 3, title: "ชิป ATmega328P",
    desc: "ไมโครคอนโทรลเลอร์ 8 บิต ความเร็ว 16 MHz หน่วยความจำโปรแกรม 32 KB และ RAM 2 KB เก็บและรันโปรแกรมที่เราอัปโหลด" });

  // ---------- ชิ้นส่วนอื่น ----------
  g.add(box(5, 1, 5, "chip", -12, top + 0.5, -8));                       // ชิปแปลง USB
  g.add(box(8, 3, 3.4, "silver", 2, top + 1.5, 2));                       // คริสตัล 16 MHz
  for (const [x, z] of [[-14, 12], [-14, 19]]) {                           // ตัวเก็บประจุ
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 6.5, 20), material("silver"));
    cap.position.set(x, top + 3.25, z);
    g.add(cap);
  }
  g.add(box(6.5, 1.6, 3.5, "chip", -22, top + 0.8, 8));                  // เรกูเลเตอร์
  // ICSP 2×3
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    g.add(box(2.54, 2.5, 2.54, "plastic", 31 + j * 2.54, top + 1.25, -2.54 + i * 2.54));
    g.add(box(0.64, 6, 0.64, "gold", 31 + j * 2.54, top + 3, -2.54 + i * 2.54));
  }
  // ปุ่ม RESET
  const rb = new THREE.Group();
  rb.add(box(6, 3.4, 6, "silver", 0, 1.7, 0));
  const rcap = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 1.2, 20), new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.5 }));
  rcap.position.y = 3.9;
  rb.add(rcap);
  rb.position.set(-21.5, top, -21.6);
  g.add(rb);
  const rbHit = hitBox(7, 5, 7, -21.5, top + 2.5, -21.6);
  g.add(rbHit);
  pick(rbHit, { type: "component", id: "reset", priority: 3, title: "ปุ่ม RESET",
    desc: "กดเพื่อเริ่มโปรแกรมใหม่ตั้งแต่ setup() โปรแกรมที่อัปโหลดไว้ไม่หายไป" });

  // ---------- LED บนบอร์ด ----------
  const mkLed = (color, x, z) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xdddddd, emissive: color, emissiveIntensity: 0, roughness: 0.3 });
    g.add(box(1.6, 0.6, 0.9, m, x, top + 0.3, z));
    return m;
  };
  const ledL = mkLed(0xffb020, -3, -17.6);
  mkLed(0xffb020, -3, -15.6);
  mkLed(0xffb020, -3, -13.6);
  const ledOn = mkLed(0x3cff6a, 27.5, -12.7);
  const lLight = new THREE.PointLight(0xffb020, 0, 16, 2);
  lLight.position.set(-3, top + 2, -17.6);
  g.add(lLight);
  const ledHit = hitBox(3, 2, 2.4, -3, top + 0.6, -17.6);
  g.add(ledHit);
  pick(ledHit, { type: "component", id: "led-l", priority: 3, title: "LED L (ขา 13)",
    desc: "LED บนบอร์ดต่อกับขาดิจิทัล 13 สั่งติด/ดับด้วย digitalWrite(13, HIGH/LOW) หรือใช้ชื่อ LED_BUILTIN" });

  if (o.position) g.position.set(...o.position);
  if (o.rotationY) g.rotation.y = o.rotationY;

  const api = {
    kind: "uno",
    object: g,
    pickables,
    pins,
    onboardLedPin: 13,
    pinById: (id) => pins.find((p) => p.id === id) ?? null,
    pinByGpio: (gpio) => pins.find((p) => p.data.gpio === gpio) ?? null,
    setMarkers() {},
    setSelected() {},
    setOnboardLed(level) {
      const v = Math.max(0, Math.min(1, level));
      ledL.emissiveIntensity = v * 4;
      lLight.intensity = v * 50;
    },
    setPower(on) { ledOn.emissiveIntensity = on ? 3 : 0; },
  };
  api.setPower(o.powered ?? true);
  api.setOnboardLed(0);
  return api;
}

// =============================================================
// โมดูลเซนเซอร์จากชุดคิต (แผ่น PCB เล็กมีหัวเข็มเรียงแถวเดียว) — ใช้ร่วมกันหลายชนิด
// variant: rain | mq2 | flame | sound | vibration | tilt | obstacle | rtc | water
// pins = รูบนเบรดบอร์ดเรียงในแนวแถว (เช่น j20–j23) แผ่น PCB ยื่นไปทาง +z (ด้านหน้า) ตัวเซนเซอร์อยู่ปลายแผ่น
// setValue(0–1) = ปริมาณที่วัด (น้ำ แก๊ส เปลวไฟ) • setPressed(true) = เกิดเหตุการณ์ (สั่น เอียง มีวัตถุ เสียงดัง)
// ไฟ DO บนโมดูลติดเมื่อค่าเกินระดับที่ตั้งด้วยตัวปรับ (threshold 0–1)
// =============================================================
const MODULE_SPECS = {
  rain: {
    name: "RAIN", pinNames: ["VCC", "GND", "DO", "AO"], d: 30,
    title: "โมดูลเซนเซอร์น้ำฝน (FC-37 / YL-83)",
    desc: "แผ่นรับน้ำมีลายทองแดง 2 ชุดสลับกัน น้ำฝนทำให้ความต้านทานระหว่างลายลดลง AO ให้แรงดันแอนะล็อก (แห้ง = สูง, เปียก = ต่ำ) DO เป็น LOW เมื่อน้ำเกินระดับที่ตั้งด้วยตัวปรับสีฟ้า ขา: VCC, GND, DO, AO",
  },
  mq2: {
    name: "MQ-2", pinNames: ["VCC", "GND", "DO", "AO"], d: 34, w: 22,
    title: "เซนเซอร์แก๊สและควัน MQ-2",
    desc: "ภายในมีขดลวดความร้อนและสารดีบุกออกไซด์ ความต้านทานลดลงเมื่อเจอแก๊ส LPG มีเทน ไฮโดรเจน หรือควัน AO จึงสูงขึ้นตามความเข้มข้น DO เป็น LOW เมื่อเกินระดับที่ตั้ง ต้องอุ่นเครื่อง 1–2 นาทีและตัวเซนเซอร์จะร้อน ขา: VCC, GND, DO, AO",
  },
  flame: {
    name: "FLAME", pinNames: ["VCC", "GND", "DO", "AO"], d: 30,
    title: "เซนเซอร์ตรวจจับเปลวไฟ (อินฟราเรด 760–1100 nm)",
    desc: "ใช้โฟโตทรานซิสเตอร์รับอินฟราเรดจากเปลวไฟ มุมรับประมาณ 60° ระยะไม่เกิน 1 เมตร AO ลดลงเมื่อเปลวไฟใกล้หรือแรงขึ้น DO เป็น LOW เมื่อเจอเปลวไฟ แสงแดดมีอินฟราเรดจึงทำให้จับผิดได้ ขา: VCC, GND, DO, AO",
  },
  sound: {
    name: "SOUND", pinNames: ["VCC", "GND", "DO", "AO"], d: 30,
    title: "โมดูลเซนเซอร์เสียง (ไมโครโฟน electret)",
    desc: "ไมโครโฟนแปลงเสียงเป็นสัญญาณไฟฟ้า วงจรเปรียบเทียบ LM393 ทำให้ DO เปลี่ยนสถานะชั่วครู่เมื่อเสียงดังเกินระดับที่ตั้ง เหมาะกับการจับเสียงตบมือหรือเสียงเคาะ ไม่เหมาะกับการวัดระดับเสียงละเอียด ขา: VCC, GND, DO, AO",
  },
  vibration: {
    name: "SW-420", pinNames: ["VCC", "GND", "DO"], d: 30,
    title: "โมดูลเซนเซอร์สั่นสะเทือน SW-420",
    desc: "ข้างในหลอดมีสปริงกับแกนโลหะ เมื่อถูกเคาะหรือสั่น หน้าสัมผัสจะเปิด–ปิดถี่ ๆ ทำให้ DO เปลี่ยนสถานะเป็นช่วงสั้น ๆ ปรับความไวได้ด้วยตัวปรับสีฟ้า ขา: VCC, GND, DO",
  },
  tilt: {
    name: "TILT", pinNames: ["VCC", "GND", "DO"], d: 28,
    title: "โมดูลเซนเซอร์เอียง SW-520D",
    desc: "ในหลอดมีลูกบอลโลหะ 2 ลูก เมื่อตั้งตรงลูกบอลแตะหน้าสัมผัสจึงต่อวงจร เมื่อเอียงเกินราว 15–45° ลูกบอลกลิ้งออก วงจรเปิด DO จึงเปลี่ยนสถานะ ใช้ตรวจการเอียง ล้ม หรือการยกของ ขา: VCC, GND, DO",
  },
  obstacle: {
    name: "IR", pinNames: ["VCC", "GND", "OUT"], d: 30,
    title: "โมดูลอินฟราเรดหลบสิ่งกีดขวาง",
    desc: "LED ใส ส่งอินฟราเรดออกไป ถ้ามีวัตถุอยู่ข้างหน้า แสงจะสะท้อนกลับเข้าตัวรับสีดำ ขา OUT เป็น LOW เมื่อพบวัตถุ ระยะประมาณ 2–30 cm ปรับด้วยตัวปรับสีฟ้า วัตถุสีดำสะท้อนแสงน้อยจึงจับได้ใกล้กว่า ขา: VCC, GND, OUT",
  },
  water: {
    name: "WATER", pinNames: ["S", "+", "-"], d: 64, w: 21, lm393: false, pcb: 0xb3262b,
    title: "เซนเซอร์วัดระดับน้ำ (Water Level Sensor)",
    desc: "แผ่น PCB มีลายทองแดงยาว 10 เส้นสลับกัน ครึ่งหนึ่งต่อไฟเลี้ยง อีกครึ่งต่อทรานซิสเตอร์ขยายสัญญาณ ยิ่งน้ำท่วมลายสูง ยิ่งนำไฟฟ้าได้มาก ขา S จึงให้แรงดันแอนะล็อกสูงขึ้นตามระดับน้ำ (ไม่มีขา DO) วัดได้แค่ความยาวลายราว 4 cm ขา: S (สัญญาณ), + (VCC), − (GND)",
  },
  rtc: {
    name: "DS1302", pinNames: ["VCC", "GND", "CLK", "DAT", "RST"], d: 38, w: 24, lm393: false,
    title: "โมดูลนาฬิกาเวลาจริง DS1302",
    desc: "ชิป DS1302 นับวินาที นาที ชั่วโมง วัน เดือน ปี ต่อเนื่องด้วยคริสตัล 32.768 kHz มีถ่าน CR2032 สำรองไฟ เวลาจึงไม่หายเมื่อถอดสาย USB สื่อสารแบบ 3 สาย: CLK, DAT (ข้อมูล), RST (เลือกชิป) ขา: VCC, GND, CLK, DAT, RST",
  },
};

function tube(g, pts, color, r = 0.55) {
  const curve = new THREE.CatmullRomCurve3(pts);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, r, 6, false), new THREE.MeshStandardMaterial({ color, roughness: 0.6 })));
}

export function createSensorModule(o = {}) {
  const spec = MODULE_SPECS[o.variant] ?? MODULE_SPECS.obstacle;
  const pins = o.pins;
  const threshold = o.threshold ?? 0.5;
  const g = new THREE.Group();
  g.name = spec.title;
  const x0 = Math.min(...pins.map((p) => p.x)), x1 = Math.max(...pins.map((p) => p.x));
  const cx = (x0 + x1) / 2, pz = pins[0].z;
  const y = 9;                                   // ใต้แผ่น PCB สูงจากผิวเบรดบอร์ด
  const W = Math.max(x1 - x0 + 7, spec.w ?? 16), D = spec.d ?? 30;
  const zc = D / 2 - 2.5;                        // จุดกึ่งกลางแผ่น (วัดจากแนวขา)
  const zEnd = D - 2.5;                          // ปลายแผ่นด้านหน้า

  // หัวเข็มตัวผู้ + ฐานพลาสติก
  for (const p of pins) g.add(box(0.64, y + 1.5, 0.64, "gold", p.x, y / 2 - 0.5, p.z));
  g.add(box(x1 - x0 + 2.54, 2.5, 2.54, "plastic", cx, y - 1.6, pz));

  // ส่วนบนทั้งหมดอยู่ในกลุ่มเดียว (เซนเซอร์เอียงหมุนกลุ่มนี้)
  const top = new THREE.Group();
  top.position.set(cx, y, pz);
  g.add(top);
  const pcbMat = new THREE.MeshStandardMaterial({ color: spec.pcb ?? 0x1f5fbf, roughness: 0.55 });
  top.add(box(W, 1.6, D, pcbMat, 0, 0.8, zc));

  // ลายสกรีน: ชื่อขาใกล้หัวเข็ม ชื่อโมดูลที่ปลายแผ่น
  const S = 10;
  const cv = document.createElement("canvas");
  cv.width = Math.round(W * S); cv.height = Math.round(D * S);
  const k = cv.getContext("2d");
  k.fillStyle = "#f2f4f7";
  k.textAlign = "center";
  k.font = '600 17px "IBM Plex Mono", monospace';
  pins.forEach((p, i) => k.fillText(spec.pinNames[i] ?? "", (p.x - x0 + (W - (x1 - x0)) / 2) * S, 5.6 * S));
  k.font = '600 26px "IBM Plex Mono", monospace';
  k.fillText(spec.name, cv.width / 2, D * S - 1.2 * S);
  const silk = decal(cv, W, D, 1.62);
  silk.position.z = zc;
  top.add(silk);

  // วงจรเปรียบเทียบ LM393 + ตัวปรับ + ไฟ PWR / DO
  let doMat = null;
  if (spec.lm393 !== false) {
    top.add(box(5, 1.4, 4, "chip", -2.2, 2.3, 9.5));
    top.add(box(6, 4.6, 6, new THREE.MeshStandardMaterial({ color: 0x2f6fe0, roughness: 0.45 }), 2.6, 3.9, 15.5));
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.6, 14), material("gold"));
    screw.position.set(2.6, 6.5, 15.5);
    top.add(screw);
    const pwr = new THREE.MeshStandardMaterial({ color: 0x661111, emissive: 0xff3030, emissiveIntensity: 1.2 });
    top.add(box(1.6, 0.8, 1.2, pwr, -W / 2 + 2.4, 2, 4.5));
    doMat = new THREE.MeshStandardMaterial({ color: 0x144a1c, emissive: 0x30ff60, emissiveIntensity: 0 });
    top.add(box(1.6, 0.8, 1.2, doMat, W / 2 - 2.4, 2, 4.5));
  }

  // ---------- ตัวเซนเซอร์ตามชนิด ----------
  const world = (dx, wy, dz) => new THREE.Vector3(cx + dx, wy, pz + dz);   // พิกัดโลก (สำหรับของที่วางบนโต๊ะ)
  const table = -8.5;
  let apply = () => {};
  if (o.variant === "rain") {
    // หัวเข็ม 2 ขาที่ปลายแผ่น + แผ่นรับน้ำวางบนโต๊ะด้านหน้า
    for (const dx of [-1.27, 1.27]) top.add(box(0.64, 6, 0.64, "gold", dx, 4, zEnd - 2.5));
    const pc = world(0, table, zEnd + 34);
    const pv = document.createElement("canvas");
    pv.width = 400; pv.height = 540;
    const q = pv.getContext("2d");
    q.fillStyle = "#16233a"; q.fillRect(0, 0, 400, 540);
    q.strokeStyle = "#c9ced6"; q.lineWidth = 9;
    q.beginPath(); q.moveTo(40, 40); q.lineTo(40, 500); q.moveTo(360, 40); q.lineTo(360, 500); q.stroke();
    for (let i = 0; i < 12; i++) {
      const yy = 60 + i * 38, left = i % 2 === 0;
      q.beginPath(); q.moveTo(left ? 40 : 360, yy); q.lineTo(left ? 330 : 70, yy); q.stroke();
    }
    const plate = new THREE.Mesh(new THREE.BoxGeometry(40, 1.6, 54), [
      material("pcbBlack"), material("pcbBlack"),
      new THREE.MeshStandardMaterial({ map: Object.assign(new THREE.CanvasTexture(pv), { colorSpace: THREE.SRGBColorSpace }), roughness: 0.4 }),
      material("pcbBlack"), material("pcbBlack"), material("pcbBlack"),
    ]);
    plate.position.set(pc.x, pc.y + 0.8, pc.z);
    g.add(plate);
    const dropMat = new THREE.MeshPhysicalMaterial({ color: 0x8fc8ff, transparent: true, opacity: 0.75, roughness: 0.05, clearcoat: 1 });
    const drops = [];
    for (let i = 0; i < 18; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(1.4 + ((i * 7) % 5) * 0.35, 12, 8), dropMat);
      d.scale.y = 0.45;
      d.position.set(pc.x - 15 + ((i * 37) % 30), pc.y + 1.9, pc.z - 22 + ((i * 53) % 44));
      d.visible = false;
      g.add(d);
      drops.push(d);
    }
    const a = world(0, y + 8, zEnd - 2.5), b = new THREE.Vector3(pc.x, pc.y + 2, pc.z - 27);
    for (const [dx, col] of [[-1.2, 0xd8322a], [1.2, 0x26282c]]) {
      const s = a.clone().add(new THREE.Vector3(dx, 0, 0)), e = b.clone().add(new THREE.Vector3(dx * 4, 0, 0));
      tube(g, [s, s.clone().setY(s.y + 6), s.clone().lerp(e, 0.5).setY(s.y + 4), e.clone().setY(e.y + 3), e], col);
    }
    apply = (v) => drops.forEach((d, i) => (d.visible = i < Math.round(v * drops.length)));
  } else if (o.variant === "mq2") {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(9.8, 9.8, 2.4, 28), new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.7 }));
    base.position.set(0, 2.8, zEnd - 11);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, 7.5, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0xbfc4ca, metalness: 0.85, roughness: 0.55, side: THREE.DoubleSide }));
    cap.position.set(0, 7.6, zEnd - 11);
    const lid = new THREE.Mesh(new THREE.CircleGeometry(9.2, 28), new THREE.MeshStandardMaterial({ color: 0x9aa0a7, metalness: 0.7, roughness: 0.75 }));
    lid.rotation.x = -Math.PI / 2;
    lid.position.set(0, 11.35, zEnd - 11);
    top.add(base, cap, lid);
    const smokeMat = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, transparent: true, opacity: 0, depthWrite: false, roughness: 1 });
    const puffs = [[-3, 17, -2, 5], [4, 22, 1, 6], [-1, 29, 0, 7.5], [5, 35, -3, 6]].map(([dx, dy, dz, r]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), smokeMat);
      m.position.set(dx, dy, zEnd - 11 + dz);
      top.add(m);
      return m;
    });
    apply = (v) => { smokeMat.opacity = v * 0.55; puffs.forEach((p) => (p.visible = v > 0.04)); };
  } else if (o.variant === "flame" || o.variant === "obstacle") {
    // LED 5 มม. นอนหันไปด้านหน้า: flame = ตัวรับสีดำ 1 ดวง, obstacle = ตัวส่งใส + ตัวรับดำ
    const leds = o.variant === "flame" ? [[0, 0x16171a]] : [[-3.2, 0xbfe3ff], [3.2, 0x16171a]];
    for (const [dx, color] of leds) {
      const mat = color === 0x16171a
        ? new THREE.MeshStandardMaterial({ color, roughness: 0.3 })
        : new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity: 0.7, roughness: 0.05, clearcoat: 1 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 5.5, 18), mat);
      body.rotation.x = Math.PI / 2;
      body.position.set(dx, 3.4, zEnd + 2.5);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.5, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat);
      dome.rotation.x = Math.PI / 2;
      dome.position.set(dx, 3.4, zEnd + 5.25);
      top.add(body, dome);
      for (const lx of [-1.27, 1.27]) top.add(box(0.45, 0.45, 3, "silver", dx + lx, 3.4, zEnd - 1));
    }
    if (o.variant === "obstacle") {
      top.add(box(1, 5, 5, "plastic", 0, 3.4, zEnd + 1));
      const hand = new THREE.Mesh(new THREE.BoxGeometry(26, 32, 8), new THREE.MeshStandardMaterial({ color: 0xe0ac86, roughness: 0.75 }));
      const hp = world(0, table + 16, zEnd + 22);
      hand.position.copy(hp);
      hand.visible = false;
      g.add(hand);
      apply = (v) => (hand.visible = v > 0.5);
    } else {
      // เทียนไขด้านหน้า เปลวไฟสว่างตามค่า
      const cp = world(0, table, zEnd + 34);
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 18, 18), new THREE.MeshStandardMaterial({ color: 0xf3efe2, roughness: 0.8 }));
      candle.position.set(cp.x, cp.y + 9, cp.z);
      g.add(candle);
      g.add(box(0.5, 2.4, 0.5, "plastic", cp.x, cp.y + 19, cp.z));
      const flameMat = new THREE.MeshStandardMaterial({ color: 0xffa21f, emissive: 0xff7a00, emissiveIntensity: 1.6, transparent: true, opacity: 0.9 });
      const fl = new THREE.Mesh(new THREE.ConeGeometry(2.2, 9, 16), flameMat);
      fl.position.set(cp.x, cp.y + 24.5, cp.z);
      g.add(fl);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: getGlowTexture(), color: 0xff9a30, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      glow.position.copy(fl.position);
      glow.scale.setScalar(36);
      g.add(glow);
      const light = new THREE.PointLight(0xff9a30, 0, 120, 2);
      light.position.copy(fl.position);
      g.add(light);
      apply = (v) => {
        fl.visible = v > 0.03;
        fl.scale.set(0.6 + v * 0.6, 0.5 + v, 0.6 + v * 0.6);
        glow.material.opacity = v * 0.9;
        light.intensity = v * 2500;
      };
    }
  } else if (o.variant === "sound") {
    const mic = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 4.9, 5.5, 24), material("silver"));
    mic.position.set(0, 4.4, zEnd - 6);
    const felt = new THREE.Mesh(new THREE.CircleGeometry(4.4, 24), new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 1 }));
    felt.rotation.x = -Math.PI / 2;
    felt.position.set(0, 7.2, zEnd - 6);
    top.add(mic, felt);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x5aa8ff, transparent: true, opacity: 0.8 });
    const rings = [7, 11, 15].map((r) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.45, 6, 40, Math.PI * 0.8), ringMat);
      m.rotation.set(-Math.PI / 2, 0, Math.PI * 0.6);
      m.position.set(0, 7.5, zEnd - 6);
      m.visible = false;
      top.add(m);
      return m;
    });
    apply = (v) => rings.forEach((m) => (m.visible = v > 0.5));
  } else if (o.variant === "vibration") {
    const sw = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 11, 18), new THREE.MeshPhysicalMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.75, roughness: 0.1 }));
    sw.rotation.z = Math.PI / 2;
    sw.position.set(0, 4.2, zEnd - 5);
    const spring = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 9, 10), material("silver"));
    spring.rotation.z = Math.PI / 2;
    spring.position.copy(sw.position);
    top.add(sw, spring);
    const markMat = new THREE.MeshBasicMaterial({ color: 0xffb020 });
    const marks = [];
    for (const side of [-1, 1]) for (const k2 of [0, 1]) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(4 + k2 * 2.6, 0.35, 6, 16, Math.PI * 0.6), markMat);
      m.rotation.set(-Math.PI / 2, 0, side > 0 ? -Math.PI * 0.3 : Math.PI * 0.7);
      m.position.set(side * 6, 4.5, zEnd - 5);
      m.visible = false;
      top.add(m);
      marks.push(m);
    }
    apply = (v) => {
      marks.forEach((m) => (m.visible = v > 0.5));
      top.position.x = cx + (v > 0.5 ? 0.6 : 0);
    };
  } else if (o.variant === "tilt") {
    const sw = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 9.5, 18), new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.35 }));
    sw.position.set(0, 6.3, zEnd - 5);
    top.add(sw);
    apply = (v) => { top.rotation.z = v > 0.5 ? 0.5 : 0; };
  } else if (o.variant === "water") {
    // ลายทองแดง 10 เส้นตามแนวยาว + ไฟ PWR + แถบน้ำที่ท่วมจากปลายแผ่นเข้ามาตามระดับ
    const z0 = 16, z1 = zEnd - 2;
    for (let i = 0; i < 10; i++) {
      const x = -W / 2 + 2.4 + i * ((W - 4.8) / 9);
      const len = i % 2 ? z1 - z0 : z1 - z0 - 3;
      top.add(box(0.9, 0.2, len, "silver", x, 1.72, z0 + (i % 2 ? 0 : 3) + len / 2));
    }
    top.add(box(W - 4, 0.2, 0.9, "silver", 0, 1.72, z0));
    top.add(box(3, 1.2, 3, "chip", -3, 2.2, 8));
    top.add(box(1.6, 0.8, 1.2, new THREE.MeshStandardMaterial({ color: 0x661111, emissive: 0xff3030, emissiveIntensity: 1.2 }), 4, 2, 8));
    const water = new THREE.Mesh(new THREE.BoxGeometry(W + 6, 4.4, 1), new THREE.MeshPhysicalMaterial({ color: 0x3d8fe0, transparent: true, opacity: 0.45, roughness: 0.05, clearcoat: 1 }));
    water.position.set(0, 1.2, z1);
    top.add(water);
    apply = (v) => {
      const len = Math.max(0.01, v * (z1 - z0 + 2));
      water.visible = v > 0.005;
      water.scale.z = len;
      water.position.z = z1 + 1 - len / 2;
    };
  } else if (o.variant === "rtc") {
    top.add(box(6.6, 3.2, 9.8, "chip", -4.5, 3.2, 11));
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) top.add(box(1.1, 0.6, 0.5, "silver", -4.5 + s * 3.7, 2.3, 7.4 + i * 2.54));
    const xtal = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 6, 12), material("silver"));
    xtal.rotation.x = Math.PI / 2;
    xtal.position.set(5, 2.9, 11);
    top.add(xtal);
    const holder = new THREE.Mesh(new THREE.CylinderGeometry(10.6, 10.6, 2.2, 32), material("plastic"));
    holder.position.set(0, 2.7, zEnd - 11.5);
    const cell = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 3.2, 32), new THREE.MeshStandardMaterial({ color: 0xd9dde2, metalness: 0.95, roughness: 0.25 }));
    cell.position.set(0, 4.6, zEnd - 11.5);
    top.add(holder, cell);
  }

  const hit = hitBox(W + 4, 16, D + 4, cx, y + 5, pz + zc);
  g.add(hit);
  const info = { type: "component", id: o.id ?? o.variant, part: o.variant, priority: 5, title: spec.title, desc: spec.desc, onPress: null };
  let level = 0;
  const update = () => {
    const active = level >= threshold;
    if (doMat) doMat.emissiveIntensity = active ? 1.4 : 0;
    apply(level);
  };
  update();
  return {
    kind: "module",
    object: g,
    info,
    pickables: [{ mesh: hit, info }],
    get pressed() { return level >= threshold; },
    setPressed(v) { level = v ? 1 : 0; update(); },
    setValue(v) { level = Math.max(0, Math.min(1, v)); update(); },
  };
}
