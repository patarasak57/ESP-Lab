// ฉบับ UNO บทที่ 18 — PIR (จากบท ESP32 ที่ 21) OUT → ขา 2, LED ขา 6, ไฟเลี้ยงจากขา 5V
import base from "../21-pir.js";
import { adapt } from "./adapt.js";
import { unoSim } from "./sim-convert.js";

export default adapt(base, {
  id: "18",
  sim: unoSim(base.sim, { merge: { shift: 0 }, pinMap: { 27: 2, 25: 6 } }),
  replace: [
    ["ไฟเลี้ยง <strong>5 V</strong> (5–20 V) จึงต่อจากขา VIN", "ไฟเลี้ยง <strong>5 V</strong> (5–20 V) จึงต่อจากขา 5V ของ UNO"],
    ["เอาต์พุต <strong>3.3 V</strong> ต่อเข้าขา GPIO ได้โดยตรง ไม่ต้องแบ่งแรงดัน", "เอาต์พุต <strong>3.3 V</strong> ต่อเข้าขาดิจิทัลได้โดยตรง UNO อ่านเป็น HIGH ได้เพราะเกณฑ์ HIGH อยู่ที่ราว 3 V ขึ้นไป"],
    [/<li><strong>สัญญาณรบกวนจาก Wi-Fi:<\/strong>[\s\S]*?<\/li>/, () => "<li><strong>สัญญาณรบกวนจากสายไฟ:</strong> สายยาวหรือมอเตอร์ที่อยู่ใกล้โมดูลอาจทำให้จับผิด ให้จัดสายให้สั้นและวางห่างจากอุปกรณ์กำลังสูง</li>"],
    ["const int PIR_PIN = 27;", "const int PIR_PIN = 2; "],
    ["const int LED_PIN = 25;", "const int LED_PIN = 6; "],
    ["ในงานจริงให้เปิดบรรทัดนี้ ในการจำลองเว้นไว้เพื่อไม่ต้องรอ", "ในงานจริงให้เปิดบรรทัดนี้ ระหว่างทดลองปิดไว้ได้เพื่อไม่ต้องรอ แต่ช่วงแรกหลังเปิดเครื่อง PIR อาจจับผิดได้"],
    ["OUT เป็น 3.3 V จึงต่อเข้า ESP32 ได้เลย แต่ไฟเลี้ยงต้อง 5 V ขึ้นไป", "OUT เป็น 3.3 V ซึ่ง UNO อ่านเป็น HIGH ได้ ส่วนไฟเลี้ยงต้อง 5 V ขึ้นไป"],
    ["ใช้ขา GPIO 27", "ใช้ขา 2"],
  ],
  edit(l) {
    l.wiring.parts = ["Arduino UNO R3 + สาย USB × 1", "PIR HC-SR501 × 1", "LED × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 6"];
    l.wiring.table = [
      { device: "PIR", pin: "VCC / OUT / GND", to: "h26 / h27 / h28" },
      { device: "สายแดง", pin: "ขา 5V ของ UNO", to: "j26 (VCC)", wire: "#e5484d" },
      { device: "สายเหลือง", pin: "ขา 2 ของ UNO", to: "j27 (OUT)", wire: "#f2c21b" },
      { device: "สายดำ", pin: "j28 (GND)", to: "ราง − ฝั่ง j", wire: "#222222" },
      { device: "ตัวต้านทาน 220 Ω", pin: "คร่อมร่องกลาง", to: "e12 → f12" },
      { device: "LED", pin: "ขายาว (+) / ขาสั้น (−)", to: "h12 / h11 แล้ว j11 → ราง −" },
      { device: "สายส้ม", pin: "ขา 6 ของ UNO", to: "a12", wire: "#f08a24" },
      { device: "สายดำ", pin: "ขา GND ของ UNO", to: "ราง − ฝั่ง j", wire: "#222222" },
    ];
  },
});
