// ฉบับ UNO บทที่ 15 — DHT11 (จากบท ESP32 ที่ 18 ซึ่งใช้ DHT22)
// ใช้ DHT11 ตามชุดคิตของห้องแล็บ: ความละเอียด 1 °C / 1% จึงแสดงผลเป็นจำนวนเต็ม
// แสดงผลบนจอ LCD I²C (บทที่ 14) แทน OLED เพราะฉบับ UNO ไม่มีบท OLED • DATA ขา 4, pull-up ไป 5 V
// ข้อความที่ต้องคงเป็น "DHT22" เขียนเป็น DHT_22 ก่อน (กันการแทนทั้งบท) แล้ว edit() แปลงกลับ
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
      sim.labels.parts = { dht: "DHT11", lcd: "LCD 0x27" };
      c.parts.find((p) => p.type === "dht").model = "DHT11";
      // DHT11 ละเอียด 1 °C / 1% → แถบเลื่อนทีละ 1
      for (const inp of sim.inputs) if (inp.type === "slider") inp.step = 1;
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
        { line: 24, action: (s) => s.serialPrintln("อ่าน DHT11 ไม่สำเร็จ") },
        { line: 25, action: (s) => s.lcdSetCursor(0, 0) },
        { line: 26, action: (s) => s.lcdPrint("Sensor error    ") },
        { line: 27, action: () => 0 },
        { line: 29, label: "ok", action: (s) => s.serialPrint("T=") },
        { line: 30, action: (s) => s.serialPrint(s.vars.t.toFixed(0)) },
        { line: 31, action: (s) => s.serialPrint(" C  H=") },
        { line: 32, action: (s) => s.serialPrint(s.vars.h.toFixed(0)) },
        { line: 33, action: (s) => s.serialPrintln(" %") },
        { line: 34, action: (s) => s.lcdSetCursor(0, 0) },
        { line: 35, action: (s) => s.lcdPrint("Temp: ") },
        { line: 36, action: (s) => s.lcdPrint(s.vars.t.toFixed(0)) },
        { line: 37, action: (s) => s.lcdPrint(" C   ") },
        { line: 38, action: (s) => s.lcdSetCursor(0, 1) },
        { line: 39, action: (s) => s.lcdPrint("Humi: ") },
        { line: 40, action: (s) => s.lcdPrint(s.vars.h.toFixed(0)) },
        { line: 41, action: (s) => s.lcdPrint(" %   ") },
      ],
    },
  }),
  title: "DHT11 วัดอุณหภูมิและความชื้น",
  replace: [
    // เปลี่ยนรุ่นเป็น DHT11 (ข้อความเฉพาะก่อน แล้วค่อยแทนทั้งบทในข้อสุดท้าย)
    ["<th>DHT11</th><th>DHT22 (บทนี้)</th>", "<th>DHT11 (บทนี้ ชุดคิต)</th><th>DHT_22</th>"],
    ["โค้ดในบทนี้ใช้กับ DHT11 ได้ด้วย แค่เปลี่ยน <code>DHT22</code> เป็น <code>DHT11</code>",
      "DHT11 ราคาถูกและพอสำหรับงานในห้องหรือโรงเรือน แต่ละเอียดแค่ทีละ 1 °C และ 1% บทนี้จึงแสดงผลเป็นจำนวนเต็ม ถ้ามี DHT_22 ใช้โค้ดเดียวกันได้ แค่เปลี่ยน <code>DHT11</code> เป็น <code>DHT_22</code> และพิมพ์ทศนิยม 1 ตำแหน่ง"],
    ["DHT22 ใช้เวลาวัดนาน <strong>อ่านถี่กว่าทุก 2 วินาทีไม่ได้</strong>",
      "DHT11 วัดค่าใหม่ได้ราววินาทีละครั้ง แต่ไลบรารีของ Adafruit <strong>คืนค่าเดิมถ้าเรียกถี่กว่าทุก 2 วินาที</strong>"],
    ['style="fill:#f4f4ef;stroke:var(--text-2)"', 'style="fill:#8cc3ef;stroke:var(--text-2)"'],
    ["ถ้าซื้อ DHT22 แบบติดบนแผ่น PCB (มี 3 ขา: +, OUT, −) ส่วนใหญ่มีตัวต้านทาน", "DHT11 ในชุดคิตส่วนใหญ่ติดบนแผ่น PCB (มี 3 ขา: +, OUT, − หรือ S, +, −) ซึ่งมีตัวต้านทาน"],
    ["แล้วแสดงผลบนจอ OLED", "แล้วแสดงผลบนจอ LCD"],
    ["ตัวต้านทาน 10 kΩ ดึงสายข้อมูลขึ้น 3.3 V", "ตัวต้านทาน 10 kΩ ดึงสายข้อมูลขึ้น 5 V"],
    [">3V3</text>", ">5V</text>"],
    ["ลองติ๊ก \"ถอดสาย DATA\" ในฉากจำลองเพื่อดูผล", "ลองดึงสาย DATA ออกขณะโปรแกรมทำงาน แล้วดูข้อความใน Serial Monitor และบนจอ"],
    ["DHT22 ส่งข้อมูลให้ ESP32 ด้วยวิธีใด", "DHT22 ส่งข้อมูลให้ Arduino ด้วยวิธีใด"],
    ["เปลี่ยนไลบรารีเป็น OLED", "เปลี่ยนไลบรารีจอ LCD"],
    ["เปลี่ยนขาเป็น GPIO 34 เท่านั้น", "เปลี่ยนขาเป็น A0 เท่านั้น"],
    [/DHT22/, "DHT11"],
  ],
  code: {
    filename: "dht11_lcd.ino",
    source: `// บทที่ 15: เครื่องวัดอุณหภูมิและความชื้น DHT11 (Arduino UNO + LCD I2C)
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);   // จอ LCD จากบทที่ 14
DHT dht(4, DHT11);                    // ขาข้อมูล D4, รุ่น DHT11
unsigned long lastRead = 0;

void setup() {
  Serial.begin(115200);
  dht.begin();
  lcd.init();
  lcd.backlight();
}

void loop() {
  if (millis() - lastRead < 2000) return;   // ไลบรารีอ่านค่าใหม่ได้ทุก 2 วินาที
  lastRead = millis();

  float h = dht.readHumidity();
  float t = dht.readTemperature();
  if (isnan(h) || isnan(t)) {               // อ่านไม่สำเร็จ
    Serial.println("อ่าน DHT11 ไม่สำเร็จ");
    lcd.setCursor(0, 0);
    lcd.print("Sensor error    ");
    return;
  }
  Serial.print("T=");
  Serial.print(t, 0);
  Serial.print(" C  H=");
  Serial.print(h, 0);
  Serial.println(" %");
  lcd.setCursor(0, 0);
  lcd.print("Temp: ");
  lcd.print(t, 0);
  lcd.print(" C   ");
  lcd.setCursor(0, 1);
  lcd.print("Humi: ");
  lcd.print(h, 0);
  lcd.print(" %   ");
}`,
    notes: {
      3: "ไลบรารี <strong>LiquidCrystal I2C</strong> ตัวเดียวกับบทที่ 14",
      4: "ไลบรารี <strong>DHT sensor library</strong> ของ Adafruit",
      6: "สร้างออบเจกต์จอ แอดเดรส 0x27 (ถ้าจอไม่แสดงผลลอง 0x3F)",
      7: "สร้างออบเจกต์เซนเซอร์: ขาข้อมูลและรุ่น ถ้าใช้ DHT22 ให้เปลี่ยนเป็น <code>DHT22</code>",
      12: "<code>begin()</code> เริ่มต้นการสื่อสารกับเซนเซอร์",
      18: "ไลบรารีคืนค่าเดิมถ้าอ่านถี่กว่า 2 วินาที จึงเว้นช่วงเท่านี้ ยังไม่ครบ 2 วินาที → <code>return</code> ออกจาก loop() ทันที แล้วบอร์ดจะเริ่ม loop() รอบใหม่ — ไม่มีการหยุดรอ",
      19: "จดเวลาที่อ่านครั้งนี้",
      21: "อ่านความชื้นเป็นเปอร์เซ็นต์ (float)",
      22: "อ่านอุณหภูมิเป็นองศาเซลเซียส ถ้าต้องการฟาเรนไฮต์ใช้ <code>readTemperature(true)</code>",
      23: "<code>isnan()</code> ตรวจว่าเป็น NaN หรือไม่ — ถ้าสายหลุดจะเข้าเงื่อนไขนี้",
      26: "แสดงข้อความผิดพลาดบนจอด้วย แล้วออกจาก loop() ไม่ให้ค่าผิดไปแสดง",
      29: "UNO ไม่มี <code>Serial.printf()</code> จึงพิมพ์ทีละส่วน",
      30: "<code>print(t, 0)</code> ไม่พิมพ์ทศนิยม เพราะ DHT11 ละเอียดแค่ 1 °C (ถ้าใช้ DHT22 เปลี่ยนเป็น 1)",
      34: "เขียนทับบรรทัดบนทุกครั้ง ไม่เรียก <code>lcd.clear()</code> เพื่อไม่ให้จอกะพริบ",
      37: "เว้นวรรคท้ายลบตัวอักษรที่ค้างจากค่าครั้งก่อน (หลักการเดียวกับบทที่ 14)",
      38: "บรรทัดล่างแสดงความชื้น",
    },
  },
  edit(l) {
    // คืนคำว่า DHT22 ในจุดที่ตั้งใจเปรียบเทียบ (เขียนเป็น DHT_22 ไว้กันการแทนทั้งบท)
    const back = (v) => (typeof v === "string" ? v.split("DHT_22").join("DHT22")
      : Array.isArray(v) ? v.map(back)
      : v && typeof v === "object" ? (Object.keys(v).forEach((k) => { v[k] = back(v[k]); }), v) : v);
    for (const k of ["principle", "wiring", "quiz", "objectives"]) l[k] = back(l[k]);

    l.wiring.parts = ["Arduino UNO R3 + สาย USB × 1", "DHT11 (แบบ 4 ขา หรือโมดูล 3 ขา) × 1", "ตัวต้านทาน 10 kΩ × 1 (ไม่ต้องใช้ถ้าเป็นโมดูล)", "จอ LCD 16×2 พร้อมบอร์ด I²C × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 6", "สายจัมเปอร์ตัวเมีย–ตัวผู้ × 4"];
    l.wiring.table = [
      { device: "สายแดง / ดำ", pin: "ขา 5V / GND ของ UNO", to: "ราง + / ราง − ฝั่ง a", wire: "#e5484d" },
      { device: "DHT11", pin: "VCC, DATA, NC, GND", to: "c6, c7, c8, c9" },
      { device: "สายแดง / ดำ", pin: "a6 (VCC) / a9 (GND)", to: "ราง + / ราง −", wire: "#e5484d" },
      { device: "ตัวต้านทาน 10 kΩ", pin: "จาก DATA", to: "b7 → ราง + (pull-up)" },
      { device: "สายเขียว", pin: "ขา 4 ของ UNO", to: "e7 (DATA)", wire: "#2fa84f" },
      { device: "จอ LCD", pin: "GND, VCC, SDA, SCL", to: "c33, c34, c35, c36" },
      { device: "สายดำ / แดง", pin: "a33 / a34", to: "ราง − / ราง +", wire: "#222222" },
      { device: "สายน้ำเงิน / เหลือง", pin: "ขา A4 / A5 ของ UNO", to: "a35 (SDA) / a36 (SCL)", wire: "#2f6fd6" },
    ];
    l.wiring.warnings.unshift({
      variant: "tip",
      title: "ถ้า DHT11 เป็นโมดูล 3 ขา",
      html: "<p>ไม่ต้องใช้ตัวต้านทาน 10 kΩ เพราะมีบนแผ่นแล้ว ต่อขา <strong>+</strong> → 5V, <strong>OUT</strong> (หรือ <strong>S</strong>) → ขา 4, <strong>−</strong> → GND ด้วยสายตัวเมีย–ตัวผู้ ลำดับขาแต่ละยี่ห้อไม่เหมือนกัน ให้อ่านตัวอักษรบนแผ่นก่อนต่อทุกครั้ง โค้ดเหมือนเดิมทุกบรรทัด</p>",
    });

    const q = l.quiz.questions;
    q[0].choices = q[0].choices.map((c) => (c === "Wi-Fi" ? "คลื่นวิทยุ" : c));
    Object.assign(q[1], {
      q: "โค้ดในบทนี้อ่านค่า DHT11 ทุก 2 วินาที เพราะอะไร",
      choices: ["DHT11 ต้องอุ่นเครื่อง 2 วินาทีทุกครั้ง", "ไลบรารีคืนค่าเดิมถ้าเรียกถี่กว่าทุก 2 วินาที", "จอ LCD แสดงผลได้ช้า", "UNO อ่านขาดิจิทัลได้ทุก 2 วินาที"],
      answer: 1,
      explain: "ไลบรารี DHT ของ Adafruit จำค่าครั้งก่อนไว้และคืนค่าเดิมถ้าเรียกถี่กว่า 2 วินาที อ่านถี่กว่านี้จึงไม่ได้ค่าใหม่",
    });
    q.push({
      type: "mcq",
      q: "ข้อใดเป็นข้อจำกัดของ DHT11 เมื่อเทียบกับ DHT22",
      choices: ["ส่งข้อมูลเป็นแอนะล็อก", "วัดได้แค่ 0–50 °C และละเอียดทีละ 1 °C", "ต้องใช้ไฟ 12 V", "ต่อกับ Arduino UNO ไม่ได้"],
      answer: 1,
      explain: "DHT11 วัด 0–50 °C (±2 °C) ความชื้น 20–80% ละเอียด 1 หน่วย ส่วน DHT22 วัดได้กว้างและละเอียดกว่า",
    });
    const last = q.find((x) => x.q.startsWith("ถ้าต้องการใช้โค้ดนี้กับ"));
    Object.assign(last, {
      q: "ถ้าต้องการใช้โค้ดนี้กับ DHT22 ต้องแก้ตรงไหน",
      choices: ["เปลี่ยน DHT dht(4, DHT11) เป็น DHT dht(4, DHT22)", "เปลี่ยนไลบรารีจอ LCD", "เปลี่ยนขาเป็น A0 เท่านั้น", "ใช้ไม่ได้เลย"],
    });
  },
});
