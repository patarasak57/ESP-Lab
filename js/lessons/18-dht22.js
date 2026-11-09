// บทที่ 18 — DHT22 วัดอุณหภูมิและความชื้น
export default {
  id: "18",
  category: "sensor",
  title: "DHT22 วัดอุณหภูมิและความชื้น",
  subtitle: "อ่านเซนเซอร์ดิจิทัลด้วยไลบรารี แล้วแสดงผลบนจอ OLED",
  icon: "🌡️",
  duration: 50,
  objectives: [
    "ต่อเซนเซอร์ DHT22 พร้อมตัวต้านทาน pull-up ได้ถูกต้อง",
    "ติดตั้งและใช้ไลบรารีอ่านอุณหภูมิและความชื้นได้",
    "ใช้ millis() อ่านค่าตามช่วงเวลาที่เซนเซอร์กำหนด (ทุก 2 วินาที) ได้",
    "ตรวจจับการอ่านค่าล้มเหลวด้วย isnan() และจัดการได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>เซนเซอร์ที่ส่งข้อมูลเป็นดิจิทัล</h2>
        <p>VR และ LDR ส่งแรงดันแอนะล็อกให้ ADC อ่าน แต่ <strong>DHT22</strong> มีชิปอยู่ข้างใน วัดค่าแล้ว
        <strong>ส่งเป็นตัวเลขดิจิทัลผ่านสายข้อมูลเส้นเดียว</strong> จึงไม่มีปัญหาสัญญาณรบกวนหรือการแปลงหน่วย
        เราใช้ไลบรารีอ่านค่าได้เลย ใช้กันมากในงานเกษตร ห้องเก็บของ และระบบควบคุมอากาศ</p>
        <div class="table-wrap"><table class="data">
          <thead><tr><th></th><th>DHT11</th><th>DHT22 (บทนี้)</th></tr></thead>
          <tbody>
            <tr><td>อุณหภูมิ</td><td>0–50 °C (±2 °C)</td><td>−40–80 °C (±0.5 °C)</td></tr>
            <tr><td>ความชื้น</td><td>20–80% (±5%)</td><td>0–100% (±2–5%)</td></tr>
            <tr><td>อ่านได้ทุก</td><td>1 วินาที</td><td>2 วินาที</td></tr>
            <tr><td>ราคา</td><td>ถูกกว่า</td><td>แพงกว่า แม่นยำกว่า</td></tr>
          </tbody>
        </table></div>
        <p style="margin-top:14px">โค้ดในบทนี้ใช้กับ DHT11 ได้ด้วย แค่เปลี่ยน <code>DHT22</code> เป็น <code>DHT11</code></p>`,
    },
    {
      type: "figure",
      caption: "ขาของ DHT22 จากซ้าย: VCC, DATA, ไม่ใช้, GND — ตัวต้านทาน 10 kΩ ดึงสายข้อมูลขึ้น 3.3 V",
      svg: `
<svg viewBox="0 0 520 240" width="520" role="img" aria-label="การต่อขา DHT22 และตัวต้านทาน pull-up">
  <rect x="40" y="20" width="110" height="130" rx="6" style="fill:#f4f4ef;stroke:var(--text-2)" stroke-width="2"/>
  ${Array.from({ length: 5 }, (_, r) => Array.from({ length: 4 }, (_, c) => `<rect x="${56 + c * 21}" y="${32 + r * 19}" width="12" height="11" fill="#3a3a3a"/>`).join("")).join("")}
  <text x="95" y="142" text-anchor="middle" style="font:700 13px var(--font-mono);fill:#333">DHT22</text>
  ${["VCC", "DATA", "NC", "GND"].map((t, i) => `<line x1="${59 + i * 24}" y1="150" x2="${59 + i * 24}" y2="186" style="stroke:var(--text-2)" stroke-width="3"/><text x="${59 + i * 24}" y="202" text-anchor="middle" style="font:600 11px var(--font-mono);fill:var(--text)">${t}</text>`).join("")}
  <polyline points="59,186 59,222 400,222" fill="none" stroke="#e5484d" stroke-width="2.5"/>
  <text x="405" y="226" style="font:600 12px var(--font-mono);fill:#e5484d">3V3</text>
  <polyline points="83,176 240,176 400,176" fill="none" stroke="#2fa84f" stroke-width="2.5"/>
  <text x="405" y="180" style="font:600 12px var(--font-mono);fill:#2fa84f">D4 (DATA)</text>
  <polyline points="240,176 240,186 232,190 248,196 232,202 248,208 240,214 240,222" fill="none" style="stroke:var(--text)" stroke-width="2.5"/>
  <text x="256" y="202" style="font:600 12px var(--font-mono);fill:var(--text)">10 kΩ</text>
  <polyline points="131,186 131,194 200,194" fill="none" style="stroke:var(--text)" stroke-width="2"/>
  <line x1="190" y1="194" x2="210" y2="194" style="stroke:var(--text)" stroke-width="2"/>
  <text x="172" y="211" text-anchor="middle" style="font:11px var(--font-mono);fill:var(--text-2)">GND</text>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>ใช้งานในโค้ด</h2>
        <ul>
          <li>ติดตั้งไลบรารี <strong>DHT sensor library</strong> ของ Adafruit จาก Library Manager (กด Install All เพื่อติดตั้ง Adafruit Unified Sensor ด้วย)</li>
          <li><code>dht.readTemperature()</code> คืนอุณหภูมิเป็นองศาเซลเซียส, <code>dht.readHumidity()</code> คืนความชื้นเป็นเปอร์เซ็นต์ (ชนิด <code>float</code>)</li>
          <li>DHT22 ใช้เวลาวัดนาน <strong>อ่านถี่กว่าทุก 2 วินาทีไม่ได้</strong> เราจึงใช้เทคนิค <code>millis()</code> จากบทที่ 14 แทน <code>delay(2000)</code> ให้บอร์ดไปทำงานอื่นได้</li>
        </ul>
        <h2>รับมือกับการอ่านล้มเหลว</h2>
        <p>ถ้าสายหลุดหรือเซนเซอร์ไม่ตอบ ไลบรารีจะคืนค่า <strong>NaN</strong> (Not a Number) ต้องตรวจด้วย <code>isnan()</code> ก่อนใช้
        ถ้าไม่ตรวจ ค่าผิดพลาดอาจไปสั่งอุปกรณ์อื่นผิด เช่น เปิดพัดลมตลอดเวลา ระบบที่ดีต้องคิดเผื่อกรณีผิดพลาดเสมอ
        ลองติ๊ก "ถอดสาย DATA" ในฉากจำลองเพื่อดูผล</p>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "เซนเซอร์แบบโมดูล 3 ขา",
      html: "<p>ถ้าซื้อ DHT22 แบบติดบนแผ่น PCB (มี 3 ขา: +, OUT, −) ส่วนใหญ่มีตัวต้านทาน pull-up มาให้แล้ว ไม่ต้องต่อเพิ่ม ให้ดูจากชื่อขาบนแผ่น</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "DHT22 × 1", "ตัวต้านทาน 10 kΩ × 1", "จอ OLED 128×64 I²C × 1", "เบรดบอร์ดขนาดยาว × 1", "สายจัมเปอร์ × 9"],
    table: [
      { device: "สายแดง / ดำ", pin: "a19 (3V3) / a18 (GND)", to: "ราง + / ราง −", wire: "#e5484d" },
      { device: "DHT22", pin: "VCC, DATA, NC, GND", to: "c24, c25, c26, c27" },
      { device: "สายแดง", pin: "a24 (VCC)", to: "ราง +", wire: "#e5484d" },
      { device: "สายดำ", pin: "a27 (GND)", to: "ราง −", wire: "#222222" },
      { device: "สายเขียว", pin: "a15 (D4)", to: "e25 (DATA)", wire: "#2fa84f" },
      { device: "ตัวต้านทาน 10 kΩ", pin: "จาก DATA", to: "b25 → ราง + (pull-up)" },
      { device: "จอ OLED", pin: "GND, VCC, SCL, SDA", to: "c33, c34, c35, c36" },
      { device: "สายดำ / แดง", pin: "a33 / a34", to: "ราง − / ราง +", wire: "#222222" },
      { device: "สายเหลือง / น้ำเงิน", pin: "a6 (SCL) / a9 (SDA)", to: "a35 / a36", wire: "#f2c21b" },
    ],
    warnings: [
      { variant: "warn", title: "อย่าลืมตัวต้านทาน pull-up", html: "<p>ถ้าไม่มี 10 kΩ ที่สาย DATA จะอ่านได้ NaN บ่อยมาก (ยกเว้นโมดูล 3 ขาที่มีมาให้แล้ว)</p>" },
      { variant: "tip", title: "วางเซนเซอร์ให้ห่างความร้อน", html: "<p>ความร้อนจากตัวบอร์ดหรือแสงแดดทำให้ค่าอุณหภูมิสูงเกินจริง ควรวางห่างและให้อากาศผ่านได้ ค่าจะนิ่งหลังเปิดเครื่องราว 1–2 นาที</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "dht22_oled.ino",
    source: `// บทที่ 18: เครื่องวัดอุณหภูมิและความชื้น
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <DHT.h>

Adafruit_SSD1306 display(128, 64, &Wire, -1);
DHT dht(4, DHT22);              // ขาข้อมูล D4, รุ่น DHT22
unsigned long lastRead = 0;

void setup() {
  Serial.begin(115200);
  dht.begin();
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.setTextColor(SSD1306_WHITE);
}

void loop() {
  if (millis() - lastRead < 2000) return;   // DHT22 อ่านได้ทุก 2 วินาที
  lastRead = millis();

  float h = dht.readHumidity();
  float t = dht.readTemperature();
  if (isnan(h) || isnan(t)) {               // อ่านไม่สำเร็จ
    Serial.println("อ่าน DHT22 ไม่สำเร็จ");
    return;
  }
  Serial.printf("T=%.1f C  H=%.1f %%\\n", t, h);
  display.clearDisplay();
  display.setTextSize(2);
  display.setCursor(0, 8);
  display.print(t, 1);
  display.print(" C");
  display.setCursor(0, 36);
  display.print(h, 1);
  display.print(" %");
  display.display();
}`,
    notes: {
      5: "ไลบรารี DHT sensor library ของ Adafruit",
      8: "สร้างออบเจกต์เซนเซอร์: ขาข้อมูลและรุ่น ใช้กับ DHT11 ได้โดยเปลี่ยนเป็น <code>DHT11</code>",
      13: "<code>begin()</code> เริ่มต้นการสื่อสารกับเซนเซอร์",
      19: "ยังไม่ครบ 2 วินาที → <code>return</code> ออกจาก loop() ทันที แล้วบอร์ดจะเริ่ม loop() รอบใหม่ — ไม่มีการหยุดรอ",
      20: "จดเวลาที่อ่านครั้งนี้",
      22: "อ่านความชื้นเป็นเปอร์เซ็นต์ (float)",
      23: "อ่านอุณหภูมิเป็นองศาเซลเซียส ถ้าต้องการฟาเรนไฮต์ใช้ <code>readTemperature(true)</code>",
      24: "<code>isnan()</code> ตรวจว่าเป็น NaN หรือไม่ — ถ้าสายหลุดจะเข้าเงื่อนไขนี้",
      25: "แจ้งปัญหาแล้วออก ไม่ให้ค่าผิดไปแสดงบนจอ",
      28: "<code>%.1f</code> ทศนิยม 1 ตำแหน่ง, <code>%%</code> คือเครื่องหมาย % ใน printf",
      29: "วาดเฟรมใหม่ตามหลักการจากบทที่ 17",
      32: "<code>print(t, 1)</code> พิมพ์ทศนิยม 1 ตำแหน่ง",
      37: "ส่งภาพขึ้นจอจริง",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [8, 122, 138], target: [8, 10, -2] },
    watch: [4],
    inputs: [
      { type: "slider", gpio: 4, label: "🌡️ อุณหภูมิ", min: 0, max: 50, step: 0.5, value: 28, unit: "°C", toInput: (v) => ({ temp: v }) },
      { type: "slider", gpio: 4, label: "💧 ความชื้น", min: 0, max: 100, step: 1, value: 65, unit: "%", toInput: (v) => ({ hum: v }) },
      { type: "toggle", gpio: 4, label: "🔌 ถอดสาย DATA (จำลองเซนเซอร์เสีย)", toInput: (on) => ({ dhtFail: on }) },
    ],
    circuit: {
      breadboard: { rows: 40 },
      board: { row: 5 },
      parts: [
        { id: "dht", type: "dht", pins: ["c24", "c25", "c26", "c27"] },
        { id: "rp", type: "resistor", ohms: 10000, from: "b25", to: "A+:25" },
        { id: "oled", type: "oled", pins: ["c33", "c34", "c35", "c36"] },
      ],
      wires: [
        { id: "v3", from: "a19", to: "A+:19", color: "red" },
        { id: "gnd", from: "a18", to: "A-:18", color: "black" },
        { id: "dv", from: "a24", to: "A+:24", color: "red" },
        { id: "dg", from: "a27", to: "A-:28", color: "black" },
        { id: "dd", from: "a15", to: "e25", color: "green", height: 10 },
        { id: "og", from: "a33", to: "A-:34", color: "black" },
        { id: "ov", from: "a34", to: "A+:35", color: "red" },
        { id: "scl", from: "a6", to: "a35", color: "yellow", height: 14 },
        { id: "sda", from: "a9", to: "a36", color: "blue", height: 18 },
      ],
    },
    labels: { pins: ["R1", "R4", "R10", "R13", "R14"], parts: { dht: "DHT22", oled: "OLED" } },
    script: {
      lineTime: 2,
      setup: [
        { line: 12, action: (s) => s.serialBegin(115200) },
        { line: 13 },
        { line: 14, action: (s) => { s.oledBegin(); s.oledDisplay(); } },
        { line: 15 },
      ],
      loop: [
        { line: 19, action: (s) => (s.millis() - (s.vars.last ?? 0) < 2000 ? 0 : null) },
        { line: 20, action: (s) => { s.vars.last = s.millis(); } },
        { line: 22, action: (s) => { s.vars.h = s.dhtReadHum(4); } },
        { line: 23, action: (s) => { s.vars.t = s.dhtReadTemp(4); } },
        { line: 24, action: (s) => (Number.isNaN(s.vars.h) || Number.isNaN(s.vars.t) ? null : "ok") },
        { line: 25, action: (s) => s.serialPrintln("อ่าน DHT22 ไม่สำเร็จ") },
        { line: 26, action: () => 0 },
        { line: 28, label: "ok", action: (s) => s.serialPrintln(`T=${s.vars.t.toFixed(1)} C  H=${s.vars.h.toFixed(1)} %`) },
        { line: 29, action: (s) => s.oledClear() },
        { line: 30, action: (s) => s.oledTextSize(2) },
        { line: 31, action: (s) => s.oledCursor(0, 8) },
        { line: 32, action: (s) => s.oledPrint(s.vars.t.toFixed(1)) },
        { line: 33, action: (s) => s.oledPrint(" C") },
        { line: 34, action: (s) => s.oledCursor(0, 36) },
        { line: 35, action: (s) => s.oledPrint(s.vars.h.toFixed(1)) },
        { line: 36, action: (s) => s.oledPrint(" %") },
        { line: 37, action: (s) => s.oledDisplay() },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "DHT22 ส่งข้อมูลให้ ESP32 ด้วยวิธีใด",
        choices: ["แรงดันแอนะล็อกให้ ADC อ่าน", "ข้อมูลดิจิทัลผ่านสายเส้นเดียว", "Wi-Fi", "I²C สองเส้น"],
        answer: 1,
        explain: "DHT22 มีชิปภายใน วัดค่าแล้วส่งเป็นดิจิทัลบนสาย DATA เส้นเดียว",
      },
      {
        type: "mcq",
        q: "ควรอ่านค่าจาก DHT22 ถี่ที่สุดประมาณเท่าใด",
        choices: ["ทุก 1 มิลลิวินาที", "ทุก 100 มิลลิวินาที", "ทุก 2 วินาที", "วันละครั้ง"],
        answer: 2,
        explain: "DHT22 ใช้เวลาวัดนาน อ่านถี่กว่า 2 วินาทีจะได้ค่าเดิมหรืออ่านล้มเหลว",
      },
      {
        type: "mcq",
        q: "ถ้าสาย DATA หลุด dht.readTemperature() จะคืนค่าอะไร",
        choices: ["0", "NaN", "−1", "ค่าล่าสุดเสมอ"],
        answer: 1,
        explain: "ไลบรารีคืน NaN จึงต้องตรวจด้วย isnan() ก่อนใช้งาน",
      },
      {
        type: "tf",
        q: "if (millis() - lastRead < 2000) return; ทำให้บอร์ดหยุดรอ 2 วินาทีเหมือน delay(2000)",
        answer: false,
        explain: "return ออกจาก loop() ทันที แล้ว loop() เริ่มใหม่ บอร์ดยังทำงานอื่นที่อยู่ก่อนบรรทัดนี้ได้ตลอด",
      },
      {
        type: "tf",
        q: "DHT22 แบบ 4 ขาที่ไม่มี PCB ควรมีตัวต้านทาน pull-up ประมาณ 10 kΩ จากสาย DATA ไป VCC",
        answer: true,
        explain: "สายข้อมูลต้องถูกดึงขึ้นตอนว่าง ไม่งั้นการสื่อสารจะผิดพลาดบ่อย",
      },
      {
        type: "mcq",
        q: "ถ้าต้องการใช้โค้ดนี้กับ DHT11 ต้องแก้ตรงไหน",
        choices: ["เปลี่ยน DHT dht(4, DHT22) เป็น DHT dht(4, DHT11)", "เปลี่ยนไลบรารีเป็น OLED", "เปลี่ยนขาเป็น GPIO 34 เท่านั้น", "ใช้ไม่ได้เลย"],
        answer: 0,
        explain: "ไลบรารีเดียวกันรองรับทั้งสองรุ่น ระบุรุ่นตอนสร้างออบเจกต์",
      },
    ],
  },
};
