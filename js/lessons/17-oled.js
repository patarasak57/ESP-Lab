// บทที่ 17 — จอ OLED 128×64
const drawFrame = (s, percent) => {
  s.oledClear();
  s.oledTextSize(1); s.oledCursor(0, 0); s.oledPrint("VR level");
  s.oledTextSize(3); s.oledCursor(0, 16); s.oledPrint(percent); s.oledPrint("%");
  s.oledRect(0, 48, 128, 14, false);
  s.oledRect(2, 50, Math.trunc((percent * 124) / 100), 10, true);
};

export default {
  id: "17",
  category: "display",
  title: "จอ OLED 128×64",
  subtitle: "วาดตัวหนังสือ กราฟแท่ง และรูปทรงบนจอพิกเซล",
  icon: "🖥️",
  duration: 50,
  objectives: [
    "อธิบายความต่างของจอ OLED กับจอ LCD ตัวอักษรได้",
    "ระบุตำแหน่งพิกเซลด้วยพิกัด (x, y) บนจอ 128×64 ได้",
    "อธิบายหลักการวาดลงหน่วยความจำก่อนแล้วจึงส่งขึ้นจอด้วย display() ได้",
    "แสดงค่าจากเซนเซอร์เป็นตัวเลขและกราฟแท่งบนจอ OLED ได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>OLED: จอพิกเซลที่สว่างในตัว</h2>
        <p>จอ OLED 0.96" ประกอบด้วยจุดเล็ก ๆ <strong>128 × 64 = 8,192 พิกเซล</strong> แต่ละจุดเปล่งแสงเองได้ จึงไม่ต้องมีไฟพื้นหลัง
        สีดำจึงดำสนิท ตัวอักษรคมชัด และวาดได้ทั้งตัวหนังสือหลายขนาด กราฟ เส้น วงกลม ไอคอน</p>
        <div class="table-wrap"><table class="data">
          <thead><tr><th></th><th>LCD 16×2 (บทที่ 16)</th><th>OLED 128×64 (บทนี้)</th></tr></thead>
          <tbody>
            <tr><td>แสดงผล</td><td>ตัวอักษร 32 ช่อง</td><td>พิกเซลอิสระ 8,192 จุด</td></tr>
            <tr><td>กราฟิก</td><td>ไม่ได้</td><td>ได้ (เส้น, กรอบ, วงกลม, รูปภาพ)</td></tr>
            <tr><td>ไฟเลี้ยง</td><td>5 V</td><td>3.3 V ได้ (ต่อกับ ESP32 ตรง ๆ)</td></tr>
            <tr><td>ขนาด</td><td>ใหญ่ อ่านไกลได้</td><td>เล็ก คมชัด ประหยัดไฟ</td></tr>
            <tr><td>แอดเดรส I²C</td><td>0x27 / 0x3F</td><td>0x3C (บางรุ่น 0x3D)</td></tr>
          </tbody>
        </table></div>`,
    },
    {
      type: "figure",
      caption: "พิกัดบนจอ: มุมซ้ายบนคือ (0, 0) แกน x ไปทางขวาถึง 127, แกน y ลงล่างถึง 63 (ตรงข้ามกับกราฟในวิชาคณิตศาสตร์)",
      svg: `
<svg viewBox="0 0 600 270" width="600" role="img" aria-label="ระบบพิกัดของจอ OLED 128 คูณ 64">
  <rect x="60" y="30" width="384" height="192" rx="4" fill="#05070a" stroke="var(--border-strong)" stroke-width="2"/>
  <g stroke="#1d2a3a" stroke-width="1">${Array.from({ length: 16 }, (_, i) => `<line x1="${60 + i * 24}" y1="30" x2="${60 + i * 24}" y2="222"/>`).join("")}${Array.from({ length: 8 }, (_, i) => `<line x1="60" y1="${30 + i * 24}" x2="444" y2="${30 + i * 24}"/>`).join("")}</g>
  <rect x="60" y="174" width="384" height="42" fill="none" stroke="#96dcff" stroke-width="3"/>
  <rect x="66" y="180" width="210" height="30" fill="#96dcff"/>
  <text x="66" y="60" style="font:700 22px var(--font-mono);fill:#96dcff">VR level</text>
  <text x="66" y="140" style="font:700 54px var(--font-mono);fill:#96dcff">55%</text>
  <circle cx="60" cy="30" r="6" fill="#ff5a5a"/>
  <text x="50" y="22" text-anchor="end" style="font:600 13px var(--font-mono);fill:var(--danger)">(0, 0)</text>
  <circle cx="444" cy="222" r="6" fill="#ff5a5a"/>
  <text x="452" y="240" style="font:600 13px var(--font-mono);fill:var(--danger)">(127, 63)</text>
  <path d="M470 30 L540 30" stroke="var(--text-2)" stroke-width="2" marker-end="url(#ax)"/>
  <path d="M470 30 L470 100" stroke="var(--text-2)" stroke-width="2" marker-end="url(#ax)"/>
  <defs><marker id="ax" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--text-2)"/></marker></defs>
  <text x="545" y="35" style="font:600 13px var(--font-mono);fill:var(--text)">x</text>
  <text x="465" y="118" style="font:600 13px var(--font-mono);fill:var(--text)">y</text>
  <text x="252" y="258" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">กรอบกราฟ: drawRect(0, 48, 128, 14) • แท่ง: fillRect(2, 50, ความยาว, 10)</text>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>วาดในหน่วยความจำก่อน แล้วค่อยส่งขึ้นจอ</h2>
        <p>ไลบรารี Adafruit SSD1306 เก็บภาพทั้งจอไว้ในหน่วยความจำ (buffer) คำสั่งวาดทุกคำสั่ง เช่น <code>print()</code>,
        <code>drawRect()</code> แก้ไขเฉพาะภาพใน buffer <strong>จอจริงยังไม่เปลี่ยน</strong> จนกว่าจะเรียก
        <code>display.display()</code> จึงส่งภาพทั้งเฟรมขึ้นจอทีเดียว ทำให้ภาพไม่กะพริบระหว่างวาด
        (สังเกตในฉากจำลอง: ภาพบนจอเปลี่ยนเฉพาะตอนถึงบรรทัด <code>display()</code>)</p>
        <h2>คำสั่งวาดที่ใช้บ่อย</h2>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>คำสั่ง</th><th>ผลลัพธ์</th></tr></thead>
          <tbody>
            <tr><td class="pin">clearDisplay()</td><td>ล้างภาพใน buffer ให้ดำทั้งหมด</td></tr>
            <tr><td class="pin">setTextSize(n)</td><td>ขนาดตัวอักษร: 1 = 6×8 พิกเซล, 2 = 12×16, 3 = 18×24</td></tr>
            <tr><td class="pin">setCursor(x, y)</td><td>ตำแหน่งมุมซ้ายบนของตัวอักษรถัดไป</td></tr>
            <tr><td class="pin">drawRect / fillRect(x, y, w, h, สี)</td><td>กรอบสี่เหลี่ยม / สี่เหลี่ยมทึบ</td></tr>
            <tr><td class="pin">drawLine(x0, y0, x1, y1, สี)</td><td>เส้นตรง</td></tr>
            <tr><td class="pin">drawCircle / fillCircle(x, y, r, สี)</td><td>วงกลม</td></tr>
            <tr><td class="pin">display()</td><td>ส่งภาพจาก buffer ขึ้นจอจริง</td></tr>
          </tbody>
        </table></div>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "ติดตั้งไลบรารี",
      html: "<p>ใน Library Manager ค้นหาและติดตั้ง <strong>Adafruit SSD1306</strong> (ระบบจะถามให้ติดตั้ง <strong>Adafruit GFX</strong> ด้วย ให้กด Install All) ถ้าต้องการแสดงภาษาไทย ลองไลบรารี <strong>U8g2</strong> ซึ่งมีฟอนต์ที่รองรับอักษรหลายภาษา</p>",
    },
    {
      type: "callout",
      variant: "warn",
      title: "จอไม่ติดเลย?",
      html: "<p>ตรวจแอดเดรสด้วย I²C Scanner (บทที่ 16) — ถ้าได้ 0x3D ให้แก้ใน <code>display.begin()</code> และตรวจลำดับขา: จอแต่ละยี่ห้อเรียงขาไม่เหมือนกัน (บางรุ่นเป็น VCC, GND, SCL, SDA) ให้อ่านตัวหนังสือบนบอร์ดจอทุกครั้ง</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "จอ OLED 0.96\" 128×64 I²C × 1", "VR 10 kΩ × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 9"],
    table: [
      { device: "สายแดง", pin: "a19 (3V3)", to: "ราง +", wire: "#e5484d" },
      { device: "สายดำ", pin: "a18 (GND)", to: "ราง −", wire: "#222222" },
      { device: "จอ OLED", pin: "GND, VCC, SCL, SDA", to: "c23, c24, c25, c26" },
      { device: "สายดำ / แดง", pin: "a23 (GND จอ) / a24 (VCC จอ)", to: "ราง − / ราง +", wire: "#e5484d" },
      { device: "สายเหลือง", pin: "a6 (D22 = SCL)", to: "a25", wire: "#f2c21b" },
      { device: "สายน้ำเงิน", pin: "a9 (D21 = SDA)", to: "a26", wire: "#2f6fd6" },
      { device: "VR", pin: "3 ขา", to: "d31, d32, d33" },
      { device: "สายแดง / ดำ", pin: "a31 / a33 (ขาริม VR)", to: "ราง + / ราง −", wire: "#222222" },
      { device: "สายเขียว", pin: "a15 (D4)", to: "a32 (ขากลาง VR)", wire: "#2fa84f" },
    ],
    warnings: [
      { variant: "tip", title: "OLED ใช้ 3.3 V ได้เลย", html: "<p>ต่างจากจอ LCD ในบทที่ 16 จอ OLED ทำงานที่ 3.3 V จึงไม่มีปัญหาเรื่องระดับแรงดันของ SDA/SCL และใช้เบรดบอร์ดแผ่นเดียวได้</p>" },
      { variant: "warn", title: "อ่านชื่อขาบนจอก่อนต่อ", html: "<p>บางรุ่นสลับ VCC กับ GND ถ้าต่อกลับขั้ว จอจะเสียทันที</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "oled_bar.ino",
    source: `// บทที่ 17: จอ OLED แสดงกราฟแท่งจาก VR
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 display(128, 64, &Wire, -1);   // กว้าง 128 สูง 64 จุด
const int POT_PIN = 4;

void setup() {
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);   // แอดเดรส 0x3C
  display.setTextColor(SSD1306_WHITE);
}

void loop() {
  int raw = analogRead(POT_PIN);
  int percent = map(raw, 0, 4095, 0, 100);
  display.clearDisplay();                      // ล้างภาพในหน่วยความจำ
  display.setTextSize(1);
  display.setCursor(0, 0);
  display.print("VR level");
  display.setTextSize(3);
  display.setCursor(0, 16);
  display.print(percent);
  display.print("%");
  display.drawRect(0, 48, 128, 14, SSD1306_WHITE);                  // กรอบกราฟ
  display.fillRect(2, 50, percent * 124 / 100, 10, SSD1306_WHITE);  // แท่งตามค่า
  display.display();                           // ส่งภาพขึ้นจอจริง
  delay(100);
}`,
    notes: {
      3: "<code>Adafruit_GFX</code> มีคำสั่งวาดพื้นฐาน (ตัวอักษร เส้น รูปทรง) ใช้ร่วมกับจอได้หลายรุ่น",
      4: "<code>Adafruit_SSD1306</code> คุยกับชิปควบคุมจอ OLED รุ่น SSD1306",
      6: "สร้างออบเจกต์จอ: กว้าง 128 สูง 64 ใช้ I²C (<code>&amp;Wire</code>) และไม่มีขารีเซ็ต (-1)",
      10: "เริ่มต้นจอที่แอดเดรส 0x3C — <code>SSD1306_SWITCHCAPVCC</code> ให้จอสร้างไฟเลี้ยงพิกเซลเอง",
      11: "จอขาวดำ: สีขาว = พิกเซลติด, สีดำ = ดับ",
      16: "แปลงค่า ADC 0–4095 เป็นเปอร์เซ็นต์ 0–100",
      17: "ล้าง buffer ก่อนวาดเฟรมใหม่ทุกครั้ง ไม่งั้นภาพเก่าจะทับซ้อน",
      18: "ขนาด 1 = ตัวอักษรสูง 8 พิกเซล",
      21: "ขนาด 3 = สูง 24 พิกเซล อ่านจากไกลได้",
      25: "กรอบกราฟเต็มความกว้างจอ ที่ y = 48",
      26: "แท่งทึบยาวตามเปอร์เซ็นต์: 100% = 124 พิกเซล (เว้นขอบข้างละ 2)",
      27: "<code>display()</code> ส่งภาพทั้งเฟรมขึ้นจอ — <strong>ถ้าลืมบรรทัดนี้ จอจะไม่เปลี่ยนเลย</strong>",
      28: "วาดใหม่ประมาณ 10 ครั้งต่อวินาที",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [10, 100, 112], target: [10, 8, -4] },
    watch: [4],
    inputs: [{
      type: "slider", part: "pot", gpio: 4, label: "หมุน VR", min: 0, max: 100, value: 55, unit: "%",
      toAnalog: (v) => (v / 100) * 4095, toPart: (v) => v / 100,
    }],
    circuit: {
      breadboard: { rows: 34 },
      board: { row: 5 },
      parts: [
        { id: "oled", type: "oled", pins: ["c23", "c24", "c25", "c26"] },
        { id: "pot", type: "pot", pins: ["d31", "d32", "d33"], label: "10 kΩ" },
      ],
      wires: [
        { id: "v3", from: "a19", to: "A+:19", color: "red" },
        { id: "gnd", from: "a18", to: "A-:18", color: "black" },
        { id: "og", from: "a23", to: "A-:23", color: "black" },
        { id: "ov", from: "a24", to: "A+:24", color: "red" },
        { id: "scl", from: "a6", to: "a25", color: "yellow", height: 10 },
        { id: "sda", from: "a9", to: "a26", color: "blue", height: 14 },
        { id: "pv", from: "a31", to: "A+:31", color: "red" },
        { id: "pw", from: "a15", to: "a32", color: "green", height: 6 },
        { id: "pg", from: "a33", to: "A-:34", color: "black" },
      ],
    },
    labels: { pins: ["R1", "R4", "R10", "R14"], parts: { oled: "OLED 0x3C", pot: "VR" } },
    script: {
      setup: [
        { line: 10, action: (s) => { s.oledBegin(); s.oledDisplay(); } },
        { line: 11 },
      ],
      loop: [
        { line: 15, action: (s) => { s.vars.raw = s.analogRead(4); } },
        { line: 16, action: (s) => { s.vars.percent = s.map(s.vars.raw, 0, 4095, 0, 100); } },
        { line: 17, action: (s) => s.oledClear() },
        { line: 18, action: (s) => s.oledTextSize(1) },
        { line: 19, action: (s) => s.oledCursor(0, 0) },
        { line: 20, action: (s) => s.oledPrint("VR level") },
        { line: 21, action: (s) => s.oledTextSize(3) },
        { line: 22, action: (s) => s.oledCursor(0, 16) },
        { line: 23, action: (s) => s.oledPrint(s.vars.percent) },
        { line: 24, action: (s) => s.oledPrint("%") },
        { line: 25, action: (s) => s.oledRect(0, 48, 128, 14, false) },
        { line: 26, action: (s) => s.oledRect(2, 50, Math.trunc((s.vars.percent * 124) / 100), 10, true) },
        { line: 27, action: (s) => s.oledDisplay() },
        { line: 28, delay: 100 },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "บนจอ OLED 128×64 พิกเซลมุมขวาล่างอยู่ที่พิกัดใด",
        choices: ["(128, 64)", "(127, 63)", "(0, 63)", "(63, 127)"],
        answer: 1,
        explain: "นับจาก 0 จึงสิ้นสุดที่ 127 และ 63",
      },
      {
        type: "mcq",
        q: "เขียนโค้ดวาดครบทุกบรรทัดแล้วแต่จอไม่เปลี่ยน น่าจะลืมคำสั่งใด",
        choices: ["clearDisplay()", "display()", "setTextSize()", "setCursor()"],
        answer: 1,
        explain: "คำสั่งวาดแก้ไขเฉพาะ buffer ต้องเรียก display() จึงส่งภาพขึ้นจอ",
      },
      {
        type: "mcq",
        q: "ถ้าไม่เรียก clearDisplay() ก่อนวาดเฟรมใหม่ จะเกิดอะไรขึ้น",
        choices: ["จอดับ", "ภาพเก่าและใหม่ทับซ้อนกัน", "ตัวอักษรใหญ่ขึ้น", "บอร์ดรีเซ็ต"],
        answer: 1,
        explain: "buffer ยังเก็บพิกเซลเดิมไว้ ตัวเลขใหม่จะซ้อนกับตัวเลขเก่า",
      },
      {
        type: "mcq",
        q: "setTextSize(2) ทำให้ตัวอักษรแต่ละตัวมีขนาดประมาณเท่าใด",
        choices: ["6×8 พิกเซล", "12×16 พิกเซล", "18×24 พิกเซล", "2×2 พิกเซล"],
        answer: 1,
        explain: "ขนาดพื้นฐาน 6×8 คูณด้วย 2",
      },
      {
        type: "tf",
        q: "จอ OLED ต้องมีไฟพื้นหลังเหมือนจอ LCD",
        answer: false,
        explain: "แต่ละพิกเซลของ OLED เปล่งแสงเอง ส่วนที่ดำคือพิกเซลดับจริง",
      },
      {
        type: "tf",
        q: "จอ OLED และจอ LCD แบบ I²C ต่อบนสาย SDA/SCL ชุดเดียวกันพร้อมกันได้ เพราะแอดเดรสต่างกัน (0x3C กับ 0x27)",
        answer: true,
        explain: "นี่คือข้อดีของบัส I²C ที่เรียนในบทที่ 16",
      },
    ],
  },
};
