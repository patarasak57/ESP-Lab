// ฉบับ UNO บทที่ 9 — Piezo (จากบท ESP32 ที่ 11) ใช้ขา 8 แทน GPIO 18
import base from "../11-piezo.js";
import { adapt } from "./adapt.js";
import { unoSim } from "./sim-convert.js";

export default adapt(base, {
  id: "09",
  sim: unoSim(base.sim, { pinMap: { 18: 8 } }),
  replace: [
    ["a11 (แถวของ D18)", "ขา 8 ของ UNO"],
    ["a18 (GND ของบอร์ด)", "ขา GND ของ UNO"],
    ["ให้ลองต่อ 3V3 ตรงสั้น ๆ", "ให้ลองต่อขา 5V ตรงสั้น ๆ"],
    ["const int BUZZER_PIN = 18;", "const int BUZZER_PIN = 8;"],
    ["ขา D18 ส่งสัญญาณเสียง (ใช้ขา GPIO เอาต์พุตใดก็ได้)", "ขา 8 ส่งสัญญาณเสียง (ใช้ขาดิจิทัลใดก็ได้)"],
    ["tone(18, 440)", "tone(8, 440)"],
  ],
  edit(l) {
    const i = l.principle.findIndex((b) => b.type === "callout" && b.title === "เปิดเสียงในการจำลอง");
    l.principle[i] = { type: "callout", variant: "tip", title: "tone() ยืมตัวจับเวลาของชิป",
      html: "<p>บน UNO คำสั่ง <code>tone()</code> ใช้ตัวจับเวลา Timer2 ขณะมีเสียงดังอยู่ ขา 3 และ 11 จะใช้ <code>analogWrite()</code> ไม่ได้ และเล่นเสียงได้ทีละขาเท่านั้น</p>" };
  },
});
