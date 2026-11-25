// หน้าแรก: เครื่องมือ + การ์ดบทเรียนแยกหมวด + แถบความก้าวหน้า
import { initChrome, toast, confirmDialog, escapeHtml } from "../ui.js";
import { loadAllLessons, getCategories } from "../engine/lessons.js";
import * as progress from "../engine/progress.js";
import { TOOLS } from "../tools.js";
import { blockerOf, pendingRecommended } from "../engine/access.js";
import { downloadExcel } from "../engine/report.js";

initChrome();

let lessons = [];

// ---------- เครื่องมือ ----------
function renderTools() {
  document.getElementById("tool-grid").innerHTML = TOOLS.map((t) => {
    const tag = t.ready ? "a" : "div";
    const attrs = t.ready ? `href="${t.href}"` : `aria-disabled="true"`;
    return `<${tag} class="card tool-card" ${attrs}>
      <span class="tool-icon">${t.icon}</span>
      <h3>${escapeHtml(t.title)}</h3>
      <p>${escapeHtml(t.desc)}</p>
      ${t.ready ? "" : `<span class="chip chip-soon">เร็ว ๆ นี้</span>`}
    </${tag}>`;
  }).join("");
}

// ---------- บทเรียน ----------
function statusChip(id) {
  const st = progress.lessonStatus(id);
  if (st === "passed") {
    const best = progress.getLesson(id)?.quiz?.best ?? 0;
    return `<span class="chip chip-ok">✓ ผ่านแล้ว · ${best}%</span>`;
  }
  if (st === "started") return `<span class="chip chip-progress">กำลังเรียน</span>`;
  return "";
}

// คำแนะนำลำดับบนการ์ด: แสดงเฉพาะบทที่ยังไม่เริ่ม เพื่อไม่รกการ์ดที่เรียนอยู่แล้ว
function recommendHint(l) {
  if (progress.lessonStatus(l.id) !== "new") return "";
  const pending = pendingRecommended(l.id, lessons);
  if (!pending.length) return "";
  return `<span class="l-hint">แนะนำให้เรียนบทที่ ${pending.map((p) => Number(p.id)).join(", ")} ก่อน</span>`;
}

function renderLessons() {
  const host = document.getElementById("lesson-list");
  const cats = getCategories();
  host.innerHTML = cats.map((cat, ci) => {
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
              ${blocker ? `<span class="chip chip-lock">🔒 ผ่านบทที่ ${Number(blocker.id)} ก่อน</span>` : statusChip(l.id)}
            </span>
            ${blocker ? "" : recommendHint(l)}
          </${tag}>`; }).join("")}
      </div>
    </div>`;
  }).join("");
}

function renderProgress() {
  const sum = progress.summary(lessons);
  document.getElementById("progress-percent").textContent = `${sum.percent}%`;
  document.getElementById("progress-text").textContent =
    `ผ่าน ${sum.passed} จาก ${sum.total} บท` + (sum.started ? ` · กำลังเรียน ${sum.started}` : "");
  document.getElementById("progress-fill").style.width = `${sum.percent}%`;
  document.getElementById("progress-bar").setAttribute("aria-valuenow", sum.percent);

  // ปุ่ม "เรียนต่อ": บทที่เปิดล่าสุดแต่ยังไม่ผ่าน ถ้าไม่มี ใช้บทแรกที่ยังไม่ผ่านตามลำดับ
  const open = lessons.filter((l) => progress.lessonStatus(l.id) !== "passed" && !blockerOf(l.id, lessons));
  const lastOpened = (l) => progress.getLesson(l.id)?.lastOpenedAt ?? "";
  const next = open.filter((l) => progress.lessonStatus(l.id) === "started")
      .sort((a, b) => lastOpened(b).localeCompare(lastOpened(a)))[0]
    ?? open.find((l) => l.quiz?.questions?.length || l.status !== "draft")
    ?? open[0];
  const btn = document.getElementById("continue-btn");
  if (next) {
    btn.href = `lesson.html?id=${encodeURIComponent(next.id)}`;
    btn.textContent = sum.passed || sum.started ? `เรียนต่อ: บทที่ ${Number(next.id)} →` : "เริ่มเรียน →";
  } else {
    btn.textContent = "ทบทวนบทเรียน →";
  }
}

