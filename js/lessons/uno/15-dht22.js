// ฉบับ UNO บทที่ 15 — DHT22 (จากบท ESP32 ที่ 18)
// แสดงผลบนจอ LCD I²C (บทที่ 14) แทน OLED เพราะฉบับ UNO ไม่มีบท OLED • DATA ขา 4, pull-up ไป 5 V
import base from "../18-dht22.js";
import { adapt } from "./adapt.js";
import { unoSim } from "./sim-convert.js";

export default adapt(base, {
  id: "15",
  sim: unoSim(base.sim, {
    pinMap: { 21: "A4", 22: "A5" },
    // แสดงผลบนจอ LCD แทน OLED: ลำดับขา LCD = GND, VCC, SDA, SCL จึงสลับปลายสาย SDA/SCL
    edit(sim) {
      const c = sim.circuit;
      c.parts = c.parts.map((p) => (p.type === "oled" ? { id: "lcd", type: "lcd", pins: p.pins } : p));
      c.wires.find((w) => w.id === "scl").to = "a36";
      c.wires.find((w) => w.id === "sda").to = "a35";
      sim.labels.parts = { dht: "DHT22", lcd: "LCD 0x27" };
      // จอ LCD ยาวบังเซนเซอร์ → ย้าย DHT22 ไปแถว 6–9 ซึ่งว่างเพราะ UNO ไม่ได้เสียบบนเบรดบอร์ด
      const mv = (h) => h.replace(/(\D)(2[4-8])$/, (m, col, r) => col + (Number(r) - 18));
      for (const p of c.parts) if (p.id === "dht" || p.id === "rp") for (const k of ["pins", "from", "to"]) {
        if (Array.isArray(p[k])) p[k] = p[k].map(mv); else if (typeof p[k] === "string") p[k] = mv(p[k]);
      }
      for (const w of c.wires) if (["dv", "dg", "dd"].includes(w.id)) { w.from = mv(w.from); w.to = mv(w.to); }
    },
    script: {
      lineTime: 2,
      setup: [
        { line: 11, action: (s) => s.serialBegin(115200) },
        { line: 12 },
        { line: 13, action: (s) => s.lcdInit() },
        { line: 14, action: (s) => s.lcdBacklight(true) },
      ],
      loop: [
        { line: 18, action: (s) => (s.millis() - (s.vars.last ?? 0) < 2000 ? 0 : null) },
        { line: 19, action: (s) => { s.vars.last = s.millis(); } },
        { line: 21, action: (s) => { s.vars.h = s.dhtReadHum(4); } },
        { line: 22, action: (s) => { s.vars.t = s.dhtReadTemp(4); } },
        { line: 23, action: (s) => (Number.isNaN(s.vars.h) || Number.isNaN(s.vars.t) ? null : "ok") },
        { line: 24, action: (s) => s.serialPrintln("อ่าน DHT22 ไม่สำเร็จ") },
        { line: 25, action: (s) => s.lcdSetCursor(0, 0) },
        { line: 26, action: (s) => s.lcdPrint("Sensor error    ") },
        { line: 27, action: () => 0 },
        { line: 29, label: "ok", action: (s) => s.serialPrint("T=") },
        { line: 30, action: (s) => s.serialPrint(s.vars.t.toFixed(1)) },
        { line: 31, action: (s) => s.serialPrint(" C  H=") },
        { line: 32, action: (s) => s.serialPrint(s.vars.h.toFixed(1)) },
        { line: 33, action: (s) => s.serialPrintln(" %") },
        { line: 34, action: (s) => s.lcdSetCursor(0, 0) },
        { line: 35, action: (s) => s.lcdPrint("Temp: ") },
        { line: 36, action: (s) => s.lcdPrint(s.vars.t.toFixed(1)) },
        { line: 37, action: (s) => s.lcdPrint(" C   ") },
        { line: 38, action: (s) => s.lcdSetCursor(0, 1) },
        { line: 39, action: (s) => s.lcdPrint("Humi: ") },
        { line: 40, action: (s) => s.lcdPrint(s.vars.h.toFixed(1)) },
        { line: 41, action: (s) => s.lcdPrint(" %   ") },
      ],
    },
  }),
  replace: [
    ["แล้วแสดงผลบนจอ OLED", "แล้วแสดงผลบนจอ LCD"],
    ["ตัวต้านทาน 10 kΩ ดึงสายข้อมูลขึ้น 3.3 V", "ตัวต้านทาน 10 kΩ ดึงสายข้อมูลขึ้น 5 V"],
    [">3V3</text>", ">5V</text>"],
    ["ลองติ๊ก \"ถอดสาย DATA\" ในฉากจำลองเพื่อดูผล", "ลองดึงสาย DATA ออกขณะโปรแกรมทำงาน แล้วดูข้อความใน Serial Monitor และบนจอ"],
    ["DHT22 ส่งข้อมูลให้ ESP32 ด้วยวิธีใด", "DHT22 ส่งข้อมูลให้ Arduino ด้วยวิธีใด"],
    ["เปลี่ยนไลบรารีเป็น OLED", "เปลี่ยนไลบรารีจอ LCD"],
    ["เปลี่ยนขาเป็น GPIO 34 เท่านั้น", "เปลี่ยนขาเป็น A0 เท่านั้น"],
  ],
  code: {
    filename: "dht22_lcd.ino",
    source: `// บทที่ 15: เครื่องวัดอุณหภูมิและความชื้น (Arduino UNO + LCD I2C)
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);   // จอ LCD จากบทที่ 14
DHT dht(4, DHT22);                    // ขาข้อมูล D4, รุ่น DHT22
unsigned long lastRead = 0;

void setup() {
  Serial.begin(115200);
  dht.begin();
  lcd.init();
  lcd.backlight();
}

void loop() {
  if (millis() - lastRead < 2000) return;   // DHT22 อ่านได้ทุก 2 วินาที
  lastRead = millis();

  float h = dht.readHumidity();
  float t = dht.readTemperature();
  if (isnan(h) || isnan(t)) {               // อ่านไม่สำเร็จ
    Serial.println("อ่าน DHT22 ไม่สำเร็จ");
    lcd.setCursor(0, 0);
    lcd.print("Sensor error    ");
    return;
  }
  Serial.print("T=");
  Serial.print(t, 1);
  Serial.print(" C  H=");
  Serial.print(h, 1);
  Serial.println(" %");
  lcd.setCursor(0, 0);
  lcd.print("Temp: ");
  lcd.print(t, 1);
  lcd.print(" C   ");
  lcd.setCursor(0, 1);
  lcd.print("Humi: ");
  lcd.print(h, 1);
  lcd.print(" %   ");
}`,
    notes: {
      3: "ไลบรารี <strong>LiquidCrystal I2C</strong> ตัวเดียวกับบทที่ 14",
      4: "ไลบรารี <strong>DHT sensor library</strong> ของ Adafruit",
      6: "สร้างออบเจกต์จอ แอดเดรส 0x27 (ถ้าจอไม่แสดงผลลอง 0x3F)",
      7: "สร้างออบเจกต์เซนเซอร์: ขาข้อมูลและรุ่น ใช้กับ DHT11 ได้โดยเปลี่ยนเป็น <code>DHT11</code>",
      12: "<code>begin()</code> เริ่มต้นการสื่อสารกับเซนเซอร์",
      18: "ยังไม่ครบ 2 วินาที → <code>return</code> ออกจาก loop() ทันที แล้วบอร์ดจะเริ่ม loop() รอบใหม่ — ไม่มีการหยุดรอ",
      19: "จดเวลาที่อ่านครั้งนี้",
      21: "อ่านความชื้นเป็นเปอร์เซ็นต์ (float)",
      22: "อ่านอุณหภูมิเป็นองศาเซลเซียส ถ้าต้องการฟาเรนไฮต์ใช้ <code>readTemperature(true)</code>",
      23: "<code>isnan()</code> ตรวจว่าเป็น NaN หรือไม่ — ถ้าสายหลุดจะเข้าเงื่อนไขนี้",
      26: "แสดงข้อความผิดพลาดบนจอด้วย แล้วออกจาก loop() ไม่ให้ค่าผิดไปแสดง",
      29: "UNO ไม่มี <code>Serial.printf()</code> จึงพิมพ์ทีละส่วน",
      30: "<code>print(t, 1)</code> พิมพ์ทศนิยม 1 ตำแหน่ง",
      34: "เขียนทับบรรทัดบนทุกครั้ง ไม่เรียก <code>lcd.clear()</code> เพื่อไม่ให้จอกะพริบ",
      37: "เว้นวรรคท้ายลบตัวอักษรที่ค้างจากค่าครั้งก่อน (หลักการเดียวกับบทที่ 14)",
      38: "บรรทัดล่างแสดงความชื้น",
    },
  },
  edit(l) {
    l.wiring.parts = ["Arduino UNO R3 + สาย USB × 1", "DHT22 × 1", "ตัวต้านทาน 10 kΩ × 1", "จอ LCD 16×2 พร้อมบอร์ด I²C × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 6", "สายจัมเปอร์ตัวเมีย–ตัวผู้ × 4"];
    l.wiring.table = [
      { device: "สายแดง / ดำ", pin: "ขา 5V / GND ของ UNO", to: "ราง + / ราง − ฝั่ง a", wire: "#e5484d" },
      { device: "DHT22", pin: "VCC, DATA, NC, GND", to: "c6, c7, c8, c9" },
      { device: "สายแดง / ดำ", pin: "a6 (VCC) / a9 (GND)", to: "ราง + / ราง −", wire: "#e5484d" },
      { device: "ตัวต้านทาน 10 kΩ", pin: "จาก DATA", to: "b7 → ราง + (pull-up)" },
      { device: "สายเขียว", pin: "ขา 4 ของ UNO", to: "e7 (DATA)", wire: "#2fa84f" },
      { device: "จอ LCD", pin: "GND, VCC, SDA, SCL", to: "c33, c34, c35, c36" },
      { device: "สายดำ / แดง", pin: "a33 / a34", to: "ราง − / ราง +", wire: "#222222" },
      { device: "สายน้ำเงิน / เหลือง", pin: "ขา A4 / A5 ของ UNO", to: "a35 (SDA) / a36 (SCL)", wire: "#2f6fd6" },
    ];
    const q = l.quiz.questions[0];
    q.choices = q.choices.map((c) => (c === "Wi-Fi" ? "คลื่นวิทยุ" : c));
  },
});
