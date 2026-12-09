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
  createPiezo, createServo, createUltrasonic, createLCD, createRGBLed, createOLED,
  createDHT22, createSoilSensor, createRelay, createPIR, createKeypad, createRC522, createRouter, ESP32_DIMS, createUnoR3, UNO_DIMS, createSensorModule,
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
  // LED RGB แคโทดร่วม 4 ขา: pins = [R, ขาร่วม (−, ยาวสุด), G, B], gpio = { r, g, b }
  rgb: (p, bb) => createRGBLed({ id: p.id, legs: p.pins.map((h) => bb.hole(h)) }),
  touchpad: (p, bb) => createTouchPad({ id: p.id, at: bb.hole(p.at) }),
  piezo: (p, bb) => createPiezo({ id: p.id, a: bb.hole(p.plus), b: bb.hole(p.minus) }),
  // HC-SR04: pins = [VCC, TRIG, ECHO, GND] เรียงต่อกันในแนวแถว
  ultrasonic: (p, bb) => createUltrasonic({ id: p.id, pins: p.pins.map((h) => bb.hole(h)), distance: p.distance }),
  // LCD 16×2 I²C: pins = [GND, VCC, SDA, SCL] เรียงต่อกันในแนวแถว
  lcd: (p, bb) => createLCD({ id: p.id, pins: p.pins.map((h) => bb.hole(h)) }),
  // OLED 128×64 I²C: pins = [GND, VCC, SCL, SDA] เรียงต่อกันในแนวแถว
  oled: (p, bb) => createOLED({ id: p.id, pins: p.pins.map((h) => bb.hole(h)) }),
  // DHT22 / DHT11 (model): pins = [VCC, DATA, NC, GND] เรียงต่อกันในแนวแถว
  dht: (p, bb) => createDHT22({ id: p.id, model: p.model, pins: p.pins.map((h) => bb.hole(h)) }),
  // เซนเซอร์ดินในกระถาง: วางหน้าเบรดบอร์ด — pins = [GND, VCC, AOUT], probe: "resistive" = ขาโลหะ + บอร์ด LM393
  soil: (p, bb) => createSoilSensor({
    id: p.id, probe: p.probe, pins: p.pins.map((h) => bb.hole(h)),
    at: new THREE.Vector3(bb.xOfRow(p.at?.row ?? bb.rows / 2), -8.5, bb.frontZ + (p.at?.front ?? 60)),
  }),
  // รีเลย์ + หลอดไฟ: วางหน้าเบรดบอร์ด — pins = [IN, VCC, GND], gpio, activeLow (ค่าเริ่มต้น true)
  relay: (p, bb) => createRelay({
    id: p.id, pins: p.pins.map((h) => bb.hole(h)),
    at: new THREE.Vector3(bb.xOfRow(p.at?.row ?? bb.rows / 2), -8.5, bb.frontZ + (p.at?.front ?? 50)),
  }),
  // PIR: pins = [VCC, OUT, GND] เรียงต่อกันในแนวแถว
  pir: (p, bb) => createPIR({ id: p.id, pins: p.pins.map((h) => bb.hole(h)) }),
  // Keypad 4×4 บนโต๊ะหน้าเบรดบอร์ด: pins = [R1, R2, R3, R4, C1, C2, C3, C4]
  keypad: (p, bb) => createKeypad({
    id: p.id, pins: p.pins.map((h) => bb.hole(h)),
    at: new THREE.Vector3(bb.xOfRow(p.at?.row ?? bb.rows / 2), -8.5, bb.frontZ + (p.at?.front ?? 75)),
  }),
  // RFID RC522 บนโต๊ะหน้าเบรดบอร์ด: pins = [SDA, SCK, MOSI, MISO, IRQ, GND, RST, 3.3V]
  rc522: (p, bb) => createRC522({
    id: p.id, pins: p.pins.map((h) => bb.hole(h)),
    at: new THREE.Vector3(bb.xOfRow(p.at?.row ?? bb.rows / 2), -8.5, bb.frontZ + (p.at?.front ?? 45)),
  }),
  // เราเตอร์ Wi-Fi: วางหลังเบรดบอร์ด at: { row, back } ไม่ต้องต่อสาย
  router: (p, bb) => createRouter({
    id: p.id, cloud: p.cloud,
    at: new THREE.Vector3(bb.xOfRow(p.at?.row ?? bb.rows / 2), -8.5, bb.backZ - (p.at?.back ?? 50)),
  }),
  // โมดูลเซนเซอร์จากชุดคิต: pins = หัวเข็มเรียงแถว (เช่น j20–j23), variant = rain | mq2 | flame | sound | vibration | tilt | obstacle | rtc
  // threshold = ระดับ (0–1) ที่ไฟ DO บนโมดูลติด
  module: (p, bb) => createSensorModule({ id: p.id, variant: p.variant, threshold: p.threshold, pins: p.pins.map((h) => bb.hole(h)) }),
  // Servo: ตัวตั้งอยู่หน้าเบรดบอร์ด ตรงแถว at.row ห่างออกมา at.front มม. — pins = [GND, VCC, SIG]
  servo: (p, bb) => createServo({
    id: p.id, bin: p.bin, gate: p.gate, pins: p.pins.map((h) => bb.hole(h)),
    at: new THREE.Vector3(bb.xOfRow(p.at?.row ?? bb.rows / 2), -8.5, bb.frontZ + (p.at?.front ?? 40)),
  }),
};

