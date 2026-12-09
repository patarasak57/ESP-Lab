// ฉบับ UNO บทที่ 27 — เซนเซอร์วัดระดับน้ำ (บทใหม่สำหรับชุดเซนเซอร์ ไม่มีต้นฉบับ ESP32)
// S → A0 (ไม่มีขา DO), LED เขียว/เหลือง/แดง ขา 5/6/7 แสดงระดับน้ำแบบแถบไฟ
import { kitCircuit, lineFinder, KIT_CAMERA } from "./kit.js";

const SOURCE = `// บทที่ 27: วัดระดับน้ำในถัง แสดงผลด้วยไฟ 3 ดวง
const int WATER_PIN = A0;   // ขา S ของเซนเซอร์
const int LED_LOW = 5;      // เขียว: มีน้ำ
const int LED_MID = 6;      // เหลือง: ครึ่งถัง
const int LED_HIGH = 7;     // แดง: ใกล้ล้น
const int RAW_FULL = 650;   // ค่าตอนน้ำท่วมลายถึงขอบบน (ปรับเทียบเอง)

void setup() {
  Serial.begin(115200);
  pinMode(LED_LOW, OUTPUT);
  pinMode(LED_MID, OUTPUT);
  pinMode(LED_HIGH, OUTPUT);
}

void loop() {
  int raw = analogRead(WATER_PIN);
  int level = map(raw, 0, RAW_FULL, 0, 100);
  level = constrain(level, 0, 100);

  digitalWrite(LED_LOW, level >= 10 ? HIGH : LOW);
  digitalWrite(LED_MID, level >= 50 ? HIGH : LOW);
  digitalWrite(LED_HIGH, level >= 85 ? HIGH : LOW);

  Serial.print("raw = ");
  Serial.print(raw);
  Serial.print("  ระดับน้ำ ≈ ");
  Serial.print(level);
  Serial.println(" %");
  if (level >= 85) {
    Serial.println("เตือน: น้ำใกล้ล้น!");
  }
  delay(500);
}`;
const L = lineFinder(SOURCE);

const { circuit, wiringTable } = kitCircuit({
  modules: [{ id: "water", variant: "water", name: "เซนเซอร์วัดระดับน้ำ", row: 20, threshold: 2,
    pinNames: ["S", "+", "-"], pins: ["A0", "5V", "GND2"] }],
  leds: [
    { id: "ledg", pin: 5, row: 3, color: "green" },
    { id: "ledy", pin: 6, row: 8, color: "yellow" },
    { id: "ledr", pin: 7, row: 13, color: "red" },
  ],
});

// ค่า ADC ตามระดับน้ำ (0–100% ของความยาวลาย) — ของจริงไม่เป็นเส้นตรง ช่วงแรกเพิ่มเร็ว
const rawOf = (v) => Math.round(v <= 0 ? 0 : 120 + v * 5.3);

