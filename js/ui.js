// =============================================================
// ui.js — ส่วนประกอบที่ทุกหน้าใช้ร่วมกัน: ชื่อเว็บ, ปุ่มธีม, toast, dialog ยืนยัน
// =============================================================
import { SITE } from "./config.js";
import { initNav } from "./nav.js";

const THEME_KEY = `${SITE.storagePrefix}.theme`;
const THEME_ORDER = ["auto", "light", "dark"];
const THEME_LABEL = { auto: "ธีม: ตามระบบ", light: "ธีม: สว่าง", dark: "ธีม: มืด" };
const THEME_ICON = {
  auto: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>`,
  light: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`,
  dark: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>`,
};

export const escapeHtml = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function getTheme() {
  try { return localStorage.getItem(THEME_KEY) || "auto"; } catch { return "auto"; }
}
function applyTheme(t) {
  if (t === "auto") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", t);
  try { t === "auto" ? localStorage.removeItem(THEME_KEY) : localStorage.setItem(THEME_KEY, t); } catch { /* ignore */ }
  document.dispatchEvent(new CustomEvent("themechange", { detail: { theme: t } }));
}

/** ตั้งค่าส่วนหัวของหน้า: ชื่อเว็บ + แถบนำทาง + ปุ่มสลับธีม */
export function initChrome() {
  document.querySelectorAll("[data-site-name]").forEach((el) => (el.textContent = SITE.name));
  document.querySelectorAll("[data-site-tagline]").forEach((el) => (el.textContent = SITE.tagline));
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  initNav();

  const btn = document.querySelector("[data-theme-toggle]");
  if (btn) {
    const render = () => {
      const t = getTheme();
      btn.innerHTML = THEME_ICON[t];
      btn.setAttribute("aria-label", THEME_LABEL[t]);
      btn.title = THEME_LABEL[t];
    };
    btn.addEventListener("click", () => {
      const next = THEME_ORDER[(THEME_ORDER.indexOf(getTheme()) + 1) % THEME_ORDER.length];
      applyTheme(next);
      render();
      toast(THEME_LABEL[next]);
    });
    render();
  }
}

/** ข้อความแจ้งเตือนสั้น ๆ ด้านล่างจอ */
export function toast(message, ms = 2200) {
  let host = document.querySelector(".toast-host");
  if (!host) {
    host = document.createElement("div");
    host.className = "toast-host";
    host.setAttribute("role", "status");
    host.setAttribute("aria-live", "polite");
    document.body.appendChild(host);
  }
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  host.appendChild(el);
  setTimeout(() => el.remove(), ms);
}

/** กล่องยืนยัน คืน Promise<boolean> */
export function confirmDialog({ title, message, okText = "ตกลง", cancelText = "ยกเลิก", danger = false }) {
  return new Promise((resolve) => {
    const dlg = document.createElement("dialog");
    dlg.className = "modal";
    dlg.innerHTML = `
      <h2 style="font-size:1.15rem">${escapeHtml(title)}</h2>
      <p class="muted" style="margin:0">${escapeHtml(message)}</p>
      <div class="modal-actions">
        <button class="btn" value="cancel">${escapeHtml(cancelText)}</button>
        <button class="btn ${danger ? "btn-danger" : "btn-primary"}" value="ok">${escapeHtml(okText)}</button>
      </div>`;
    document.body.appendChild(dlg);
    const done = (v) => { dlg.close(); dlg.remove(); resolve(v); };
    dlg.querySelector('[value="ok"]').addEventListener("click", () => done(true));
    dlg.querySelector('[value="cancel"]').addEventListener("click", () => done(false));
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); done(false); });
    dlg.showModal();
    dlg.querySelector('[value="cancel"]').focus();
  });
}
