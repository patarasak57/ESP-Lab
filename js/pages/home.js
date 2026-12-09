// หน้าแรก: แนะนำคอร์ส + เลือกบอร์ด + เปรียบเทียบบอร์ด + เครื่องมือโต้ตอบ
import { initChrome, escapeHtml } from "../ui.js";
import { TOOLS } from "../tools.js";
import { LESSONS, LESSONS_UNO } from "../lessons/index.js";

initChrome();

const BOARD_INFO = [
  {
    id: "esp32", name: "ESP32 DevKit V1", tag: "IoT · Wi-Fi", lessons: LESSONS, color: "#15171a",
    desc: "ไมโครคอนโทรลเลอร์ที่มี Wi-Fi และ Bluetooth ในตัว เรียนตั้งแต่พื้นฐานจนถึงส่งข้อมูลขึ้นอินเทอร์เน็ต แดชบอร์ดบนมือถือ และ TCP/IP",
    points: ["ไฟ 3.3 V · ADC 12 บิต", "Wi-Fi, MQTT, เว็บเซิร์ฟเวอร์, Google Sheets", "โครงงานโรงเรือนอัจฉริยะ"],
  },
  {
    id: "uno", name: "Arduino UNO R3", tag: "เริ่มต้น · 5 V", lessons: LESSONS_UNO, color: "#00818a",
    desc: "บอร์ดยอดนิยมสำหรับผู้เริ่มต้น ต่อเซนเซอร์และโมดูล 5 V ได้ตรง เหมาะกับการอบรมต่อวงจรจริงบนเบรดบอร์ด",
    points: ["ไฟ 5 V · ADC 10 บิต (A0–A5)", "LED, ปุ่ม, เซนเซอร์, เซอร์โว, จอ LCD", "โครงงานถังขยะอัตโนมัติ"],
  },
];

const chip = (c) => `<svg viewBox="0 0 64 44" width="64" height="44" aria-hidden="true"><rect x="2" y="2" width="60" height="40" rx="5" fill="${c}"/>
  ${Array.from({ length: 9 }, (_, i) => `<rect x="${8 + i * 5.6}" y="5" width="2.6" height="4" fill="#d9a93a"/><rect x="${8 + i * 5.6}" y="35" width="2.6" height="4" fill="#d9a93a"/>`).join("")}
  <rect x="20" y="15" width="24" height="14" rx="2" fill="#2b2f36"/></svg>`;

document.getElementById("board-cards").innerHTML = BOARD_INFO.map((b) => {
  return `<article class="card board-card">
    <div class="board-card-head">${chip(b.color)}<div><h3>${escapeHtml(b.name)}</h3><span class="chip">${escapeHtml(b.tag)}</span></div></div>
    <p>${escapeHtml(b.desc)}</p>
    <ul>${b.points.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}</ul>
    <div class="board-card-foot">
      <span class="board-count"><b>${b.lessons.length}</b> บทเรียน</span>
      <a class="btn btn-primary" href="lessons.html?board=${b.id}">ดูบทเรียน →</a>
    </div>
  </article>`;
}).join("");

document.getElementById("stat-lessons").textContent = LESSONS.length + LESSONS_UNO.length;

// เครื่องมือทั้งหมด (ตัวที่เป็นเรื่องของ ESP32 มีป้ายกำกับ)
const tools = TOOLS.filter((t) => t.ready);
document.getElementById("stat-tools").textContent = tools.length;
document.getElementById("tool-grid").innerHTML = tools.map((t) => `<a class="card tool-card" href="${t.href}">
    <span class="tool-icon">${t.icon}</span>
    <h3>${escapeHtml(t.title)}</h3>
    <p>${escapeHtml(t.desc)}</p>
    ${t.only === "esp32" ? `<span class="chip">ESP32</span>` : ""}
  </a>`).join("");