export function buildCircuit(view, circuit) {
  const root = new THREE.Group();
  root.name = "Circuit";
  const items = new Map();

  // ---------- เบรดบอร์ด ----------
  // count: 2 = เบรดบอร์ด 2 แผ่นวางชิดกัน บอร์ดคร่อมกลาง: แถวขวา (D23…3V3) เสียบคอลัมน์ j ของแผ่น 1
  //            แถวซ้าย (EN…VIN) เสียบคอลัมน์ a ของแผ่น 2 → เหลือรูว่างฝั่งละ 4 รู (แผ่น 1: f–i, แผ่น 2: b–e)
  //            ชื่อรูขึ้นต้นด้วย "1:" หรือ "2:" เช่น "1:g16", "2:c19", "2:J-:20"
  const rows = circuit.breadboard?.rows ?? 30;
  const dual = (circuit.breadboard?.count ?? 1) === 2;
  const bb1 = createBreadboard({ rows, id: "bb" });
  root.add(bb1.object);
  items.set("bb", bb1);
  let bb2 = null;
  const P = 2.54;
  if (dual) {
    const off = 5.5 * P + 5 * P;               // ระยะจากกึ่งกลางเบรดบอร์ดถึงแถวขาบอร์ด (j หรือ a) = 26.67 มม.
    bb1.object.position.z = -off;
    bb2 = createBreadboard({ rows, id: "bb2" });
    bb2.object.position.z = off;
    root.add(bb2.object);
    items.set("bb2", bb2);
  }
  /** ตัวแปลงชื่อรู → ตำแหน่งในพิกัดของวงจร (รองรับ 1 และ 2 แผ่น) */
  const bb = {
    rows,
    dual,
    hole(ref) {
      // "U:5V", "U:D13", "U:A0" = ปากรูหัวต่อของบอร์ด UNO
      const u = /^U:(.+)$/.exec(ref);
      if (u) {
        const p = board?.pinById?.(u[1]);
        if (!p) throw new Error(`ไม่พบขา "${u[1]}" บนบอร์ด UNO`);
        board.object.updateMatrix();
        return p.top.clone().applyMatrix4(board.object.matrix);
      }
      const m = /^([12]):(.+)$/.exec(ref);
      const which = m?.[1] === "2" ? bb2 : bb1;
      if (!which) throw new Error(`รู "${ref}" อ้างถึงเบรดบอร์ดแผ่นที่ 2 แต่วงจรนี้มีแผ่นเดียว (ตั้ง breadboard.count: 2)`);
      return which.hole(m ? m[2] : ref).add(which.object.position);
    },
    xOfRow: (r) => bb1.xOfRow(r),
    zOfCol: (c) => bb1.zOfCol(c) + bb1.object.position.z,
    /** ขอบหน้าสุดของเบรดบอร์ด (ใช้วางชิ้นส่วนนอกบอร์ด เช่น เซอร์โว) */
    frontZ: (dual ? bb2 : bb1).zOfCol("j") + (dual ? bb2 : bb1).object.position.z,
    /** ขอบหลังสุดของเบรดบอร์ด */
    backZ: bb1.zOfCol("a") + bb1.object.position.z,
  };

  let board;
  if (circuit.board?.type === "uno") {
    // ---------- Arduino UNO R3 วางบนโต๊ะด้านหลังเบรดบอร์ด หมุนให้หัวต่อดิจิทัลหันเข้าหาเบรดบอร์ด ----------
    board = createUnoR3();
    const U = UNO_DIMS;
    const at = circuit.board.at ?? {};
    board.object.rotation.y = at.rotation ?? Math.PI;
    board.object.position.set(
      at.x ?? bb.xOfRow(at.row ?? 12),
      -8.6 + 1.6 + U.thickness / 2,                 // วางบนโต๊ะ (ระดับเดียวกับฐานเบรดบอร์ด)
      at.z ?? bb.backZ - 3 * 2.54 - 7 - U.width / 2,
    );
    board.object.updateMatrixWorld(true);
    root.add(board.object);
    const sh = createSoftShadow(U.length + 10, U.width + 10, { y: -8.55, opacity: 0.3 });
    sh.position.x = board.object.position.x;
    sh.position.z = board.object.position.z;
    root.add(sh);
    items.set("uno", board);
  } else {
    // ---------- ESP32 คร่อมเบรดบอร์ด ----------
    board = createESP32DevKit();
    const startRow = circuit.board?.row ?? 5;
    const D = ESP32_DIMS;
    // flip: true = กลับบอร์ด 180° ให้แถวซ้าย (EN…VIN) มาอยู่คอลัมน์ b ซึ่งเสียบสายได้ (ต้องใช้ VIN 5 V หรือขา ADC1)
    //   ขา L ลำดับ i อยู่แถว row + 14 − i เช่น VIN = แถว row, GND = row+1, D13 = row+2
    const flip = !!circuit.board?.flip;
    board.object.position.set(
      flip ? bb.xOfRow(startRow) + 14 * D.pitch + D.pinX0 : bb.xOfRow(startRow) - D.pinX0,
      D.thickness / 2 + 2.5,                       // ฐานพลาสติกหัวเข็มวางบนผิวเบรดบอร์ด
      dual ? 0 : (bb.zOfCol("b") + bb.zOfCol("j")) / 2,
    );
    if (flip) board.object.rotation.y = Math.PI;
    root.add(board.object);
    items.set("esp", board);
  }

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

  root.add(createSoftShadow(bb.rows * 2.54 + 30, dual ? 130 : 75, { y: -8.6, opacity: 0.25 }));
  view.add(root);
  // ให้เราเตอร์รู้ตำแหน่งเสาอากาศบนบอร์ด
  board.object.updateMatrix();
  const antenna = new THREE.Vector3(-23, 4, 0).applyMatrix4(board.object.matrix);
  if (board.kind === "esp32") for (const it of items.values()) if (it.kind === "router") it.linkTo(antenna);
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
    root, items, board, breadboard: bb1, breadboards: dual ? [bb1, bb2] : [bb1], holes: bb,

    /** สะท้อนสถานะขาจาก simulator ไปยังฉาก */
    applyPin(gpio, level, state) {
      let clicked = false;
      for (const it of items.values()) {
        if (it.kind === "relay" && it.def?.gpio === gpio) {
          const active = state?.mode === "OUTPUT" && (it.def.activeLow === false ? level > 0.5 : level < 0.5);
          if (it.setEnergized(active)) clicked = true;
        }
        // brightness: ความสว่างสัมพัทธ์ (เช่น LED ที่ต่อตัวต้านทานค่าสูงจะหรี่กว่า)
        if (it.kind === "led" && it.def?.gpio === gpio) it.setLevel(level * (it.def.brightness ?? 1));
        if (it.kind === "rgb") for (const ch of ["r", "g", "b"]) if (it.def?.gpio?.[ch] === gpio) it.setChannel(ch, level);
      }
      if (gpio === (board.onboardLedPin ?? 2)) board.setOnboardLed(level);
      for (const f of flows) if (f.gpio === gpio) f.level = level * (f.scale ?? 1);
      updateAnimator();
      return clicked;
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

    /** สถานะเครือข่าย: คลื่นจากเราเตอร์ */
    applyNet(st) {
      for (const it of items.values()) if (it.kind === "router") {
        it.setRouterOn(st.routerOn);
        it.setLink(st.connected);
        if (st.connected) kick(it);
      }
      view.requestRender();
    },
    /** แพ็กเก็ตข้อมูลวิ่งระหว่างเราเตอร์กับบอร์ด */
    applyPacket(dir, lost = false) {
      for (const it of items.values()) if (it.kind === "router") { it.sendPacket(dir !== "out", lost); kick(it); }
    },

    /** ภาพบนจอ OLED จาก oledDisplay() */
    applyOled(ops) {
      for (const it of items.values()) if (it.kind === "oled") it.render(ops);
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
