// บทที่ 4 — ตัวต้านทานและเบรดบอร์ด
export default {
  id: "04",
  category: "basic",
  title: "ตัวต้านทานและเบรดบอร์ด",
  subtitle: "อ่านค่าแถบสีตัวต้านทาน และเข้าใจรูที่ต่อถึงกันบนเบรดบอร์ด",
  icon: "🧱",
  duration: 40,
  objectives: [
    "อ่านค่าตัวต้านทานแบบ 4 แถบสีและบอกช่วงความคลาดเคลื่อนได้",
    "บอกได้ว่ารูใดบนเบรดบอร์ดต่อถึงกันทางไฟฟ้า",
    "วางชิ้นส่วนบนเบรดบอร์ดโดยไม่เกิดการลัดวงจรได้",
    "อธิบายผลของค่าความต้านทานต่อความสว่างของ LED ได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>ตัวต้านทานทำหน้าที่อะไร</h2>
        <p>ตัวต้านทาน (Resistor) "ต้าน" การไหลของกระแส ใช้บ่อยที่สุดในงาน ESP32 3 แบบ:</p>
        <ul>
          <li><strong>จำกัดกระแส</strong> ให้ LED และขา GPIO ปลอดภัย (บทที่ 3, 5)</li>
          <li><strong>ดึงสถานะ</strong> ของขาอินพุตให้แน่นอน เรียกว่า pull-up / pull-down (บทที่ 7)</li>
          <li><strong>แบ่งแรงดัน</strong> ร่วมกับเซนเซอร์ เช่น LDR (บทที่ 10)</li>
        </ul>
        <h2>อ่านค่าจากแถบสี</h2>
        <p>ตัวต้านทานตัวเล็กเกินกว่าจะพิมพ์ตัวเลข จึงใช้แถบสีแทน แบบ 4 แถบอ่านจากด้านที่แถบชิดปลาย:</p>
        <ol>
          <li><strong>แถบ 1–2</strong> = ตัวเลข 2 หลัก</li>
          <li><strong>แถบ 3</strong> = ตัวคูณ (เติมเลข 0 กี่ตัว)</li>
          <li><strong>แถบ 4</strong> = ความคลาดเคลื่อน (ทอง ±5%, เงิน ±10%) — มักเว้นระยะห่างจากแถบอื่น</li>
        </ol>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>สี</th><th>ตัวเลข</th><th>ตัวคูณ</th></tr></thead>
          <tbody>
            <tr><td>⚫ ดำ</td><td class="pin">0</td><td>×1</td></tr>
            <tr><td>🟤 น้ำตาล</td><td class="pin">1</td><td>×10</td></tr>
            <tr><td>🔴 แดง</td><td class="pin">2</td><td>×100</td></tr>
            <tr><td>🟠 ส้ม</td><td class="pin">3</td><td>×1 k</td></tr>
            <tr><td>🟡 เหลือง</td><td class="pin">4</td><td>×10 k</td></tr>
            <tr><td>🟢 เขียว</td><td class="pin">5</td><td>×100 k</td></tr>
            <tr><td>🔵 น้ำเงิน</td><td class="pin">6</td><td>×1 M</td></tr>
            <tr><td>🟣 ม่วง</td><td class="pin">7</td><td>—</td></tr>
            <tr><td>⚪ เทา</td><td class="pin">8</td><td>—</td></tr>
            <tr><td>⚪ ขาว</td><td class="pin">9</td><td>—</td></tr>
          </tbody>
        </table></div>
        <p style="margin-top:14px">ตัวอย่าง: <strong>แดง แดง น้ำตาล ทอง</strong> → 2, 2, ×10 → 22 × 10 = <strong>220 Ω ±5%</strong>
        ค่าจริงอยู่ระหว่าง 209–231 Ω</p>`,
    },
    { type: "tool", tool: "resistor", note: "ลองเลือกสีให้ได้ 1 kΩ และ 10 kΩ แล้วไปโหมด 🎲 ฝึกอ่าน ทำให้ถูกติดกัน 5 ข้อ" },
    {
      type: "callout",
      variant: "tip",
      title: "ทำไมไม่มีตัวต้านทาน 200 Ω หรือ 300 Ω",
      html: "<p>ตัวต้านทานผลิตเป็น <strong>ค่ามาตรฐาน</strong> อนุกรม E12 คือ 10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82 คูณด้วย 10, 100, 1000 … ค่าที่ใช้บ่อยในบทเรียนนี้: 220 Ω, 330 Ω, 1 kΩ, 10 kΩ</p>",
    },
    {
      type: "html",
      html: `
        <h2>เบรดบอร์ด: ต่อวงจรโดยไม่ต้องบัดกรี</h2>
        <p>ใต้รูของเบรดบอร์ดมีแผ่นโลหะสปริงเชื่อมรูเป็นกลุ่ม ๆ เสียบขาอุปกรณ์ลงรูในกลุ่มเดียวกันเท่ากับต่อสายเข้าหากัน</p>
        <ul>
          <li>รู <strong>a–e</strong> ในแถวเดียวกัน = 1 กลุ่ม (5 รู) และ <strong>f–j</strong> ในแถวเดียวกัน = อีก 1 กลุ่ม</li>
          <li><strong>ร่องกลาง</strong> แยก a–e ออกจาก f–j</li>
          <li><strong>รางไฟ + / −</strong> ด้านข้าง ต่อถึงกันตลอดแนวยาว</li>
        </ul>`,
    },
    { type: "tool", tool: "breadboard", note: "แตะรู c25 แล้วแตะ a25 จากนั้นลองแตะ c25 กับ c26 — ต่างกันอย่างไร" },
    {
      type: "callout",
      variant: "danger",
      title: "ข้อผิดพลาดที่พบบ่อย",
      html: `<ul style="margin:0;padding-left:1.2em">
        <li>เสียบ <strong>ขาทั้งสองของตัวต้านทานในแถวเดียวกัน</strong> → กระแสไหลผ่านแผ่นโลหะแทน ตัวต้านทานไม่มีผล (ถูกลัดวงจร)</li>
        <li>เสียบ <strong>ขา LED ทั้งสองในแถวเดียวกัน</strong> → LED ไม่ติดเลย</li>
        <li>เบรดบอร์ดแผ่นยาวบางรุ่น <strong>รางไฟขาดตรงกลาง</strong> (ดูเส้นสีที่เว้นช่วง) ต้องใช้สายเชื่อมสองครึ่ง</li>
      </ul>`,
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "LED สีแดง × 2", "ตัวต้านทาน 220 Ω (แดง-แดง-น้ำตาล) × 1", "ตัวต้านทาน 1 kΩ (น้ำตาล-ดำ-แดง) × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 5"],
    table: [
      { device: "สายแดง A", pin: "a16 (แถวของ D2)", to: "a25", wire: "#e5484d" },
      { device: "ตัวต้านทาน 220 Ω", pin: "2 ขา", to: "c25 และ c29" },
      { device: "LED A", pin: "ขายาว (+) / ขาสั้น (−)", to: "d29 / d30" },
      { device: "สายดำ", pin: "a30", to: "ราง −", wire: "#222222" },
      { device: "สายส้ม B", pin: "a15 (แถวของ D4)", to: "a20", wire: "#f08a24" },
      { device: "ตัวต้านทาน 1 kΩ", pin: "2 ขา", to: "c20 และ c23" },
      { device: "LED B", pin: "ขายาว (+) / ขาสั้น (−)", to: "d23 / d24" },
      { device: "สายดำ", pin: "a24", to: "ราง −", wire: "#222222" },
      { device: "สายดำ", pin: "a18 (แถวของ GND)", to: "ราง −", wire: "#222222" },
    ],
    figure: {
      caption: "สองวงจรขนานกัน ต่างกันแค่ค่าตัวต้านทาน: LED A ได้กระแสมากกว่า B ราว 4.5 เท่า",
      svg: `
<svg viewBox="0 0 560 230" width="560" role="img" aria-label="วงจร LED สองชุด ชุดหนึ่งใช้ 220 โอห์ม อีกชุดใช้ 1 กิโลโอห์ม">
  <rect x="20" y="30" width="110" height="170" rx="10" style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="1.5"/>
  <text x="75" y="60" text-anchor="middle" style="font:600 15px var(--font-sans);fill:var(--text)">ESP32</text>
  <g style="font:12px var(--font-mono);fill:var(--text-2)" text-anchor="end">
    <text x="122" y="88">D2</text><text x="122" y="148">D4</text><text x="122" y="192">GND</text>
  </g>
  ${[[84, "#e5484d", "220 Ω", "≈ 5.9 mA", 1], [144, "#f08a24", "1 kΩ", "≈ 1.3 mA", 0.3]].map(([y, c, r, i, g]) => `
  <polyline points="130,${y} 200,${y}" fill="none" style="stroke:${c}" stroke-width="3"/>
  <polyline points="200,${y} 210,${y} 216,${y - 12} 228,${y + 12} 240,${y - 12} 252,${y + 12} 264,${y - 12} 276,${y + 12} 282,${y} 330,${y}" fill="none" style="stroke:var(--text)" stroke-width="2.5" stroke-linejoin="round"/>
  <text x="246" y="${y + 30}" text-anchor="middle" style="font:600 12px var(--font-mono);fill:var(--text)">${r}</text>
  <circle cx="395" cy="${y}" r="${10 + g * 14}" fill="#ff3b3b" opacity="${0.18 + g * 0.2}"/>
  <polygon points="380,${y - 15} 380,${y + 15} 405,${y}" style="fill:#e5484d;stroke:var(--text)" stroke-width="1.5" opacity="${0.4 + g * 0.6}"/>
  <line x1="405" y1="${y - 15}" x2="405" y2="${y + 15}" style="stroke:var(--text)" stroke-width="2.5"/>
  <polyline points="330,${y} 380,${y}" fill="none" style="stroke:var(--text)" stroke-width="2.5"/>
  <polyline points="405,${y} 470,${y} 470,188" fill="none" style="stroke:var(--text)" stroke-width="2.5"/>
  <text x="480" y="${y + 4}" style="font:12px var(--font-mono);fill:var(--accent)">${i}</text>`).join("")}
  <polyline points="470,188 130,188" fill="none" style="stroke:var(--text)" stroke-width="3"/>
</svg>`,
    },
    warnings: [
      { variant: "warn", title: "ตรวจแถวก่อนเสียบ", html: "<p>ตัวต้านทานแต่ละตัวต้องคร่อม <strong>คนละแถว</strong> เช่น 220 Ω อยู่แถว 25 และ 29 ถ้าเสียบผิดเป็นแถวเดียวกัน LED จะได้กระแสเกิน</p>" },
      { variant: "tip", title: "ใช้รางลบร่วมกัน", html: "<p>ต่อ GND ของบอร์ดลงราง − ครั้งเดียว แล้วทุกอุปกรณ์ต่อกราวด์จากรางนี้ได้เลย ประหยัดสายและเป็นระเบียบ</p>" },
      { variant: "tip", title: "ต่อสายตามสี", html: "<p>ฝึกนิสัย: สายแดง/ส้ม = สัญญาณหรือไฟบวก, สายดำ = กราวด์ ช่วยให้ตรวจวงจรง่าย</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "two_resistors.ino",
    source: `// บทที่ 4: เปรียบเทียบตัวต้านทาน 2 ค่า
const int LED_A = 2;   // ต่อผ่านตัวต้านทาน 220 Ω
const int LED_B = 4;   // ต่อผ่านตัวต้านทาน 1 kΩ

void setup() {
  Serial.begin(115200);
  pinMode(LED_A, OUTPUT);
  pinMode(LED_B, OUTPUT);
  digitalWrite(LED_A, HIGH);
  digitalWrite(LED_B, HIGH);
  Serial.println("LED A (220 ohm): ประมาณ 5.9 mA");
  Serial.println("LED B (1 kohm):  ประมาณ 1.3 mA");
}

void loop() {
  // LED ทั้งสองติดค้าง สังเกตว่าดวงไหนสว่างกว่า
}`,
    notes: {
      2: "ใช้ขา D2 ขับ LED ชุด A",
      3: "ใช้ขา D4 ขับ LED ชุด B — สองชุดใช้คนละขา จึงควบคุมแยกกันได้",
      7: "ตั้งขาทั้งสองเป็นเอาต์พุต",
      9: "จ่าย 3.3 V ให้ทั้งสองชุดเท่ากัน ความต่างของความสว่างจึงมาจาก <strong>ค่าตัวต้านทานเท่านั้น</strong>",
      11: "(3.3 − 2.0) ÷ 220 ≈ 5.9 mA — ในสตริงเขียน ohm แทนสัญลักษณ์ Ω เพราะ Serial Monitor บางรุ่นแสดง Ω ไม่ได้",
      12: "(3.3 − 2.0) ÷ 1000 = 1.3 mA — กระแสน้อยกว่า LED จึงหรี่กว่า",
      15: "loop() ว่าง เพราะไม่ต้องทำอะไรซ้ำ",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [8, 86, 90], target: [6, -2, 0] },
    watch: [2, 4],
    circuit: {
      breadboard: { rows: 30 },
      board: { row: 5 },
      parts: [
        { id: "r1", type: "resistor", ohms: 220, from: "c25", to: "c29" },
        { id: "led1", type: "led", color: "red", anode: "d29", cathode: "d30", gpio: 2 },
        { id: "r2", type: "resistor", ohms: 1000, from: "c20", to: "c23" },
        { id: "led2", type: "led", color: "red", anode: "d23", cathode: "d24", gpio: 4, brightness: 0.28 },
      ],
      wires: [
        { id: "w1", from: "a16", to: "a25", color: "red", height: 12 },
        { id: "w2", from: "a30", to: "A-:30", color: "black" },
        { id: "w4", from: "a15", to: "a20", color: "orange", height: 6 },
        { id: "w5", from: "a24", to: "A-:24", color: "black" },
        { id: "w3", from: "a18", to: "A-:18", color: "black" },
      ],
      flows: [
        { gpio: 2, path: ["b16", "w1", "r1", "led1", "w2", "w3", "b18"] },
        { gpio: 4, path: ["b15", "w4", "r2", "led2", "w5", "w3", "b18"], scale: 0.22, color: 0xffa040 },
      ],
    },
    labels: { pins: ["R11", "R10", "R13"], parts: { r1: "220 Ω", r2: "1 kΩ", led1: "A", led2: "B" } },
    script: {
      setup: [
        { line: 6, action: (s) => s.serialBegin(115200) },
        { line: 7, action: (s) => s.pinMode(2, s.OUTPUT) },
        { line: 8, action: (s) => s.pinMode(4, s.OUTPUT) },
        { line: 9, action: (s) => s.digitalWrite(2, s.HIGH) },
        { line: 10, action: (s) => s.digitalWrite(4, s.HIGH) },
        { line: 11, action: (s) => s.serialPrintln("LED A (220 ohm): ประมาณ 5.9 mA") },
        { line: 12, action: (s) => s.serialPrintln("LED B (1 kohm):  ประมาณ 1.3 mA") },
      ],
      loop: [],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "ตัวต้านทานแถบสี น้ำตาล ดำ แดง ทอง มีค่าเท่าใด",
        choices: ["102 Ω", "1 kΩ", "10 kΩ", "100 Ω"],
        answer: 1,
        explain: "น้ำตาล = 1, ดำ = 0, แดง = ×100 → 10 × 100 = 1,000 Ω = 1 kΩ",
      },
      {
        type: "mcq",
        q: "ตัวต้านทานแถบสี เหลือง ม่วง ส้ม ทอง มีค่าเท่าใด",
        choices: ["473 Ω", "4.7 kΩ", "47 kΩ", "470 kΩ"],
        answer: 2,
        explain: "เหลือง = 4, ม่วง = 7, ส้ม = ×1,000 → 47 × 1,000 = 47 kΩ",
      },
      {
        type: "mcq",
        q: "ตัวต้านทาน 220 Ω ±5% ค่าจริงอาจอยู่ในช่วงใด",
        choices: ["215–225 Ω", "209–231 Ω", "198–242 Ω", "220 Ω พอดีเสมอ"],
        answer: 1,
        explain: "5% ของ 220 = 11 → 220 − 11 = 209 ถึง 220 + 11 = 231 Ω",
      },
      {
        type: "tf",
        q: "บนเบรดบอร์ด รู a10 และรู e10 ต่อถึงกันทางไฟฟ้า",
        answer: true,
        explain: "รู a–e ในแถวเดียวกันอยู่บนแผ่นโลหะเดียวกัน",
      },
      {
        type: "tf",
        q: "บนเบรดบอร์ด รู e10 และรู f10 ต่อถึงกันทางไฟฟ้า",
        answer: false,
        explain: "ร่องกลางแยก a–e ออกจาก f–j แม้อยู่แถวเดียวกันก็ไม่ต่อกัน",
      },
      {
        type: "mcq",
        q: "นักศึกษาเสียบขาทั้งสองของตัวต้านทานลงรู b12 และ d12 จะเกิดอะไรขึ้น",
        choices: [
          "ตัวต้านทานทำงานปกติ",
          "ตัวต้านทานถูกลัดวงจร ไม่มีผลต่อวงจร",
          "ตัวต้านทานจะร้อนจนไหม้ทันที",
          "ค่าความต้านทานเพิ่มเป็น 2 เท่า",
        ],
        answer: 1,
        explain: "ขาทั้งสองอยู่แถวเดียวกัน แผ่นโลหะเชื่อมสองขาไว้แล้ว กระแสจึงไหลผ่านแผ่นโลหะแทน",
      },
      {
        type: "mcq",
        q: "LED สองดวงต่อแหล่งจ่ายเท่ากัน ดวงหนึ่งใช้ 220 Ω อีกดวงใช้ 1 kΩ ดวงใดสว่างกว่า",
        choices: ["ดวงที่ใช้ 220 Ω", "ดวงที่ใช้ 1 kΩ", "สว่างเท่ากัน", "ไม่ติดทั้งคู่"],
        answer: 0,
        explain: "ความต้านทานน้อยกว่า → กระแสมากกว่า → LED สว่างกว่า",
      },
    ],
  },
};
