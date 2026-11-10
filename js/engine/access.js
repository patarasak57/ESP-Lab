// =============================================================
// access.js — กฎการปลดล็อกบทเรียน
// บทหนึ่งจะเปิดได้เมื่อ "ทุกบทก่อนหน้าที่มีแบบทดสอบ" ผ่านแล้ว
// (บทที่ยังไม่มีแบบทดสอบ เช่นบทที่กำลังจัดทำ จะไม่ขวางบทถัดไป)
// ปิดระบบล็อกทั้งหมดได้ที่ SITE.lockLessons ใน config.js
// =============================================================
import { SITE } from "../config.js";
import * as progress from "./progress.js";
import { LESSONS } from "../lessons/index.js";

export const hasQuiz = (lesson) => (lesson?.quiz?.questions?.length ?? 0) > 0;

/**
 * @param id       id ของบทที่ต้องการตรวจ
 * @param lessons  รายการบททั้งหมด เรียงตามทะเบียน
 * @returns null ถ้าเปิดได้ หรือ object ของบทแรกที่ยังต้องผ่านก่อน
 */
export function blockerOf(id, lessons) {
  if (!SITE.lockLessons) return null;
  const idx = lessons.findIndex((l) => l.id === id);
  for (let i = 0; i < idx; i++) {
    const l = lessons[i];
    if (hasQuiz(l) && !progress.getLesson(l.id)?.quiz?.passed) return l;
  }
  return null;
}

export const isUnlocked = (id, lessons) => blockerOf(id, lessons) === null;

/**
 * บทที่แนะนำให้เรียนก่อนแต่ยังไม่ผ่าน (คำแนะนำเท่านั้น ไม่ล็อก)
 * @returns รายการ object ของบท เรียงตามที่กำหนดใน after ของทะเบียน
 */
export function pendingRecommended(id, lessons) {
  const after = LESSONS.find((l) => l.id === id)?.after ?? [];
  return after
    .map((rid) => lessons.find((l) => l.id === rid))
    .filter((l) => l && progress.lessonStatus(l.id) !== "passed");
}