function renderStudent() {
  const { student } = progress.getState();
  const n = document.getElementById("student-name");
  const i = document.getElementById("student-id");
  if (document.activeElement !== n) n.value = student.name;
  if (document.activeElement !== i) i.value = student.studentId;
}

function renderAll() {
  renderLessons();
  renderProgress();
  renderStudent();
}

// ---------- events ----------
function bindEvents() {
  let t;
  const save = () => {
    clearTimeout(t);
    t = setTimeout(() => progress.setStudent({
      name: document.getElementById("student-name").value.trim(),
      studentId: document.getElementById("student-id").value.trim(),
    }), 300);
  };
  document.getElementById("student-name").addEventListener("input", save);
  document.getElementById("student-id").addEventListener("input", save);

  // ส่งออก: Excel เป็นหลัก (อ่านง่าย), JSON สำหรับนำเข้าระบบอื่น — ทั้งคู่ต้องกรอกชื่อและรหัสก่อน
  const exportWith = (fn, label) => () => {
    const { student } = progress.getState();
    if (!student.name || !student.studentId) {
      toast("กรุณากรอกชื่อและรหัสนักศึกษาก่อนส่งออก");
      document.getElementById(student.name ? "student-id" : "student-name").focus();
      return;
    }
    try {
      fn(lessons);
      toast(`ดาวน์โหลดไฟล์ผลการเรียน (${label}) แล้ว`);
    } catch (err) {
      console.error(err);
      toast("สร้างไฟล์ไม่สำเร็จ ลองใหม่อีกครั้ง");
    }
  };
  document.getElementById("export-btn").addEventListener("click", exportWith(downloadExcel, "Excel"));
  document.getElementById("export-json-btn").addEventListener("click", exportWith(progress.downloadExport, "JSON"));

  document.getElementById("reset-btn").addEventListener("click", async () => {
    const ok = await confirmDialog({
      title: "รีเซ็ตความก้าวหน้า?",
      message: "คะแนนและสถานะทุกบท รวมถึงชื่อและรหัสนักศึกษาจะถูกลบจากเบราว์เซอร์นี้ และกู้คืนไม่ได้ แนะนำให้ส่งออกไฟล์ Excel เก็บไว้ก่อน",
      okText: "รีเซ็ต",
      danger: true,
    });
    if (ok) {
      progress.reset();
      toast("รีเซ็ตความก้าวหน้าแล้ว");
    }
  });

  progress.subscribe(renderAll);
}

async function main() {
  renderTools();
  bindEvents();
  try {
    lessons = await loadAllLessons();
    document.getElementById("stat-lessons").textContent = lessons.length;
    document.getElementById("stat-cats").textContent = new Set(lessons.map((l) => l.category)).size;
    renderAll();
    // เนื้อหาเพิ่งแสดงครบ ตำแหน่งเปลี่ยนไปแล้ว: เลื่อนไปหัวข้อตาม #hash อีกครั้ง
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  } catch (err) {
    console.error(err);
    document.getElementById("lesson-list").innerHTML =
      `<div class="callout callout-danger"><span class="callout-icon">⚠️</span><div>
        <span class="callout-title">โหลดบทเรียนไม่สำเร็จ</span>
        <p>ต้องเปิดเว็บผ่านเว็บเซิร์ฟเวอร์ (เช่น <code>python -m http.server</code>) ไม่ใช่ดับเบิลคลิกไฟล์โดยตรง</p>
      </div></div>`;
  }
}

main();
