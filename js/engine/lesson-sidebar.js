// =============================================================
// lesson-sidebar.js — แถบรายการบทเรียนในหน้าบทเรียน
// จอกว้าง (≥ 1280 px): แสดงค้างด้านซ้าย • จอแคบ: แผงเลื่อนออกจากซ้าย เปิดด้วยปุ่ม "☰ รายการบท"
// แสดงบทของบอร์ดที่เลือกแยกตามหมวด พร้อมสถานะ (ผ่าน / กำลังเรียน / ล็อก) และไฮไลต์บทที่เปิดอยู่
// =============================================================
import { escapeHtml } from "../ui.js";
import { getCategories } from "./lessons.js";
import * as progress from "./progress.js";
import { blockerOf } from "./access.js";
import { isUno } from "../board.js";

const WIDE = "(min-width: 1280px)";

export function mountLessonSidebar({ aside, backdrop, lessons, currentId }) {
  if (!aside) return null;
  const boardName = isUno ? "Arduino UNO R3" : "ESP32";

  function render() {
    const sum = progress.summary(lessons);
    const groups = getCategories().map((cat) => ({ cat, items: lessons.filter((l) => l.category === cat.id) })).filter((g) => g.items.length);
    aside.innerHTML = `
      <div class="sb-head">
        <div class="sb-title"><b>บทเรียน ${escapeHtml(boardName)}</b>
          <button class="btn btn-ghost btn-icon sb-close" type="button" aria-label="ปิดรายการบท">✕</button></div>
        <div class="sb-progress"><span>ผ่าน ${sum.passed} จาก ${sum.total} บท</span><span>${sum.percent}%</span></div>
        <div class="progress-track" aria-hidden="true"><div class="progress-fill" style="width:${sum.percent}%"></div></div>
        <a class="sb-all" href="lessons.html">ภาพรวมบทเรียนทั้งหมด →</a>
      </div>
      <nav class="sb-list" aria-label="บทเรียน ${escapeHtml(boardName)}">
        ${groups.map(({ cat, items }) => `
          <div class="sb-cat" style="--cat:${cat.color}">${escapeHtml(cat.title)}</div>
          <ol>${items.map((l) => {
            const st = progress.lessonStatus(l.id);
            const locked = !!blockerOf(l.id, lessons);
            const icon = locked ? "🔒" : st === "passed" ? "✓" : st === "started" ? "◐" : "";
            const label = locked ? "ล็อก" : st === "passed" ? "ผ่านแล้ว" : st === "started" ? "กำลังเรียน" : "ยังไม่เริ่ม";
            const cur = l.id === currentId;
            return `<li><a class="sb-item ${st}${locked ? " locked" : ""}" href="lesson.html?id=${encodeURIComponent(l.id)}" ${cur ? 'aria-current="page"' : ""}>
              <span class="sb-num">${Number(l.id)}</span>
              <span class="sb-name">${escapeHtml(l.title)}</span>
              <span class="sb-st" title="${label}" aria-label="${label}">${icon}</span>
            </a></li>`;
          }).join("")}</ol>`).join("")}
      </nav>`;
    aside.querySelector(".sb-close").addEventListener("click", () => setOpen(false));
  }

  // ---------- แผงเลื่อนบนจอแคบ ----------
  let lastFocus = null;
  function setOpen(open) {
    if (matchMedia(WIDE).matches) open = false;
    aside.classList.toggle("is-open", open);
    if (backdrop) backdrop.hidden = !open;
    document.querySelectorAll("[data-sidebar-toggle]").forEach((b) => b.setAttribute("aria-expanded", String(open)));
    if (open) {
      lastFocus = document.activeElement;
      aside.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "center" });
      aside.querySelector(".sb-close")?.focus();
    } else if (lastFocus) { lastFocus.focus?.(); lastFocus = null; }
  }
  backdrop?.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && aside.classList.contains("is-open")) setOpen(false); });
  matchMedia(WIDE).addEventListener("change", () => setOpen(false));
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-sidebar-toggle]");
    if (t) setOpen(!aside.classList.contains("is-open"));
  });

  render();
  // จอกว้าง: เลื่อนให้บทปัจจุบันอยู่ในสายตา
  const cur = aside.querySelector('[aria-current="page"]');
  if (cur) aside.querySelector(".sb-list").scrollTop = cur.offsetTop - aside.querySelector(".sb-list").clientHeight / 2;
  progress.subscribe(() => { const top = aside.querySelector(".sb-list")?.scrollTop; render(); if (top) aside.querySelector(".sb-list").scrollTop = top; });
  return { setOpen };
}
