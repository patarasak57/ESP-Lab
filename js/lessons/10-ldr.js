// บทที่ 10 — LDR วัดแสง
// แบบจำลอง LDR: R ≈ 50 kΩ × (lux / 10)^-0.8 ต่อกับตัวต้านทาน 10 kΩ ลง GND
const lux = (v) => 10 ** ((v / 100) * 3);                 // slider 0–100 → 1–1000 lux
const ldrOhms = (l) => 50000 * (l / 10) ** -0.8;
const adcFromSlider = (v) => (10000 / (10000 + ldrOhms(lux(v)))) * 4095;

export default {
  id: "10",
  category: "input",
  title: "LDR วัดแสง",
  subtitle: "วัดความสว่างด้วย LDR และวงจรแบ่งแรงดัน",
  icon: "🌗",
  duration: 45,
  objectives: [
    "อธิบายการเปลี่ยนแปลงความต้านทานของ LDR ตามแสงได้",
    "ต่อวงจรแบ่งแรงดันระหว่าง LDR กับตัวต้านทานคงที่ได้",
    "คำนวณแรงดันที่จุดกลางของวงจรแบ่งแรงดันได้",
    "เขียนโปรแกรมเปิดไฟอัตโนมัติเมื่อมืดด้วยค่าขีดแบ่งได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>LDR: ตัวต้านทานที่ไวต่อแสง</h2>
        <p>LDR (Light Dependent Resistor) ทำจากสารที่นำไฟฟ้าได้ดีขึ้นเมื่อโดนแสง
        <strong>แสงมาก → ความต้านทานน้อย</strong>, <strong>มืด → ความต้านทานมาก</strong></p>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>สภาพแสง</th><th>ความสว่างโดยประมาณ</th><th>ความต้านทาน LDR (โดยประมาณ)</th></tr></thead>
          <tbody>
            <tr><td>ห้องมืด / กลางคืน</td><td>1 lux</td><td>≈ 300 kΩ</td></tr>
            <tr><td>ห้องที่เปิดไฟสลัว</td><td>50 lux</td><td>≈ 14 kΩ</td></tr>
            <tr><td>ห้องเรียนเปิดไฟ</td><td>300 lux</td><td>≈ 3.3 kΩ</td></tr>
            <tr><td>ข้างหน้าต่างตอนกลางวัน</td><td>1000 lux</td><td>≈ 1.3 kΩ</td></tr>
          </tbody>
        </table></div>
        <h2>ESP32 อ่านความต้านทานโดยตรงไม่ได้</h2>
        <p>ADC อ่านได้แค่ <em>แรงดัน</em> จึงต้องแปลงความต้านทานเป็นแรงดันด้วย <strong>วงจรแบ่งแรงดัน</strong>
        คือต่อ LDR อนุกรมกับตัวต้านทานคงที่ 10 kΩ ระหว่าง 3.3 V กับ GND แล้วอ่านแรงดันที่จุดกึ่งกลาง</p>`,
    },
    {
      type: "figure",
      caption: "Vout = 3.3 × 10k ÷ (10k + R_LDR) — สว่าง: R_LDR น้อย Vout สูง • มืด: R_LDR มาก Vout ต่ำ",
      svg: `
<svg viewBox="0 0 560 230" width="560" role="img" aria-label="วงจรแบ่งแรงดัน LDR กับตัวต้านทาน 10 กิโลโอห์ม">
  <text x="70" y="24" style="font:600 13px var(--font-mono);fill:#e5484d">3.3 V</text>
  <line x1="90" y1="30" x2="90" y2="46" style="stroke:var(--text)" stroke-width="2.5"/>
  <circle cx="90" cy="70" r="22" style="fill:#e7c27a;stroke:var(--text)" stroke-width="2"/>
  <path d="M78 62 h24 M78 70 h24 M78 78 h24" style="stroke:#a2482a" stroke-width="3"/>
  <path d="M40 42 l16 12 m-6 0 h6 v-6 M30 56 l16 12 m-6 0 h6 v-6" fill="none" style="stroke:var(--warn)" stroke-width="2"/>
  <text x="122" y="74" style="font:600 13px var(--font-sans);fill:var(--text)">LDR</text>
  <line x1="90" y1="92" x2="90" y2="120" style="stroke:var(--text)" stroke-width="2.5"/>
  <circle cx="90" cy="120" r="4.5" style="fill:var(--accent)"/>
  <line x1="90" y1="120" x2="200" y2="120" style="stroke:var(--accent)" stroke-width="2.5"/>
  <text x="208" y="116" style="font:600 13px var(--font-mono);fill:var(--accent)">Vout → GPIO 4 (ADC)</text>
  <line x1="90" y1="120" x2="90" y2="134" style="stroke:var(--text)" stroke-width="2.5"/>
  <polyline points="90,134 90,138 80,144 100,154 80,164 100,174 90,180 90,190" fill="none" style="stroke:var(--text)" stroke-width="2.5" stroke-linejoin="round"/>
  <text x="110" y="166" style="font:600 13px var(--font-mono);fill:var(--text)">10 kΩ</text>
  <line x1="74" y1="196" x2="106" y2="196" style="stroke:var(--text)" stroke-width="2.5"/>
  <line x1="80" y1="202" x2="100" y2="202" style="stroke:var(--text)" stroke-width="2"/>
  <text x="114" y="204" style="font:12px var(--font-mono);fill:var(--text-2)">GND</text>
  <g style="font:13px var(--font-mono);fill:var(--text-2)">
    <text x="300" y="160">สว่าง 300 lux → ≈ 2.48 V → ADC ≈ 3080</text>
    <text x="300" y="184">สลัว 25 lux  → ≈ 0.97 V → ADC ≈ 1200</text>
    <text x="300" y="208">มืด 1 lux    → ≈ 0.10 V → ADC ≈ 125</text>
  </g>
</svg>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "อยากให้ค่ากลับทิศ (มืด = ค่ามาก)?",
      html: "<p>สลับตำแหน่ง LDR กับตัวต้านทาน 10 kΩ: ให้ตัวต้านทานอยู่ด้าน 3.3 V และ LDR อยู่ด้าน GND ค่าที่อ่านได้จะเพิ่มขึ้นเมื่อมืด เลือกได้ตามความสะดวกในการเขียนเงื่อนไข</p>",
    },
    {
      type: "html",
      html: `
        <h2>ไฟกลางคืนอัตโนมัติ</h2>
        <p>อ่านค่าแสงทุก ๆ ช่วงเวลา ถ้าต่ำกว่าค่าขีดแบ่ง (มืด) ให้เปิด LED ถ้าสูงกว่า (สว่าง) ให้ปิด
        หลักการเดียวกับไฟถนนที่เปิดเองตอนค่ำ ค่าขีดแบ่งควรหาจากการทดลองจริง: อ่านค่าตอนเปิดไฟและปิดไฟห้อง แล้วเลือกค่าระหว่างกลาง</p>`,
    },
    {
      type: "callout",
      variant: "warn",
      title: "ไฟกะพริบตอนแสงอยู่ใกล้ค่าขีดแบ่ง",
      html: "<p>ถ้าแสงอยู่ใกล้ค่าขีดแบ่งพอดี ค่าที่แกว่งเล็กน้อยจะทำให้ LED ติด–ดับสลับไปมา วิธีแก้คือใช้ <strong>2 ค่าขีดแบ่ง</strong> (hysteresis) เช่น เปิดเมื่อต่ำกว่า 1100 แต่ปิดเมื่อสูงกว่า 1400</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "LDR × 1", "ตัวต้านทาน 10 kΩ (น้ำตาล-ดำ-ส้ม) × 1", "LED สีแดง × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 6"],
    table: [
      { device: "สายแดง", pin: "a19 (แถวของ 3V3)", to: "a20", wire: "#e5484d" },
      { device: "LDR", pin: "2 ขา (ไม่มีขั้ว)", to: "c20 และ c23" },
      { device: "ตัวต้านทาน 10 kΩ", pin: "2 ขา", to: "d23 และ d26" },
      { device: "สายเหลือง", pin: "a15 (แถวของ D4)", to: "a23 (จุดกลาง)", wire: "#f2c21b" },
      { device: "สายดำ", pin: "a26", to: "ราง −", wire: "#222222" },
      { device: "สายส้ม", pin: "a16 (แถวของ D2)", to: "a28", wire: "#f08a24" },
      { device: "ตัวต้านทาน 220 Ω", pin: "2 ขา", to: "c28 และ c31" },
      { device: "LED", pin: "ขายาว (+) / ขาสั้น (−)", to: "d31 / d32" },
      { device: "สายดำ", pin: "a32 และ a18 (GND)", to: "ราง −", wire: "#222222" },
    ],
    warnings: [
      { variant: "warn", title: "อย่าสลับตัวต้านทาน 10 kΩ กับ 220 Ω", html: "<p>ถ้าใช้ 220 Ω ในวงจรแบ่งแรงดัน ค่าที่อ่านได้จะต่ำมากเกือบตลอด เพราะ 220 Ω น้อยกว่าความต้านทาน LDR หลายเท่า</p>" },
      { variant: "tip", title: "LED อย่าส่องเข้า LDR", html: "<p>ถ้า LED วางใกล้และหันเข้าหา LDR เมื่อไฟติด LDR จะคิดว่าสว่าง แล้วสั่งปิดไฟ เกิดการกะพริบวนไม่จบ ให้วางห่างกันหรือหันคนละทิศ</p>" },
      { variant: "tip", title: "ทดลองด้วยมือ", html: "<p>ใช้ฝ่ามือบังหรือไฟฉายจากมือถือส่อง แล้วดูค่าใน Serial Monitor เปลี่ยนตาม</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "night_light.ino",
    source: `// บทที่ 10: LDR ไฟกลางคืนอัตโนมัติ
const int LDR_PIN = 4;      // จุดกลางวงจรแบ่งแรงดัน
const int LED_PIN = 2;
const int DARK = 1200;      // ต่ำกว่าค่านี้ = มืด

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  int light = analogRead(LDR_PIN);   // 0 (มืด) – 4095 (สว่าง)
  Serial.print("แสง = ");
  Serial.println(light);
  if (light < DARK) {
    digitalWrite(LED_PIN, HIGH);     // มืด → เปิดไฟ
  } else {
    digitalWrite(LED_PIN, LOW);      // สว่าง → ปิดไฟ
  }
  delay(300);
}`,
    notes: {
      2: "ขา ADC ต่อที่จุดกลางระหว่าง LDR กับตัวต้านทาน 10 kΩ",
      4: "ค่าขีดแบ่งความมืด ปรับตามสถานที่ใช้งานจริง (ดูค่าจาก Serial Monitor ก่อน)",
      12: "อ่านแรงดันที่จุดกลาง: สว่างมาก → R ของ LDR น้อย → แรงดันสูง → ค่ามาก",
      13: "พิมพ์ค่าไว้สำหรับดูและเลือก DARK",
      15: "เงื่อนไข: ค่าน้อยกว่า DARK แปลว่ามืด",
      16: "มืด → เปิด LED",
      18: "สว่าง → ปิด LED",
      20: "อ่านทุก 0.3 วินาที แสงเปลี่ยนไม่เร็ว ไม่ต้องอ่านถี่",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [6, 104, 108], target: [6, 0, 0] },
    watch: [4, 2],
    inputs: [{
      type: "slider", part: "ldr1", gpio: 4, label: "☀️ แสงรอบตัว", min: 0, max: 100, value: 80,
      format: (v) => `${Math.round(lux(v))} lux`,
      toAnalog: adcFromSlider,
      ambient: (v) => v / 100,
    }],
    circuit: {
      breadboard: { rows: 34 },
      board: { row: 5 },
      parts: [
        { id: "ldr1", type: "ldr", from: "c20", to: "c23" },
        { id: "r10k", type: "resistor", ohms: 10000, from: "d23", to: "d26" },
        { id: "r1", type: "resistor", ohms: 220, from: "c28", to: "c31" },
        { id: "led1", type: "led", color: "red", anode: "d31", cathode: "d32", gpio: 2 },
      ],
      wires: [
        { id: "wv", from: "a19", to: "a20", color: "red", height: 3 },
        { id: "ws", from: "a15", to: "a23", color: "yellow", height: 8 },
        { id: "wg1", from: "a26", to: "A-:26", color: "black" },
        { id: "wl", from: "a16", to: "a28", color: "orange", height: 14 },
        { id: "wg2", from: "a32", to: "A-:32", color: "black" },
        { id: "wg", from: "a18", to: "A-:18", color: "black" },
      ],
      flows: [{ gpio: 2, path: ["b16", "wl", "r1", "led1", "wg2", "wg", "b18"] }],
    },
    labels: { pins: ["R10", "R11", "R13", "R14"], parts: { ldr1: "LDR", r10k: "10 kΩ", led1: "LED" } },
    script: {
      setup: [
        { line: 7, action: (s) => s.serialBegin(115200) },
        { line: 8, action: (s) => s.pinMode(2, s.OUTPUT) },
      ],
      loop: [
        { line: 12, action: (s) => { s.vars.light = s.analogRead(4); } },
        { line: 13, action: (s) => s.serialPrint("แสง = ") },
        { line: 14, action: (s) => s.serialPrintln(s.vars.light) },
        { line: 15, action: (s) => (s.vars.light < 1200 ? null : "else") },
        { line: 16, action: (s) => { s.digitalWrite(2, s.HIGH); return "wait"; } },
        { line: 18, label: "else", action: (s) => s.digitalWrite(2, s.LOW) },
        { line: 20, label: "wait", delay: 300 },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "เมื่อแสงที่ตกกระทบ LDR มากขึ้น ความต้านทานของ LDR จะเป็นอย่างไร",
        choices: ["เพิ่มขึ้น", "ลดลง", "เท่าเดิม", "เป็นศูนย์ทันที"],
        answer: 1,
        explain: "แสงมากทำให้สารใน LDR นำไฟฟ้าได้ดีขึ้น ความต้านทานจึงลดลง",
      },
      {
        type: "mcq",
        q: "ทำไมต้องต่อ LDR เป็นวงจรแบ่งแรงดันกับตัวต้านทานคงที่",
        choices: [
          "เพราะ ADC อ่านได้เฉพาะแรงดัน ต้องแปลงความต้านทานเป็นแรงดันก่อน",
          "เพื่อให้ LDR สว่างขึ้น",
          "เพื่อป้องกัน Wi-Fi รบกวน",
          "เพราะ LDR มีขั้วบวกลบ",
        ],
        answer: 0,
        explain: "วงจรแบ่งแรงดันเปลี่ยนการเปลี่ยนแปลงความต้านทานให้เป็นการเปลี่ยนแปลงแรงดันที่ ADC อ่านได้",
      },
      {
        type: "mcq",
        q: "ในวงจร 3.3 V → LDR → จุดกลาง → 10 kΩ → GND ถ้า LDR มีค่า 10 kΩ แรงดันที่จุดกลางเท่าใด",
        choices: ["0 V", "1.1 V", "1.65 V", "3.3 V"],
        answer: 2,
        explain: "Vout = 3.3 × 10k ÷ (10k + 10k) = 1.65 V (ตัวต้านทานเท่ากันแบ่งแรงดันครึ่งหนึ่ง)",
      },
      {
        type: "tf",
        q: "LDR มีขั้วบวกและขั้วลบ ต้องเสียบให้ถูกทิศทาง",
        answer: false,
        explain: "LDR เป็นตัวต้านทาน ไม่มีขั้ว เสียบด้านไหนก็ได้",
      },
      {
        type: "mcq",
        q: "ไฟกลางคืนติด–ดับสลับเร็ว ๆ เมื่อแสงอยู่ใกล้ค่าขีดแบ่ง วิธีแก้ที่เหมาะสมคือ",
        choices: ["ใช้ค่าขีดแบ่ง 2 ค่า (hysteresis) สำหรับเปิดและปิด", "ลบ delay ออก", "ใช้ LED สีอื่น", "ต่อ LDR เข้ากับ 5 V"],
        answer: 0,
        explain: "การแยกค่าเปิดกับค่าปิดให้ห่างกันเล็กน้อย ป้องกันการสลับไปมาจากสัญญาณที่แกว่ง",
      },
      {
        type: "tf",
        q: "ถ้า LED ของไฟกลางคืนส่องเข้า LDR โดยตรง อาจทำให้ไฟกะพริบวนไม่หยุด",
        answer: true,
        explain: "LED ติด → LDR เห็นว่าสว่าง → สั่งปิด → มืดอีก → สั่งเปิด วนซ้ำ",
      },
    ],
  },
};
