// =============================================================
// report.js — ส่งออกความก้าวหน้าของผู้เรียนเป็นไฟล์ Excel (3 ชีต: สรุป, รายบท, ประวัติสอบ)
// =============================================================
import { SITE } from "../config.js";
import * as progress from "./progress.js";
import { getCategory } from "./lessons.js";
import { buildXlsx, STYLE } from "./xlsx.js";
import { board } from "../board.js";

const STATUS = {
  passed: { text: "ผ่านแล้ว", s: STYLE.ok },
  started: { text: "กำลังเรียน", s: STYLE.warn },
  "not-started": { text: "ยังไม่เริ่ม", s: STYLE.normal },
};
const toDate = (iso) => (iso ? new Date(iso) : null);
const lessonNo = (id) => Number(id);

/** สร้างชีตทั้งหมดจากสถานะปัจจุบัน (แยกไว้เพื่อทดสอบได้) */
export function buildReportSheets(lessonList) {
  const data = progress.buildExport(lessonList);
  const exportedAt = new Date(data.exportedAt);
  const attempted = data.lessons.filter((l) => l.quizAttempts > 0);
  const avg = attempted.length ? Math.round(attempted.reduce((n, l) => n + (l.quizBest ?? 0), 0) / attempted.length) : null;
  const passPercentOf = (id) => lessonList.find((l) => l.id === id)?.quiz?.passPercent ?? SITE.passPercent;
  const sum = data.summary;

  const summary = {
    name: "สรุป",
    title: `${SITE.name} · รายงานความก้าวหน้า`,
    columns: [{ header: "", width: 34, style: STYLE.bold }, { header: "", width: 42, style: STYLE.left }],
    rows: [
      ["ชื่อ–นามสกุล", data.student.name],
      ["รหัสนักศึกษา", data.student.studentId],
      ["ส่งออกเมื่อ", exportedAt],
      ["ฉบับบอร์ด", board.full],
      ["จำนวนบททั้งหมด", sum.lessonsTotal],
      ["ผ่านแล้ว (บท)", sum.lessonsPassed],
      ["กำลังเรียน (บท)", sum.lessonsStarted],
      ["ยังไม่เริ่ม (บท)", sum.lessonsTotal - sum.lessonsPassed - sum.lessonsStarted],
      ["ความก้าวหน้า (%)", sum.percent],
      ["คะแนนเฉลี่ยของบทที่ทำแบบทดสอบ (%)", avg ?? "—"],
      ["เกณฑ์ผ่านแบบทดสอบ (%)", SITE.passPercent],
      [{ v: "", s: STYLE.muted }, { v: "ข้อมูลจากเบราว์เซอร์ของผู้เรียน ดูรายละเอียดในชีต \"รายบท\" และ \"ประวัติสอบ\"", s: STYLE.muted }],
    ],
  };

  const perLesson = {
    name: "รายบท",
    freeze: true,
    filter: true,
    columns: [
      { header: "บทที่", width: 7 },
      { header: "ชื่อบท", width: 38 },
      { header: "หมวด", width: 22 },
      { header: "สถานะ", width: 12 },
      { header: "คะแนนสูงสุด (%)", width: 11 },
      { header: "ทำแบบทดสอบ (ครั้ง)", width: 12 },
      { header: "ผ่านเมื่อ", width: 17 },
      { header: "เปิดครั้งแรก", width: 17 },
      { header: "เปิดล่าสุด", width: 17 },
      { header: "แท็บที่เปิดดู (จาก 5)", width: 12 },
    ],
    rows: data.lessons.map((l) => {
      const meta = lessonList.find((x) => x.id === l.id);
      const st = STATUS[l.status] ?? STATUS["not-started"];
      return [
        lessonNo(l.id),
        l.title,
        getCategory(meta?.category).title,
        { v: st.text, s: st.s },
        l.quizAttempts ? l.quizBest : null,
        l.quizAttempts,
        toDate(l.passedAt),
        toDate(progress.getLesson(l.id)?.firstOpenedAt),
        toDate(l.lastOpenedAt),
        l.tabsVisited.length,
      ];
    }),
  };

  const history = {
    name: "ประวัติสอบ",
    freeze: true,
    filter: true,
    columns: [
      { header: "บทที่", width: 7 },
      { header: "ชื่อบท", width: 38 },
      { header: "ครั้งที่", width: 8 },
      { header: "วันเวลา", width: 17 },
      { header: "คะแนน (%)", width: 10 },
      { header: "ผล", width: 10 },
    ],
    rows: data.lessons.flatMap((l) => {
      // เก็บประวัติไว้จำนวนจำกัด จึงนับครั้งที่จากจำนวนครั้งทั้งหมด
      const first = l.quizAttempts - l.quizHistory.length + 1;
      const pass = passPercentOf(l.id);
      return l.quizHistory.map((h, i) => [
        lessonNo(l.id), l.title, first + i, toDate(h.at), h.score,
        h.score >= pass ? { v: "ผ่าน", s: STYLE.ok } : "ไม่ผ่าน",
      ]);
    }),
  };
  if (!history.rows.length) {
    history.filter = false;
    history.rows.push([null, { v: "ยังไม่มีการทำแบบทดสอบ", s: STYLE.muted }]);
  }

  return { data, sheets: [summary, perLesson, history] };
}

export function downloadExcel(lessonList) {
  const { data, sheets } = buildReportSheets(lessonList);
  const bytes = buildXlsx(sheets, { creator: SITE.name });
  const blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const date = data.exportedAt.slice(0, 10);
  const who = (data.student.studentId || data.student.name || "student").replace(/[^\p{L}\p{N}_-]+/gu, "_");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `makerlab-${who}-${date}.xlsx`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  return data;
}
