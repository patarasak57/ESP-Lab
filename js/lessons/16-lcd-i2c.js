// บทที่ 16 — จอ LCD 16×2 แบบ I²C
export default {
  id: "16",
  category: "display",
  title: "จอ LCD 16×2 แบบ I²C",
  subtitle: "รู้จักบัส I²C แล้วแสดงข้อความและตัวเลขบนจอ LCD",
  icon: "📟",
  duration: 50,
  objectives: [
    "อธิบายการสื่อสารแบบ I²C (SDA, SCL และแอดเดรส) ได้",
    "ต่อจอ LCD แบบ I²C เข้ากับ ESP32 และหาแอดเดรสของจอได้",
    "ใช้ setCursor() และ print() แสดงข้อความตามตำแหน่งที่ต้องการได้",
    "แก้ปัญหาตัวเลขเก่าค้างบนจอ และปัญหาจอไม่แสดงผลเบื้องต้นได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>จอ LCD 16×2</h2>
        <p>จอแสดงตัวอักษรได้ <strong>2 บรรทัด บรรทัดละ 16 ตัว</strong> แต่ละช่องเป็นจุด 5×8 พิกเซล
        จอเปล่า ๆ ต้องใช้สายถึง 12 เส้น จึงนิยมใช้แบบที่มี <strong>บอร์ดแปลง I²C</strong> (PCF8574) ติดด้านหลัง
        ทำให้เหลือสายแค่ 4 เส้น: GND, VCC, SDA, SCL</p>
        <h2>บัส I²C: สายสองเส้น คุยได้หลายอุปกรณ์</h2>
        <ul>
          <li><strong>SDA</strong> (ข้อมูล) และ <strong>SCL</strong> (สัญญาณนาฬิกา) — ESP32 ใช้ <strong>GPIO 21 = SDA, GPIO 22 = SCL</strong> เป็นค่าเริ่มต้น</li>
          <li>ทุกอุปกรณ์ต่อสายสองเส้นนี้ร่วมกันได้ (จอ, เซนเซอร์, นาฬิกา) แยกกันด้วย <strong>แอดเดรส</strong> คนละเลข
            เช่น จอ LCD = <code>0x27</code> หรือ <code>0x3F</code>, จอ OLED = <code>0x3C</code></li>
          <li>ESP32 เป็น <em>ผู้สั่ง</em> (controller) เรียกแอดเดรสก่อน อุปกรณ์ที่ตรงแอดเดรสจึงตอบ</li>
        </ul>`,
    },
    {
      type: "figure",
      caption: "บัส I²C: สาย SDA และ SCL เส้นเดียวกันต่อหลายอุปกรณ์ แต่ละตัวมีแอดเดรสของตัวเอง",
      svg: `
<svg viewBox="0 0 620 210" width="620" role="img" aria-label="บัส I2C ต่อ ESP32 กับอุปกรณ์หลายตัว">
  <rect x="20" y="70" width="110" height="80" rx="10" style="fill:var(--accent-soft);stroke:var(--accent)" stroke-width="2"/>
  <text x="75" y="105" text-anchor="middle" style="font:700 15px var(--font-sans);fill:var(--text)">ESP32</text>
  <text x="75" y="128" text-anchor="middle" style="font:11px var(--font-mono);fill:var(--text-2)">21 SDA · 22 SCL</text>
  <line x1="130" y1="96" x2="600" y2="96" stroke="#2f6fd6" stroke-width="3"/>
  <line x1="130" y1="124" x2="600" y2="124" stroke="#f2c21b" stroke-width="3"/>
  <text x="604" y="100" style="font:600 12px var(--font-mono);fill:#2f6fd6">SDA</text>
  <text x="604" y="128" style="font:600 12px var(--font-mono);fill:#c99a00">SCL</text>
  ${[["LCD 16×2", "0x27", 210], ["OLED", "0x3C", 350], ["เซนเซอร์อื่น", "0x76", 490]].map(([n, a, x]) => `
  <line x1="${x + 20}" y1="96" x2="${x + 20}" y2="40" stroke="#2f6fd6" stroke-width="2"/>
  <line x1="${x + 40}" y1="124" x2="${x + 40}" y2="40" stroke="#f2c21b" stroke-width="2"/>
  <rect x="${x}" y="10" width="100" height="40" rx="8" style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="1.5"/>
  <text x="${x + 50}" y="28" text-anchor="middle" style="font:600 12px var(--font-sans);fill:var(--text)">${n}</text>
  <text x="${x + 50}" y="44" text-anchor="middle" style="font:12px var(--font-mono);fill:var(--accent)">${a}</text>`).join("")}
  <text x="310" y="180" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">ต่อเพิ่มได้หลายตัวบนสายสองเส้นเดิม ตราบใดที่แอดเดรสไม่ซ้ำกัน</text>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>ตำแหน่งบนจอ</h2>
        <p><code>lcd.setCursor(คอลัมน์, บรรทัด)</code> นับจาก 0 ทั้งคู่ — มุมซ้ายบนคือ <code>(0, 0)</code>
        ตัวสุดท้ายของบรรทัดล่างคือ <code>(15, 1)</code> จากนั้น <code>lcd.print()</code> จะเขียนต่อไปทางขวา</p>
        <h2>ไม่รู้แอดเดรส? ใช้ I²C Scanner</h2>
        <p>อัปโหลดโปรแกรมสั้น ๆ นี้ แล้วดูใน Serial Monitor ว่าเจออุปกรณ์ที่แอดเดรสใด</p>
        <pre class="tl-code">#include &lt;Wire.h&gt;
void setup() {
  Serial.begin(115200);
  Wire.begin();
  for (byte a = 1; a &lt; 127; a++) {
    Wire.beginTransmission(a);
    if (Wire.endTransmission() == 0) {
      Serial.print("พบอุปกรณ์ที่ 0x");
      Serial.println(a, HEX);
    }
  }
}
void loop() {}</pre>`,
    },
    {
      type: "callout",
      variant: "warn",
      title: "จอสว่างแต่ไม่มีตัวหนังสือ?",
      html: "<p>หมุน <strong>ตัวต้านทานปรับค่าสีฟ้า</strong> ด้านหลังบอร์ดแปลง I²C เพื่อปรับความคมชัด (contrast) จอส่วนใหญ่ตั้งมาจางจนมองไม่เห็นตัวอักษร ถ้าเห็นเป็นช่องสี่เหลี่ยมทึบแถวบน แสดงว่ามีไฟแต่ยังสื่อสารไม่ได้ ให้ตรวจแอดเดรสและสาย SDA/SCL</p>",
    },
    {
      type: "callout",
      variant: "tip",
      title: "ภาษาไทยแสดงไม่ได้",
      html: "<p>ชิปในจอ LCD มีเฉพาะตัวอักษรอังกฤษ ตัวเลข และสัญลักษณ์บางตัว ข้อความภาษาไทยจะกลายเป็นตัวอักษรแปลก ๆ (ในฉากจำลองแสดงเป็น ?) ถ้าต้องการภาษาไทยหรือกราฟิกให้ใช้จอ OLED ในบทถัดไป</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "จอ LCD 16×2 พร้อมบอร์ด I²C (PCF8574) × 1", "เบรดบอร์ด × 2", "สายจัมเปอร์ × 6"],
    table: [
      { device: "ESP32", pin: "แถวขวา / แถวซ้าย", to: "1:j5–j19 / 2:a5–a19 (คร่อมเบรดบอร์ด 2 แผ่น)" },
      { device: "จอ LCD", pin: "GND, VCC, SDA, SCL", to: "1:c22, 1:c23, 1:c24, 1:c25" },
      { device: "สายดำ", pin: "1:a22 (GND จอ)", to: "ราง − แผ่น 1", wire: "#222222" },
      { device: "สายดำ", pin: "1:f18 (GND บอร์ด)", to: "ราง − แผ่น 1", wire: "#222222" },
      { device: "สายแดง", pin: "2:e19 (VIN 5 V)", to: "1:a23 (VCC จอ)", wire: "#e5484d" },
      { device: "สายน้ำเงิน", pin: "1:i9 (D21 = SDA)", to: "1:a24", wire: "#2f6fd6" },
      { device: "สายเหลือง", pin: "1:i6 (D22 = SCL)", to: "1:a25", wire: "#f2c21b" },
    ],
    warnings: [
      { variant: "warn", title: "จอ LCD ต้องการไฟ 5 V", html: "<p>ที่ 3.3 V ตัวอักษรจะจางมากจนมองไม่เห็น จึงต่อ VCC จากขา VIN ซึ่งต้องใช้เบรดบอร์ด 2 แผ่นเพื่อเข้าถึงขาแถวซ้าย</p>" },
      { variant: "danger", title: "เรื่องระดับแรงดันของ SDA/SCL", html: "<p>บอร์ดแปลง I²C มีตัวต้านทาน pull-up ต่อไป 5 V ทำให้สาย SDA/SCL สูงถึง 5 V ขณะว่าง ซึ่งเกินพิกัด 3.3 V ของ ESP32 ในทางปฏิบัติมักใช้ได้เพราะกระแสน้อยมาก แต่ถ้าต้องการความปลอดภัยเต็มที่ให้ใช้โมดูลแปลงระดับแรงดัน (logic level shifter) หรือถอดตัวต้านทาน pull-up บนบอร์ดแปลงออก</p>" },
      { variant: "tip", title: "สลับ SDA กับ SCL = จอไม่ตอบ", html: "<p>ถ้า I²C Scanner ไม่เจออุปกรณ์เลย ลองสลับสายสองเส้นนี้ก่อน เป็นความผิดพลาดที่พบบ่อยที่สุด</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "lcd_hello.ino",
    source: `// บทที่ 16: จอ LCD 16x2 แบบ I2C
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);   // แอดเดรส 0x27, 16 ตัวอักษร, 2 บรรทัด

void setup() {
  lcd.init();              // เริ่มต้นจอ (ใช้ SDA = 21, SCL = 22)
  lcd.backlight();         // เปิดไฟพื้นหลัง
  lcd.setCursor(0, 0);     // คอลัมน์ 0 บรรทัด 0
  lcd.print("Hello, ESP32!");
}

void loop() {
  unsigned long sec = millis() / 1000;
  lcd.setCursor(0, 1);           // บรรทัดที่ 2
  lcd.print("Uptime: ");
  lcd.print(sec);
  lcd.print(" s   ");            // เว้นวรรคทับตัวเลขเก่าที่ยาวกว่า
  delay(1000);
}`,
    notes: {
      2: "<code>Wire.h</code> คือไลบรารี I²C ที่มากับ Arduino อยู่แล้ว",
      3: "ติดตั้งไลบรารี <strong>LiquidCrystal I2C</strong> จาก Library Manager ก่อน",
      5: "สร้างออบเจกต์จอ: แอดเดรส (ได้จาก I²C Scanner), จำนวนคอลัมน์, จำนวนบรรทัด — ถ้าจอไม่แสดงผลลองเปลี่ยนเป็น 0x3F",
      8: "<code>init()</code> เริ่มต้นการสื่อสารและตั้งค่าจอ",
      9: "เปิดไฟพื้นหลัง (ปิดได้ด้วย <code>noBacklight()</code> เพื่อประหยัดไฟ)",
      10: "ย้ายตำแหน่งเขียนไปมุมซ้ายบน",
      11: "เขียนข้อความบรรทัดแรก ครั้งเดียวใน setup() เพราะไม่เปลี่ยน",
      15: "เวลาที่บอร์ดทำงานมาแล้วเป็นวินาที",
      16: "ย้ายไปต้นบรรทัดล่างทุกรอบ เพื่อเขียนทับค่าเดิม",
      18: "<code>print()</code> พิมพ์ตัวเลขได้โดยตรง",
      19: "เติมช่องว่างท้าย: ถ้าตัวเลขสั้นลง (เช่น 10 → 9 หลังรีเซ็ต) ตัวอักษรเก่าที่ค้างจะถูกลบ — ไม่ใช้ <code>lcd.clear()</code> ทุกรอบเพราะจอจะกะพริบ",
      20: "อัปเดตทุก 1 วินาที",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [10, 140, 165], target: [8, 12, -8] },
    circuit: {
      breadboard: { rows: 30, count: 2 },
      board: { row: 5 },
      parts: [{ id: "lcd", type: "lcd", pins: ["1:c22", "1:c23", "1:c24", "1:c25"] }],
      wires: [
        { id: "gl", from: "1:a22", to: "1:A-:22", color: "black" },
        { id: "gb", from: "1:f18", to: "1:A-:18", color: "black", height: 10 },
        { id: "v5", from: "2:e19", to: "1:a23", color: "red", height: 16 },
        { id: "sda", from: "1:i9", to: "1:a24", color: "blue", height: 8 },
        { id: "scl", from: "1:i6", to: "1:a25", color: "yellow", height: 12 },
      ],
    },
    labels: { pins: ["R1", "R4", "R13", "L14"], parts: { lcd: "LCD 0x27" } },
    script: {
      setup: [
        { line: 8, action: (s) => s.lcdInit() },
        { line: 9, action: (s) => s.lcdBacklight(true) },
        { line: 10, action: (s) => s.lcdSetCursor(0, 0) },
        { line: 11, action: (s) => s.lcdPrint("Hello, ESP32!") },
      ],
      loop: [
        { line: 15, action: (s) => { s.vars.sec = Math.floor(s.millis() / 1000); } },
        { line: 16, action: (s) => s.lcdSetCursor(0, 1) },
        { line: 17, action: (s) => s.lcdPrint("Uptime: ") },
        { line: 18, action: (s) => s.lcdPrint(s.vars.sec) },
        { line: 19, action: (s) => s.lcdPrint(" s   ") },
        { line: 20, delay: 1000 },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "บน ESP32 ขาเริ่มต้นของ I²C คือข้อใด",
        choices: ["SDA = 21, SCL = 22", "SDA = 22, SCL = 21", "SDA = 1, SCL = 3", "SDA = 34, SCL = 35"],
        answer: 0,
        explain: "GPIO 21 เป็น SDA และ GPIO 22 เป็น SCL ตามค่าเริ่มต้นของ Wire",
      },
      {
        type: "mcq",
        q: "อุปกรณ์ I²C หลายตัวต่อบนสาย SDA/SCL ชุดเดียวกันได้ เพราะอะไร",
        choices: ["แต่ละตัวมีแอดเดรสไม่ซ้ำกัน", "แต่ละตัวใช้ไฟคนละแรงดัน", "ESP32 ส่งข้อมูลพร้อมกันทุกตัว", "ต่อได้ตัวเดียวเท่านั้น"],
        answer: 0,
        explain: "ESP32 เรียกแอดเดรสก่อนส่งข้อมูล อุปกรณ์ที่ตรงแอดเดรสเท่านั้นที่ตอบ",
      },
      {
        type: "mcq",
        q: "lcd.setCursor(5, 1); แล้ว lcd.print(\"A\"); ตัว A จะอยู่ที่ใด",
        choices: ["บรรทัดบน ช่องที่ 5", "บรรทัดล่าง ช่องที่ 6 (นับจาก 1)", "บรรทัดล่าง ช่องที่ 5 (นับจาก 1)", "บรรทัดบน ช่องที่ 6 (นับจาก 1)"],
        answer: 1,
        explain: "นับจาก 0: คอลัมน์ 5 คือช่องที่ 6, บรรทัด 1 คือบรรทัดล่าง",
      },
      {
        type: "tf",
        q: "ถ้าจอ LCD มีไฟพื้นหลังแต่ไม่เห็นตัวอักษร สาเหตุหนึ่งที่พบบ่อยคือยังไม่ได้ปรับ contrast ที่ตัวต้านทานปรับค่าด้านหลัง",
        answer: true,
        explain: "จอหลายตัวตั้ง contrast มาต่ำจนตัวอักษรจางมองไม่เห็น",
      },
      {
        type: "mcq",
        q: "ตัวเลขบนจอแสดง 100 แล้วเปลี่ยนเป็น 99 แต่จอขึ้นว่า 990 สาเหตุและวิธีแก้คือ",
        choices: [
          "เลข 0 ตัวเก่าค้างอยู่ — พิมพ์ช่องว่างต่อท้ายเพื่อลบ",
          "จอเสีย ต้องเปลี่ยนใหม่",
          "แอดเดรสผิด",
          "ต้องใช้ไฟ 12 V",
        ],
        answer: 0,
        explain: "LCD เขียนทับเฉพาะช่องที่พิมพ์ ช่องที่ไม่ได้พิมพ์จะยังแสดงของเดิม",
      },
      {
        type: "tf",
        q: "จอ LCD 16×2 ทั่วไปแสดงข้อความภาษาไทยได้ทันทีด้วย lcd.print(\"สวัสดี\")",
        answer: false,
        explain: "ชิปในจอมีเฉพาะชุดอักษรอังกฤษและสัญลักษณ์บางตัว",
      },
    ],
  },
};
