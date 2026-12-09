// หน้าความก้าวหน้า: progress.html?board=esp32|uno — ชื่อ/รหัส, สรุป, สถานะรายบท, ส่งออก Excel/JSON, รีเซ็ต
import { initChrome, toast, confirmDialog, escapeHtml } from "../ui.js";
import { loadAllLessons } from "../engine/lessons.js";
import * as progress from "../engine/progress.js";
import { isUno } from "../board.js";
import { renderBoardTabs } from "../board-tabs.js";
import { setContinueButton } from "../engine/lesson-list.js";
import { downloadExcel } from "../engine/report.js";

initChrome();
renderBoardTabs(document.getElementById("board-tabs"));
const name = isUno ? "Arduino UNO R3" : "ESP32";
document.getElementById("progress-title").textContent = `ความก้าวหน้าของฉัน · ${name}`;

let lessons = [];
const $ = (id) => document.getElementById(id);
const fmt = (iso) => (iso ? new Date(iso).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" }) : "—");

function renderSummary() {
  const sum = progress.summary(lessons);
  $("progress-percent").textContent = `${sum.percent}%`;
  $("progress-text").textContent = `ผ่าน ${sum.passed} จาก ${sum.total} บท` + (sum.started ? ` · กำลังเรียน ${sum.started}` : "");
  $("progress-fill").style.width = `${sum.percent}%`;
  $("progress-bar").setAttribute("aria-valuenow", sum.percent);
  setContinueButton($("continue-btn"), lessons);
}

function renderTable() {
  $("progress-table").innerHTML = `<thead><tr><th>บท</th><th>ชื่อบท</th><th>สถานะ</th><th>คะแนนสูงสุด</th><th>ทำแบบทดสอบ</th><th>เปิดล่าสุด</th></tr></thead>
    <tbody>${lessons.map((l) => {
      const st = progress.lessonStatus(l.id);
      const q = progress.getLesson(l.id)?.quiz;
      const chip = st === "passed" ? `<span class="chip chip-ok">ผ่านแล้ว</span>` : st === "started" ? `<span class="chip chip-progress">กำลังเรียน</span>` : `<span class="small muted">ยังไม่เริ่ม</span>`;
      return `<tr>
        <td>${Number(l.id)}</td>
        <td><a href="lesson.html?id=${encodeURIComponent(l.id)}">${escapeHtml(l.title)}</a></td>
        <td>${chip}</td>
        <td>${q?.attempts ? `${q.best}%` : "—"}</td>
        <td>${q?.attempts ? `${q.attempts} ครั้ง` : "—"}</td>
        <td class="small">${escapeHtml(fmt(progress.getLesson(l.id)?.lastOpenedAt))}</td>
      </tr>`;
    }).join("")}</tbody>`;
}

function renderStudent() {
  const { student } = progress.getState();
  if (document.activeElement !== $("student-name")) $("student-name").value = student.name;
  if (document.activeElement !== $("student-id")) $("student-id").value = student.studentId;
}

function renderAll() { renderSummary(); renderTable(); renderStudent(); }

function bindEvents() {
  let t;
  const save = () => {
    clearTimeout(t);
    t = setTimeout(() => progress.setStudent({ name: $("student-name").value.trim(), studentId: $("student-id").value.trim() }), 300);
  };
  $("student-name").addEventListener("input", save);
  $("student-id").addEventListener("input", save);

  // ส่งออก: Excel เป็นหลัก (อ่านง่าย), JSON สำหรับนำเข้าระบบอื่น — ทั้งคู่ต้องกรอกชื่อและรหัสก่อน
  const exportWith = (fn, label) => () => {
    const { student } = progress.getState();
    if (!student.name || !student.studentId) {
      toast("กรุณากรอกชื่อและรหัสนักศึกษาก่อนส่งออก");
      $(student.name ? "student-id" : "student-name").focus();
      return;
    }
    try { fn(lessons); toast(`ดาวน์โหลดไฟล์ผลการเรียน (${label}) แล้ว`); }
    catch (err) { console.error(err); toast("สร้างไฟล์ไม่สำเร็จ ลองใหม่อีกครั้ง"); }
  };
  $("export-btn").addEventListener("click", exportWith(downloadExcel, "Excel"));
  $("export-json-btn").addEventListener("click", exportWith(progress.downloadExport, "JSON"));

  $("reset-btn").addEventListener("click", async () => {
    const ok = await confirmDialog({
      title: `รีเซ็ตความก้าวหน้าฉบับ ${name}?`,
      message: `คะแนนและสถานะทุกบทของฉบับ ${name} จะถูกลบจากเบราว์เซอร์นี้ และกู้คืนไม่ได้ (ชื่อ รหัส และความก้าวหน้าของบอร์ดอื่นยังอยู่) แนะนำให้ส่งออกไฟล์ Excel เก็บไว้ก่อน`,
      okText: "รีเซ็ต",
      danger: true,
    });
    if (ok) { progress.reset(); toast("รีเซ็ตความก้าวหน้าแล้ว"); }
  });
}

try {
  lessons = await loadAllLessons();
  renderAll();
  bindEvents();
  progress.subscribe(renderAll);
} catch (err) {
  console.error(err);
  $("progress-table").innerHTML = `<tbody><tr><td>โหลดบทเรียนไม่สำเร็จ: ${escapeHtml(err.message)}</td></tr></tbody>`;
}
