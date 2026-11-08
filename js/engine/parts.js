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
  if (!o.bin) {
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

  const hit = hitBox(34, 32, 16, at.x, at.y + 16, at.z);
  g.add(hit);
  let current = 90, target = 90;
  const apply = () => {
    horn.rotation.y = (-current * Math.PI) / 180; // 0° = ขวา, 90° = หันเข้าหากล้อง, 180° = ซ้าย (ตรงกับไม้โปรแทรกเตอร์)
    if (lid) lid.rotation.x = (-Math.min(current, 110) * Math.PI) / 180;
  };
  const api = {
    kind: "servo",
    object: g,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id ?? "servo", part: "servo", priority: 5,
      title: "เซอร์โวมอเตอร์ SG90",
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
