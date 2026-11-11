// =============================================================
// board.js — บอร์ดที่ใช้เรียน (ESP32 หรือ Arduino UNO R3)
// ลำดับการเลือก: ?board=uno ในลิงก์ (จำไว้ในเบราว์เซอร์) → ค่าที่เคยเลือก → SITE.board ใน config.js
// ลิงก์สำหรับงานอบรม UNO: index.html?board=uno
// =============================================================
import { SITE } from "./config.js";

export const BOARDS = {
  esp32: { id: "esp32", label: "ESP32", full: "ESP32 DevKit V1", logicV: 3.3, adcMax: 4095, adcBits: 12, led: 2, i2c: "GPIO 21 (SDA) / GPIO 22 (SCL)" },
  uno: { id: "uno", label: "UNO R3", full: "Arduino UNO R3", logicV: 5, adcMax: 1023, adcBits: 10, led: 13, i2c: "A4 (SDA) / A5 (SCL)" },
};

const KEY = `${SITE.storagePrefix}.board`;

function pick() {
  try {
    const fromUrl = new URLSearchParams(location.search).get("board");
    if (fromUrl && BOARDS[fromUrl]) { localStorage.setItem(KEY, fromUrl); return fromUrl; }
    const saved = localStorage.getItem(KEY);
    if (saved && BOARDS[saved]) return saved;
  } catch { /* localStorage ใช้ไม่ได้ */ }
  return BOARDS[SITE.board] ? SITE.board : "esp32";
}

export const BOARD = pick();
export const board = BOARDS[BOARD];
export const isUno = BOARD === "uno";

/** เปลี่ยนบอร์ดแล้วโหลดหน้าใหม่ (ลบ ?board ออกจากลิงก์เพื่อไม่ให้ทับค่าที่เลือก) */
export function switchBoard(id) {
  if (!BOARDS[id]) return;
  try { localStorage.setItem(KEY, id); } catch { /* ignore */ }
  const url = new URL(location.href);
  url.searchParams.delete("board");
  if (url.pathname.endsWith("/lesson.html") || url.pathname.endsWith("/print.html")) { url.pathname = url.pathname.replace(/[^/]+$/, ""); url.search = ""; }
  location.href = url.href;
}
