// =============================================================
// class-report.js — รวมไฟล์ผลการเรียนของนักศึกษาหลายคน (.xlsx หรือ .json ที่เว็บนี้ส่งออก) เป็นข้อมูลทั้งห้อง
// ตรวจความสอดคล้องเบื้องต้น (ไม่ใช่การพิสูจน์ว่าแก้ไฟล์) และสร้างไฟล์ Excel สรุปทั้งห้อง
// =============================================================
import { SITE } from "../config.js";
import { readXlsx, fromExcelDate } from "./xlsx-read.js";
import { buildXlsx, STYLE } from "./xlsx.js";
import { BOARDS, BOARD, board } from "../board.js";

const boardIdFromName = (name) => Object.values(BOARDS).find((b) => b.full === name || b.id === name)?.id ?? "";

const STATUS_FROM_TEXT = { "ผ่านแล้ว": "passed", "กำลังเรียน": "started" };
const pad = (n) => String(n).padStart(2, "0");
const isNum = (v) => typeof v === "number" && Number.isFinite(v);

// ---------------- อ่านไฟล์ ----------------
function fromJson(obj) {
  if (obj?.format !== "esp32lab-progress" || !Array.isArray(obj.lessons)) throw new Error("ไม่ใช่ไฟล์ผลการเรียนของเว็บนี้");
  const lessons = {};
  for (const l of obj.lessons) {
    lessons[l.id] = {
      status: l.status ?? "not-started",
      best: isNum(l.quizBest) ? l.quizBest : null,
      attempts: isNum(l.quizAttempts) ? l.quizAttempts : 0,
      passedAt: l.passedAt ? new Date(l.passedAt) : null,
      history: (l.quizHistory ?? []).filter((h) => isNum(h?.score)).map((h) => ({ at: h.at ? new Date(h.at) : null, score: h.score })),
    };
  }
  return {
    source: "json",
    name: String(obj.student?.name ?? "").trim(),
    studentId: String(obj.student?.studentId ?? "").trim(),
    exportedAt: obj.exportedAt ? new Date(obj.exportedAt) : null,
    board: obj.board ?? "esp32",   // ไฟล์รุ่นก่อนมีตัวเลือกบอร์ดเป็นฉบับ ESP32
    lessons,
    resaved: "",
  };
}

function tableRows(rows) {
  const hi = rows.findIndex((r) => r?.[0] === "บทที่");
  if (hi < 0) return { col: () => -1, data: [] };
  const header = rows[hi].map((h) => String(h ?? ""));
  return { col: (name) => header.findIndex((h) => h.startsWith(name)), data: rows.slice(hi + 1).filter((r) => isNum(r?.[0])) };
}

function fromXlsxData({ sheets, meta }) {
  const summary = sheets["สรุป"];
  const per = sheets["รายบท"];
  if (!summary || !per) throw new Error("ไม่พบชีต \"สรุป\" และ \"รายบท\" — ไม่ใช่ไฟล์ผลการเรียนของเว็บนี้");
  const value = (label) => summary.find((r) => r?.[0] === label)?.[1];

  const t = tableRows(per);
  const c = { status: t.col("สถานะ"), best: t.col("คะแนนสูงสุด"), attempts: t.col("ทำแบบทดสอบ"), passedAt: t.col("ผ่านเมื่อ") };
  const lessons = {};
  for (const r of t.data) {
    lessons[pad(r[0])] = {
      status: STATUS_FROM_TEXT[r[c.status]] ?? "not-started",
      best: isNum(r[c.best]) ? r[c.best] : null,
      attempts: isNum(r[c.attempts]) ? r[c.attempts] : 0,
      passedAt: fromExcelDate(r[c.passedAt]),
      history: [],
    };
  }
  const h = tableRows(sheets["ประวัติสอบ"] ?? []);
  const hc = { at: h.col("วันเวลา"), score: h.col("คะแนน") };
  for (const r of h.data) {
    const l = lessons[pad(r[0])];
    if (l && isNum(r[hc.score])) l.history.push({ at: fromExcelDate(r[hc.at]), score: r[hc.score] });
  }
  return {
    source: "xlsx",
    name: String(value("ชื่อ–นามสกุล") ?? "").trim(),
    studentId: String(value("รหัสนักศึกษา") ?? "").trim(),
    exportedAt: fromExcelDate(value("ส่งออกเมื่อ")),
    board: boardIdFromName(value("ฉบับบอร์ด")) || "esp32",
    lessons,
    // ไฟล์ที่เว็บสร้างไม่มี sharedStrings/app.xml ถ้ามี แปลว่าถูกเปิดแล้วบันทึกใหม่ด้วยโปรแกรมอื่น
    resaved: meta.sharedStrings || meta.appName ? (meta.appName || "โปรแกรมตารางคำนวณ") : "",
  };
}

