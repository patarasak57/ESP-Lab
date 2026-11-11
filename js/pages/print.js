// =============================================================
// หน้าเอกสาร: print.html?id=xx — จัดบทเรียนเป็นเอกสาร A4 แล้วให้เบราว์เซอร์ "บันทึกเป็น PDF"
// ใช้การพิมพ์ของเบราว์เซอร์ เพราะวางสระและวรรณยุกต์ไทยถูกต้อง และข้อความใน PDF ค้นหา/คัดลอกได้
// =============================================================
import { escapeHtml } from "../ui.js";
import { SITE } from "../config.js";
import { loadLesson, loadAllLessons } from "../engine/lessons.js";
import { blockerOf } from "../engine/access.js";
import { renderLessonDoc, fillShots, answerKey, lessonUrl, cssString } from "../engine/lesson-doc.js";

const doc = document.getElementById("doc");
const statusEl = document.getElementById("print-status");
const printBtn = document.getElementById("print-btn");
const backLink = document.getElementById("back-link");
const answerToggle = document.getElementById("answer-toggle");

// ---------------- หน้า ----------------
function setPageFooter(lesson) {
  const style = document.createElement("style");
  style.textContent = `@page { @bottom-left { content: ${cssString(`${SITE.name} · บทที่ ${Number(lesson.id)} ${lesson.title}`)}; } }`;
  document.head.appendChild(style);
}

function showError(msg) {
  doc.innerHTML = `<div class="doc-error"><h1>สร้างเอกสารไม่ได้</h1><p>${escapeHtml(msg)}</p>
    <p><a class="btn btn-primary" href="./">กลับหน้าแรก</a></p></div>`;
  statusEl.textContent = "";
}

async function main() {
  const id = new URLSearchParams(location.search).get("id");
  if (!id) return showError("ลิงก์ไม่มีรหัสบทเรียน (ต้องเป็นรูปแบบ print.html?id=05)");
  let lesson, all;
  try {
    lesson = await loadLesson(id);
    all = await loadAllLessons();
  } catch (err) {
    console.error(err);
    return showError(err.message);
  }
  backLink.href = lessonUrl(lesson.id);
  const blocker = blockerOf(lesson.id, all);
  if (blocker) return showError(`บทนี้ยังล็อกอยู่ ต้องผ่านแบบทดสอบบทที่ ${Number(blocker.id)} ${blocker.title} ก่อน`);

  document.title = `บทที่ ${lesson.id} ${lesson.title} - ${SITE.name}`;
  setPageFooter(lesson);

  const hasSim = !!lesson.sim?.circuit;
  doc.innerHTML = renderLessonDoc(lesson, all) + `<div id="answer-slot"></div>`;

  // เฉลย: แสดงตัวเลือกเฉพาะเมื่ออาจารย์เปิดไว้ใน config (เอกสารสำหรับงานอบรม)
  const slot = document.getElementById("answer-slot");
  if (SITE.printAnswerKey && lesson.quiz?.questions?.length) {
    answerToggle.hidden = false;
    const cb = answerToggle.querySelector("input");
    const apply = () => { slot.innerHTML = cb.checked ? answerKey(lesson) : ""; };
    cb.addEventListener("change", apply);
    apply();
  }

  if (hasSim) {
    statusEl.textContent = "กำลังสร้างภาพวงจร 3 มิติ…";
    await fillShots(lesson);
  }
  await document.fonts.ready;
  statusEl.textContent = "พร้อมแล้ว";
  printBtn.disabled = false;
  document.body.dataset.ready = "1";
}

printBtn.addEventListener("click", () => window.print());
main();
