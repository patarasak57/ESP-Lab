// =============================================================
// หน้าอาจารย์: teacher.html — รวมไฟล์ผลการเรียนหลายไฟล์เป็นตารางทั้งห้อง แล้วส่งออก Excel
// ไฟล์ทั้งหมดอ่านในหน่วยความจำของหน้านี้เท่านั้น (ไม่บันทึก ไม่อัปโหลด) ปิดหน้าแล้วข้อมูลหายไป
// =============================================================
import { initChrome, toast, escapeHtml } from "../ui.js";
import { loadAllLessons } from "../engine/lessons.js";
import { readStudentFile, buildClass, lessonStats, buildClassWorkbook } from "../engine/class-report.js";

initChrome();

const $ = (id) => document.getElementById(id);
const input = $("file-input"), drop = $("dropzone");
let lessons = [];
let records = [];       // ไฟล์ที่อ่านสำเร็จ
let errors = [];        // { file, message }
let current = null;     // ผลของ buildClass

const fmtDate = (d) => (d ? d.toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" }) : "—");

async function addFiles(fileList) {
  const files = [...fileList];
  if (!files.length) return;
  $("class-status").textContent = `กำลังอ่าน ${files.length} ไฟล์…`;
  $("teacher-bar").hidden = false;
  for (const f of files) {
    try {
      const rec = await readStudentFile(f);
      records = records.filter((r) => r.file !== f.name);   // เลือกไฟล์ชื่อเดิมซ้ำ = แทนที่
      records.push(rec);
    } catch (err) {
      console.warn(f.name, err);
      errors = errors.filter((e) => e.file !== f.name);
      errors.push({ file: f.name, message: err.message });
    }
  }
  render();
}

function render() {
  current = buildClass(records, lessons);
  const { students, replaced } = current;
  const flagged = students.filter((s) => s.notes.length).length;
  $("teacher-bar").hidden = !records.length && !errors.length;
  $("download-btn").disabled = !students.length;
  $("class-status").textContent = students.length
    ? `อ่าน ${records.length} ไฟล์ · นักศึกษา ${students.length} คน${flagged ? ` · มีข้อสังเกต ${flagged} คน` : ""}${replaced.length ? ` · ไฟล์ซ้ำ ${replaced.length} ไฟล์ (ใช้ไฟล์ล่าสุด)` : ""}`
    : "ยังไม่มีไฟล์ที่อ่านได้";

  $("file-errors").innerHTML = errors.length ? `<div class="callout callout-danger"><span class="callout-icon" aria-hidden="true">⛔</span><div>
    <span class="callout-title">อ่านไม่ได้ ${errors.length} ไฟล์</span>
    <ul>${errors.map((e) => `<li><code>${escapeHtml(e.file)}</code> — ${escapeHtml(e.message)}</li>`).join("")}</ul></div></div>` : "";

  $("students-sec").hidden = !students.length;
  $("lessons-sec").hidden = !students.length;
  if (!students.length) return;

  $("students-table").innerHTML = `<thead><tr><th>#</th><th>รหัส</th><th>ชื่อ–นามสกุล</th><th>ผ่าน</th><th>ความก้าวหน้า</th><th>เฉลี่ย</th><th>ส่งออกเมื่อ</th><th>ข้อสังเกต</th></tr></thead>
    <tbody>${students.map((s, i) => `<tr>
      <td>${i + 1}</td>
      <td class="pin">${escapeHtml(s.studentId || "—")}</td>
      <td>${escapeHtml(s.name || "—")}<div class="small muted">${escapeHtml(s.file)}</div></td>
      <td>${s.passed}/${lessons.length}</td>
      <td><div class="mini-bar" role="img" aria-label="${s.percent}%"><span style="width:${s.percent}%"></span></div><span class="small">${s.percent}%</span></td>
      <td>${s.avg ?? "—"}${s.avg !== null ? "%" : ""}</td>
      <td class="small">${escapeHtml(fmtDate(s.exportedAt))}</td>
      <td>${s.notes.length ? `<details class="notes"><summary><span class="chip chip-progress">⚠ ${s.notes.length}</span></summary>
        <ul>${s.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}</ul></details>` : `<span class="chip chip-ok">✓</span>`}</td>
    </tr>`).join("")}</tbody>`;

  const stats = lessonStats(students, lessons);
  $("lessons-table").innerHTML = `<thead><tr><th>บท</th><th>ชื่อบท</th><th>ผ่าน</th><th>ทำแบบทดสอบแล้ว</th><th>ยังไม่เริ่ม</th><th>คะแนนเฉลี่ย</th></tr></thead>
    <tbody>${stats.map((x) => `<tr>
      <td>${Number(x.id)}</td><td>${escapeHtml(x.title)}</td>
      <td><div class="mini-bar" role="img" aria-label="${x.passed} จาก ${students.length} คน"><span style="width:${students.length ? (x.passed / students.length) * 100 : 0}%"></span></div>
        <span class="small">${x.passed}/${students.length}</span></td>
      <td>${x.tried}</td><td>${x.notStarted}</td><td>${x.avg ?? "—"}${x.avg !== null ? "%" : ""}</td>
    </tr>`).join("")}</tbody>`;
}

function download() {
  if (!current?.students.length) return;
  const bytes = buildClassWorkbook(current, lessons);
  const blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `makerlab-class-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  toast("ดาวน์โหลดไฟล์สรุปทั้งห้องแล้ว");
}

input.addEventListener("change", () => { addFiles(input.files); input.value = ""; });
["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add("is-over"); }));
["dragleave", "drop"].forEach((t) => drop.addEventListener(t, () => drop.classList.remove("is-over")));
drop.addEventListener("drop", (e) => { e.preventDefault(); addFiles(e.dataTransfer.files); });
$("download-btn").addEventListener("click", download);
$("clear-btn").addEventListener("click", () => { records = []; errors = []; render(); toast("ล้างรายการแล้ว"); });

loadAllLessons().then((l) => { lessons = l; }).catch((err) => {
  console.error(err);
  $("class-status").textContent = "โหลดรายการบทเรียนไม่สำเร็จ";
});