export default {
  id: "27",
  board: "uno",
  category: "sensor",
  title: "เซนเซอร์วัดระดับน้ำ",
  subtitle: "แปลงค่าแอนะล็อกจากแผ่นลายทองแดงเป็นเปอร์เซ็นต์ระดับน้ำ แล้วแสดงเป็นแถบไฟ 3 ระดับ",
  icon: "🪣",
  duration: 40,
  objectives: [
    "อธิบายหลักการทำงานของเซนเซอร์วัดระดับน้ำแบบลายทองแดงได้",
    "ต่อเซนเซอร์ 3 ขา (S, +, −) เข้ากับขาแอนะล็อกของ UNO ได้",
    "ปรับเทียบค่าเต็มถัง แล้วใช้ map() และ constrain() แปลงเป็นเปอร์เซ็นต์ได้",
    "แสดงระดับเป็นแถบไฟหลายดวงและแจ้งเตือนเมื่อน้ำใกล้ล้นได้",
  ],

  principle: [
    {
      type: "html",
      html: `
        <h2>น้ำท่วมลายทองแดงยิ่งสูง ค่ายิ่งมาก</h2>
        <p>บนแผ่น PCB สีแดงมีลายทองแดงยาว 10 เส้นวางสลับกัน ครึ่งหนึ่งต่อไฟเลี้ยง อีกครึ่งต่อขาเบสของทรานซิสเตอร์บนแผ่น
        เมื่อน้ำท่วมลาย น้ำจะเชื่อมลายทั้งสองชุดและนำไฟฟ้าได้เล็กน้อย ทรานซิสเตอร์ขยายกระแสนั้นออกมาที่ขา <strong>S</strong>
        <strong>ยิ่งน้ำท่วมลายสูง ยิ่งนำไฟฟ้ามาก แรงดันที่ขา S ยิ่งสูง</strong></p>
        <p>ทิศทางนี้ <em>ตรงข้าม</em> กับเซนเซอร์น้ำฝน (บทที่ 20) และเซนเซอร์ดิน (บทที่ 16) ที่ค่าลดลงเมื่อเปียก
        เพราะเซนเซอร์นี้ไม่ได้ใช้วงจรแบ่งแรงดันแบบเดียวกัน ก่อนเขียนเงื่อนไขจึงควรดูค่าจริงใน Serial Monitor เสมอ</p>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>ขา</th><th>ต่อกับ UNO</th><th>หน้าที่</th></tr></thead>
          <tbody>
            <tr><td class="pin">S</td><td>A0</td><td>สัญญาณแอนะล็อก อ่านด้วย <code>analogRead()</code></td></tr>
            <tr><td class="pin">+</td><td>5V</td><td>ไฟเลี้ยง</td></tr>
            <tr><td class="pin">−</td><td>GND</td><td>กราวด์</td></tr>
          </tbody>
        </table></div>
        <p style="margin-top:14px">เซนเซอร์นี้ <strong>ไม่มีขา DO</strong> และไม่มีตัวปรับ ต้องตั้งระดับเตือนในโปรแกรมเอง</p>`,
    },
    {
      type: "figure",
      caption: "ระดับน้ำบนลายทองแดงกับค่า analogRead โดยประมาณ — ช่วงแรกค่ากระโดดเร็ว จึงต้องปรับเทียบค่าเต็มถังจากของจริง",
      svg: `
<svg viewBox="0 0 620 230" width="620" role="img" aria-label="เซนเซอร์วัดระดับน้ำจุ่มในแก้วและค่าที่อ่านได้">
  <rect x="60" y="30" width="120" height="180" rx="6" style="fill:none;stroke:var(--text-3)" stroke-width="2"/>
  <rect x="62" y="120" width="116" height="88" rx="4" fill="#3d8fe0" opacity="0.35"/>
  <rect x="98" y="10" width="44" height="170" rx="3" fill="#b3262b"/>
  <g stroke="#d8dde3" stroke-width="2.5">
    <line x1="104" y1="70" x2="104" y2="174"/><line x1="112" y1="64" x2="112" y2="174"/><line x1="120" y1="70" x2="120" y2="174"/>
    <line x1="128" y1="64" x2="128" y2="174"/><line x1="136" y1="70" x2="136" y2="174"/>
  </g>
  <text x="120" y="40" text-anchor="middle" style="font:600 11px var(--font-mono);fill:#fff">S + −</text>
  <text x="190" y="124" style="font:12px var(--font-sans);fill:var(--text-2)">← ระดับน้ำ</text>
  <line x1="300" y1="200" x2="590" y2="200" style="stroke:var(--text-3)"/>
  <line x1="300" y1="40" x2="300" y2="200" style="stroke:var(--text-3)"/>
  <text x="292" y="204" text-anchor="end" style="font:12px var(--font-mono);fill:var(--text-2)">0</text>
  <text x="292" y="48" text-anchor="end" style="font:12px var(--font-mono);fill:var(--text-2)">650</text>
  <polyline fill="none" style="stroke:var(--accent)" stroke-width="3" points="300,200 312,176 340,150 400,120 470,90 540,62 590,44"/>
  <text x="445" y="224" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">ความสูงของน้ำบนลาย (0 → 4 cm) →</text>
  <text x="310" y="30" style="font:600 12px var(--font-sans);fill:var(--text)">analogRead(A0)</text>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>แสดงผลเป็นแถบไฟ</h2>
        <p>แปลงค่าเป็นเปอร์เซ็นต์ด้วย <code>map(raw, 0, RAW_FULL, 0, 100)</code> แล้วจำกัดด้วย <code>constrain()</code> เหมือนบทที่ 16
        จากนั้นเปิดไฟตามเกณฑ์ที่ <strong>ซ้อนกัน</strong>: ≥ 10% ไฟเขียว, ≥ 50% เพิ่มไฟเหลือง, ≥ 85% เพิ่มไฟแดง
        น้ำยิ่งสูงไฟยิ่งติดหลายดวง เหมือนแถบระดับบนเครื่องเสียง</p>
        <p>ต่อยอดได้ทันทีด้วยรีเลย์ (บทที่ 17): ระดับต่ำกว่า 20% เปิดปั๊มเติมน้ำ ถึง 85% ปิดปั๊ม — การใช้ 2 ค่าแบบนี้ทำให้ปั๊มไม่ติด–ดับถี่</p>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "ยืดอายุเซนเซอร์",
      html: "<p>ลายทองแดงที่จุ่มน้ำและมีไฟเลี้ยงตลอดจะกัดกร่อนเร็ว งานจริงให้ต่อขา + เข้าขาดิจิทัล แล้วเปิดไฟเฉพาะตอนอ่าน (<code>digitalWrite(8, HIGH); delay(10); analogRead(A0); digitalWrite(8, LOW);</code>) และอ่านห่าง ๆ เช่น ทุก 1 นาที</p>",
    },
  ],

  wiring: {
    parts: ["Arduino UNO R3 + สาย USB × 1", "เซนเซอร์วัดระดับน้ำ (Water Level Sensor) × 1", "LED เขียว / เหลือง / แดง อย่างละ 1", "ตัวต้านทาน 220 Ω × 3", "เบรดบอร์ด × 1", "สายจัมเปอร์ผู้–ผู้ และผู้–เมีย", "แก้วน้ำ"],
    table: wiringTable,
    warnings: [
      { variant: "warn", title: "จุ่มน้ำได้เฉพาะลายทองแดง", html: "<p>ห้ามให้น้ำท่วมถึงหัวต่อสายและชิ้นส่วนด้านบนของแผ่น วางแก้วน้ำห่างจากบอร์ด UNO และเบรดบอร์ด เช็ดมือให้แห้งก่อนจับสาย</p>" },
      { variant: "tip", title: "ปรับเทียบ RAW_FULL", html: "<p>จุ่มเซนเซอร์ให้น้ำท่วมถึงปลายลายด้านบน อ่านค่าใน Serial Monitor แล้วใส่ใน <code>RAW_FULL</code> น้ำประปาแต่ละที่มีแร่ธาตุไม่เท่ากันจึงให้ค่าต่างกัน</p>" },
    ],
  },

  code: {
    filename: "water_level.ino",
    source: SOURCE,
    notes: {
      [L("WATER_PIN = A0")]: "ขา S ให้แรงดันแอนะล็อก จึงต่อขา A0–A5 ไม่ต้องเรียก pinMode",
      [L("RAW_FULL = 650")]: "ค่า analogRead ตอนน้ำท่วมลายเต็ม ที่ 5 V มักได้ราว 550–700 ให้วัดจากของจริง",
      [L("int raw")]: "อ่านค่า 0–1023 แห้งได้ใกล้ 0 น้ำยิ่งสูงค่ายิ่งมาก",
      [L("int level")]: "<code>map()</code> แปลง 0–RAW_FULL เป็น 0–100% (ทิศเดียวกัน ไม่ต้องกลับช่วงเหมือนเซนเซอร์ดิน)",
      [L("constrain(level")]: "ถ้าค่าเกิน RAW_FULL เล็กน้อย จะได้ไม่เกิน 100%",
      [L("level >= 10 ?")]: "เกณฑ์ซ้อนกัน: ไฟเขียวติดเมื่อมีน้ำตั้งแต่ 10% ขึ้นไป",
      [L("level >= 50 ?")]: "ไฟเหลืองติดเพิ่มเมื่อถึงครึ่งหนึ่ง",
      [L("level >= 85 ?")]: "ไฟแดงติดเพิ่มเมื่อใกล้เต็ม",
      [L('Serial.print("raw')]: "พิมพ์ทั้งค่าดิบและเปอร์เซ็นต์ในบรรทัดเดียว ช่วยตอนปรับเทียบ",
      [L("if (level >= 85)")]: "ข้อความเตือนพิมพ์เพิ่มเฉพาะตอนใกล้ล้น",
      [L("delay(500)")]: "อ่านทุกครึ่งวินาทีเพื่อการทดลอง งานจริงอ่านห่างกว่านี้ได้",
    },
  },

  sim: {
    camera: KIT_CAMERA,
    watch: [14, 5, 6, 7],
    inputs: [{
      type: "slider", part: "water", gpio: 14, label: "🪣 ระดับน้ำบนเซนเซอร์", min: 0, max: 100, value: 0, unit: "%",
      toAnalog: (v) => rawOf(v) * 4, toPart: (v) => v / 100,
    }],
    circuit,
    labels: { pins: ["A0", "D5", "D6", "D7", "5V"], parts: { water: "ระดับน้ำ", ledg: "มีน้ำ", ledy: "ครึ่งถัง", ledr: "ใกล้ล้น" } },
    script: {
      setup: [
        { line: L("Serial.begin"), action: (s) => s.serialBegin(115200) },
        { line: L("pinMode(LED_LOW"), action: (s) => s.pinMode(5, s.OUTPUT) },
        { line: L("pinMode(LED_MID"), action: (s) => s.pinMode(6, s.OUTPUT) },
        { line: L("pinMode(LED_HIGH"), action: (s) => s.pinMode(7, s.OUTPUT) },
      ],
      loop: [
        { line: L("int raw"), action: (s) => { s.vars.raw = s.analogRead(14); } },
        { line: L("int level"), action: (s) => { s.vars.level = s.map(s.vars.raw, 0, 650, 0, 100); } },
        { line: L("constrain(level"), action: (s) => { s.vars.level = Math.max(0, Math.min(100, s.vars.level)); } },
        { line: L("level >= 10 ?"), action: (s) => s.digitalWrite(5, s.vars.level >= 10 ? s.HIGH : s.LOW) },
        { line: L("level >= 50 ?"), action: (s) => s.digitalWrite(6, s.vars.level >= 50 ? s.HIGH : s.LOW) },
        { line: L("level >= 85 ?"), action: (s) => s.digitalWrite(7, s.vars.level >= 85 ? s.HIGH : s.LOW) },
        { line: L('Serial.print("raw'), action: (s) => s.serialPrint("raw = ") },
        { line: L("Serial.print(raw)"), action: (s) => s.serialPrint(s.vars.raw) },
        { line: L("ระดับน้ำ ≈"), action: (s) => s.serialPrint("  ระดับน้ำ ≈ ") },
        { line: L("Serial.print(level)"), action: (s) => s.serialPrint(s.vars.level) },
        { line: L('Serial.println(" %")'), action: (s) => s.serialPrintln(" %") },
        { line: L("if (level >= 85)"), action: (s) => (s.vars.level >= 85 ? null : "wait") },
        { line: L("เตือน: น้ำใกล้ล้น"), action: (s) => s.serialPrintln("เตือน: น้ำใกล้ล้น!") },
        { line: L("delay(500)"), label: "wait", delay: 500 },
      ],
    },
  },

  quiz: {
    questions: [
      { type: "mcq", q: "เมื่อระดับน้ำบนเซนเซอร์วัดระดับน้ำสูงขึ้น ค่า analogRead จะเป็นอย่างไร",
        choices: ["เพิ่มขึ้น", "ลดลง", "เท่าเดิม", "สลับ 0 กับ 1023"], answer: 0,
        explain: "น้ำท่วมลายมากขึ้น นำไฟฟ้ามากขึ้น ทรานซิสเตอร์บนแผ่นจึงให้แรงดันที่ขา S สูงขึ้น" },
      { type: "mcq", q: "ขา S ของเซนเซอร์วัดระดับน้ำควรต่อกับขาใดของ UNO",
        choices: ["ขา 13", "ขา A0", "ขา RESET", "ขา VIN"], answer: 1,
        explain: "ขา S ให้แรงดันแอนะล็อก ต้องต่อขา A0–A5 แล้วอ่านด้วย analogRead()" },
      { type: "tf", q: "เซนเซอร์วัดระดับน้ำในชุดคิตมีขา DO และตัวปรับระดับเหมือนเซนเซอร์น้ำฝน", answer: false,
        explain: "มีแค่ 3 ขา S, +, − จึงต้องตั้งระดับเตือนในโปรแกรมเอง" },
      { type: "mcq", q: "ถ้า RAW_FULL = 650 และอ่านได้ raw = 325 ค่า level จะเป็นเท่าใด",
        choices: ["25", "50", "65", "100"], answer: 1,
        explain: "map(325, 0, 650, 0, 100) = 50 เพราะ 325 เป็นครึ่งหนึ่งของ 650" },
      { type: "mcq", q: "ถ้า level = 60 จะมีไฟติดกี่ดวง",
        choices: ["ไม่ติดเลย", "1 ดวง (เขียว)", "2 ดวง (เขียว เหลือง)", "3 ดวง"], answer: 2,
        explain: "60 ≥ 10 ไฟเขียวติด, 60 ≥ 50 ไฟเหลืองติด แต่ 60 < 85 ไฟแดงยังดับ" },
      { type: "tf", q: "ควรจุ่มเซนเซอร์ให้น้ำท่วมทั้งแผ่นรวมถึงหัวต่อสายเพื่อให้ได้ค่าสูงสุด", answer: false,
        explain: "จุ่มได้เฉพาะลายทองแดง น้ำที่โดนหัวต่อและชิ้นส่วนจะทำให้ลัดวงจรและเสียหาย" },
    ],
  },
};
