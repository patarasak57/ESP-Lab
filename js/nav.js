// =============================================================
// nav.js — แถบนำทางหลักของทุกหน้า
//   หน้าแรก · บทเรียน ▾ (ESP32 ▸ รายชื่อบท / UNO R3 ▸ รายชื่อบท) · ความก้าวหน้า
// จอกว้าง: เรียงในแถวเดียว เมนูบทเรียนเป็นกล่องลอย • มือถือ: ปุ่ม ☰ เปิดแผงใต้ header
// ลิงก์คำนวณจากตำแหน่งไฟล์นี้ จึงใช้ได้ทั้งหน้าราก, /tools/ และ GitHub Pages ใต้ /ชื่อ-repo/
// =============================================================
import { LESSONS, LESSONS_UNO } from "./lessons/index.js";
import { BOARD } from "./board.js";

const ROOT = new URL("../", import.meta.url);
const href = (path) => new URL(path, ROOT).href;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const GROUPS = [
  { board: "esp32", label: "ESP32", lessons: LESSONS },
  { board: "uno", label: "Arduino UNO R3", lessons: LESSONS_UNO },
];

const ICON_MENU = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`;
const ICON_CLOSE = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>`;
const ICON_CARET = `<svg class="nav-caret" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;

/** หน้าปัจจุบัน: home | lessons | progress | null และบทที่เปิดอยู่ (ถ้ามี) */
function currentLocation() {
  const path = decodeURI(location.pathname).slice(decodeURI(ROOT.pathname).length);
  if (path === "" || path === "index.html") return { section: "home" };
  if (["lessons.html", "lesson.html", "print.html", "handbook.html"].includes(path)) {
    return { section: "lessons", lessonId: path === "lesson.html" ? new URLSearchParams(location.search).get("id") : null };
  }
  if (path === "progress.html" || path === "teacher.html") return { section: "progress" };
  if (path === "wokwi.html") return { section: "wokwi" };
  return { section: null };
}

function buildNav() {
  const nav = document.createElement("nav");
  nav.className = "site-nav";
  nav.id = "site-nav";
  nav.setAttribute("aria-label", "เมนูหลัก");
  const groups = GROUPS.map((g) => `
    <div class="nav-sub" data-board="${g.board}">
      <button class="nav-sub-trigger" type="button" aria-expanded="false" aria-controls="nav-sub-${g.board}">
        <span>${esc(g.label)} <span class="nav-count">${g.lessons.length} บท</span></span>${ICON_CARET}
      </button>
      <div class="nav-sub-list" id="nav-sub-${g.board}" hidden>
        <a class="nav-menu-item nav-menu-all" href="${href(`lessons.html?board=${g.board}`)}">ภาพรวมบทเรียน ${esc(g.label)} →</a>
        <ol>${g.lessons.map((l) => `<li><a class="nav-menu-item" href="${href(`lesson.html?id=${l.id}&board=${g.board}`)}" data-lesson="${g.board}:${l.id}">
          <span class="nav-num">${Number(l.id)}</span><span>${esc(l.title ?? `บทที่ ${Number(l.id)}`)}</span></a></li>`).join("")}</ol>
      </div>
    </div>`).join("");
  nav.innerHTML = `
    <a class="nav-link" href="${href("./")}" data-section="home">หน้าแรก</a>
    <div class="nav-group">
      <button class="nav-link nav-trigger" type="button" data-section="lessons" aria-expanded="false" aria-controls="nav-lessons-menu">
        บทเรียน ${ICON_CARET}
      </button>
      <div class="nav-menu nav-lessons" id="nav-lessons-menu" hidden>${groups}</div>
    </div>
    <a class="nav-link" href="${href("wokwi.html")}" data-section="wokwi">Wokwi</a>
    <a class="nav-link" href="${href("progress.html")}" data-section="progress">ความก้าวหน้า</a>`;
  return nav;
}

function markCurrent(nav) {
  const { section, lessonId } = currentLocation();
  nav.querySelectorAll("[data-section]").forEach((el) => {
    if (el.dataset.section === section) el.setAttribute("aria-current", "true");
    else el.removeAttribute("aria-current");
  });
  if (lessonId) nav.querySelector(`[data-lesson="${BOARD}:${lessonId}"]`)?.setAttribute("aria-current", "page");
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
  const subs = [...nav.querySelectorAll(".nav-sub")];

  const setSub = (sub, open) => {
    sub.querySelector(".nav-sub-list").hidden = !open;
    sub.querySelector(".nav-sub-trigger").setAttribute("aria-expanded", String(open));
  };
  const setMenuOpen = (open) => {
    menu.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
    // เปิดเมนูครั้งแรกให้กางรายชื่อบทของบอร์ดที่กำลังเรียนไว้
    if (open && subs.every((s) => s.querySelector(".nav-sub-list").hidden)) {
      const mine = subs.find((s) => s.dataset.board === BOARD) ?? subs[0];
      setSub(mine, true);
      mine.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
    }
  };
  const setNavOpen = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "ปิดเมนู" : "เปิดเมนู");
    toggle.innerHTML = open ? ICON_CLOSE : ICON_MENU;
    if (!open) setMenuOpen(false);
  };
  setNavOpen(false);

  toggle.addEventListener("click", () => setNavOpen(!nav.classList.contains("is-open")));
  trigger.addEventListener("click", () => setMenuOpen(menu.hidden));
  for (const sub of subs) {
    sub.querySelector(".nav-sub-trigger").addEventListener("click", () => {
      const open = sub.querySelector(".nav-sub-list").hidden;
      subs.forEach((s) => setSub(s, s === sub && open));   // กางได้ทีละบอร์ด รายชื่อจะไม่ยาวเกินไป
    });
  }
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setNavOpen(false); });

  // capture: ตัวควบคุมกล้อง 3 มิติอาจหยุด event ไม่ให้ถึง document
  document.addEventListener("pointerdown", (e) => {
    if (!group.contains(e.target)) setMenuOpen(false);
    if (!bar.contains(e.target)) setNavOpen(false);
  }, true);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!menu.hidden) { setMenuOpen(false); trigger.focus(); }
    else if (nav.classList.contains("is-open")) { setNavOpen(false); toggle.focus(); }
  });
  group.addEventListener("focusout", (e) => {
    if (e.relatedTarget && !group.contains(e.relatedTarget)) setMenuOpen(false);
  });
  matchMedia("(min-width: 720px)").addEventListener("change", () => setNavOpen(false));

  markCurrent(nav);
}
