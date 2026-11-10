// =============================================================
// circuit-snapshot.js — ถ่ายภาพวงจร 3 มิติของบทเรียนเป็นรูปนิ่ง (ใช้ในเอกสาร PDF)
// สร้างฉากนอกจอ เรนเดอร์ 2 มุม (มุมของบทเรียน + มองจากด้านบน) แล้ววาดป้ายชื่อขา/ชิ้นส่วนทับลงบนภาพ
// =============================================================
import * as THREE from "three";
import { createScene } from "./scene3d.js";
import { buildCircuit } from "./sim-scene.js";
import { preloadPartFonts } from "./parts.js";

const PIN_COLOR = { power: "#d33a2f", gnd: "#2b2f36", ctrl: "#7a4fd1", gpio: "#0b7a80", input: "#1f5fbf" };
const DEFAULT_CAMERA = { position: [8, 92, 92], target: [4, 0, 2] };

/**
 * @param simDef  lesson.sim
 * @returns Promise<[{ title, src }]>  ภาพ JPEG แบบ data URL
 */
export async function snapshotCircuit(simDef, { width = 1400, height = 980, pixelRatio = 1.5 } = {}) {
  await preloadPartFonts();
  const host = document.createElement("div");
  host.style.cssText = `position:fixed;left:-30000px;top:0;width:${width}px;height:${height}px;`;
  document.body.appendChild(host);

  let view;
  try {
    view = createScene(host, { camera: simDef.camera ?? DEFAULT_CAMERA, fitAspect: 1.15 });
    const circuit = buildCircuit(view, simDef.circuit ?? {});
    view.renderer.setPixelRatio(pixelRatio);
    view.renderer.setSize(width, height, false);

    const labels = [];
    for (const pid of simDef.labels?.pins ?? []) {
      const p = circuit.board.pinById(pid);
      if (!p) continue;
      labels.push({ text: p.data.label, color: PIN_COLOR[p.data.kind] ?? "#0b7a80",
        world: circuit.board.object.localToWorld(p.label.clone()), small: true });
    }
    for (const [id, text] of Object.entries(simDef.labels?.parts ?? {})) {
      const it = circuit.items.get(id);
      if (!it) continue;
      const box = new THREE.Box3().setFromObject(it.object);
      labels.push({ text, color: "#16202a", world: box.getCenter(new THREE.Vector3()).setY(box.max.y + 3) });
    }

    const cam = view.camera;
    const box = visibleBounds(circuit.root);
    const center = box.getCenter(new THREE.Vector3());
    const shots = [];
    // มุมที่ 1: ทิศเดียวกับแท็บจำลอง 3 มิติ แต่ซูมให้วงจรเต็มภาพ
    const from = new THREE.Vector3(...(simDef.camera?.position ?? DEFAULT_CAMERA.position));
    const to = new THREE.Vector3(...(simDef.camera?.target ?? DEFAULT_CAMERA.target));
    fitCamera(cam, box, center, from.sub(to).normalize());
    shots.push({ title: "มุมมองวงจร", src: capture(view, labels, box, width, height, pixelRatio) });
    // มุมที่ 2: มองตรงลงมา เห็นแนวสายและรูบนเบรดบอร์ดชัด
    fitCamera(cam, box, center, new THREE.Vector3(0, 1, 0.02).normalize());
    shots.push({ title: "มองจากด้านบน", src: capture(view, labels, box, width, height, pixelRatio) });
    return shots;
  } finally {
    view?.dispose();
    host.remove();
  }
}

/** กรอบของชิ้นส่วนที่มองเห็นจริง: ข้ามวัตถุที่ซ่อนอยู่ (เช่นเส้นกระแส) และเงา/ลายพิมพ์โปร่งใส */
function visibleBounds(root) {
  const box = new THREE.Box3();
  root.updateMatrixWorld(true);
  const walk = (o) => {
    if (!o.visible) return;
    const m = o.material;
    if (o.isMesh && !(m && !Array.isArray(m) && m.transparent && m.depthWrite === false)) {
      o.geometry.computeBoundingBox?.();
      if (o.geometry.boundingBox) box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    }
    o.children.forEach(walk);
  };
  walk(root);
  return box.isEmpty() ? new THREE.Box3().setFromObject(root) : box;
}

