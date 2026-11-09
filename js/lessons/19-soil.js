// บทที่ 19 — เซนเซอร์ความชื้นในดิน
const RAW_DRY = 3000, RAW_WET = 1300;

export default {
  id: "19",
  category: "sensor",
  title: "เซนเซอร์ความชื้นในดิน",
  subtitle: "ปรับเทียบค่าแอนะล็อกเป็นเปอร์เซ็นต์ แล้วเตือนเมื่อดินแห้ง",
  icon: "🌱",
  duration: 45,
  objectives: [
    "อธิบายความต่างของเซนเซอร์ดินแบบ resistive และ capacitive ได้",
    "ปรับเทียบ (calibrate) เซนเซอร์จากค่าจริงตอนแห้งและตอนเปียกได้",
    "ใช้ map() ที่ช่วงกลับทิศ และ constrain() จำกัดค่าได้",
    "เลือกขา ADC1 เพื่อให้ใช้งานร่วมกับ Wi-Fi ได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>วัดความชื้นในดินได้อย่างไร</h2>
        <div class="table-wrap"><table class="data">
          <thead><tr><th></th><th>แบบ resistive (ขาโลหะ 2 แฉก)</th><th>แบบ capacitive (บทนี้)</th></tr></thead>
          <tbody>
            <tr><td>หลักการ</td><td>จ่ายกระแสผ่านดิน วัดความต้านทาน</td><td>วัดความจุไฟฟ้าของดินรอบแผ่น PCB</td></tr>
            <tr><td>โลหะสัมผัสดิน</td><td>ใช่ — <strong>ผุกร่อนภายในไม่กี่สัปดาห์</strong></td><td>ไม่ — เคลือบกันน้ำ ใช้ได้นาน</td></tr>
            <tr><td>เหมาะกับ</td><td>ทดลองสั้น ๆ</td><td>งานจริงระยะยาว เช่น สมาร์ทฟาร์ม</td></tr>
          </tbody>
        </table></div>
        <p style="margin-top:14px">น้ำมีค่าไดอิเล็กทริกสูง ดินยิ่งชื้น ความจุยิ่งสูง เซนเซอร์แบบ capacitive จึงให้
        <strong>แรงดันต่ำลงเมื่อดินเปียก</strong> — ทิศทาง <em>กลับกับ</em> ที่คนส่วนใหญ่คาด</p>
        <h2>ต้องปรับเทียบก่อนใช้ (Calibration)</h2>
        <p>เซนเซอร์แต่ละตัวและดินแต่ละแบบให้ค่าไม่เท่ากัน จึงต้องหา 2 จุดอ้างอิงจากของจริง แล้วใส่ในโค้ด:</p>
        <ol>
          <li>พิมพ์ค่า <code>analogRead()</code> ออก Serial Monitor</li>
          <li><strong>จุดแห้ง:</strong> วางเซนเซอร์ในอากาศ จดค่า (เช่น 3000)</li>
          <li><strong>จุดเปียก:</strong> จุ่มในแก้วน้ำถึงเส้นที่กำหนด (อย่าให้น้ำโดนส่วนวงจร) จดค่า (เช่น 1300)</li>
          <li>ใช้ทั้งสองค่าแปลงเป็นเปอร์เซ็นต์ด้วย <code>map()</code></li>
        </ol>`,
    },
    {
      type: "figure",
      caption: "map(raw, 3000, 1300, 0, 100): ค่า ADC สูง = ดินแห้ง (0%), ค่า ADC ต่ำ = ดินเปียก (100%) — ช่วงกลับทิศได้",
      svg: `
<svg viewBox="0 0 600 170" width="600" role="img" aria-label="การแปลงค่า ADC เป็นเปอร์เซ็นต์ความชื้นแบบกลับทิศ">
  <defs><linearGradient id="soilg" x1="0" x2="1"><stop offset="0" stop-color="#2e2115"/><stop offset="1" stop-color="#c7a878"/></linearGradient></defs>
  <text x="20" y="40" style="font:600 12px var(--font-mono);fill:var(--text)">ADC</text>
  <rect x="70" y="24" width="480" height="24" rx="6" fill="url(#soilg)"/>
  <text x="70" y="70" style="font:600 12px var(--font-mono);fill:var(--text-2)">1300 (เปียก)</text>
  <text x="550" y="70" text-anchor="end" style="font:600 12px var(--font-mono);fill:var(--text-2)">3000 (แห้ง)</text>
  <text x="20" y="122" style="font:600 12px var(--font-mono);fill:var(--text)">%</text>
  <rect x="70" y="106" width="480" height="24" rx="6" fill="url(#soilg)"/>
  <text x="70" y="152" style="font:600 13px var(--font-mono);fill:var(--accent)">100%</text>
  <text x="550" y="152" text-anchor="end" style="font:600 13px var(--font-mono);fill:var(--accent)">0%</text>
  <text x="310" y="124" text-anchor="middle" style="font:600 13px var(--font-sans);fill:#fff">ค่าน้อย = ชื้นมาก</text>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>constrain(): กันค่าเกินช่วง</h2>
        <p>ค่าจริงอาจเกินจุดที่จดไว้เล็กน้อย เช่น ADC = 3100 ทำให้ <code>map()</code> ได้ −5%
        ใช้ <code>constrain(ค่า, 0, 100)</code> จำกัดให้อยู่ในช่วง 0–100 เสมอ</p>
        <h2>ทำไมบทนี้ใช้ขา D34</h2>
        <p>โครงงานเกษตรต้องส่งข้อมูลผ่าน Wi-Fi ซึ่งใช้ <strong>ADC1</strong> ได้เท่านั้น (GPIO 32–39) จึงฝึกต่อขา D34
        ตั้งแต่บทนี้ เมื่อไปถึงโครงงานโรงเรือนอัจฉริยะ (บทที่ 31) จะไม่ต้องย้ายสาย</p>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "อ่านเฉลี่ยให้ค่านิ่ง",
      html: "<p>ค่า ADC ของ ESP32 แกว่งได้ ลองอ่าน 10 ครั้งแล้วหาค่าเฉลี่ยด้วยลูป for ก่อนแปลงเป็นเปอร์เซ็นต์ และไม่ต้องอ่านถี่ ความชื้นดินเปลี่ยนช้ามาก อ่านทุกหลายนาทีก็พอในงานจริง</p>",
    },
    {
      type: "callout",
      variant: "warn",
      title: "ระวังน้ำโดนวงจร",
      html: "<p>เซนเซอร์เคลือบกันน้ำเฉพาะส่วนล่าง ปักไม่เกินเส้นที่กำหนด ส่วนชิปด้านบนต้องไม่เปียก ถ้าใช้กลางแจ้งให้เคลือบด้วยกาวร้อนหรือท่อหด</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "เซนเซอร์ความชื้นดินแบบ capacitive × 1", "LED แดง × 1", "LED เขียว × 1", "ตัวต้านทาน 220 Ω × 2", "เบรดบอร์ด × 2", "สายจัมเปอร์ × 7", "กระถางดิน"],
    table: [
      { device: "ESP32", pin: "แถวขวา / แถวซ้าย", to: "1:j5–j19 / 2:a5–a19 (คร่อมเบรดบอร์ด 2 แผ่น)" },
      { device: "เซนเซอร์ดิน", pin: "สายดำ / แดง / เหลือง (GND, VCC, AOUT)", to: "2:h22 / 2:h23 / 2:h24" },
      { device: "สายเหลือง", pin: "2:e8 (D34)", to: "2:j24 (AOUT)", wire: "#f2c21b" },
      { device: "สายแดง", pin: "1:f19 (3V3)", to: "2:j23 (VCC)", wire: "#e5484d" },
      { device: "สายดำ", pin: "2:e18 (GND) และ 2:j22", to: "ราง − แผ่น 2", wire: "#222222" },
      { device: "ตัวต้านทาน 220 Ω", pin: "จาก D25 และ D26", to: "2:e12→f12 และ 2:e13→f13" },
      { device: "LED แดง", pin: "ขายาว (+) / ขาสั้น (−)", to: "2:h12 / 2:h11 แล้ว 2:j11 → ราง −" },
      { device: "LED เขียว", pin: "ขายาว (+) / ขาสั้น (−)", to: "2:h13 / 2:h14 แล้ว 2:j14 → ราง −" },
    ],
    warnings: [
      { variant: "danger", title: "ใช้ไฟ 3.3 V เท่านั้น", html: "<p>ถ้าเลี้ยงเซนเซอร์ด้วย 5 V ขา AOUT อาจส่งแรงดันเกิน 3.3 V เข้าขา ADC ทำให้ขาเสียหาย</p>" },
      { variant: "tip", title: "ปรับเทียบในดินจริงด้วย", html: "<p>หลังจดค่าในอากาศกับน้ำแล้ว ลองปักในดินที่เพิ่งรดน้ำ และดินแห้ง เพื่อเลือกค่า <code>DRY_LIMIT</code> ให้เหมาะกับพืชนั้น ๆ</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "soil_moisture.ino",
    source: `// บทที่ 19: เซนเซอร์ความชื้นในดินแบบ capacitive
const int SOIL_PIN = 34;      // ADC1 ใช้ร่วมกับ Wi-Fi ได้
const int LED_DRY = 25;       // ไฟแดง = ดินแห้ง
const int LED_OK = 26;        // ไฟเขียว = ความชื้นพอดี
const int RAW_DRY = 3000;     // ค่าตอนอยู่ในอากาศ (ปรับเทียบเอง)
const int RAW_WET = 1300;     // ค่าตอนจุ่มน้ำ (ปรับเทียบเอง)
const int DRY_LIMIT = 35;     // ต่ำกว่านี้ (%) = ควรรดน้ำ

void setup() {
  Serial.begin(115200);
  pinMode(LED_DRY, OUTPUT);
  pinMode(LED_OK, OUTPUT);
}

void loop() {
  int raw = analogRead(SOIL_PIN);
  int percent = map(raw, RAW_DRY, RAW_WET, 0, 100);
  percent = constrain(percent, 0, 100);
  Serial.printf("raw=%d  ความชื้น=%d %%\\n", raw, percent);
  if (percent < DRY_LIMIT) {
    digitalWrite(LED_DRY, HIGH);
    digitalWrite(LED_OK, LOW);
  } else {
    digitalWrite(LED_DRY, LOW);
    digitalWrite(LED_OK, HIGH);
  }
  delay(1000);
}`,
    notes: {
      2: "D34 เป็นขารับเข้าอย่างเดียวของ ADC1 เหมาะกับเซนเซอร์แอนะล็อก ไม่ต้องเรียก pinMode",
      5: "ค่าจากการปรับเทียบ: เซนเซอร์อยู่ในอากาศ (แห้งสุด)",
      6: "ค่าจากการปรับเทียบ: เซนเซอร์อยู่ในน้ำ (เปียกสุด)",
      7: "เกณฑ์เตือน เลือกตามชนิดพืช",
      16: "อ่านค่าดิบ 0–4095",
      17: "<code>map()</code> รับช่วงกลับทิศได้: 3000 → 0% และ 1300 → 100%",
      18: "<code>constrain()</code> จำกัดผลให้อยู่ 0–100 แม้ค่าเกินจุดปรับเทียบ",
      19: "แสดงทั้งค่าดิบและเปอร์เซ็นต์ ช่วยตอนปรับเทียบ",
      20: "ดินแห้งกว่าเกณฑ์?",
      21: "แห้ง → ไฟแดงติด",
      25: "ชื้นพอ → ไฟเขียวติด",
      27: "อ่านทุก 1 วินาทีสำหรับการทดลอง งานจริงอ่านห่างกว่านี้มากได้",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [0, 175, 205], target: [4, 4, 26] },
    watch: [34, 25, 26],
    inputs: [{
      type: "slider", part: "soil", gpio: 34, label: "💧 ความชื้นดินจริง", min: 0, max: 100, value: 60, unit: "%",
      toAnalog: (v) => RAW_DRY - (v / 100) * (RAW_DRY - RAW_WET), toPart: (v) => v / 100,
    }],
    circuit: {
      breadboard: { rows: 30, count: 2 },
      board: { row: 5 },
      parts: [
        { id: "soil", type: "soil", pins: ["2:h22", "2:h23", "2:h24"], at: { row: 24, front: 42 } },
        { id: "rr", type: "resistor", ohms: 220, from: "2:e12", to: "2:f12" },
        { id: "rg", type: "resistor", ohms: 220, from: "2:e13", to: "2:f13" },
        { id: "ledr", type: "led", color: "red", anode: "2:h12", cathode: "2:h11", gpio: 25 },
        { id: "ledg", type: "led", color: "green", anode: "2:h13", cathode: "2:h14", gpio: 26 },
      ],
      wires: [
        { id: "sig", from: "2:e8", to: "2:j24", color: "yellow", height: 12 },
        { id: "v33", from: "1:f19", to: "2:j23", color: "red", height: 22 },
        { id: "g0", from: "2:e18", to: "2:J-:18", color: "black", height: 8 },
        { id: "g1", from: "2:j22", to: "2:J-:22", color: "black" },
        { id: "kr", from: "2:j11", to: "2:J-:11", color: "black" },
        { id: "kg", from: "2:j14", to: "2:J-:14", color: "black" },
      ],
      flows: [
        { gpio: 25, path: ["2:c12", "rr", "ledr", "kr", "g0", "2:c18"] },
        { gpio: 26, path: ["2:c13", "rg", "ledg", "kg", "g0", "2:c18"], color: 0x7dff9a },
      ],
    },
    labels: { pins: ["L3", "L7", "L8", "L13", "R14"], parts: { soil: "เซนเซอร์ในดิน" } },
    script: {
      setup: [
        { line: 10, action: (s) => s.serialBegin(115200) },
        { line: 11, action: (s) => s.pinMode(25, s.OUTPUT) },
        { line: 12, action: (s) => s.pinMode(26, s.OUTPUT) },
      ],
      loop: [
        { line: 16, action: (s) => { s.vars.raw = s.analogRead(34); } },
        { line: 17, action: (s) => { s.vars.percent = s.map(s.vars.raw, RAW_DRY, RAW_WET, 0, 100); } },
        { line: 18, action: (s) => { s.vars.percent = s.constrain(s.vars.percent, 0, 100); } },
        { line: 19, action: (s) => s.serialPrintln(`raw=${s.vars.raw}  ความชื้น=${s.vars.percent} %`) },
        { line: 20, action: (s) => (s.vars.percent < 35 ? null : "else") },
        { line: 21, action: (s) => s.digitalWrite(25, s.HIGH) },
        { line: 22, action: (s) => { s.digitalWrite(26, s.LOW); return "wait"; } },
        { line: 24, label: "else", action: (s) => s.digitalWrite(25, s.LOW) },
        { line: 25, action: (s) => s.digitalWrite(26, s.HIGH) },
        { line: 27, label: "wait", delay: 1000 },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "เซนเซอร์ความชื้นดินแบบ capacitive ดีกว่าแบบ resistive อย่างไร",
        choices: ["ราคาถูกกว่าเสมอ", "ไม่มีโลหะสัมผัสดิน จึงไม่ผุกร่อน ใช้งานได้นาน", "ไม่ต้องใช้ไฟเลี้ยง", "วัดอุณหภูมิได้ด้วย"],
        answer: 1,
        explain: "แบบ resistive มีกระแสผ่านขาโลหะในดินจึงกัดกร่อนเร็ว",
      },
      {
        type: "mcq",
        q: "เซนเซอร์แบบ capacitive ในบทนี้ เมื่อดินเปียกขึ้น ค่า analogRead จะเป็นอย่างไร",
        choices: ["เพิ่มขึ้น", "ลดลง", "ไม่เปลี่ยน", "เป็น 4095 เสมอ"],
        answer: 1,
        explain: "ดินชื้นทำให้แรงดันเอาต์พุตต่ำลง จึงต้องใช้ map แบบกลับทิศ",
      },
      {
        type: "mcq",
        q: "map(2150, 3000, 1300, 0, 100) ได้ประมาณเท่าใด",
        choices: ["0", "25", "50", "100"],
        answer: 2,
        explain: "2150 อยู่กึ่งกลางระหว่าง 3000 กับ 1300 จึงได้ประมาณ 50%",
      },
      {
        type: "tf",
        q: "constrain(120, 0, 100) ได้ผลลัพธ์เป็น 100",
        answer: true,
        explain: "constrain จำกัดค่าให้อยู่ในช่วงที่กำหนด ค่าเกินจะถูกตัดที่ขอบ",
      },
      {
        type: "mcq",
        q: "ทำไมโครงงานที่ใช้ Wi-Fi ควรต่อเซนเซอร์แอนะล็อกที่ GPIO 32–39",
        choices: ["เพราะเป็นขาที่จ่ายไฟได้แรงที่สุด", "เพราะเป็น ADC1 ซึ่งใช้งานได้ขณะเปิด Wi-Fi ส่วน ADC2 ใช้ไม่ได้", "เพราะเร็วกว่า", "เพราะอยู่ใกล้เสาอากาศ"],
        answer: 1,
        explain: "วงจร Wi-Fi ใช้ ADC2 อยู่ ขา ADC2 จึงอ่านค่าไม่ได้เมื่อเปิด Wi-Fi",
      },
      {
        type: "tf",
        q: "ควรเลี้ยงเซนเซอร์ด้วย 5 V เพื่อให้ได้ค่าละเอียดกว่า",
        answer: false,
        explain: "ขา AOUT อาจส่งแรงดันเกิน 3.3 V เข้าขา ADC ของ ESP32 จนเสียหาย",
      },
    ],
  },
};
