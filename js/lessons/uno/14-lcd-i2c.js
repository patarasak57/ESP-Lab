// ฉบับ UNO บทที่ 14 — จอ LCD I²C (จากบท ESP32 ที่ 16) SDA = A4, SCL = A5, ไฟ 5V ตรงจากบอร์ด
import base from "../16-lcd-i2c.js";
import { adapt } from "./adapt.js";
import { unoSim } from "./sim-convert.js";

export default adapt(base, {
  id: "14",
  sim: unoSim(base.sim, { merge: { shift: 0 }, pinMap: { 21: "A4", 22: "A5" }, text: [["Hello, ESP32!", "Hello, Arduino!"]] }),
  replace: [
    ["ต่อจอ LCD แบบ I²C เข้ากับ ESP32 และหาแอดเดรสของจอได้", "ต่อจอ LCD แบบ I²C เข้ากับ Arduino UNO และหาแอดเดรสของจอได้"],
    ["— ESP32 ใช้ <strong>GPIO 21 = SDA, GPIO 22 = SCL</strong> เป็นค่าเริ่มต้น", "— UNO ใช้ <strong>A4 = SDA, A5 = SCL</strong> (มีขา SDA/SCL ซ้ำที่หัวต่อข้างขา AREF ด้วย ต่อที่ไหนก็ได้)"],
    ["<li>ESP32 เป็น <em>ผู้สั่ง</em> (controller)", "<li>บอร์ด Arduino เป็น <em>ผู้สั่ง</em> (controller)"],
    ["บัส I2C ต่อ ESP32 กับอุปกรณ์หลายตัว", "บัส I2C ต่อ Arduino UNO กับอุปกรณ์หลายตัว"],
    [">ESP32</text>", ">UNO R3</text>"],
    [">21 SDA · 22 SCL</text>", ">A4 SDA · A5 SCL</text>"],
    ["// เริ่มต้นจอ (ใช้ SDA = 21, SCL = 22)", "// เริ่มต้นจอ (ใช้ SDA = A4, SCL = A5)"],
    ["lcd.print(\"Hello, ESP32!\");", "lcd.print(\"Hello, Arduino!\");"],
    ["ESP32 ส่งข้อมูลพร้อมกันทุกตัว", "บอร์ดส่งข้อมูลพร้อมกันทุกตัว"],
    ["ESP32 เรียกแอดเดรสก่อนส่งข้อมูล", "บอร์ดเรียกแอดเดรสก่อนส่งข้อมูล"],
    ["จะกลายเป็นตัวอักษรแปลก ๆ (ในฉากจำลองแสดงเป็น ?)", "จะกลายเป็นตัวอักษรแปลก ๆ"],
  ],
  edit(l) {
    l.wiring.parts = ["Arduino UNO R3 + สาย USB × 1", "จอ LCD 16×2 พร้อมบอร์ด I²C (PCF8574) × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 6"];
    l.wiring.table = [
      { device: "จอ LCD", pin: "GND, VCC, SDA, SCL", to: "c22, c23, c24, c25" },
      { device: "สายดำ", pin: "a22 (GND จอ)", to: "ราง − ฝั่ง a", wire: "#222222" },
      { device: "สายดำ", pin: "ขา GND ของ UNO", to: "ราง − ฝั่ง a", wire: "#222222" },
      { device: "สายแดง", pin: "ขา 5V ของ UNO", to: "a23 (VCC จอ)", wire: "#e5484d" },
      { device: "สายน้ำเงิน", pin: "ขา A4 (SDA) ของ UNO", to: "a24", wire: "#2f6fd6" },
      { device: "สายเหลือง", pin: "ขา A5 (SCL) ของ UNO", to: "a25", wire: "#f2c21b" },
    ];
    l.wiring.warnings = [
      { variant: "tip", title: "จอ LCD ใช้ไฟ 5 V ตรงกับ UNO", html: "<p>ต่อ VCC ของจอกับขา 5V ของ UNO ได้เลย และสาย SDA/SCL ก็เป็นระดับ 5 V เท่ากัน ไม่ต้องใช้วงจรแปลงระดับแรงดันแบบที่ ESP32 ต้องระวัง</p>" },
      l.wiring.warnings.find((w) => w.title.startsWith("สลับ SDA")),
      { variant: "warn", title: "เมื่อใช้ A4/A5 เป็น I²C แล้ว", html: "<p>ขา A4 และ A5 จะใช้อ่านค่าแอนะล็อกไม่ได้ ถ้าโครงงานมีเซนเซอร์แอนะล็อกด้วย ให้ใช้ A0–A3</p>" },
    ].filter(Boolean);
    Object.assign(l.quiz.questions[0], {
      q: "บน Arduino UNO ขาของบัส I²C คือข้อใด",
      choices: ["SDA = A4, SCL = A5", "SDA = A5, SCL = A4", "SDA = 0, SCL = 1", "SDA = 2, SCL = 3"],
      answer: 0,
      explain: "UNO ใช้ A4 เป็น SDA และ A5 เป็น SCL (ขา SDA/SCL ข้างขา AREF ต่อถึงกันกับ A4/A5)",
    });
  },
});
