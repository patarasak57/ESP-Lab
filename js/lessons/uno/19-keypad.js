// ฉบับ UNO บทที่ 19 — Keypad (จากบท ESP32 ที่ 22) แถว 9, 8, 7, 6 • คอลัมน์ 5, 4, 3 • LED เขียว 11 แดง 12
import base from "../22-keypad.js";
import { adapt } from "./adapt.js";
import { unoSim } from "./sim-convert.js";

export default adapt(base, {
  id: "19",
  sim: unoSim(base.sim, { merge: { shift: 0 }, pinMap: { 13: 9, 14: 8, 27: 7, 26: 6, 25: 5, 33: 4, 32: 3, 22: 11, 23: 12 } }),
  replace: [
    ["เลือกขา GPIO ที่เหมาะกับการสแกนปุ่ม และหลีกเลี่ยงขาที่มีข้อจำกัดได้", "เลือกขาที่เหมาะกับการสแกนปุ่ม และหลีกเลี่ยงขา 0 และ 1 ได้"],
    ["<p>ESP32 ดึงทีละแถว", "<p>บอร์ดดึงทีละแถว"],
    ["1. ESP32 สั่ง <tspan", "1. บอร์ดสั่ง <tspan"],
    [/การสแกนต้องใช้ขาที่เป็นเอาต์พุตได้และมี pull-up[\s\S]*?ไม่ต่อคอลัมน์ที่ 4 \(A–D\) เพื่อประหยัดขา/, () =>
      "การสแกนต้องใช้ขาที่เป็นเอาต์พุตได้และมี pull-up ภายใน ขาดิจิทัล 2–13 ของ UNO ใช้ได้ทุกขา แต่ควรเลี่ยง <strong>ขา 0 และ 1</strong> (RX/TX) ที่ใช้อัปโหลดโปรแกรมและสื่อสารกับคอมพิวเตอร์\n        บทนี้ใช้ขา 9, 8, 7, 6 เป็นแถว และ 5, 4, 3 เป็นคอลัมน์ ไม่ต่อคอลัมน์ที่ 4 (A–D) เพื่อประหยัดขา"],
    ["ไลบรารีเปิด pull-up ภายในของ ESP32 ให้แล้ว", "ไลบรารีเปิด pull-up ภายในของ UNO ให้แล้ว"],
    ["ควรจำกัดจำนวนครั้งที่ใส่ผิด (ทำในโครงงานบทที่ 29)", "ควรจำกัดจำนวนครั้งที่ใส่ผิด"],
    ["byte rowPins[ROWS] = {13, 14, 27, 26};", "byte rowPins[ROWS] = {9, 8, 7, 6};"],
    ["byte colPins[COLS] = {25, 33, 32};", "byte colPins[COLS] = {5, 4, 3};"],
    ["const int LED_OK = 22, LED_BAD = 23;", "const int LED_OK = 11, LED_BAD = 12;"],
  ],
  edit(l) {
    l.wiring.parts = ["Arduino UNO R3 + สาย USB × 1", "Keypad เมมเบรน 4×4 × 1", "LED เขียว × 1", "LED แดง × 1", "ตัวต้านทาน 220 Ω × 2", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 13"];
    const keep = l.wiring.warnings;
    l.wiring.table = [
      { device: "Keypad", pin: "R1 R2 R3 R4 C1 C2 C3 C4 (8 เส้น)", to: "h20 ถึง h27 ตามลำดับ" },
      { device: "สายแถว", pin: "ขา 9 / 8 / 7 / 6 ของ UNO", to: "j20 / j21 / j22 / j23", wire: "#e5484d" },
      { device: "สายคอลัมน์", pin: "ขา 5 / 4 / 3 ของ UNO", to: "j24 / j25 / j26 (C4 ที่ h27 ไม่ต่อ)", wire: "#2f6fd6" },
      { device: "LED แดง (รหัสผิด)", pin: "ขา 12 ของ UNO → j5", to: "220 Ω e5→f5, ขา + c5, ขา − c4 → a4 → ราง −", wire: "#e5484d" },
      { device: "LED เขียว (รหัสถูก)", pin: "ขา 11 ของ UNO → j6", to: "220 Ω e6→f6, ขา + c6, ขา − c7 → a7 → ราง −", wire: "#2fa84f" },
      { device: "สายดำ", pin: "ขา GND ของ UNO", to: "ราง − ฝั่ง a", wire: "#222222" },
    ];
    l.wiring.warnings = keep;
    Object.assign(l.quiz.questions.find((q) => q.choices?.includes("D34")), {
      q: "ขาใดของ Arduino UNO ไม่เหมาะจะใช้สแกน Keypad",
      choices: ["ขา 9", "ขา 7", "ขา 0 (RX)", "ขา 5"],
      answer: 2,
      explain: "ขา 0 และ 1 ใช้สื่อสารกับคอมพิวเตอร์ผ่าน USB ถ้าต่อ Keypad อาจอัปโหลดโปรแกรมไม่ได้และ Serial Monitor เพี้ยน",
    });
  },
});
