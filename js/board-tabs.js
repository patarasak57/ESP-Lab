// แท็บเลือกบอร์ด (ESP32 / UNO R3) บนหน้าบทเรียนและหน้าความก้าวหน้า — เป็นลิงก์ ?board= เปลี่ยนแล้วโหลดหน้าใหม่
import { BOARDS, BOARD } from "./board.js";

export function renderBoardTabs(el) {
  if (!el) return;
  el.innerHTML = Object.values(BOARDS).map((b) =>
    `<a class="board-tab" href="?board=${b.id}" ${b.id === BOARD ? 'aria-current="page"' : ""}>${b.id === "uno" ? "Arduino UNO R3" : "ESP32"}</a>`).join("");
}
