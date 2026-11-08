// บทที่ 9 — VR, ADC และ PWM
export default {
  id: "09",
  category: "input",
  title: "VR, ADC และ PWM",
  subtitle: "อ่านค่าแอนะล็อกจากตัวต้านทานปรับค่า แล้วหรี่ไฟด้วย PWM",
  icon: "🎛️",
  duration: 60,
  objectives: [
    "อธิบายความแตกต่างของสัญญาณดิจิทัลและแอนะล็อกได้",
    "อธิบายการทำงานของ VR ในฐานะวงจรแบ่งแรงดันได้",
    "อ่านค่าด้วย analogRead() และแปลงค่า ADC เป็นแรงดันได้",
    "ใช้ map() และ ledcWrite() ปรับความสว่าง LED ตามตำแหน่ง VR ได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>ดิจิทัล vs แอนะล็อก</h2>
        <p>บทที่ผ่านมา ขาอ่านได้แค่ 2 สถานะ (HIGH / LOW) เรียกว่า <strong>ดิจิทัล</strong> แต่ปริมาณในโลกจริง เช่น
        ความสว่าง อุณหภูมิ หรือตำแหน่งลูกบิด เปลี่ยนได้ต่อเนื่อง เรียกว่า <strong>แอนะล็อก</strong>
        ESP32 มีวงจร <strong>ADC (Analog-to-Digital Converter)</strong> แปลงแรงดัน 0–3.3 V เป็นตัวเลข</p>
        <h2>VR คือวงจรแบ่งแรงดัน</h2>
        <p>VR (Variable Resistor หรือ Potentiometer) มี 3 ขา ขาริมต่อ 3.3 V และ GND ขากลาง (wiper) เลื่อนไปตามแถบความต้านทาน
        เมื่อหมุนลูกบิด แรงดันที่ขากลางจึงเปลี่ยนได้ตั้งแต่ 0 V ถึง 3.3 V</p>`,
    },
    {
      type: "figure",
      caption: "หมุน VR → แรงดันขากลางเปลี่ยน 0–3.3 V → ADC แปลงเป็น 0–4095",
      svg: `
<svg viewBox="0 0 620 200" width="620" role="img" aria-label="VR เป็นวงจรแบ่งแรงดัน ต่อเข้า ADC">
  <text x="40" y="34" style="font:600 13px var(--font-mono);fill:#e5484d">3.3 V</text>
  <line x1="60" y1="40" x2="60" y2="56" style="stroke:var(--text)" stroke-width="2.5"/>
  <rect x="48" y="56" width="24" height="100" rx="4" style="fill:var(--surface-2);stroke:var(--text)" stroke-width="2"/>
  <line x1="60" y1="156" x2="60" y2="172" style="stroke:var(--text)" stroke-width="2.5"/>
  <text x="44" y="190" style="font:600 13px var(--font-mono);fill:var(--text-2)">GND</text>
  <path d="M100 106 L76 106 M84 98 L76 106 L84 114" fill="none" style="stroke:var(--accent)" stroke-width="2.5"/>
  <line x1="100" y1="106" x2="200" y2="106" style="stroke:var(--accent)" stroke-width="2.5"/>
  <text x="112" y="96" style="font:12px var(--font-sans);fill:var(--accent)">ขากลาง (wiper)</text>
  <rect x="200" y="76" width="110" height="60" rx="10" style="fill:var(--accent-soft);stroke:var(--accent)" stroke-width="2"/>
  <text x="255" y="102" text-anchor="middle" style="font:700 15px var(--font-sans);fill:var(--text)">ADC</text>
  <text x="255" y="122" text-anchor="middle" style="font:12px var(--font-mono);fill:var(--text-2)">12 บิต</text>
  <line x1="310" y1="106" x2="350" y2="106" style="stroke:var(--text-2)" stroke-width="2"/>
  <g style="font:13px var(--font-mono)">
    <text x="360" y="62" style="fill:var(--text-2)">0.00 V  →     0</text>
    <text x="360" y="92" style="fill:var(--text-2)">0.83 V  →  1024</text>
    <text x="360" y="122" style="fill:var(--text)">1.65 V  →  2048</text>
    <text x="360" y="152" style="fill:var(--text-2)">3.30 V  →  4095</text>
  </g>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>แปลงค่า ADC เป็นแรงดัน</h2>
        <p>ADC 12 บิตแบ่งช่วง 0–3.3 V ออกเป็น 4096 ระดับ (2<sup>12</sup>) ดังนั้น
        <code>แรงดัน = ค่า ADC × 3.3 ÷ 4095</code> เช่น ADC = 2048 → 2048 × 3.3 ÷ 4095 ≈ 1.65 V</p>
        <h2>map(): ย่อหรือขยายช่วงตัวเลข</h2>
        <p>ADC ได้ 0–4095 แต่ PWM 8 บิตรับ 0–255 ใช้ <code>map(ค่า, 0, 4095, 0, 255)</code>
        เทียบบัญญัติไตรยางศ์ให้อัตโนมัติ (ผลเป็นจำนวนเต็ม)</p>
        <h2>PWM: หรี่ไฟด้วยการเปิด–ปิดเร็ว ๆ</h2>
        <p>ขา GPIO ส่งแรงดันแอนะล็อกจริงไม่ได้ (ยกเว้นขา DAC) จึงใช้ <strong>PWM</strong> เปิด–ปิดหลายพันครั้งต่อวินาที
        สัดส่วนเวลาที่เปิด (duty cycle) ยิ่งมาก LED ยิ่งสว่าง ESP32 ใช้ <code>ledcAttach()</code> และ <code>ledcWrite()</code></p>`,
    },
    { type: "tool", tool: "pwm", note: "ลองปรับ duty cycle แล้วดูแรงดันเฉลี่ยและค่า ledcWrite ที่ได้" },
    {
      type: "callout",
      variant: "warn",
      title: "ADC1 กับ ADC2 และ Wi-Fi",
      html: "<p>ESP32 มี ADC 2 ชุด: <strong>ADC1</strong> (GPIO 32–39) และ <strong>ADC2</strong> (GPIO 0, 2, 4, 12–15, 25–27) ADC2 ใช้ไม่ได้ขณะเปิด Wi-Fi บทนี้ใช้ GPIO 4 (ADC2) เพราะอยู่ในแถวที่เสียบสายได้บนเบรดบอร์ดแผ่นเดียว ถ้าทำโครงงาน IoT ที่ใช้ Wi-Fi ให้ย้ายไปขา ADC1 เช่น GPIO 34</p>",
    },
    {
      type: "callout",
      variant: "tip",
      title: "ADC ของ ESP32 ไม่เป็นเส้นตรงที่ปลายช่วง",
      html: "<p>ใกล้ 0 V และใกล้ 3.3 V ค่าอาจตัน (เช่น 0 V อ่านได้ 0 ไปจนถึงราว 0.1 V) ถ้าต้องการแรงดันแม่นยำใช้ <code>analogReadMilliVolts()</code> ซึ่งชดเชยค่าให้แล้ว</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "VR 10 kΩ × 1", "LED สีแดง × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 6"],
    table: [
      { device: "VR", pin: "3 ขา", to: "d21, d23, d25" },
      { device: "สายแดง", pin: "a19 (แถวของ 3V3)", to: "a21 (ขาริม VR)", wire: "#e5484d" },
      { device: "สายเหลือง", pin: "a15 (แถวของ D4)", to: "a23 (ขากลาง VR)", wire: "#f2c21b" },
      { device: "สายดำ", pin: "a25 (ขาริม VR)", to: "ราง −", wire: "#222222" },
      { device: "สายส้ม", pin: "a16 (แถวของ D2)", to: "a27", wire: "#f08a24" },
      { device: "ตัวต้านทาน 220 Ω", pin: "2 ขา", to: "c27 และ c30" },
      { device: "LED", pin: "ขายาว (+) / ขาสั้น (−)", to: "d30 / d31" },
      { device: "สายดำ", pin: "a31 และ a18 (GND)", to: "ราง −", wire: "#222222" },
    ],
    warnings: [
      { variant: "danger", title: "ห้ามต่อขาริม VR กับ VIN (5 V)", html: "<p>ขา ADC ทนได้ไม่เกิน 3.3 V ต้องใช้ขา 3V3 เท่านั้น ถ้าต่อ 5 V ขากลางจะส่งแรงดันเกินเข้าขา GPIO</p>" },
      { variant: "warn", title: "ห้ามต่อขากลางกับไฟเลี้ยงโดยตรง", html: "<p>ถ้าหมุน VR สุดด้านหนึ่งขณะขากลางต่อ 3V3 หรือ GND อยู่ จะลัดวงจรผ่าน VR ขากลางต้องต่อเข้าขา ADC เท่านั้น</p>" },
      { variant: "tip", title: "หมุนแล้วค่ากลับทิศ?", html: "<p>สลับสายขาริมทั้งสองข้าง (3V3 กับ GND) ค่าจะเพิ่มในทิศที่หมุนตามเข็มนาฬิกา</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "pot_dimmer.ino",
    source: `// บทที่ 9: ใช้ VR ปรับความสว่าง LED
const int POT_PIN = 4;    // ขากลางของ VR → D4 (ADC2_CH0)
const int LED_PIN = 2;

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);           // อ่านค่า 0–4095
  ledcAttach(LED_PIN, 5000, 8);       // PWM 5 kHz, 8 บิต (0–255)
}

