// =============================================================
// progress.js — เก็บความก้าวหน้าของผู้เรียนใน localStorage
// -------------------------------------------------------------
// โครงสร้างข้อมูล (schema v1):
// {
//   version: 1,
//   student: { name: "", studentId: "" },
//   lessons: {
//     "05": {
//       visitedTabs: ["principle","code"],   // แท็บที่เปิดดูแล้ว
//       firstOpenedAt: ISO, lastOpenedAt: ISO,
//       quiz: { best: 80, last: 60, attempts: 3, passed: true, passedAt: ISO,
//               history: [{ at: ISO, score: 60 }, ...] }   ← ล่าสุดไม่เกิน 20 ครั้ง
//     }
//   },
//   updatedAt: ISO
// }
// =============================================================
import { SITE } from "../config.js";
import { BOARD, isUno } from "../board.js";

// แยกความก้าวหน้าตามบอร์ด เพราะบทของแต่ละฉบับไม่เหมือนกัน (ESP32 ใช้ key เดิมเพื่อไม่ให้ข้อมูลเก่าหาย)
const KEY = isUno ? `${SITE.storagePrefix}.uno.progress.v1` : `${SITE.storagePrefix}.progress.v1`;
const VERSION = 1;
const HISTORY_MAX = 20; // เก็บประวัติการทำแบบทดสอบล่าสุดต่อบท

let memoryFallback = null; // ใช้เมื่อ localStorage ใช้ไม่ได้ (private mode ฯลฯ)
const listeners = new Set();

function emptyState() {
  return { version: VERSION, student: { name: "", studentId: "" }, lessons: {}, updatedAt: null };
}

function now() { return new Date().toISOString(); }

// ชื่อและรหัสนักศึกษาใช้ร่วมกันทุกบอร์ด (ความก้าวหน้าแยกตามบอร์ด)
const STUDENT_KEY = `${SITE.storagePrefix}.student`;
function sharedStudent() {
  try {
    const s = JSON.parse(localStorage.getItem(STUDENT_KEY) ?? "null");
    return s && typeof s === "object" ? { name: String(s.name ?? ""), studentId: String(s.studentId ?? "") } : null;
  } catch { return null; }
}

function readRaw() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return memoryFallback ? structuredClone(memoryFallback) : emptyState();
    const data = JSON.parse(raw);
    return normalize(data);
  } catch {
    return memoryFallback ? structuredClone(memoryFallback) : emptyState();
  }
}
function read() {
  const s = readRaw();
  const shared = sharedStudent();
  if (shared) s.student = shared;
  return s;
}

// ป้องกันข้อมูลเสีย/รูปแบบเก่า
function normalize(data) {
  const s = emptyState();
  if (!data || typeof data !== "object") return s;
  if (data.student && typeof data.student === "object") {
    s.student.name = String(data.student.name ?? "");
    s.student.studentId = String(data.student.studentId ?? "");
  }
  if (data.lessons && typeof data.lessons === "object") {
    for (const [id, l] of Object.entries(data.lessons)) {
      if (!l || typeof l !== "object") continue;
      s.lessons[id] = {
        visitedTabs: Array.isArray(l.visitedTabs) ? l.visitedTabs.filter((t) => typeof t === "string") : [],
        firstOpenedAt: l.firstOpenedAt ?? null,
        lastOpenedAt: l.lastOpenedAt ?? null,
        quiz: l.quiz && typeof l.quiz === "object" ? {
          best: Number(l.quiz.best) || 0,
          last: Number(l.quiz.last) || 0,
          attempts: Number(l.quiz.attempts) || 0,
          passed: Boolean(l.quiz.passed),
          passedAt: l.quiz.passedAt ?? null,
          history: Array.isArray(l.quiz.history)
            ? l.quiz.history.filter((h) => h && typeof h.score === "number").slice(-HISTORY_MAX) : [],
        } : null,
      };
    }
  }
  s.updatedAt = data.updatedAt ?? null;
  return s;
}

function write(state) {
  state.updatedAt = now();
  memoryFallback = structuredClone(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* เก็บไว้ในหน่วยความจำแทน */ }
  listeners.forEach((fn) => { try { fn(state); } catch (e) { console.error(e); } });
}

function ensureLesson(state, id) {
  if (!state.lessons[id]) {
    state.lessons[id] = { visitedTabs: [], firstOpenedAt: null, lastOpenedAt: null, quiz: null };
  }
  return state.lessons[id];
}

// ---------------- Public API ----------------

export function getState() { return read(); }

export function getLesson(id) {
  return read().lessons[id] ?? null;
}

