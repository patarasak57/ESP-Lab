// =============================================================
// lesson-list.js — การ์ดบทเรียนแยกหมวด + ปุ่ม "เรียนต่อ" (ใช้ในหน้าบทเรียน)
// =============================================================
import { escapeHtml } from "../ui.js";
import { getCategories } from "./lessons.js";
import * as progress from "./progress.js";
import { blockerOf, pendingRecommended } from "./access.js";

function statusChip(id) {
  const st = progress.lessonStatus(id);
  if (st === "passed") return `<span class="chip chip-ok">✓ ผ่านแล้ว · ${progress.getLesson(id)?.quiz?.best ?? 0}%</span>`;
  if (st === "started") return `<span class="chip chip-progress">กำลังเรียน</span>`;
  return "";
}

// คำแนะนำลำดับบนการ์ด: แสดงเฉพาะบทที่ยังไม่เริ่ม เพื่อไม่รกการ์ดที่เรียนอยู่แล้ว
function recommendHint(l, lessons) {
  if (progress.lessonStatus(l.id) !== "new") return "";
  const pending = pendingRecommended(l.id, lessons);
  if (!pending.length) return "";
  return `<span class="l-hint">แนะนำให้เรียนบทที่ ${pending.map((p) => Number(p.id)).join(", ")} ก่อน</span>`;
}

export function renderLessonList(host, lessons) {
  host.innerHTML = getCategories().map((cat, ci) => {
    const items = lessons.filter((l) => l.category === cat.id);
    if (!items.length) return "";
    const passed = items.filter((l) => progress.lessonStatus(l.id) === "passed").length;
    return `<div class="category" style="--cat:${cat.color}">
      <div class="category-head">
        <span class="category-num">${ci + 1}</span>
        <h3>${escapeHtml(cat.title)}</h3>
        <span class="count">${passed}/${items.length}</span>
      </div>
      <div class="lesson-grid">
        ${items.map((l) => { const blocker = blockerOf(l.id, lessons); const tag = blocker ? "div" : "a"; return `
          <${tag} class="card lesson-card ${blocker ? "is-locked" : ""}" ${blocker
            ? `aria-disabled="true" title="ผ่านแบบทดสอบบทที่ ${Number(blocker.id)} ก่อนจึงจะเปิดได้"`
            : `href="lesson.html?id=${encodeURIComponent(l.id)}"`}>
            <span class="l-icon" aria-hidden="true">${l.icon}</span>
            <span class="l-num">บทที่ ${Number(l.id)}</span>
            <h4>${escapeHtml(l.title)}</h4>
            <span class="l-sub">${escapeHtml(l.subtitle)}</span>
            <span class="l-meta">
              ${l.duration ? `<span class="l-time">⏱ ${l.duration} นาที</span>` : ""}
              ${l.status === "draft" ? `<span class="chip chip-soon">กำลังจัดทำ</span>` : ""}
              ${l.outsideKit ? `<span class="chip chip-extra" title="ต้องหา ${escapeHtml(l.outsideKit)} เพิ่ม ไม่มีในชุดคิตของห้องแล็บ">🧰 นอกชุดคิต</span>` : ""}
              ${blocker ? `<span class="chip chip-lock">🔒 ผ่านบทที่ ${Number(blocker.id)} ก่อน</span>` : statusChip(l.id)}
            </span>
            ${blocker ? "" : recommendHint(l, lessons)}
          </${tag}>`; }).join("")}
      </div>
    </div>`;
  }).join("");
}

/** บทที่ควรเรียนต่อ: บทที่เปิดล่าสุดแต่ยังไม่ผ่าน ถ้าไม่มี ใช้บทแรกที่ยังไม่ผ่านตามลำดับ */
export function nextLesson(lessons) {
  const open = lessons.filter((l) => progress.lessonStatus(l.id) !== "passed" && !blockerOf(l.id, lessons));
  const lastOpened = (l) => progress.getLesson(l.id)?.lastOpenedAt ?? "";
  return open.filter((l) => progress.lessonStatus(l.id) === "started")
      .sort((a, b) => lastOpened(b).localeCompare(lastOpened(a)))[0]
    ?? open.find((l) => l.quiz?.questions?.length || l.status !== "draft")
    ?? open[0]
    ?? null;
}

/** ตั้งข้อความและลิงก์ของปุ่ม "เรียนต่อ" */
export function setContinueButton(btn, lessons) {
  const sum = progress.summary(lessons);
  const next = nextLesson(lessons);
  if (next) {
    btn.href = `lesson.html?id=${encodeURIComponent(next.id)}`;
    btn.textContent = sum.passed || sum.started ? `เรียนต่อ: บทที่ ${Number(next.id)} →` : "เริ่มบทที่ 1 →";
  } else {
    btn.href = lessons[0] ? `lesson.html?id=${lessons[0].id}` : "#";
    btn.textContent = "ทบทวนบทเรียน →";
  }
}
