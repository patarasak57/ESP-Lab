// =============================================================
// sim-scene.js — สร้างวงจร 3 มิติจากข้อมูล sim ของบทเรียน แล้วผูกกับ simulator
//
// รูปแบบข้อมูล (ใน /js/lessons/xx.js → sim.circuit):
//   breadboard: { rows: 30 }
//   board: { row: 5 }                 ← ขาแรกของ ESP32 (ฝั่งเสาอากาศ) เสียบที่แถวนี้
//   parts: [
//     { id: "r1",   type: "resistor", ohms: 220, from: "c25", to: "c29" },
//     { id: "led1", type: "led", color: "red", anode: "d29", cathode: "d30", gpio: 2 },
//   ]
//   wires: [ { id: "w1", from: "a16", to: "a25", color: "red" } ]
//   flows: [ { gpio: 2, path: ["b16", "w1", "r1", "led1", "w2", "w3", "b18"], scale: 1 } ]
//          ← เส้นทางกระแส (ชื่อรู / id ของสายหรือชิ้นส่วน) เรียงจาก + ไป −
// ESP32 เสียบคร่อมเบรดบอร์ด: แถวขวาของบอร์ด (D23…3V3) อยู่คอลัมน์ b แถวซ้าย (EN…VIN) อยู่คอลัมน์ j
// =============================================================
import * as THREE from "three";
import {
  createBreadboard, createESP32DevKit, createLED, createResistor, createWire,
  createSoftShadow, createPushButton, createPotentiometer, createLDR, createTouchPad,
  createPiezo, createServo, createUltrasonic, createLCD, ESP32_DIMS,
} from "./parts.js";

// ชนิดชิ้นส่วนที่วางบนเบรดบอร์ดได้ — เพิ่มชนิดใหม่ที่นี่ (ดู README)
export const PLACERS = {
  led: (p, bb) => createLED({ id: p.id, color: p.color, a: bb.hole(p.anode), k: bb.hole(p.cathode) }),
  resistor: (p, bb) => createResistor({ id: p.id, ohms: p.ohms, p0: bb.hole(p.from), p1: bb.hole(p.to) }),
  // ปุ่มกด 4 ขา คร่อมร่องกลาง: from = มุมหนึ่ง (เช่น e21), to = มุมตรงข้าม (เช่น f23)
  button: (p, bb) => createPushButton({ id: p.id, color: p.color, a: bb.hole(p.from), b: bb.hole(p.to) }),
  // VR 3 ขา: pins = [ขา 1, ขากลาง, ขา 3]
  pot: (p, bb) => createPotentiometer({ id: p.id, label: p.label, legs: p.pins.map((h) => bb.hole(h)) }),
  ldr: (p, bb) => createLDR({ id: p.id, a: bb.hole(p.from), b: bb.hole(p.to) }),
  touchpad: (p, bb) => createTouchPad({ id: p.id, at: bb.hole(p.at) }),
  piezo: (p, bb) => createPiezo({ id: p.id, a: bb.hole(p.plus), b: bb.hole(p.minus) }),
  // HC-SR04: pins = [VCC, TRIG, ECHO, GND] เรียงต่อกันในแนวแถว
  ultrasonic: (p, bb) => createUltrasonic({ id: p.id, pins: p.pins.map((h) => bb.hole(h)), distance: p.distance }),
  // LCD 16×2 I²C: pins = [GND, VCC, SDA, SCL] เรียงต่อกันในแนวแถว
  lcd: (p, bb) => createLCD({ id: p.id, pins: p.pins.map((h) => bb.hole(h)) }),
  // Servo: ตัวตั้งอยู่หน้าเบรดบอร์ด ตรงแถว at.row ห่างออกมา at.front มม. — pins = [GND, VCC, SIG]
  servo: (p, bb) => createServo({
    id: p.id, bin: p.bin, pins: p.pins.map((h) => bb.hole(h)),
    at: new THREE.Vector3(bb.xOfRow(p.at?.row ?? bb.rows / 2), -8.5, bb.zOfCol("j") + (p.at?.front ?? 40)),
  }),
};

