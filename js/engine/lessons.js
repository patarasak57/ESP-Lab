// =============================================================
// lessons.js — โหลดบทเรียนจากทะเบียน (data-driven)
// engine ไม่รู้จักบทใดเป็นพิเศษ: อ่านจาก /js/lessons/index.js เท่านั้น
// =============================================================
import { CATEGORIES, LESSONS as LESSONS_ESP32, LESSONS_UNO } from "../lessons/index.js";
import { isUno } from "../board.js";

/** ทะเบียนบทของบอร์ดที่เลือก (ESP32 หรือ UNO) */
export const LESSONS = isUno ? LESSONS_UNO : LESSONS_ESP32;
export const registry = () => LESSONS;

const cache = new Map();

function resolve(file) {
  return new URL(file, new URL("../lessons/index.js", import.meta.url)).href;
}

/** โหลดบทเดียวตาม id — คืน object ของบท (export default) */
export async function loadLesson(id) {
  if (cache.has(id)) return cache.get(id);
  const entry = LESSONS.find((l) => l.id === id);
  if (!entry) throw new Error(`ไม่พบบทเรียน id="${id}" ในทะเบียน`);
  const mod = await import(resolve(entry.file));
  const lesson = validate(await mod.default, entry);
  cache.set(id, lesson);
  return lesson;
}

/** โหลดทุกบท (ใช้บนหน้าแรก) — บทที่โหลดพลาดจะถูกข้ามพร้อมแจ้งใน console */
export async function loadAllLessons() {
  const results = await Promise.allSettled(LESSONS.map((l) => loadLesson(l.id)));
  return results
    .map((r, i) => {
      if (r.status === "fulfilled") return r.value;
      console.error(`โหลดบท ${LESSONS[i].id} ไม่สำเร็จ:`, r.reason);
      return null;
    })
    .filter(Boolean);
}

export function getCategory(id) {
  return CATEGORIES.find((c) => c.id === id) ?? { id, title: id, color: "var(--accent)" };
}

export function getCategories() { return CATEGORIES; }

/** id ของบทก่อน/ถัดไปตามลำดับในทะเบียน */
export function neighbors(id) {
  const i = LESSONS.findIndex((l) => l.id === id);
  return {
    prev: i > 0 ? LESSONS[i - 1].id : null,
    next: i >= 0 && i < LESSONS.length - 1 ? LESSONS[i + 1].id : null,
    index: i,
    total: LESSONS.length,
  };
}

export function lessonIds() { return LESSONS.map((l) => l.id); }

// ตรวจข้อมูลขั้นต่ำและเติมค่าเริ่มต้น เพื่อให้หน้าเว็บไม่พังถ้าบทยังเขียนไม่ครบ
function validate(lesson, entry) {
  if (!lesson || typeof lesson !== "object") throw new Error(`ไฟล์ ${entry.file} ต้อง export default เป็น object`);
  if (entry.title && lesson.title && entry.title !== lesson.title) console.warn(`บท ${entry.file}: title ในทะเบียน ("${entry.title}") ไม่ตรงกับในไฟล์บท ("${lesson.title}")`);
  if (lesson.id !== entry.id) console.warn(`บท ${entry.file}: id ในไฟล์ (${lesson.id}) ไม่ตรงกับทะเบียน (${entry.id}) — ใช้ค่าจากทะเบียน`);
  return {
    icon: "📘",
    subtitle: "",
    duration: null,
    objectives: [],
    principle: null,
    wiring: null,
    code: null,
    sim: null,
    quiz: null,
    status: "ready",
    ...lesson,
    id: entry.id,
    title: lesson.title ?? `บทที่ ${entry.id}`,
    outsideKit: entry.outsideKit ?? lesson.outsideKit ?? null,
    category: lesson.category ?? "start",
  };
}