/** อ่านไฟล์ 1 ไฟล์ (File จาก input) → record */
export async function readStudentFile(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith(".json")) {
    let obj;
    try { obj = JSON.parse(await file.text()); } catch { throw new Error("ไฟล์ JSON อ่านไม่ได้"); }
    return { file: file.name, ...fromJson(obj) };
  }
  if (name.endsWith(".xlsx")) return { file: file.name, ...fromXlsxData(await readXlsx(await file.arrayBuffer())) };
  throw new Error("รองรับเฉพาะไฟล์ .xlsx และ .json");
}

// ---------------- ตรวจความสอดคล้อง ----------------
function checkRecord(rec, lessonMeta) {
  const notes = [];
  const byType = new Map();
  const add = (type, id) => { if (!byType.has(type)) byType.set(type, []); byType.get(type).push(Number(id)); };
  for (const [id, l] of Object.entries(rec.lessons)) {
    const meta = lessonMeta.get(id);
    if (!meta) { add("ไม่รู้จักบท", id); continue; }
    const pass = meta.quiz?.passPercent ?? SITE.passPercent;
    if (l.status === "passed" && (l.best === null || l.best < pass)) add("สถานะผ่าน แต่คะแนนต่ำกว่าเกณฑ์", id);
    if (l.best !== null && l.best >= pass && l.status !== "passed") add("คะแนนถึงเกณฑ์ แต่สถานะไม่ใช่ผ่าน", id);
    if (l.best !== null && l.attempts === 0) add("มีคะแนน แต่ไม่มีการทำแบบทดสอบ", id);
    if (l.best !== null && l.best > 100) add("คะแนนเกิน 100", id);
    if (l.history.length && l.history.length === l.attempts && Math.max(...l.history.map((h) => h.score)) !== l.best) add("คะแนนสูงสุดไม่ตรงกับประวัติสอบ", id);
    if (l.attempts > 0 && l.best === null) add("ทำแบบทดสอบแล้ว แต่ไม่มีคะแนน", id);
  }
  for (const [type, ids] of byType) notes.push(`${type}: บทที่ ${ids.join(", ")}`);
  if (!rec.studentId) notes.push("ไม่มีรหัสนักศึกษา");
  if (!rec.name) notes.push("ไม่มีชื่อ");
  if (rec.exportedAt && rec.exportedAt.getTime() > Date.now() + 86400000) notes.push("วันที่ส่งออกอยู่ในอนาคต");
  if (rec.resaved) notes.push(`ไฟล์ถูกเปิดและบันทึกใหม่ด้วย ${rec.resaved}`);
  if (rec.board && rec.board !== BOARD) notes.unshift(`ไฟล์เป็นฉบับ ${BOARDS[rec.board]?.full ?? rec.board} แต่หน้านี้เปิดฉบับ ${board.full} — เลือกบอร์ดให้ตรงก่อนรวมคะแนน`);
  return notes;
}

/**
 * รวม record หลายไฟล์เป็นข้อมูลห้อง: รหัสซ้ำใช้ไฟล์ที่ส่งออกล่าสุด
 * @returns { students: [...], replaced: [{ file, by }] }
 */
