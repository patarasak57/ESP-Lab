// =============================================================
// scene3d.js — ฉาก 3 มิติกลางที่ทุกหน้าใช้ร่วมกัน
// • หมุน/ซูม/เลื่อนด้วย OrbitControls (รองรับนิ้ว)
// • เรนเดอร์เฉพาะตอนฉากเปลี่ยน (render on demand) + หยุดเมื่อมองไม่เห็น
// • ชี้/แตะวัตถุที่ลงทะเบียนไว้ → ไฮไลต์ + เรียก callback
// • ป้ายชื่อด้วย CSS2DRenderer
// หน่วยในฉาก: 1 หน่วย = 1 มิลลิเมตร
// =============================================================
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const isCoarse = () => matchMedia("(pointer: coarse)").matches;

/**
 * สร้างฉากในกล่อง container
 * @param {HTMLElement} container
 * @param {object} opts
 *   camera: { position:[x,y,z], target:[x,y,z], fov }
 *   onPick(info|null, hit)   — เมื่อแตะ/คลิกวัตถุ (null = แตะที่ว่าง)
 *   onHover(info|null)       — เมื่อเมาส์ชี้ (เฉพาะอุปกรณ์ที่มีเมาส์)
 */
export function createScene(container, opts = {}) {
  const camOpt = { position: [0, 80, 70], target: [0, 0, 0], fov: 35, ...opts.camera };

  // ---------- renderer ----------
  const coarse = isCoarse();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.className = "scene3d-canvas";
  container.appendChild(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.domElement.className = "scene3d-labels";
  container.appendChild(labelRenderer.domElement);

  // ---------- scene / camera ----------
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environmentIntensity = 0.75;

  const hemi = new THREE.HemisphereLight(0xffffff, 0x445566, 0.9);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(40, 90, 60);
  scene.add(key);

  const camera = new THREE.PerspectiveCamera(camOpt.fov, 1, 1, 2000);
  const home = {
    position: new THREE.Vector3(...camOpt.position),
    target: new THREE.Vector3(...camOpt.target),
  };
  camera.position.copy(home.position);

  // ---------- controls ----------
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(home.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.12;
  controls.minDistance = 20;
  controls.maxDistance = 400;
  controls.maxPolarAngle = Math.PI * 0.82; // มองใต้บอร์ดได้เล็กน้อย แต่ไม่หลุดไปด้านล่างทั้งหมด
  controls.zoomToCursor = true;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  controls.update();

  // ---------- render on demand ----------
  let frame = null;
  let visible = true;
  let disposed = false;
  const animators = new Set();
  let lastT = performance.now();
  const clock = { getDelta() { const t = performance.now(); const d = (t - lastT) / 1000; lastT = t; return d; } };
  let tween = null; // การเคลื่อนกล้องแบบนุ่มนวล

  function requestRender() {
    if (frame === null && visible && !disposed) frame = requestAnimationFrame(tick);
  }

  function tick() {
    frame = null;
    const dt = Math.min(clock.getDelta(), 0.1);
    let keepGoing = false;

    if (tween) {
      tween.t = Math.min(1, tween.t + dt / tween.duration);
      const k = 1 - Math.pow(1 - tween.t, 3); // ease-out cubic
      camera.position.lerpVectors(tween.fromPos, tween.toPos, k);
      controls.target.lerpVectors(tween.fromTarget, tween.toTarget, k);
      if (tween.t >= 1) tween = null;
      keepGoing = true;
    }
    if (controls.update()) keepGoing = true;
    for (const fn of animators) if (fn(dt) !== false) keepGoing = true;

    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
    if (keepGoing) requestRender();
    else clock.getDelta(); // ไม่ให้ dt สะสมระหว่างพัก
  }

  controls.addEventListener("change", requestRender);

  // ---------- resize ----------
  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    labelRenderer.setSize(w, h);
    camera.aspect = w / h;
    // จอแคบ (แนวตั้ง) ซูมออกตามสัดส่วน ให้เห็นวัตถุเต็มความกว้างเหมือนบนจอกว้าง
    camera.zoom = Math.min(1, camera.aspect / (opts.fitAspect ?? 1.35));
    camera.updateProjectionMatrix();
    requestRender();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  // หยุดเรนเดอร์เมื่อฉากไม่อยู่ในจอ หรือแท็บเบราว์เซอร์ถูกซ่อน
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting && !document.hidden;
    if (visible) { clock.getDelta(); requestRender(); }
  });
  io.observe(container);
  const onVis = () => {
    visible = !document.hidden;
    if (visible) { clock.getDelta(); requestRender(); }
  };
  document.addEventListener("visibilitychange", onVis);

  // ---------- picking ----------
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pickables = [];          // meshes
  const infoOf = new WeakMap();  // mesh → info

  function registerPickable(mesh, info) {
    pickables.push(mesh);
    infoOf.set(mesh, info);
  }

  function pickAt(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    scene.updateMatrixWorld();
    const hits = raycaster.intersectObjects(pickables, false);
    if (!hits.length) return null;
    // ให้ความสำคัญกับวัตถุที่ระบุ priority สูงกว่า (เช่น ขา) เมื่อซ้อนกันใกล้ ๆ
    const near = hits[0].distance;
    const best = hits
      .filter((h) => h.distance < near + 6)
      .sort((a, b) => (infoOf.get(b.object).priority ?? 0) - (infoOf.get(a.object).priority ?? 0))[0];
    return { info: infoOf.get(best.object), hit: best };
  }

  // แยก "แตะ" ออกจาก "ลากหมุน"
  let down = null;
  const el = renderer.domElement;

  // ชิ้นส่วนที่กดค้างได้ (info.onPress) เช่นปุ่มกด — จับก่อน OrbitControls เพื่อไม่ให้ฉากหมุน
  let pressing = null;
  el.addEventListener("pointerdown", (e) => {
    const res = pickAt(e.clientX, e.clientY);
    if (!res?.info?.onPress) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    pressing = { info: res.info, id: e.pointerId };
    try { el.setPointerCapture(e.pointerId); } catch { /* ไม่สำคัญ */ }
    res.info.onPress(true);
    requestRender();
  }, { capture: true });
  const release = (e) => {
    if (!pressing || pressing.id !== e.pointerId) return;
    pressing.info.onPress(false);
    pressing = null;
    requestRender();
  };
  el.addEventListener("pointerup", release, { capture: true });
  el.addEventListener("pointercancel", release, { capture: true });
  el.addEventListener("pointerdown", (e) => {
    down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
  });
  el.addEventListener("pointerup", (e) => {
    if (!down || down.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const quick = performance.now() - down.t < 600;
    down = null;
    if (moved < (e.pointerType === "touch" ? 10 : 5) && quick) {
      const res = pickAt(e.clientX, e.clientY);
      opts.onPick?.(res?.info ?? null, res?.hit ?? null);
    }
  });

  let hoverRaf = null;
  let lastHover = null;
  el.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || e.buttons) return;
    if (hoverRaf) return;
    hoverRaf = requestAnimationFrame(() => {
      hoverRaf = null;
      const res = pickAt(e.clientX, e.clientY);
      const info = res?.info ?? null;
      el.style.cursor = info ? "pointer" : "grab";
      if (info !== lastHover) { lastHover = info; opts.onHover?.(info); }
    });
  });
  el.addEventListener("pointerleave", () => {
    if (lastHover) { lastHover = null; opts.onHover?.(null); }
  });

  // ---------- labels ----------
  /** สร้างป้ายชื่อ HTML ติดกับวัตถุ คืน CSS2DObject (ซ่อน/แสดงด้วย .visible) */
  function addLabel(parent, html, position, className = "") {
    const div = document.createElement("div");
    div.className = `scene3d-label ${className}`;
    div.innerHTML = html;
    const obj = new CSS2DObject(div);
    obj.position.copy(position);
    obj.center.set(0.5, 0.5);
    parent.add(obj);
    return obj;
  }

  // ---------- camera helpers ----------
  function animateCamera(toPos, toTarget, duration = 0.6) {
    tween = {
      t: 0, duration,
      fromPos: camera.position.clone(), toPos: toPos.clone(),
      fromTarget: controls.target.clone(), toTarget: toTarget.clone(),
    };
    clock.getDelta();
    requestRender();
  }

  function resetCamera() { animateCamera(home.position, home.target); }

  /** เลื่อนกล้องไปจ่อจุดหนึ่งโดยคงทิศทางการมองเดิม */
  function focusOn(worldPoint, distance = 60) {
    const dir = camera.position.clone().sub(controls.target).normalize();
    animateCamera(worldPoint.clone().add(dir.multiplyScalar(distance)), worldPoint);
  }

  /** เพิ่มฟังก์ชันที่ต้องรันทุกเฟรม (เช่น ไฟกะพริบ อนุภาค) — คืน false เมื่อไม่ต้องรันต่อ */
  function addAnimator(fn) {
    animators.add(fn);
    requestRender();
    return () => { animators.delete(fn); };
  }

  function dispose() {
    disposed = true;
    if (frame) cancelAnimationFrame(frame);
    ro.disconnect();
    io.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    controls.dispose();
    scene.traverse((o) => {
      o.geometry?.dispose?.();
      const m = o.material;
      (Array.isArray(m) ? m : m ? [m] : []).forEach((mm) => { mm.map?.dispose(); mm.dispose(); });
    });
    renderer.dispose();
    renderer.domElement.remove();
    labelRenderer.domElement.remove();
  }

  resize();

  return {
    THREE, scene, camera, renderer, controls,
    add: (obj) => { scene.add(obj); requestRender(); return obj; },
    registerPickable, addLabel, requestRender, addAnimator,
    resetCamera, focusOn, dispose,
    /** ปรับแสงแวดล้อมของฉาก 0 (มืด) – 1 (สว่างปกติ) เช่นจำลองกลางคืนในบท LDR */
    setAmbient(f) {
      const k = 0.12 + 0.88 * Math.max(0, Math.min(1, f));
      hemi.intensity = 0.9 * k;
      key.intensity = 1.6 * k;
      scene.environmentIntensity = 0.75 * k;
      requestRender();
    },
    /** สถิติไว้ตรวจประสิทธิภาพ */
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, pixelRatio: renderer.getPixelRatio() }),
  };
}