export function buildCircuit(view, circuit) {
  const root = new THREE.Group();
  root.name = "Circuit";
  const items = new Map();

  // ---------- เบรดบอร์ด ----------
  const bb = createBreadboard({ rows: circuit.breadboard?.rows ?? 30 });
  root.add(bb.object);
  items.set("bb", bb);

  // ---------- ESP32 คร่อมเบรดบอร์ด ----------
  const board = createESP32DevKit();
  const startRow = circuit.board?.row ?? 5;
  const D = ESP32_DIMS;
  // flip: true = กลับบอร์ด 180° ให้แถวซ้าย (EN…VIN) มาอยู่คอลัมน์ b ซึ่งเสียบสายได้ (ต้องใช้ VIN 5 V หรือขา ADC1)
  //   ขา L ลำดับ i อยู่แถว row + 14 − i เช่น VIN = แถว row, GND = row+1, D13 = row+2
  const flip = !!circuit.board?.flip;
  board.object.position.set(
    flip ? bb.xOfRow(startRow) + 14 * D.pitch + D.pinX0 : bb.xOfRow(startRow) - D.pinX0,
    D.thickness / 2 + 2.5,                       // ฐานพลาสติกหัวเข็มวางบนผิวเบรดบอร์ด
    (bb.zOfCol("b") + bb.zOfCol("j")) / 2,
  );
  if (flip) board.object.rotation.y = Math.PI;
  root.add(board.object);
  items.set("esp", board);

  // ---------- ชิ้นส่วน ----------
  for (const p of circuit.parts ?? []) {
    const make = PLACERS[p.type];
    if (!make) { console.warn("ไม่รู้จักชนิดชิ้นส่วน:", p.type); continue; }
    const part = make(p, bb);
    part.def = p;
    root.add(part.object);
    items.set(p.id, part);
  }
  for (const w of circuit.wires ?? []) {
    const wire = createWire({ p0: bb.hole(w.from), p1: bb.hole(w.to), color: w.color, height: w.height });
    wire.def = w;
    root.add(wire.object);
    items.set(w.id, wire);
  }

  root.add(createSoftShadow(bb.rows * 2.54 + 30, 75, { y: -8.6, opacity: 0.25 }));
  view.add(root);
  for (const it of items.values()) it.pickables?.forEach(({ mesh, info }) => view.registerPickable(mesh, info));

  // ---------- ชิ้นส่วนที่เคลื่อนไหว (piezo, servo) ----------
  const moving = new Set();
  let removeMove = null;
  function kick(part) {
    moving.add(part);
    if (removeMove) return;
    removeMove = view.addAnimator((dt) => {
      for (const p of moving) if (!p.tick(dt)) moving.delete(p);
      if (!moving.size) { removeMove(); removeMove = null; return false; }
      return true;
    });
  }

  // ---------- อนุภาคกระแส ----------
  const flows = (circuit.flows ?? []).map((f) => createFlow(f, items, bb, root));
  let flowEnabled = true;
  let removeAnim = null;
  function updateAnimator() {
    const active = flowEnabled && flows.some((f) => f.level > 0);
    if (active && !removeAnim) {
      removeAnim = view.addAnimator((dt) => { flows.forEach((f) => f.tick(dt)); return true; });
    } else if (!active && removeAnim) {
      removeAnim(); removeAnim = null;
    }
    flows.forEach((f) => (f.mesh.visible = flowEnabled && f.level > 0));
    view.requestRender();
  }

  return {
    root, items, board, breadboard: bb,

    /** สะท้อนสถานะขาจาก simulator ไปยังฉาก */
    applyPin(gpio, level) {
      for (const it of items.values()) {
        // brightness: ความสว่างสัมพัทธ์ (เช่น LED ที่ต่อตัวต้านทานค่าสูงจะหรี่กว่า)
        if (it.kind === "led" && it.def?.gpio === gpio) it.setLevel(level * (it.def.brightness ?? 1));
      }
      if (gpio === 2) board.setOnboardLed(level);
      for (const f of flows) if (f.gpio === gpio) f.level = level * (f.scale ?? 1);
      updateAnimator();
    },

    setFlowEnabled(on) { flowEnabled = on; updateAnimator(); },

    /** เสียงจาก tone(): ชิ้นส่วน piezo ที่ต่อขานี้สั่นและแสดงวงคลื่น */
    applyTone(gpio, freq) {
      for (const it of items.values()) {
        if (it.kind === "piezo" && (gpio === null || it.def?.gpio === gpio)) { it.setTone(freq); if (freq) kick(it); }
      }
      for (const f of flows) if (f.gpio === gpio) f.level = freq ? 0.6 : 0;
      updateAnimator();
    },

    /** ข้อความบนจอ LCD จาก lcdPrint() */
    applyLcd(state) {
      for (const it of items.values()) if (it.kind === "lcd") { it.setText(state.lines); it.setBacklight(state.backlight !== false); }
      view.requestRender();
    },

    /** มุมเซอร์โวจาก servoWrite() */
    applyServo(gpio, angle) {
      for (const it of items.values()) {
        if (it.kind === "servo" && it.def?.gpio === gpio) { it.setTarget(angle); kick(it); }
      }
    },
  };
}

// สร้างเส้นทางกระแสจากรายการ id → polyline → อนุภาคเคลื่อนที่
function createFlow(def, items, bb, root) {
  const pts = [];
  for (const ref of def.path) {
    let seg;
    if (items.has(ref)) seg = items.get(ref).flowPoints();
    else seg = [bb.hole(ref).setY(0.4)];
    // กลับทิศของชิ้นส่วนถ้าปลายท้ายใกล้จุดก่อนหน้ามากกว่า
    if (pts.length && seg.length > 1) {
      const last = pts[pts.length - 1];
      if (seg[seg.length - 1].distanceToSquared(last) < seg[0].distanceToSquared(last)) seg.reverse();
    }
    pts.push(...seg);
  }
  const path = new THREE.CurvePath();
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].distanceToSquared(pts[i - 1]) > 1e-6) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
  }
  const total = path.getLength();
  const spacing = 5;
  const n = Math.max(4, Math.floor(total / spacing));
  const mesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.55, 8, 6),
    new THREE.MeshBasicMaterial({ color: def.color ?? 0xffd23a, transparent: true, opacity: 0.95, depthWrite: false }),
    n,
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  mesh.visible = false;
  root.add(mesh);
  const m4 = new THREE.Matrix4();
  const v = new THREE.Vector3();
  let offset = 0;
  const flow = {
    gpio: def.gpio,
    scale: def.scale ?? 1,     // ความเร็วอนุภาคสัมพัทธ์ (กระแสน้อย = ช้า)
    level: 0,
    mesh,
    tick(dt) {
      if (!flow.level) return;
      offset = (offset + dt * 14 * (0.35 + flow.level)) % spacing; // mm/s
      for (let i = 0; i < n; i++) {
        const u = ((i * spacing + offset) % total) / total;
        path.getPointAt(u, v);
        m4.makeTranslation(v.x, v.y, v.z);
        mesh.setMatrixAt(i, m4);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
  flow.tick(0.0001);
  return flow;
}
