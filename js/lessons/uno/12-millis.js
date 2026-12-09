// ฉบับ UNO บทที่ 12 — millis() (จากบท ESP32 ที่ 14) ขา 2 และ 4 เหมือนเดิม
import base from "../14-millis.js";
import { adapt } from "./adapt.js";
import { unoSim } from "./sim-convert.js";

export default adapt(base, {
  id: "12",
  sim: unoSim(base.sim),
  replace: [
    ["ระหว่าง <code>delay(500)</code> ESP32 <strong>หยุดทำทุกอย่าง</strong> อ่านปุ่มไม่ได้ อ่านเซนเซอร์ไม่ได้ ตอบมือถือไม่ได้",
      "ระหว่าง <code>delay(500)</code> บอร์ด <strong>หยุดทำทุกอย่าง</strong> อ่านปุ่มไม่ได้ อ่านเซนเซอร์ไม่ได้ อัปเดตจอไม่ได้"],
    ["ในงาน IoT ปัญหานี้หนักขึ้นอีก เพราะบอร์ดต้องดูแลการเชื่อมต่อ Wi-Fi ตลอดเวลา", "ยิ่งโครงงานมีอุปกรณ์หลายชิ้น เช่น ปุ่ม จอ และเซนเซอร์พร้อมกัน ปัญหานี้ยิ่งชัด"],
    ["a16 (แถวของ D2)", "ขา 2 ของ UNO"],
    ["a15 (แถวของ D4)", "ขา 4 ของ UNO"],
    ["a30, a24 และ a18 (GND)", "a30, a24 และขา GND ของ UNO"],
    ["ทำให้ Wi-Fi เร็วขึ้น", "ทำให้ Serial Monitor เร็วขึ้น"],
  ],
  edit(l) {
    const i = l.principle.findIndex((b) => b.type === "callout" && b.title === "การจำลองในบทนี้");
    l.principle[i] = { type: "callout", variant: "tip", title: "ทดลองกับบอร์ดจริง",
      html: "<p>บอร์ดจริงวน loop() หลายหมื่นรอบต่อวินาที ลองเพิ่ม <code>Serial.println(millis());</code> ไว้ในเงื่อนไขของ LED A แล้วดูใน Serial Monitor ว่าตัวเลขเพิ่มทีละประมาณ 500 ตามที่ตั้งไว้ แม้ loop() จะวนเร็วกว่านั้นมาก</p>" };
  },
});
