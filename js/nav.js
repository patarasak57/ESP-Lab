// =============================================================
// nav.js — แถบนำทางหลักของทุกหน้า (เมนูเต็มบนจอกว้าง, ปุ่มเมนูบนมือถือ)
// ลิงก์คำนวณจากตำแหน่งไฟล์นี้ จึงใช้ได้ทั้งหน้าราก, /tools/ และ GitHub Pages ใต้ /ชื่อ-repo/
// =============================================================
import { TOOLS } from "./tools.js";

const ROOT = new URL("../", import.meta.url);
const href = (path) => new URL(path, ROOT).href;

const ICON_MENU = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`;
const ICON_CLOSE = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>`;
const ICON_CARET = `<svg class="nav-caret" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;

/** ตำแหน่งปัจจุบันของหน้า: home | lessons | tools | progress และไฟล์เครื่องมือ (ถ้ามี) */
function currentLocation() {
  const path = decodeURI(location.pathname).slice(decodeURI(ROOT.pathname).length);
  if (path.startsWith("tools/")) return { section: "tools", toolHref: path };
  if (path === "lesson.html") return { section: "lessons" };
  if (path !== "" && path !== "index.html") return { section: null }; // หน้าอื่น เช่น teacher.html ไม่ไฮไลต์เมนูใด
  const hash = location.hash.slice(1);
  return { section: ["lessons", "tools", "progress"].includes(hash) ? hash : "home" };
}

function buildNav() {
  const nav = document.createElement("nav");
  nav.className = "site-nav";
  nav.id = "site-nav";
  nav.setAttribute("aria-label", "เมนูหลัก");
  const tools = TOOLS.filter((t) => t.ready).map((t) =>
    `<a class="nav-menu-item" href="${href(t.href)}" data-tool="${t.href}">
      <span class="nav-menu-icon">${t.icon}</span><span>${t.title}</span>
    </a>`).join("");
  nav.innerHTML = `
    <a class="nav-link" href="${href("./")}" data-section="home">หน้าแรก</a>
    <a class="nav-link" href="${href("./#lessons")}" data-section="lessons">บทเรียน</a>
    <div class="nav-group">
      <button class="nav-link nav-trigger" type="button" data-section="tools" aria-expanded="false" aria-controls="nav-tools-menu">
        เครื่องมือ ${ICON_CARET}
      </button>
      <div class="nav-menu" id="nav-tools-menu" hidden>
        ${tools}
        <a class="nav-menu-item nav-menu-all" href="${href("./#tools")}">ดูเครื่องมือทั้งหมด</a>
      </div>
    </div>
    <a class="nav-link" href="${href("./#progress")}" data-section="progress">ความก้าวหน้า</a>`;
  return nav;
}

function markCurrent(nav) {
  const { section, toolHref } = currentLocation();
  nav.querySelectorAll("[data-section]").forEach((el) => {
    if (el.dataset.section === section) el.setAttribute("aria-current", "true");
    else el.removeAttribute("aria-current");
  });
  nav.querySelectorAll("[data-tool]").forEach((el) => {
    if (el.dataset.tool === toolHref) el.setAttribute("aria-current", "page");
  });
}

/** เพิ่มแถบนำทางลงใน header ของหน้า */
export function initNav() {
  const bar = document.querySelector(".site-header .container");
  const brand = bar?.querySelector(".brand");
  if (!brand || bar.querySelector(".site-nav")) return;

  const nav = buildNav();
  brand.after(nav);

  const toggle = document.createElement("button");
  toggle.className = "btn btn-ghost btn-icon nav-toggle";
  toggle.type = "button";
  toggle.setAttribute("aria-controls", "site-nav");
  bar.append(toggle);

  const trigger = nav.querySelector(".nav-trigger");
  const menu = nav.querySelector(".nav-menu");
  const group = nav.querySelector(".nav-group");

  const setToolsOpen = (open) => {
    menu.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
  };
  const setNavOpen = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "ปิดเมนู" : "เปิดเมนู");
    toggle.innerHTML = open ? ICON_CLOSE : ICON_MENU;
    if (!open) setToolsOpen(false);
  };
  setNavOpen(false);

  toggle.addEventListener("click", () => setNavOpen(!nav.classList.contains("is-open")));
  trigger.addEventListener("click", () => setToolsOpen(menu.hidden));
  // ลิงก์ในหน้าเดียวกัน (#lessons ฯลฯ) ไม่โหลดหน้าใหม่ จึงต้องปิดเมนูเอง
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setNavOpen(false); });

  // capture: ตัวควบคุมกล้อง 3 มิติอาจหยุด event ไม่ให้ถึง document
  document.addEventListener("pointerdown", (e) => {
    if (!group.contains(e.target)) setToolsOpen(false);
    if (!bar.contains(e.target)) setNavOpen(false);
  }, true);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!menu.hidden) { setToolsOpen(false); trigger.focus(); }
    else if (nav.classList.contains("is-open")) { setNavOpen(false); toggle.focus(); }
  });
  group.addEventListener("focusout", (e) => {
    if (e.relatedTarget && !group.contains(e.relatedTarget)) setToolsOpen(false);
  });
  matchMedia("(min-width: 720px)").addEventListener("change", () => setNavOpen(false));

  markCurrent(nav);
  addEventListener("hashchange", () => markCurrent(nav));
}
