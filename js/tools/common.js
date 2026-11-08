// =============================================================
// common.js — ตัวช่วยสร้าง UI ของเครื่องมือโต้ตอบ (ใช้ร่วมกันทุกเครื่องมือ)
// ทุกเครื่องมือ export ฟังก์ชัน mount(element, options) และทำงานได้ทั้ง
// แบบเต็มหน้า (/tools/*.html) และฝังในแท็บ "เข้าใจหลักการ" ของบทเรียน
// =============================================================
export { escapeHtml } from "../ui.js";

let uid = 0;
export const nextId = (p = "t") => `${p}${++uid}`;

/** จัดรูปตัวเลขให้อ่านง่าย (ตัดศูนย์ท้าย) */
export const fmt = (v, digits = 3) => (Number.isFinite(v) ? String(+v.toPrecision(digits)) : "—");

/** แปลงหน่วยกระแส: A → "12.5 mA" */
export function fmtCurrent(a) {
  if (!Number.isFinite(a)) return "—";
  const abs = Math.abs(a);
  if (abs >= 1) return `${fmt(a)} A`;
  if (abs >= 1e-3) return `${fmt(a * 1e3)} mA`;
  return `${fmt(a * 1e6)} µA`;
}

export function fmtTime(s) {
  if (s >= 1) return `${fmt(s)} s`;
  if (s >= 1e-3) return `${fmt(s * 1e3)} ms`;
  return `${fmt(s * 1e6)} µs`;
}

/**
 * แถวตัวเลื่อน + ช่องพิมพ์ตัวเลข
 * opts: { label, unit, min, max, step, value, log (สเกลลอการิทึม), digits, onInput(v) }
 */
export function sliderRow(opts) {
  const id = nextId("s");
  const row = document.createElement("div");
  row.className = "tl-slider";
  const toPos = (v) => (opts.log ? (Math.log10(v) - Math.log10(opts.min)) / (Math.log10(opts.max) - Math.log10(opts.min)) * 1000 : v);
  const fromPos = (p) => (opts.log ? 10 ** (Math.log10(opts.min) + (p / 1000) * (Math.log10(opts.max) - Math.log10(opts.min))) : p);
  row.innerHTML = `
    <label for="${id}">${opts.label}</label>
    <input type="range" id="${id}" min="${opts.log ? 0 : opts.min}" max="${opts.log ? 1000 : opts.max}" step="${opts.log ? 1 : opts.step ?? 1}">
    <span class="tl-num"><input class="input" type="number" inputmode="decimal" min="${opts.min}" max="${opts.max}" step="any" aria-label="${opts.label}"><span>${opts.unit ?? ""}</span></span>`;
  const range = row.querySelector('input[type="range"]');
  const num = row.querySelector('input[type="number"]');
  let value = opts.value;
  const snap = (v) => {
    v = Math.min(opts.max, Math.max(opts.min, v));
    if (opts.log) return +v.toPrecision(opts.digits ?? 3);
    const st = opts.step ?? 1;
    return +(Math.round(v / st) * st).toFixed(6);
  };
  const show = () => { range.value = toPos(value); if (document.activeElement !== num) num.value = +value.toPrecision(opts.digits ?? 4); };
  range.addEventListener("input", () => { value = snap(fromPos(Number(range.value))); show(); opts.onInput?.(value); });
  num.addEventListener("input", () => {
    const v = parseFloat(num.value);
    if (!Number.isFinite(v)) return;
    value = Math.min(opts.max, Math.max(opts.min, v));
    range.value = toPos(value);
    opts.onInput?.(value);
  });
  num.addEventListener("change", () => show());
  show();
  return {
    el: row,
    get value() { return value; },
    set(v, fire = false) { value = snap(v); show(); if (fire) opts.onInput?.(value); },
    setDisabled(d) { range.disabled = d; num.disabled = d; row.classList.toggle("is-disabled", d); },
  };
}

/** ปุ่มเลือกแบบแบ่งส่วน (segmented control) */
export function segmented({ label, options, value, onChange }) {
  const el = document.createElement("div");
  el.className = "seg";
  el.setAttribute("role", "radiogroup");
  if (label) el.setAttribute("aria-label", label);
  el.innerHTML = options.map((o) =>
    `<button type="button" role="radio" data-v="${o.value}" aria-checked="${o.value === value}">${o.label}</button>`).join("");
  let current = value;
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-v]");
    if (!b) return;
    const opt = options.find((o) => String(o.value) === b.dataset.v);
    api.set(opt.value, true);
  });
  const api = {
    el,
    get value() { return current; },
    set(v, fire = false) {
      current = v;
      el.querySelectorAll("button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.v === String(v))));
      if (fire) onChange?.(v);
    },
  };
  return api;
}

/** สร้าง element จาก HTML string */
export function h(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

/** ข้อความแจ้งเตือนในเครื่องมือ */
export function note(variant, html) {
  const icon = { warn: "⚠️", danger: "⛔", tip: "💡", ok: "✅" }[variant] ?? "ℹ️";
  return `<div class="callout callout-${variant} tl-note"><span class="callout-icon">${icon}</span><div><p>${html}</p></div></div>`;
}
