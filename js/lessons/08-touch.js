// บทที่ 8 — Touch Sensor
export default {
  id: "08",
  category: "input",
  title: "Touch Sensor",
  subtitle: "ใช้ขาสัมผัสในตัว ESP32 ด้วย touchRead()",
  icon: "👆",
  duration: 40,
  objectives: [
    "อธิบายหลักการเซนเซอร์สัมผัสแบบเก็บประจุ (capacitive) ได้",
    "บอกขา GPIO ที่รองรับการสัมผัสของ ESP32 ได้",
    "อ่านค่าด้วย touchRead() และเลือกค่าขีดแบ่ง (threshold) ที่เหมาะสมได้",
    "สร้างสวิตช์สัมผัสเปิด–ปิด LED โดยไม่ต้องใช้ปุ่มกดได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>สวิตช์ที่ไม่ต้องกด</h2>
        <p>ESP32 มีวงจรตรวจจับการสัมผัสอยู่ในชิป เพียงต่อสายจากขา Touch ไปยังแผ่นโลหะชิ้นเล็ก ๆ (ฟอยล์อะลูมิเนียม เหรียญ
        หรือแม้แต่ผลไม้) ก็ได้ปุ่มสัมผัสโดยไม่ต้องมีชิ้นส่วนเพิ่ม เหมาะกับปุ่มกันน้ำ ปุ่มใต้แผ่นอะคริลิก หรือของเล่นเชิงโต้ตอบ</p>
        <h2>หลักการ: ตัวเก็บประจุ</h2>
        <p>ขา Touch ถูกชาร์จและคายประจุซ้ำ ๆ อย่างรวดเร็ว ตัวชิปนับว่าในช่วงเวลาหนึ่งทำได้กี่รอบ เมื่อ <strong>นิ้วแตะ</strong>
        แผ่นโลหะ ร่างกายเราเพิ่มความจุไฟฟ้าเข้าไป การชาร์จแต่ละรอบจึงช้าลง ค่าที่อ่านได้จาก <code>touchRead()</code> จึง
        <strong>ลดลง</strong></p>`,
    },
    {
      type: "figure",
      caption: "ไม่แตะ: ค่า touchRead() สูง (ประมาณ 60–80) • แตะ: นิ้วเพิ่มความจุ ค่าลดลง (ประมาณ 10–25)",
      svg: `
<svg viewBox="0 0 600 230" width="600" role="img" aria-label="กราฟค่า touchRead ลดลงเมื่อแตะ">
  <line x1="60" y1="20" x2="60" y2="190" style="stroke:var(--border-strong)" stroke-width="1.5"/>
  <line x1="60" y1="190" x2="580" y2="190" style="stroke:var(--border-strong)" stroke-width="1.5"/>
  <g style="font:12px var(--font-mono);fill:var(--text-2)" text-anchor="end">
    <text x="52" y="44">80</text><text x="52" y="114">40</text><text x="52" y="184">0</text>
  </g>
  <line x1="60" y1="110" x2="580" y2="110" style="stroke:var(--warn)" stroke-width="2" stroke-dasharray="7 5"/>
  <text x="578" y="104" text-anchor="end" style="font:600 12px var(--font-sans);fill:var(--warn)">threshold = 40</text>
  <polyline fill="none" style="stroke:var(--accent)" stroke-width="3" stroke-linejoin="round"
    points="60,62 100,58 140,64 180,60 210,62 225,150 240,158 280,154 320,160 360,152 380,156 395,64 430,60 470,62 510,58 550,63 580,60"/>
  <rect x="222" y="30" width="170" height="26" rx="6" style="fill:var(--accent-soft)"/>
  <text x="307" y="48" text-anchor="middle" style="font:600 13px var(--font-sans);fill:var(--accent)">👆 นิ้วแตะแผ่นโลหะ</text>
  <text x="130" y="88" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">ไม่แตะ ≈ 72</text>
  <text x="307" y="180" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">แตะ ≈ 15 → LED ติด</text>
  <text x="320" y="212" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-3)">เวลา →</text>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>ขาที่รองรับการสัมผัส</h2>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>ช่อง</th><th>GPIO</th><th>ช่อง</th><th>GPIO</th></tr></thead>
          <tbody>
            <tr><td class="pin">T0</td><td>4</td><td class="pin">T5</td><td>12</td></tr>
            <tr><td class="pin">T1</td><td>0 (ไม่มีขาบน DevKit 30 ขา)</td><td class="pin">T6</td><td>14</td></tr>
            <tr><td class="pin">T2</td><td>2</td><td class="pin">T7</td><td>27</td></tr>
            <tr><td class="pin">T3</td><td>15</td><td class="pin">T8</td><td>33</td></tr>
            <tr><td class="pin">T4</td><td>13</td><td class="pin">T9</td><td>32</td></tr>
          </tbody>
        </table></div>
        <h2>เลือกค่าขีดแบ่ง (Threshold)</h2>
        <p>ค่าที่อ่านได้ขึ้นกับความยาวสาย ขนาดแผ่นโลหะ และความชื้น จึงควร <strong>ดูค่าจริงใน Serial Monitor ก่อน</strong>
        แล้วเลือกค่าขีดแบ่งประมาณกึ่งกลางระหว่างค่าตอนแตะกับไม่แตะ เช่น ไม่แตะ 72 แตะ 15 → ใช้ 40</p>`,
    },
    {
      type: "callout",
      variant: "warn",
      title: "ESP32 ต่างรุ่น ค่าไปคนละทิศ",
      html: "<p>ESP32 รุ่นมาตรฐาน (ใน DevKit V1) ค่า <strong>ลดลง</strong> เมื่อแตะ แต่ ESP32-S2 / S3 ค่า <strong>เพิ่มขึ้น</strong> เมื่อแตะ และตัวเลขสูงกว่ามาก ถ้าใช้บอร์ดรุ่นอื่นต้องกลับเงื่อนไขใน if</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "ฟอยล์อะลูมิเนียมหรือเหรียญ × 1", "LED สีแดง × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 4"],
    table: [
      { device: "สายเขียว", pin: "a15 (แถวของ D4 = T0)", to: "a22", wire: "#2fa84f" },
      { device: "แผ่นโลหะสัมผัส", pin: "ขาโลหะ / ปลายสาย", to: "c22" },
      { device: "สายแดง", pin: "a16 (แถวของ D2)", to: "a25", wire: "#e5484d" },
      { device: "ตัวต้านทาน 220 Ω", pin: "2 ขา", to: "c25 และ c29" },
      { device: "LED", pin: "ขายาว (+) / ขาสั้น (−)", to: "d29 / d30" },
      { device: "สายดำ", pin: "a30 และ a18 (GND)", to: "ราง −", wire: "#222222" },
    ],
    warnings: [
      { variant: "tip", title: "ทำแผ่นสัมผัสเอง", html: "<p>ตัดฟอยล์อะลูมิเนียมขนาดประมาณ 2 × 2 ซม. พันปลายสายจัมเปอร์แล้วติดเทป หรือใช้คลิปปากจระเข้หนีบเหรียญ</p>" },
      { variant: "warn", title: "สายยาวทำให้ค่าเพี้ยน", html: "<p>สายจากขา Touch ไปแผ่นโลหะควรสั้น สายยาวจะรับสัญญาณรบกวนและค่าตอนไม่แตะจะลดลง อาจต้องปรับ threshold ใหม่</p>" },
      { variant: "danger", title: "ไม่ต้องต่อแผ่นโลหะลง GND", html: "<p>แผ่นสัมผัสต่อเข้าขา Touch เพียงขาเดียว ห้ามต่อกับไฟเลี้ยงหรือ GND</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "touch_led.ino",
    source: `// บทที่ 8: Touch Sensor
const int TOUCH_PIN = 4;     // T0 = GPIO 4
const int LED_PIN = 2;
const int THRESHOLD = 40;    // ต่ำกว่าค่านี้ = ถูกแตะ

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  int value = touchRead(TOUCH_PIN);   // อ่านค่าการสัมผัส
  Serial.print("touch = ");
  Serial.println(value);
  if (value < THRESHOLD) {
    digitalWrite(LED_PIN, HIGH);      // ถูกแตะ → LED ติด
  } else {
    digitalWrite(LED_PIN, LOW);
  }
  delay(200);
}`,
    notes: {
      2: "GPIO 4 เป็นช่องสัมผัส T0 — ใช้เลข GPIO ใน touchRead() ได้เลย",
      4: "ค่าขีดแบ่ง ได้จากการดูค่าจริงใน Serial Monitor ทั้งตอนแตะและไม่แตะ",
      8: "ขา Touch ไม่ต้องตั้ง pinMode — touchRead() ตั้งค่าให้เอง",
      12: "<code>touchRead()</code> คืนจำนวนเต็ม ยิ่งน้อยยิ่งมีความจุมาก (มีนิ้วแตะ)",
      13: "พิมพ์ค่าทุกรอบ ช่วยในการเลือก THRESHOLD",
      15: "เปรียบเทียบด้วย <code>&lt;</code> (น้อยกว่า) เพราะแตะแล้วค่าลดลง",
      16: "ถูกแตะ → เปิด LED",
      18: "ไม่ได้แตะ → ปิด LED",
      20: "อ่านทุก 200 ms เพียงพอสำหรับการแตะด้วยนิ้ว",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [10, 88, 92], target: [8, -2, 0] },
    watch: [4, 2],
    inputs: [{ type: "touch", part: "pad1", gpio: 4, label: "แตะแผ่นโลหะ" }],
    circuit: {
      breadboard: { rows: 30 },
      board: { row: 5 },
      parts: [
        { id: "pad1", type: "touchpad", at: "c22" },
        { id: "r1", type: "resistor", ohms: 220, from: "c25", to: "c29" },
        { id: "led1", type: "led", color: "red", anode: "d29", cathode: "d30", gpio: 2 },
      ],
      wires: [
        { id: "wt", from: "a15", to: "a22", color: "green", height: 6 },
        { id: "w1", from: "a16", to: "a25", color: "red", height: 13 },
        { id: "w2", from: "a30", to: "A-:30", color: "black" },
        { id: "w3", from: "a18", to: "A-:18", color: "black" },
      ],
      flows: [{ gpio: 2, path: ["b16", "w1", "r1", "led1", "w2", "w3", "b18"] }],
    },
    labels: { pins: ["R10", "R11", "R13"], parts: { pad1: "แตะที่นี่", led1: "LED" } },
    script: {
      setup: [
        { line: 7, action: (s) => s.serialBegin(115200) },
        { line: 8, action: (s) => s.pinMode(2, s.OUTPUT) },
      ],
      loop: [
        { line: 12, action: (s) => { s.vars.value = s.touchRead(4); } },
        { line: 13, action: (s) => s.serialPrint("touch = ") },
        { line: 14, action: (s) => s.serialPrintln(s.vars.value) },
        { line: 15, action: (s) => (s.vars.value < 40 ? null : "else") },
        { line: 16, action: (s) => { s.digitalWrite(2, s.HIGH); return "wait"; } },
        { line: 18, label: "else", action: (s) => s.digitalWrite(2, s.LOW) },
        { line: 20, label: "wait", delay: 200 },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "บน ESP32 รุ่นมาตรฐาน เมื่อนิ้วแตะแผ่นโลหะที่ต่อกับขา Touch ค่าจาก touchRead() จะเป็นอย่างไร",
        choices: ["เพิ่มขึ้น", "ลดลง", "เท่าเดิม", "เป็น 4095"],
        answer: 1,
        explain: "นิ้วเพิ่มความจุไฟฟ้า ทำให้นับรอบการชาร์จได้น้อยลง ค่าจึงลดลง",
      },
      {
        type: "mcq",
        q: "ข้อใดเป็นขาที่ใช้เป็น Touch Sensor ได้",
        choices: ["GPIO 34", "GPIO 4", "GPIO 1 (TX0)", "GPIO 35"],
        answer: 1,
        explain: "GPIO 4 คือช่อง T0 ส่วน 34 และ 35 เป็นขารับเข้าอย่างเดียวที่ไม่มีวงจรสัมผัส",
      },
      {
        type: "mcq",
        q: "ไม่แตะอ่านได้ประมาณ 70 แตะอ่านได้ประมาณ 18 ควรเลือก THRESHOLD ประมาณเท่าใด",
        choices: ["5", "44", "70", "100"],
        answer: 1,
        explain: "เลือกค่ากึ่งกลางระหว่างสองสถานะ (70 + 18) ÷ 2 = 44 เผื่อสัญญาณรบกวนได้ทั้งสองฝั่ง",
      },
      {
        type: "tf",
        q: "ต้องเรียก pinMode(4, INPUT) ก่อนใช้ touchRead(4) เสมอ",
        answer: false,
        explain: "touchRead() จัดการตั้งค่าขาให้เอง ไม่ต้องเรียก pinMode",
      },
      {
        type: "tf",
        q: "ถ้าย้ายโค้ดไปใช้กับ ESP32-S3 อาจต้องเปลี่ยนเงื่อนไขจาก value < THRESHOLD เป็น value > THRESHOLD",
        answer: true,
        explain: "ESP32-S2/S3 ให้ค่าเพิ่มขึ้นเมื่อแตะ ทิศทางตรงข้ามกับ ESP32 รุ่นมาตรฐาน",
      },
      {
        type: "mcq",
        q: "เหตุใดควรพิมพ์ค่า touchRead() ออกทาง Serial Monitor ระหว่างพัฒนา",
        choices: ["เพื่อให้ LED สว่างขึ้น", "เพื่อดูค่าจริงแล้วเลือก threshold ให้เหมาะกับแผ่นโลหะและสายที่ใช้", "เพราะ touchRead ทำงานเฉพาะเมื่อเปิด Serial", "เพื่อประหยัดไฟ"],
        answer: 1,
        explain: "ค่าขึ้นกับวัสดุ ความยาวสาย และสภาพแวดล้อม จึงต้องดูค่าจริงก่อน",
      },
    ],
  },
};
