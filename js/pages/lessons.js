// หน้าบทเรียน: lessons.html?board=esp32|uno — การ์ดบทเรียนแยกหมวด + ปุ่มเรียนต่อ
import { initChrome } from "../ui.js";
import { loadAllLessons } from "../engine/lessons.js";
import * as progress from "../engine/progress.js";
import { isUno } from "../board.js";
import { renderBoardTabs } from "../board-tabs.js";
import { renderLessonList, setContinueButton } from "../engine/lesson-list.js";

initChrome();
renderBoardTabs(document.getElementById("board-tabs"));
const name = isUno ? "Arduino UNO R3" : "ESP32";
document.getElementById("lessons-title").textContent = `บทเรียน ${name}`;
document.title = `บทเรียน ${name} · TRU Maker Lab`;
document.getElementById("lessons-sub").textContent = isUno
  ? "ต่อวงจรบนเบรดบอร์ดกับบอร์ด 5 V ตั้งแต่ไฟกะพริบจนถึงเซนเซอร์และจอ LCD เรียงตามลำดับที่แนะนำ แต่เลือกเรียนบทไหนก่อนก็ได้"
  : "ตั้งแต่พื้นฐานไฟฟ้า เซนเซอร์ จอแสดงผล ไปจนถึง Wi-Fi, IoT และ TCP/IP เรียงตามลำดับที่แนะนำ แต่เลือกเรียนบทไหนก่อนก็ได้";

let lessons = [];
function render() {
  renderLessonList(document.getElementById("lesson-list"), lessons);
  const sum = progress.summary(lessons);
  document.getElementById("lessons-percent").textContent = `${sum.percent}%`;
  document.getElementById("lessons-progress-text").textContent = `ผ่าน ${sum.passed} จาก ${sum.total} บท`;
  document.getElementById("lessons-fill").style.width = `${sum.percent}%`;
  setContinueButton(document.getElementById("continue-btn"), lessons);
}

try {
  lessons = await loadAllLessons();
  render();
  progress.subscribe(render);
} catch (err) {
  console.error(err);
  document.getElementById("lesson-list").innerHTML = `<div class="callout callout-danger"><span class="callout-icon">⚠️</span><div>
    <span class="callout-title">โหลดบทเรียนไม่สำเร็จ</span>
    <p>ต้องเปิดเว็บผ่านเว็บเซิร์ฟเวอร์ (เช่น <code>python3 serve.py</code>) ไม่ใช่ดับเบิลคลิกไฟล์โดยตรง</p></div></div>`;
}