export function buildClass(records, lessonList) {
  const lessonMeta = new Map(lessonList.map((l) => [l.id, l]));
  const groups = new Map();
  for (const r of records) {
    const key = r.studentId ? `id:${r.studentId}` : `file:${r.file}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  const replaced = [];
  const students = [];
  for (const list of groups.values()) {
    list.sort((a, b) => (b.exportedAt?.getTime() ?? 0) - (a.exportedAt?.getTime() ?? 0));
    const [keep, ...rest] = list;
    rest.forEach((r) => replaced.push({ file: r.file, by: keep.file }));
    const notes = checkRecord(keep, lessonMeta);
    if (rest.length) notes.push(`มี ${list.length} ไฟล์ของรหัสนี้ ใช้ไฟล์ที่ส่งออกล่าสุด`);
    const known = lessonList.map((l) => keep.lessons[l.id]).filter(Boolean);
    const passed = known.filter((l) => l.status === "passed").length;
    const started = known.filter((l) => l.status === "started").length;
    const tried = known.filter((l) => l.best !== null);
    students.push({
      ...keep,
      notes,
      passed,
      started,
      percent: lessonList.length ? Math.round((passed / lessonList.length) * 100) : 0,
      avg: tried.length ? Math.round(tried.reduce((n, l) => n + l.best, 0) / tried.length) : null,
    });
  }
  // ชื่อเดียวกันแต่รหัสต่างกัน
  const byName = new Map();
  for (const s of students) if (s.name) byName.set(s.name, [...(byName.get(s.name) ?? []), s]);
  for (const list of byName.values()) {
    if (list.length > 1) list.forEach((s) => s.notes.push(`ชื่อซ้ำกับรหัส ${list.filter((o) => o !== s).map((o) => o.studentId || "(ไม่มีรหัส)").join(", ")}`));
  }
  students.sort((a, b) => (a.studentId || "~").localeCompare(b.studentId || "~") || a.name.localeCompare(b.name, "th"));
  return { students, replaced };
}

/** สถิติรายบทของทั้งห้อง */
export function lessonStats(students, lessonList) {
  return lessonList.map((l) => {
    const rows = students.map((s) => s.lessons[l.id]).filter(Boolean);
    const tried = rows.filter((r) => r.best !== null);
    return {
      id: l.id, title: l.title,
      passed: rows.filter((r) => r.status === "passed").length,
      tried: tried.length,
      notStarted: students.length - rows.filter((r) => r.status !== "not-started").length,
      avg: tried.length ? Math.round(tried.reduce((n, r) => n + r.best, 0) / tried.length) : null,
    };
  });
}

// ---------------- Excel ทั้งห้อง ----------------
export function buildClassWorkbook({ students }, lessonList) {
  const overview = {
    name: "ภาพรวมห้อง",
    title: `${SITE.name} · ${board.full} · สรุปผลการเรียนทั้งห้อง (${students.length} คน)`,
    freeze: true, filter: true,
    columns: [
      { header: "ลำดับ", width: 6 }, { header: "รหัสนักศึกษา", width: 15 }, { header: "ชื่อ–นามสกุล", width: 26 },
      { header: `ผ่าน (จาก ${lessonList.length} บท)`, width: 11 }, { header: "กำลังเรียน (บท)", width: 10 },
      { header: "ความก้าวหน้า (%)", width: 11 }, { header: "คะแนนเฉลี่ย (%)", width: 11 },
      { header: "ส่งออกเมื่อ", width: 17 }, { header: "ไฟล์", width: 30 }, { header: "ข้อสังเกต", width: 60 },
    ],
    rows: students.map((s, i) => [
      i + 1, s.studentId, s.name, s.passed, s.started, s.percent, s.avg, s.exportedAt, s.file,
      s.notes.length ? { v: s.notes.join("\n"), s: STYLE.warn } : "",
    ]),
  };

  const matrix = {
    name: "คะแนนรายบท",
    freeze: true, freezeCols: 2,
    columns: [{ header: "รหัสนักศึกษา", width: 15 }, { header: "ชื่อ–นามสกุล", width: 26 },
      ...lessonList.map((l) => ({ header: `บท ${Number(l.id)}`, width: 6.5 }))],
    rows: students.map((s) => [s.studentId, s.name, ...lessonList.map((l) => {
      const r = s.lessons[l.id];
      if (!r || r.best === null) return r?.status === "started" ? { v: "", s: STYLE.warn } : null;
      return { v: r.best, s: r.status === "passed" ? STYLE.ok : STYLE.warn };
    })]),
  };
  matrix.rows.push([{ v: "สีเขียว = ผ่าน · สีส้ม = เปิดเรียนหรือสอบแล้วแต่ยังไม่ผ่าน · ว่าง = ยังไม่เริ่ม", s: STYLE.muted }]);

  const stats = lessonStats(students, lessonList);
  const perLesson = {
    name: "สรุปรายบท",
    freeze: true, filter: true,
    columns: [
      { header: "บทที่", width: 7 }, { header: "ชื่อบท", width: 38 }, { header: "ผ่าน (คน)", width: 10 },
      { header: "ผ่าน (%)", width: 9 }, { header: "ทำแบบทดสอบแล้ว (คน)", width: 13 }, { header: "ยังไม่เริ่ม (คน)", width: 11 },
      { header: "คะแนนเฉลี่ยของผู้ที่ทำ (%)", width: 14 },
    ],
    rows: stats.map((x) => [Number(x.id), x.title, x.passed,
      students.length ? Math.round((x.passed / students.length) * 100) : 0, x.tried, x.notStarted, x.avg]),
  };
  return buildXlsx([overview, matrix, perLesson], { creator: SITE.name });
}