/** วางกล้องตามทิศ dir แล้วปรับระยะจนกรอบของวงจรเต็มภาพพอดี (เว้นขอบให้ป้ายชื่อ) */
function fitCamera(cam, box, center, dir) {
  const corners = [];
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
  let dist = box.getSize(new THREE.Vector3()).length() * 1.2;
  for (let i = 0; i < 6; i++) {
    cam.position.copy(center).addScaledVector(dir, dist);
    cam.lookAt(center);
    cam.updateMatrixWorld();
    let ext = 0;
    for (const c of corners) { const v = c.clone().project(cam); ext = Math.max(ext, Math.abs(v.x), Math.abs(v.y)); }
    dist *= ext / 0.82;
  }
  cam.position.copy(center).addScaledVector(dir, dist);
  cam.lookAt(center);
}

function capture(view, labels, box, width, height, pr) {
  view.camera.updateMatrixWorld();
  view.renderer.render(view.scene, view.camera); // อ่านภาพทันทีในงานเดียวกัน จึงไม่ต้องใช้ preserveDrawingBuffer
  const W = Math.round(width * pr), H = Math.round(height * pr);
  const full = document.createElement("canvas");
  full.width = W;
  full.height = H;
  const ctx = full.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(view.renderer.domElement, 0, 0, W, H);
  const placed = drawLabels(ctx, labels, view.camera, W, H, pr);

  // ตัดขอบว่างออก: เหลือเฉพาะวงจร + ป้ายชื่อ ภาพของวงจรทรงสูงจึงไม่เล็กลงเพราะกรอบแนวนอน
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  const grow = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
    const v = new THREE.Vector3(x, y, z).project(view.camera);
    grow((v.x + 1) / 2 * W, (1 - v.y) / 2 * H);
  }
  for (const r of placed) { grow(r.x, r.y); grow(r.x + r.w, r.y + r.h); }
  const pad = 0.04 * Math.max(x1 - x0, y1 - y0);
  x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
  // จำกัดสัดส่วนไม่ให้ยาวหรือสูงเกินไป
  let cw = x1 - x0, ch = y1 - y0;
  if (ch > cw * 1.25) { const d = ch / 1.25 - cw; x0 -= d / 2; cw += d; }
  if (cw > ch * 1.9) { const d = cw / 1.9 - ch; y0 -= d / 2; ch += d; }
  x0 = Math.max(0, x0); y0 = Math.max(0, y0);
  cw = Math.min(W - x0, cw); ch = Math.min(H - y0, ch);

  const out = document.createElement("canvas");
  out.width = Math.round(cw);
  out.height = Math.round(ch);
  const octx = out.getContext("2d");
  octx.drawImage(full, x0, y0, cw, ch, 0, 0, out.width, out.height);
  return out.toDataURL("image/jpeg", 0.88);
}

function drawLabels(ctx, labels, camera, W, H, pr) {
  const placed = [];
  const items = labels.map((l) => {
    const v = l.world.clone().project(camera);
    return { ...l, x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, behind: v.z > 1 };
  }).filter((l) => !l.behind && l.x > 0 && l.x < W && l.y > 0 && l.y < H)
    .sort((a, b) => a.y - b.y);

  for (const l of items) {
    const size = (l.small ? 15 : 18) * pr;
    ctx.font = `600 ${size}px "IBM Plex Sans Thai", "IBM Plex Mono", sans-serif`;
    const w = ctx.measureText(l.text).width + size * 0.9;
    const h = size * 1.55;
    let x = l.x - w / 2;
    let y = l.y - h - 6 * pr;
    // เลื่อนขึ้นจนไม่ทับป้ายที่วางไปแล้ว
    for (let guard = 0; guard < 30; guard++) {
      const hit = placed.find((r) => x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 2 && y + h + 2 > r.y);
      if (!hit) break;
      y = hit.y - h - 3 * pr;
    }
    x = Math.max(2, Math.min(W - w - 2, x));
    y = Math.max(2, y);
    placed.push({ x, y, w, h });

    ctx.strokeStyle = l.color;
    ctx.lineWidth = 1.5 * pr;
    ctx.beginPath();
    ctx.moveTo(l.x, l.y);
    ctx.lineTo(Math.max(x + 4, Math.min(x + w - 4, l.x)), y + h);
    ctx.stroke();
    ctx.fillStyle = l.color;
    roundRect(ctx, x, y, w, h, h / 2.6);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "middle";
    ctx.fillText(l.text, x + size * 0.45, y + h / 2 + pr);
  }
  return placed;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