void loop() {
  int raw = analogRead(POT_PIN);          // 0–4095
  float volt = raw * 3.3 / 4095.0;        // แปลงเป็นโวลต์
  int duty = map(raw, 0, 4095, 0, 255);   // ย่อสเกลเป็น 0–255
  ledcWrite(LED_PIN, duty);
  Serial.printf("ADC=%d  V=%.2f  duty=%d\\n", raw, volt, duty);
  delay(200);
}`,
    notes: {
      2: "ขากลางของ VR ต่อเข้า GPIO 4 ซึ่งเป็นขา ADC2 ช่อง 0",
      7: "<code>analogReadResolution(12)</code> กำหนดความละเอียด 12 บิต (เป็นค่าเริ่มต้นอยู่แล้ว เขียนไว้ให้ชัดเจน)",
      8: "<code>ledcAttach(ขา, ความถี่, บิต)</code> เปิด PWM บนขา LED: 5 kHz เร็วพอที่ตาไม่เห็นการกะพริบ, 8 บิต = ค่า 0–255",
      12: "<code>analogRead()</code> อ่านแรงดันที่ขาเป็นตัวเลข 0–4095 ไม่ต้องเรียก pinMode ก่อน",
      13: "แปลงเป็นโวลต์ด้วยบัญญัติไตรยางศ์ ต้องเขียน 4095.0 ให้เป็นทศนิยม",
      14: "<code>map()</code> แปลงช่วง 0–4095 เป็น 0–255 ให้ตรงกับความละเอียดของ PWM",
      15: "<code>ledcWrite(ขา, duty)</code> กำหนด duty cycle: 0 = ดับ, 128 ≈ 50%, 255 = สว่างสุด",
      16: "<code>Serial.printf()</code> พิมพ์หลายค่าในบรรทัดเดียว: <code>%d</code> = จำนวนเต็ม, <code>%.2f</code> = ทศนิยม 2 ตำแหน่ง, <code>\\n</code> = ขึ้นบรรทัดใหม่",
      17: "อ่านทุก 200 ms หมุน VR แล้วเห็นผลแทบทันที",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [6, 104, 108], target: [6, 0, 0] },
    watch: [4, 2],
    inputs: [{
      type: "slider", part: "pot1", gpio: 4, label: "หมุน VR", min: 0, max: 100, value: 30, unit: "%",
      toAnalog: (v) => (v / 100) * 4095, toPart: (v) => v / 100,
    }],
    circuit: {
      breadboard: { rows: 34 },
      board: { row: 5 },
      parts: [
        { id: "pot1", type: "pot", pins: ["d21", "d23", "d25"], label: "10 kΩ" },
        { id: "r1", type: "resistor", ohms: 220, from: "c27", to: "c30" },
        { id: "led1", type: "led", color: "red", anode: "d30", cathode: "d31", gpio: 2 },
      ],
      wires: [
        { id: "wv", from: "a19", to: "a21", color: "red", height: 4 },
        { id: "ws", from: "a15", to: "a23", color: "yellow", height: 8 },
        { id: "wg1", from: "a25", to: "A-:25", color: "black" },
        { id: "wl", from: "a16", to: "a27", color: "orange", height: 14 },
        { id: "wg2", from: "a31", to: "A-:31", color: "black" },
        { id: "wg", from: "a18", to: "A-:18", color: "black" },
      ],
      flows: [{ gpio: 2, path: ["b16", "wl", "r1", "led1", "wg2", "wg", "b18"] }],
    },
    labels: { pins: ["R10", "R11", "R13", "R14"], parts: { pot1: "VR", led1: "LED" } },
    script: {
      setup: [
        { line: 6, action: (s) => s.serialBegin(115200) },
        { line: 7, action: (s) => s.analogReadResolution(12) },
        { line: 8, action: (s) => s.ledcAttach(2, 5000, 8) },
      ],
      loop: [
        { line: 12, action: (s) => { s.vars.raw = s.analogRead(4); } },
        { line: 13, action: (s) => { s.vars.volt = (s.vars.raw * 3.3) / 4095; } },
        { line: 14, action: (s) => { s.vars.duty = s.map(s.vars.raw, 0, 4095, 0, 255); } },
        { line: 15, action: (s) => s.ledcWrite(2, s.vars.duty) },
        { line: 16, action: (s) => s.serialPrintln(`ADC=${s.vars.raw}  V=${s.vars.volt.toFixed(2)}  duty=${s.vars.duty}`) },
        { line: 17, delay: 200 },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "ADC ของ ESP32 ที่ความละเอียด 12 บิต ให้ค่าในช่วงใด",
        choices: ["0–255", "0–1023", "0–4095", "0–3.3"],
        answer: 2,
        explain: "2^12 = 4096 ระดับ จึงได้ 0 ถึง 4095",
      },
      {
        type: "mcq",
        q: "analogRead() อ่านได้ 2048 แรงดันที่ขาประมาณเท่าใด",
        choices: ["0.83 V", "1.65 V", "2.48 V", "3.3 V"],
        answer: 1,
        explain: "2048 × 3.3 ÷ 4095 ≈ 1.65 V (ประมาณครึ่งหนึ่งของ 3.3 V)",
      },
      {
        type: "mcq",
        q: "map(1023, 0, 4095, 0, 255) ได้ผลประมาณเท่าใด",
        choices: ["63", "127", "191", "1023"],
        answer: 0,
        explain: "1023 เป็นประมาณ 1/4 ของ 4095 → 1/4 ของ 255 ≈ 63",
      },
      {
        type: "tf",
        q: "ขากลาง (wiper) ของ VR คือขาที่ให้แรงดันเปลี่ยนตามการหมุน จึงต้องต่อเข้าขา ADC",
        answer: true,
        explain: "ขาริมทั้งสองต่อ 3V3 และ GND ส่วนขากลางให้แรงดันระหว่างนั้น",
      },
      {
        type: "mcq",
        q: "ถ้าโครงงานต้องเปิด Wi-Fi และอ่านค่า VR พร้อมกัน ควรต่อ VR เข้าขาใด",
        choices: ["GPIO 4 (ADC2)", "GPIO 34 (ADC1)", "GPIO 2 (ADC2)", "GPIO 1 (TX0)"],
        answer: 1,
        explain: "ADC2 ใช้ไม่ได้ขณะเปิด Wi-Fi จึงต้องใช้ขา ADC1 คือ GPIO 32–39",
      },
      {
        type: "mcq",
        q: "ledcAttach(2, 5000, 8) แล้ว ledcWrite(2, 255) LED จะเป็นอย่างไร",
        choices: ["ดับ", "สว่างครึ่งหนึ่ง", "สว่างเต็มที่", "กะพริบ 5000 ครั้งที่มองเห็นได้"],
        answer: 2,
        explain: "8 บิต ค่าสูงสุดคือ 255 = duty 100% ขาเป็น HIGH ตลอดเวลา",
      },
      {
        type: "tf",
        q: "ควรต่อขาริมของ VR เข้ากับขา VIN (5 V) เพื่อให้อ่านค่าได้ละเอียดกว่า",
        answer: false,
        explain: "ขา ADC ทนได้ไม่เกิน 3.3 V ต้องใช้ 3V3 เท่านั้น",
      },
    ],
  },
};