/** สถานะของบท: "new" | "started" | "passed" */
export function lessonStatus(id) {
  const l = getLesson(id);
  if (!l) return "new";
  if (l.quiz?.passed) return "passed";
  return l.firstOpenedAt ? "started" : "new";
}

export function markOpened(id) {
  const s = read();
  const l = ensureLesson(s, id);
  l.firstOpenedAt ??= now();
  l.lastOpenedAt = now();
  write(s);
}

export function markTabVisited(id, tabId) {
  const s = read();
  const l = ensureLesson(s, id);
  if (!l.visitedTabs.includes(tabId)) {
    l.visitedTabs.push(tabId);
    l.firstOpenedAt ??= now();
    l.lastOpenedAt = now();
    write(s);
  }
}

/** บันทึกผลแบบทดสอบ — เก็บคะแนนสูงสุดไว้ คืนค่า { best, passed, isNewBest } */
export function recordQuiz(id, percent, passPercent = SITE.passPercent) {
  const s = read();
  const l = ensureLesson(s, id);
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  const prev = l.quiz ?? { best: 0, last: 0, attempts: 0, passed: false, passedAt: null, history: [] };
  const isNewBest = p > prev.best;
  const passed = prev.passed || p >= passPercent;
  l.quiz = {
    best: Math.max(prev.best, p),
    last: p,
    attempts: prev.attempts + 1,
    passed,
    passedAt: prev.passedAt ?? (p >= passPercent ? now() : null),
    history: [...(prev.history ?? []), { at: now(), score: p }].slice(-HISTORY_MAX),
  };
  l.lastOpenedAt = now();
  write(s);
  return { best: l.quiz.best, passed, isNewBest };
}

export function setStudent({ name, studentId }) {
  const s = read();
  if (name !== undefined) s.student.name = String(name).slice(0, 120);
  if (studentId !== undefined) s.student.studentId = String(studentId).slice(0, 40);
  try { localStorage.setItem(STUDENT_KEY, JSON.stringify(s.student)); } catch { /* ignore */ }
  write(s);
}

/** สรุปภาพรวมจากรายการบทเรียน (array ของ meta ที่มี id) */
export function summary(lessonList) {
  const s = read();
  let passed = 0, started = 0;
  for (const lesson of lessonList) {
    const l = s.lessons[lesson.id];
    if (l?.quiz?.passed) passed++;
    else if (l?.firstOpenedAt) started++;
  }
  const total = lessonList.length;
  return { total, passed, started, percent: total ? Math.round((passed / total) * 100) : 0 };
}

export function reset() {
  memoryFallback = null;
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  const s = emptyState();
  listeners.forEach((fn) => fn(s));
}

/** สร้างข้อมูลสำหรับส่งออก (ไว้ส่งอาจารย์) */
export function buildExport(lessonList) {
  const s = read();
  const sum = summary(lessonList);
  return {
    app: SITE.name,
    format: "esp32lab-progress",
    formatVersion: VERSION,
    board: BOARD,
    exportedAt: now(),
    student: s.student,
    summary: { lessonsTotal: sum.total, lessonsPassed: sum.passed, lessonsStarted: sum.started, percent: sum.percent },
    lessons: lessonList.map((meta) => {
      const l = s.lessons[meta.id];
      return {
        id: meta.id,
        title: meta.title,
        status: l?.quiz?.passed ? "passed" : l?.firstOpenedAt ? "started" : "not-started",
        tabsVisited: l?.visitedTabs ?? [],
        quizBest: l?.quiz?.best ?? null,
        quizAttempts: l?.quiz?.attempts ?? 0,
        quizHistory: l?.quiz?.history ?? [],
        passedAt: l?.quiz?.passedAt ?? null,
        lastOpenedAt: l?.lastOpenedAt ?? null,
      };
    }),
  };
}

/** ดาวน์โหลดเป็นไฟล์ .json */
export function downloadExport(lessonList) {
  const data = buildExport(lessonList);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const date = data.exportedAt.slice(0, 10);
  const who = (data.student.studentId || data.student.name || "student").replace(/[^\p{L}\p{N}_-]+/gu, "_");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `makerlab-${who}-${date}.json`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  return data;
}

/** เรียก fn ทุกครั้งที่ข้อมูลเปลี่ยน (รวมถึงเปลี่ยนจากแท็บเบราว์เซอร์อื่น) */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

window.addEventListener("storage", (e) => {
  if (e.key === KEY || e.key === null) {
    const s = read();
    listeners.forEach((fn) => fn(s));
  }
});
