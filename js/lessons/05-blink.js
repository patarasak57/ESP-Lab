// บทที่ 5 — ไฟกะพริบ (บทต้นแบบ: ดูรูปแบบข้อมูลเต็มได้ที่ _template.js)
export default {
  id: "05",
  category: "led",
  title: "ไฟกะพริบ",
  subtitle: "สั่ง LED ติด–ดับเป็นจังหวะด้วย digitalWrite() และ delay()",
  icon: "💡",
  duration: 45,
  objectives: [
    "อธิบายความหมายของสถานะ HIGH / LOW บนขา GPIO ของ ESP32 ได้",
    "ต่อ LED กับตัวต้านทานจำกัดกระแสเข้ากับ GPIO ได้ถูกขั้ว",
    "เขียนโปรแกรมใช้ pinMode(), digitalWrite() และ delay() ให้ LED กะพริบตามจังหวะที่ต้องการ",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>ขา GPIO คือสวิตช์ที่โปรแกรมสั่งได้</h2>
        <p>GPIO (General Purpose Input/Output) เป็นขาอเนกประสงค์ของ ESP32 เมื่อตั้งให้เป็น
        <strong>เอาต์พุต</strong> ขานั้นจะมีแรงดันได้เพียง 2 สถานะ:</p>
        <ul>
          <li><code>HIGH</code> — ขามีแรงดันประมาณ <strong>3.3 V</strong> กระแสไหลผ่าน LED ไปลงกราวด์ได้ → LED ติด</li>
          <li><code>LOW</code> — ขามีแรงดัน <strong>0 V</strong> ไม่มีความต่างศักย์ → ไม่มีกระแส → LED ดับ</li>
        </ul>
        <p>ถ้าสลับ HIGH กับ LOW ไปมาโดยมีช่วงรอคั่นกลาง เราจะได้ไฟกะพริบ
        ช่วงเวลาที่ติดรวมกับช่วงที่ดับ 1 รอบเรียกว่า <strong>คาบ (period)</strong></p>`,
    },
    {
      type: "figure",
      caption: "สัญญาณบนขา GPIO 2 เมื่อสั่ง HIGH 500 ms สลับกับ LOW 500 ms (คาบ 1 วินาที = 1 Hz)",
      svg: `
<svg viewBox="0 0 560 190" width="560" role="img" aria-label="กราฟสัญญาณดิจิทัลสลับ HIGH และ LOW ทุก 500 มิลลิวินาที">
  <g style="font-family:var(--font-mono);font-size:12px;fill:var(--text-2)">
    <text x="8" y="44">3.3 V</text><text x="8" y="44" dy="14" style="font-size:10px;fill:var(--text-3)">HIGH</text>
    <text x="20" y="134">0 V</text><text x="12" y="148" style="font-size:10px;fill:var(--text-3)">LOW</text>
  </g>
  <line x1="60" y1="20" x2="60" y2="150" style="stroke:var(--border-strong);stroke-width:1.5"/>
  <line x1="60" y1="150" x2="545" y2="150" style="stroke:var(--border-strong);stroke-width:1.5"/>
  <line x1="60" y1="40" x2="545" y2="40" style="stroke:var(--border);stroke-dasharray:4 4"/>
  <polyline fill="none" style="stroke:var(--accent);stroke-width:3;stroke-linejoin:round"
    points="60,130 70,130 70,40 180,40 180,130 290,130 290,40 400,40 400,130 510,130 510,40 540,40"/>
  <g style="font-size:12px;fill:var(--text-2);font-family:var(--font-sans)" text-anchor="middle">
    <text x="125" y="32">LED ติด 💡</text>
    <text x="235" y="122">LED ดับ</text>
    <text x="345" y="32">LED ติด 💡</text>
    <text x="455" y="122">LED ดับ</text>
  </g>
  <g style="stroke:var(--text-3);stroke-width:1">
    <line x1="70" y1="165" x2="290" y2="165"/><line x1="70" y1="160" x2="70" y2="170"/><line x1="290" y1="160" x2="290" y2="170"/>
    <line x1="180" y1="155" x2="180" y2="160"/>
  </g>
  <g style="font-family:var(--font-mono);font-size:11px;fill:var(--text-3)" text-anchor="middle">
    <text x="125" y="182">500 ms</text><text x="235" y="182">500 ms</text>
  </g>
  <text x="400" y="180" style="font-size:12px;fill:var(--accent);font-family:var(--font-sans)">← 1 คาบ = 1000 ms</text>
</svg>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "ทำไมต้องมีตัวต้านทาน?",
      html: `<p>LED ไม่จำกัดกระแสด้วยตัวเอง ถ้าต่อตรงกับ 3.3 V กระแสจะพุ่งสูงจน LED หรือขา GPIO เสียหาย
      ตัวต้านทาน 220 Ω ช่วยจำกัดกระแสไว้ราว 5–6 mA ซึ่งปลอดภัยและยังสว่างพอ
      (ลองคำนวณเองได้ในบทที่ 3 กฎของโอห์ม)</p>`,
    },
    {
      type: "html",
      html: `
        <h2>โปรแกรม Arduino ทำงานอย่างไร</h2>
        <p>โปรแกรมของ ESP32 ใน Arduino IDE มีฟังก์ชันหลัก 2 ตัวเสมอ:</p>
        <ol>
          <li><code>setup()</code> ทำงาน <strong>ครั้งเดียว</strong> ตอนบอร์ดเริ่มทำงานหรือกดปุ่ม EN — ใช้ตั้งค่าขา</li>
          <li><code>loop()</code> ทำงาน <strong>วนซ้ำไม่รู้จบ</strong> — ใส่งานที่ต้องทำต่อเนื่อง เช่น สลับไฟ</li>
        </ol>`,
    },
    { type: "tool", tool: "pwm", options: { mode: "blink" }, note: "ลองเปลี่ยนเวลาติด/ดับ แล้วดูว่ารูปคลื่นและความถี่เปลี่ยนอย่างไร ถ้าลดเวลาลงมาก ๆ ไฟจะดูไม่กะพริบแล้ว" },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "LED สีแดง 5 mm × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 2"],
    table: [
      { device: "LED", pin: "ขายาว (+, แอโนด)", to: "ปลายหนึ่งของตัวต้านทาน 220 Ω", wire: "" },
      { device: "ตัวต้านทาน 220 Ω", pin: "ปลายอีกด้าน", to: "GPIO 2", wire: "#e5484d" },
      { device: "LED", pin: "ขาสั้น (−, แคโทด)", to: "GND", wire: "#222222" },
    ],
    figure: {
      caption: "แผนภาพวงจร: GPIO 2 → ตัวต้านทาน 220 Ω → LED → GND",
      svg: `
<svg viewBox="0 0 560 200" width="560" role="img" aria-label="แผนภาพวงจร GPIO 2 ต่อผ่านตัวต้านทานไปยัง LED แล้วลงกราวด์">
  <rect x="20" y="30" width="130" height="140" rx="10" style="fill:var(--surface-2);stroke:var(--border-strong);stroke-width:1.5"/>
  <text x="85" y="60" text-anchor="middle" style="font-weight:600;fill:var(--text);font-size:15px;font-family:var(--font-sans)">ESP32</text>
  <g style="font-family:var(--font-mono);font-size:12px;fill:var(--text-2)">
    <text x="140" y="94" text-anchor="end">GPIO 2</text>
    <text x="140" y="154" text-anchor="end">GND</text>
  </g>
  <circle cx="150" cy="90" r="4" style="fill:var(--accent)"/>
  <circle cx="150" cy="150" r="4" style="fill:var(--text-2)"/>
  <polyline fill="none" style="stroke:#e5484d;stroke-width:3" points="150,90 230,90"/>
  <polyline fill="none" style="stroke:var(--text);stroke-width:2.5;stroke-linejoin:round"
    points="230,90 240,90 246,78 258,102 270,78 282,102 294,78 306,102 312,90 330,90"/>
  <text x="271" y="66" text-anchor="middle" style="font-family:var(--font-mono);font-size:12px;fill:var(--text-2)">220 Ω</text>
  <polyline fill="none" style="stroke:var(--text);stroke-width:2.5" points="330,90 400,90"/>
  <polygon points="400,72 400,108 430,90" style="fill:#e5484d33;stroke:#e5484d;stroke-width:2.5;stroke-linejoin:round"/>
  <line x1="430" y1="72" x2="430" y2="108" style="stroke:#e5484d;stroke-width:2.5"/>
  <g style="stroke:#e5484d;stroke-width:2;fill:none">
    <path d="M414 64 l10 -14 m-6 0 h6 v6"/><path d="M426 68 l10 -14 m-6 0 h6 v6"/>
  </g>
  <text x="415" y="130" text-anchor="middle" style="font-family:var(--font-sans);font-size:12px;fill:var(--text-2)">LED</text>
  <text x="392" y="66" text-anchor="end" style="font-family:var(--font-mono);font-size:11px;fill:var(--text-3)">+</text>
  <text x="442" y="66" style="font-family:var(--font-mono);font-size:11px;fill:var(--text-3)">−</text>
  <polyline fill="none" style="stroke:var(--text);stroke-width:3;stroke-linejoin:round" points="430,90 500,90 500,150 150,150"/>
  <g transform="translate(470 182)" style="font-family:var(--font-sans);font-size:11px;fill:var(--accent)">
    <text text-anchor="middle">กระแสไหล →</text>
  </g>
</svg>`,
    },
    warnings: [
      { variant: "danger", title: "ห้ามต่อ LED โดยไม่มีตัวต้านทาน", html: "<p>กระแสเกินจะทำให้ LED ขาด และอาจทำให้ขา GPIO ของ ESP32 เสียถาวร</p>" },
      { variant: "warn", title: "ดูขั้ว LED ให้ถูก", html: "<p>ขายาวคือขั้วบวก (แอโนด) ต้องหันเข้าหาฝั่ง GPIO ถ้าต่อกลับขั้ว LED จะไม่ติด (แต่ไม่เสีย)</p>" },
      { variant: "tip", title: "สังเกต LED บนบอร์ด", html: "<p>บอร์ด DevKit V1 ส่วนใหญ่มี LED สีน้ำเงินต่อกับ GPIO 2 อยู่แล้ว จึงกะพริบพร้อมกับ LED ภายนอก</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "blink.ino",
    source: `// บทที่ 5: ไฟกะพริบ
const int LED_PIN = 2;   // ขา GPIO ที่ต่อ LED

void setup() {
  Serial.begin(115200);       // เปิดการสื่อสาร Serial
  pinMode(LED_PIN, OUTPUT);   // ตั้งขาเป็นเอาต์พุต
}

void loop() {
  digitalWrite(LED_PIN, HIGH);  // จ่าย 3.3 V → LED ติด
  Serial.println("LED ON");
  delay(500);                   // รอ 500 ms
  digitalWrite(LED_PIN, LOW);   // 0 V → LED ดับ
  Serial.println("LED OFF");
  delay(500);                   // รอ 500 ms แล้ววนใหม่
}`,
    notes: {
      2: "ประกาศค่าคงที่ <code>LED_PIN</code> เก็บเลขขา 2 ไว้ที่เดียว ถ้าย้ายสายไปขาอื่นก็แก้แค่บรรทัดนี้",
      4: "<code>setup()</code> ทำงานครั้งเดียวตอนบอร์ดเริ่มทำงาน",
      5: "<code>Serial.begin(115200)</code> เปิดช่องสื่อสารกับคอมพิวเตอร์ที่ความเร็ว 115200 baud ต้องตั้ง Serial Monitor ให้ตรงกัน",
      6: "<code>pinMode(ขา, OUTPUT)</code> บอก ESP32 ว่าขานี้ใช้ <em>ส่ง</em> สัญญาณออก ต้องทำก่อนใช้ digitalWrite เสมอ",
      9: "<code>loop()</code> ทำงานวนซ้ำตลอดเวลาหลังจาก setup() จบ",
      10: "<code>digitalWrite(ขา, HIGH)</code> ทำให้ขามีแรงดัน 3.3 V กระแสไหลผ่าน R และ LED → LED ติด",
      11: "<code>Serial.println()</code> ส่งข้อความไปแสดงบน Serial Monitor แล้วขึ้นบรรทัดใหม่ — ช่วยตรวจว่าโปรแกรมทำงานถึงตรงไหน",
      12: "<code>delay(500)</code> หยุดรอ 500 มิลลิวินาที (0.5 วินาที) ระหว่างนี้ LED ยังติดค้างอยู่",
      13: "สั่ง <code>LOW</code> ขาเป็น 0 V ไม่มีกระแสไหล → LED ดับ",
      14: "ส่งข้อความ LED OFF ไปยัง Serial Monitor",
      15: "รออีก 500 ms จากนั้น loop() เริ่มรอบใหม่ที่บรรทัด 10 — รวม 1 รอบใช้เวลา 1 วินาที",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [6, 88, 92], target: [4, -2, 0] },
    watch: [2],                       // ขาที่แสดงสถานะใต้ฉาก
    circuit: {
      breadboard: { rows: 30 },
      board: { row: 5 },              // ESP32 เสียบแถว 5–19 → D2 อยู่แถว 16, GND อยู่แถว 18
      parts: [
        { id: "r1", type: "resistor", ohms: 220, from: "c25", to: "c29" },
        { id: "led1", type: "led", color: "red", anode: "d29", cathode: "d30", gpio: 2 },
      ],
      wires: [
        { id: "w1", from: "a16", to: "a25", color: "red" },     // GPIO 2 → ตัวต้านทาน
        { id: "w2", from: "a30", to: "A-:30", color: "black" }, // แคโทด LED → รางลบ
        { id: "w3", from: "a18", to: "A-:18", color: "black" }, // GND ของบอร์ด → รางลบ
      ],
      // เส้นทางกระแส จาก GPIO 2 ผ่าน R และ LED กลับลง GND
      flows: [{ gpio: 2, path: ["b16", "w1", "r1", "led1", "w2", "w3", "b18"] }],
    },
    labels: {
      pins: ["R11", "R13"],           // D2 และ GND ของ ESP32
      parts: { r1: "220 Ω", led1: "LED" },
    },
    // สคริปต์จำลอง: line = เลขบรรทัดในโค้ดด้านบน
    script: {
      setup: [
        { line: 5, action: (sim) => sim.serialBegin(115200) },
        { line: 6, action: (sim) => sim.pinMode(2, sim.OUTPUT) },
      ],
      loop: [
        { line: 10, action: (sim) => sim.digitalWrite(2, sim.HIGH) },
        { line: 11, action: (sim) => sim.serialPrintln("LED ON") },
        { line: 12, delay: 500 },
        { line: 13, action: (sim) => sim.digitalWrite(2, sim.LOW) },
        { line: 14, action: (sim) => sim.serialPrintln("LED OFF") },
        { line: 15, delay: 500 },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ (ระบบตรวจคะแนนทำใน Phase 4) ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "เมื่อสั่ง digitalWrite(2, HIGH) ขา GPIO 2 ของ ESP32 จะมีแรงดันประมาณเท่าใด",
        choices: ["0 V", "1.8 V", "3.3 V", "5 V"],
        answer: 2,
        explain: "ESP32 ทำงานที่ระดับลอจิก 3.3 V สถานะ HIGH จึงให้แรงดันประมาณ 3.3 V (ไม่ใช่ 5 V แบบ Arduino UNO)",
      },
      {
        type: "tf",
        q: "ฟังก์ชัน setup() จะถูกเรียกซ้ำทุกครั้งหลังจาก loop() ทำงานจบหนึ่งรอบ",
        answer: false,
        explain: "setup() ทำงานเพียงครั้งเดียวตอนเริ่ม ส่วน loop() เป็นฟังก์ชันที่วนซ้ำ",
      },
      {
        type: "mcq",
        q: "ถ้าต้องการให้ LED กะพริบเร็วขึ้นเป็น 2 เท่า ควรแก้โค้ดอย่างไร",
        choices: ["เปลี่ยน delay(500) ทั้งสองบรรทัดเป็น delay(250)", "เปลี่ยน delay(500) เป็น delay(1000)", "เปลี่ยน HIGH เป็น LOW", "ลบบรรทัด pinMode ออก"],
        answer: 0,
        explain: "ลดเวลารอลงครึ่งหนึ่งทำให้คาบสั้นลงครึ่งหนึ่ง ความถี่จึงเพิ่มเป็น 2 เท่า",
      },
      {
        type: "mcq",
        q: "ขาใดของ LED ต้องต่อเข้าหาฝั่ง GPIO (ผ่านตัวต้านทาน)",
        choices: ["ขาสั้น (แคโทด)", "ขายาว (แอโนด)", "ขาใดก็ได้", "ต่อทั้งสองขาเข้า GPIO"],
        answer: 1,
        explain: "กระแสไหลจากแอโนด (+, ขายาว) ไปแคโทด (−, ขาสั้น) จึงต้องให้ขายาวรับแรงดันจาก GPIO",
      },
      {
        type: "tf",
        q: "หน้าที่ของตัวต้านทาน 220 Ω ในวงจรนี้คือจำกัดกระแสที่ไหลผ่าน LED",
        answer: true,
        explain: "ถ้าไม่มีตัวต้านทาน กระแสจะสูงเกินจน LED และขา GPIO เสียหายได้",
      },
    ],
  },
};
