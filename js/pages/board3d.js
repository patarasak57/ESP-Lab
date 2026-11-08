// หน้าเครื่องมือ: บอร์ด ESP32 3 มิติ
import { initChrome, escapeHtml } from "../ui.js";
import { createScene } from "../engine/scene3d.js";
import { createESP32DevKit, createSoftShadow, preloadPartFonts } from "../engine/parts.js";
import { ESP32_PINS, PIN_FILTERS } from "../engine/esp32-pins.js";
import { partInfoHtml, KIND_COLOR } from "../engine/part-info.js";

initChrome();

const viewerEl = document.getElementById("viewer");
const infoEl = document.getElementById("info");
const state = { selected: null, hover: null, labelsAll: false, filter: "all" };

infoEl.innerHTML = partInfoHtml(null);

function showError(msg) {
  document.getElementById("viewer-loading").innerHTML =
    `<div style="padding:20px;text-align:center">⚠️ ${escapeHtml(msg)}</div>`;
}

async function main() {
  await preloadPartFonts();

  let view;
  try {
    view = createScene(viewerEl, {
      camera: { position: [0, 58, 54], target: [0, -1, 0] },
      onPick: (info) => select(info),
      onHover: (info) => { state.hover = info?.type === "pin" ? info.id : null; updateLabels(); },
    });
  } catch (err) {
    console.error(err);
    showError("เบราว์เซอร์นี้ไม่รองรับ WebGL จึงแสดงโมเดล 3 มิติไม่ได้");
    return;
  }
  document.getElementById("viewer-loading").remove();

  const board = createESP32DevKit();
  view.add(board.object);
  view.add(createSoftShadow(70, 46, { y: -8.4, opacity: 0.28 }));
  board.pickables.forEach(({ mesh, info }) => view.registerPickable(mesh, info));

  // ป้ายชื่อขา
  const labels = new Map();
  for (const p of board.pins) {
    const lbl = view.addLabel(board.object, `<span>${escapeHtml(p.data.label)}</span>`, p.label, `pin-tag kind-${p.data.kind}`);
    lbl.visible = false;
    labels.set(p.id, lbl);
  }

  function filteredIds() {
    const f = PIN_FILTERS.find((x) => x.id === state.filter);
    return ESP32_PINS.filter((p) => f.test(p)).map((p) => p.id);
  }

  function updateLabels() {
    const fset = new Set(filteredIds());
    for (const [id, lbl] of labels) {
      const active = id === state.selected || id === state.hover;
      lbl.visible = state.labelsAll || active || fset.has(id);
      lbl.element.classList.toggle("is-active", active);
    }
    viewerEl.classList.toggle("labels-all", state.labelsAll || fset.size > 0);
    view.requestRender();
  }

  function select(info, { focus = false } = {}) {
    state.selected = info?.type === "pin" ? info.id : null;
    board.setSelected(state.selected);
    infoEl.innerHTML = partInfoHtml(info);
    document.querySelectorAll(".pin-list button").forEach((b) =>
      b.setAttribute("aria-current", String(b.dataset.id === state.selected)));
    // สาธิต: เลือกขา D2 → LED บนบอร์ดติด
    board.setOnboardLed(state.selected === "R11" ? 1 : 0);
    if (focus && state.selected) {
      const p = board.pinById(state.selected);
      view.focusOn(board.object.localToWorld(p.top.clone()), 55);
    }
    updateLabels();
  }

  // ---------- ปุ่มบนฉาก ----------
  const btnLabels = document.getElementById("btn-labels");
  btnLabels.addEventListener("click", () => {
    state.labelsAll = !state.labelsAll;
    btnLabels.setAttribute("aria-pressed", String(state.labelsAll));
    updateLabels();
  });
  document.getElementById("btn-reset").addEventListener("click", () => view.resetCamera());
  const btnFull = document.getElementById("btn-full");
  if (!document.fullscreenEnabled) btnFull.hidden = true;
  btnFull.addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else viewerEl.requestFullscreen?.();
  });
  if (matchMedia("(pointer: coarse)").matches) {
    document.getElementById("viewer-hint").textContent = "ลาก 1 นิ้วเพื่อหมุน · 2 นิ้วเพื่อซูม/เลื่อน · แตะขาเพื่อดูข้อมูล";
  }

  // ---------- ตัวกรอง ----------
  const filtersEl = document.getElementById("filters");
  filtersEl.innerHTML = PIN_FILTERS.map((f) =>
    `<button class="filter-chip" type="button" data-f="${f.id}" aria-pressed="${f.id === "all"}">${escapeHtml(f.label)}</button>`).join("");
  filtersEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-f]");
    if (!b) return;
    state.filter = b.dataset.f;
    filtersEl.querySelectorAll("[data-f]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const ids = filteredIds();
    board.setMarkers(ids);
    const set = new Set(ids);
    document.querySelectorAll(".pin-list button").forEach((x) =>
      x.classList.toggle("dim", state.filter !== "all" && !set.has(x.dataset.id)));
    updateLabels();
  });

  // ---------- ตารางขา ----------
  const col = (side, title) => `
    <div class="pin-col"><h3>${title}</h3><ul class="pin-list">
      ${ESP32_PINS.filter((p) => p.side === side).map((p) => `
        <li><button type="button" data-id="${p.id}">
          <span class="pl-label"><i class="kind-dot" style="background:${KIND_COLOR[p.kind]}"></i>${escapeHtml(p.label)}</span>
          <span class="pl-gpio">${p.gpio !== null ? `GPIO${p.gpio}` : "—"}</span>
          <span class="pl-func">${escapeHtml(p.funcs.join(" · "))}</span>
        </button></li>`).join("")}
    </ul></div>`;
  const table = document.getElementById("pin-table");
  table.innerHTML = col("L", "แถวซ้าย (EN → VIN)") + col("R", "แถวขวา (D23 → 3V3)");
  table.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-id]");
    if (!b) return;
    const pin = ESP32_PINS.find((p) => p.id === b.dataset.id);
    select({ type: "pin", id: pin.id, pin }, { focus: true });
    viewerEl.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  // ให้ทดสอบ/ดีบักจาก console ได้
  window.__lab = { view, board, select };
}

main().catch((err) => { console.error(err); showError("โหลดโมเดลไม่สำเร็จ: " + err.message); });
