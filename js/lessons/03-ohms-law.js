// บทที่ 3 — กฎของโอห์ม
export default {
  id: "03",
  category: "basic",
  title: "กฎของโอห์ม",
  subtitle: "ความสัมพันธ์ของแรงดัน กระแส และความต้านทาน V = I × R",
  icon: "⚡",
  duration: 40,
  objectives: [
    "อธิบายความหมายและหน่วยของแรงดัน กระแส และความต้านทานได้",
    "คำนวณค่าที่ไม่ทราบด้วยกฎของโอห์ม V = I × R ได้",
    "คำนวณค่าตัวต้านทานจำกัดกระแสของ LED ที่ต่อกับ ESP32 ได้",
    "คำนวณกำลังไฟฟ้า P = V × I และบอกได้ว่าเกินพิกัดหรือไม่",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>ไฟฟ้าเปรียบเหมือนน้ำในท่อ</h2>
        <p>ไฟฟ้ามองไม่เห็น การเปรียบกับน้ำจึงช่วยให้เข้าใจง่ายขึ้น:</p>
        <ul>
          <li><strong>แรงดัน (V, โวลต์)</strong> เหมือน <em>แรงดันน้ำ</em> จากถังที่ตั้งสูง — ยิ่งสูง ยิ่งดันน้ำแรง</li>
          <li><strong>กระแส (I, แอมแปร์)</strong> เหมือน <em>ปริมาณน้ำที่ไหล</em> ผ่านท่อในแต่ละวินาที</li>
          <li><strong>ความต้านทาน (R, โอห์ม Ω)</strong> เหมือน <em>ท่อที่ตีบ</em> — ยิ่งตีบ น้ำยิ่งไหลยาก</li>
        </ul>`,
    },
    {
      type: "figure",
      caption: "ถังสูง = แรงดันมาก, ท่อตีบ = ความต้านทานมาก, ลูกศร = กระแสที่ไหล",
      svg: `
<svg viewBox="0 0 620 230" width="620" role="img" aria-label="ภาพเปรียบเทียบไฟฟ้ากับน้ำ ถังน้ำ ท่อตีบ และการไหล">
  <g style="font-family:var(--font-sans);font-size:13px">
    <rect x="30" y="30" width="90" height="150" rx="6" style="fill:var(--surface);stroke:var(--text-2)" stroke-width="2"/>
    <rect x="32" y="62" width="86" height="116" style="fill:#5aa9e6" opacity="0.7"/>
    <line x1="140" y1="62" x2="140" y2="178" style="stroke:var(--warn)" stroke-width="2"/>
    <path d="M134 70 L140 62 L146 70" fill="none" style="stroke:var(--warn)" stroke-width="2"/>
    <text x="150" y="124" style="fill:var(--warn);font-weight:700">V</text>
    <text x="75" y="205" text-anchor="middle" style="fill:var(--text-2)">ถังน้ำ = แหล่งจ่าย</text>
    <path d="M120 160 L250 160 L250 150 L360 150 L360 160 L560 160 L560 182 L360 182 L360 172 L250 172 L250 182 L120 182 Z"
      style="fill:#5aa9e6;stroke:var(--text-2)" stroke-width="2" opacity="0.75"/>
    <rect x="250" y="138" width="110" height="12" style="fill:var(--text-3)" opacity="0.6"/>
    <rect x="250" y="172" width="110" height="12" style="fill:var(--text-3)" opacity="0.6"/>
    <text x="305" y="128" text-anchor="middle" style="fill:var(--text);font-weight:700">R ท่อตีบ</text>
    <g style="stroke:#0b4f7a" stroke-width="2.5" fill="none">
      <path d="M160 171 h40 m-8 -6 l8 6 l-8 6"/><path d="M285 166 h40 m-8 -5 l8 5 l-8 5"/><path d="M420 171 h40 m-8 -6 l8 6 l-8 6"/>
    </g>
    <text x="440" y="205" text-anchor="middle" style="fill:var(--text-2)">I = ปริมาณที่ไหลผ่าน</text>
    <text x="440" y="60" text-anchor="middle" style="fill:var(--text);font-weight:600">ถังสูงขึ้น → ไหลแรงขึ้น</text>
    <text x="440" y="82" text-anchor="middle" style="fill:var(--text);font-weight:600">ท่อตีบลง → ไหลน้อยลง</text>
  </g>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>กฎของโอห์ม</h2>
        <p>จอร์จ ไซมอน โอห์ม พบว่ากระแสที่ไหลผ่านตัวนำ <strong>แปรผันตรงกับแรงดัน</strong> และ
        <strong>แปรผกผันกับความต้านทาน</strong> เขียนเป็นสูตรได้ว่า</p>
        <p style="text-align:center;font-family:var(--font-mono);font-size:1.5rem;font-weight:600;color:var(--accent);margin:18px 0">V = I × R</p>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>ปริมาณ</th><th>สัญลักษณ์</th><th>หน่วย</th><th>หน่วยย่อยที่พบบ่อย</th></tr></thead>
          <tbody>
            <tr><td>แรงดันไฟฟ้า</td><td class="pin">V</td><td>โวลต์ (V)</td><td>3.3 V, 5 V</td></tr>
            <tr><td>กระแสไฟฟ้า</td><td class="pin">I</td><td>แอมแปร์ (A)</td><td>มิลลิแอมแปร์ 1 mA = 0.001 A</td></tr>
            <tr><td>ความต้านทาน</td><td class="pin">R</td><td>โอห์ม (Ω)</td><td>กิโลโอห์ม 1 kΩ = 1,000 Ω</td></tr>
          </tbody>
        </table></div>
        <p style="margin-top:14px">จัดรูปสูตรได้ 3 แบบ: <code>V = I × R</code>, <code>I = V ÷ R</code>, <code>R = V ÷ I</code>
        ลองใช้เครื่องมือด้านล่าง เลือกค่าที่ต้องการหา แล้วเลื่อนค่าอื่นดูว่าผลเปลี่ยนอย่างไร</p>`,
    },
    { type: "tool", tool: "ohm", options: { solve: "I", V: 3.3, R: 330 }, note: "ลองเพิ่ม R ให้มากขึ้น กระแสลดลงหรือเพิ่มขึ้น? แล้วลองเพิ่ม V ดูบ้าง" },
    {
      type: "callout",
      variant: "tip",
      title: "ระวังหน่วยก่อนคำนวณ",
      html: "<p>แปลงเป็นหน่วยหลักก่อนเสมอ เช่น 10 mA = 0.01 A และ 4.7 kΩ = 4,700 Ω ตัวอย่าง: 5 V ÷ 1 kΩ = 5 ÷ 1000 = 0.005 A = <strong>5 mA</strong></p>",
    },
    {
      type: "html",
      html: `
        <h2>ใช้งานจริง: ตัวต้านทานของ LED</h2>
        <p>LED มี <strong>แรงดันตกคร่อม (Vf)</strong> คงที่ประมาณหนึ่ง เช่น LED สีแดงราว 2.0 V
        แรงดันที่เหลือจาก 3.3 V จึงตกคร่อมตัวต้านทาน</p>
        <ol>
          <li>แรงดันคร่อมตัวต้านทาน = 3.3 − 2.0 = <strong>1.3 V</strong></li>
          <li>ถ้าต้องการกระแส 10 mA → R = 1.3 ÷ 0.01 = <strong>130 Ω</strong></li>
          <li>ตัวต้านทานขายเป็นค่ามาตรฐาน เลือกค่าที่ <em>สูงกว่า</em> เล็กน้อยเพื่อความปลอดภัย เช่น 150 Ω หรือ 220 Ω</li>
          <li>ในบทนี้ใช้ 330 Ω → I = 1.3 ÷ 330 ≈ <strong>3.9 mA</strong> สว่างพอและประหยัดไฟ</li>
        </ol>`,
    },
    { type: "tool", tool: "led-r", note: "เปลี่ยนสี LED แล้วสังเกตว่าทำไม LED สีน้ำเงินที่ 3.3 V ถึงต้องใช้ตัวต้านทานค่าต่ำมาก" },
    {
      type: "html",
      html: `
        <h2>กำลังไฟฟ้า</h2>
        <p>กำลังไฟฟ้า (P, วัตต์) บอกว่าอุปกรณ์เปลี่ยนพลังงานไฟฟ้าเป็นความร้อนหรือแสงเร็วแค่ไหน คำนวณจาก
        <code>P = V × I</code> ตัวต้านทานทั่วไปในชุดทดลองทนได้ <strong>¼ W (0.25 W)</strong>
        ในตัวอย่างนี้ P = 1.3 V × 0.0039 A ≈ 0.005 W น้อยกว่าพิกัดมาก จึงปลอดภัย</p>`,
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "LED สีแดง 5 mm × 1", "ตัวต้านทาน 330 Ω (ส้ม-ส้ม-น้ำตาล-ทอง) × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 3"],
    table: [
      { device: "สายแดง", pin: "a16 (แถวเดียวกับขา D2)", to: "a25", wire: "#e5484d" },
      { device: "ตัวต้านทาน 330 Ω", pin: "2 ขา", to: "c25 และ c29" },
      { device: "LED", pin: "ขายาว (+)", to: "d29" },
      { device: "LED", pin: "ขาสั้น (−)", to: "d30" },
      { device: "สายดำ", pin: "a30", to: "ราง − (ลบ)", wire: "#222222" },
      { device: "สายดำ", pin: "a18 (แถวเดียวกับขา GND)", to: "ราง − (ลบ)", wire: "#222222" },
    ],
    figure: {
      caption: "GPIO 2 (3.3 V) → R 330 Ω (คร่อม 1.3 V) → LED แดง (คร่อม 2.0 V) → GND",
      svg: `
<svg viewBox="0 0 560 210" width="560" role="img" aria-label="แผนภาพวงจรแสดงแรงดันคร่อมตัวต้านทานและ LED">
  <rect x="20" y="40" width="120" height="130" rx="10" style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="1.5"/>
  <text x="80" y="72" text-anchor="middle" style="font:600 15px var(--font-sans);fill:var(--text)">ESP32</text>
  <text x="130" y="96" text-anchor="end" style="font:12px var(--font-mono);fill:var(--text-2)">GPIO 2</text>
  <text x="130" y="156" text-anchor="end" style="font:12px var(--font-mono);fill:var(--text-2)">GND</text>
  <polyline points="140,92 210,92" fill="none" style="stroke:#e5484d" stroke-width="3"/>
  <text x="175" y="82" text-anchor="middle" style="font:600 12px var(--font-mono);fill:#e5484d">3.3 V</text>
  <polyline points="210,92 220,92 226,78 238,106 250,78 262,106 274,78 286,106 292,92 330,92" fill="none" style="stroke:var(--text)" stroke-width="2.5" stroke-linejoin="round"/>
  <text x="256" y="128" text-anchor="middle" style="font:600 13px var(--font-mono);fill:var(--text)">330 Ω</text>
  <text x="256" y="146" text-anchor="middle" style="font:12px var(--font-mono);fill:var(--warn)">คร่อม 1.3 V</text>
  <polyline points="330,92 380,92" fill="none" style="stroke:var(--text)" stroke-width="2.5"/>
  <polygon points="380,74 380,110 410,92" style="fill:#e5484d33;stroke:#e5484d" stroke-width="2.5" stroke-linejoin="round"/>
  <line x1="410" y1="74" x2="410" y2="110" style="stroke:#e5484d" stroke-width="2.5"/>
  <text x="395" y="134" text-anchor="middle" style="font:600 13px var(--font-sans);fill:var(--text)">LED</text>
  <text x="395" y="152" text-anchor="middle" style="font:12px var(--font-mono);fill:var(--warn)">คร่อม 2.0 V</text>
  <polyline points="410,92 480,92 480,152 140,152" fill="none" style="stroke:var(--text)" stroke-width="3" stroke-linejoin="round"/>
  <text x="500" y="124" style="font:12px var(--font-sans);fill:var(--accent)">I ≈ 3.9 mA</text>
  <text x="280" y="196" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">1.3 V + 2.0 V = 3.3 V (แรงดันรวมเท่ากับแหล่งจ่าย)</text>
</svg>`,
    },
    warnings: [
      { variant: "tip", title: "ลองวัดด้วยมัลติมิเตอร์", html: "<p>ตั้งมัลติมิเตอร์ที่ย่าน DC V วัดคร่อมขาตัวต้านทาน ควรได้ราว 1.2–1.4 V และวัดคร่อม LED ควรได้ราว 1.9–2.1 V ผลรวมใกล้เคียง 3.3 V</p>" },
      { variant: "warn", title: "อ่านแถบสีก่อนเสียบ", html: "<p>330 Ω = ส้ม ส้ม น้ำตาล ทอง ถ้าหยิบผิดเป็น 33 Ω (ส้ม ส้ม ดำ) กระแสจะสูงเกือบ 40 mA เกินขีดของขา GPIO</p>" },
      { variant: "danger", title: "ห้ามต่อ 3V3 กับ GND โดยตรง", html: "<p>R = 0 Ω ทำให้กระแสไหลสูงมาก (ลัดวงจร) เรกูเลเตอร์จะร้อนและอาจเสีย</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "ohms_law.ino",
    source: `// บทที่ 3: กฎของโอห์ม — คำนวณกระแสของ LED
const int LED_PIN = 2;
const float V_SUPPLY = 3.3;   // แรงดันจากขา GPIO (V)
const float V_LED = 2.0;      // แรงดันตกคร่อม LED สีแดง (V)
const float R = 330.0;        // ค่าตัวต้านทาน (โอห์ม)

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, HIGH);        // LED ติดค้าง

  float vR = V_SUPPLY - V_LED;        // แรงดันคร่อม R
  float current = vR / R;             // กฎของโอห์ม I = V / R
  Serial.print("แรงดันคร่อม R = ");
  Serial.print(vR);
  Serial.println(" V");
  Serial.print("กระแส = ");
  Serial.print(current * 1000);       // แปลง A เป็น mA
  Serial.println(" mA");
}

void loop() {
  // ไม่ต้องทำอะไรซ้ำ LED ติดค้างไว้
}`,
    notes: {
      3: "<code>float</code> คือชนิดข้อมูล <strong>ทศนิยม</strong> ต่างจาก <code>int</code> ที่เก็บได้แค่จำนวนเต็ม แรงดัน 3.3 จึงต้องใช้ float",
      4: "Vf ของ LED สีแดงประมาณ 2.0 V (ดูจากเอกสารของ LED ที่ซื้อมา)",
      5: "เขียน 330.0 ให้เป็นทศนิยม เพื่อให้การหารได้ผลเป็นทศนิยม ไม่ถูกปัดเป็นจำนวนเต็ม",
      10: "สั่ง LED ติดครั้งเดียวใน setup() แล้วค้างไว้ตลอด",
      12: "แรงดันที่เหลือจาก LED ตกคร่อมตัวต้านทาน: 3.3 − 2.0 = 1.3 V",
      13: "หัวใจของบทนี้: <code>I = V / R</code> = 1.3 ÷ 330 ≈ 0.00394 A",
      15: "<code>Serial.print()</code> กับค่า float จะแสดงทศนิยม 2 ตำแหน่งโดยอัตโนมัติ → 1.30",
      18: "คูณ 1000 เพื่อแปลงแอมแปร์เป็นมิลลิแอมแปร์ → 3.94",
      22: "<code>loop()</code> ว่างได้ ถ้าไม่มีงานที่ต้องทำซ้ำ แต่ต้องมีฟังก์ชันนี้อยู่เสมอ",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [6, 88, 92], target: [4, -2, 0] },
    watch: [2],
    circuit: {
      breadboard: { rows: 30 },
      board: { row: 5 },
      parts: [
        { id: "r1", type: "resistor", ohms: 330, from: "c25", to: "c29" },
        { id: "led1", type: "led", color: "red", anode: "d29", cathode: "d30", gpio: 2 },
      ],
      wires: [
        { id: "w1", from: "a16", to: "a25", color: "red" },
        { id: "w2", from: "a30", to: "A-:30", color: "black" },
        { id: "w3", from: "a18", to: "A-:18", color: "black" },
      ],
      flows: [{ gpio: 2, path: ["b16", "w1", "r1", "led1", "w2", "w3", "b18"] }],
    },
    labels: { pins: ["R11", "R13"], parts: { r1: "330 Ω", led1: "LED แดง" } },
    script: {
      setup: [
        { line: 8, action: (s) => s.serialBegin(115200) },
        { line: 9, action: (s) => s.pinMode(2, s.OUTPUT) },
        { line: 10, action: (s) => s.digitalWrite(2, s.HIGH) },
        { line: 12, action: (s) => { s.vars.vR = 3.3 - 2.0; } },
        { line: 13, action: (s) => { s.vars.current = s.vars.vR / 330; } },
        { line: 14, action: (s) => s.serialPrint("แรงดันคร่อม R = ") },
        { line: 15, action: (s) => s.serialPrint(s.vars.vR.toFixed(2)) },
        { line: 16, action: (s) => s.serialPrintln(" V") },
        { line: 17, action: (s) => s.serialPrint("กระแส = ") },
        { line: 18, action: (s) => s.serialPrint((s.vars.current * 1000).toFixed(2)) },
        { line: 19, action: (s) => s.serialPrintln(" mA") },
      ],
      loop: [],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "ต่อตัวต้านทาน 1 kΩ กับแหล่งจ่าย 5 V จะมีกระแสไหลเท่าใด",
        choices: ["0.5 mA", "5 mA", "50 mA", "5 A"],
        answer: 1,
        explain: "I = V ÷ R = 5 ÷ 1000 = 0.005 A = 5 mA",
      },
      {
        type: "mcq",
        q: "ถ้าแรงดันคงที่ แต่เพิ่มค่าความต้านทานเป็น 2 เท่า กระแสจะเป็นอย่างไร",
        choices: ["เพิ่มเป็น 2 เท่า", "ลดลงครึ่งหนึ่ง", "เท่าเดิม", "เป็นศูนย์"],
        answer: 1,
        explain: "กระแสแปรผกผันกับความต้านทาน R เพิ่ม 2 เท่า I จึงเหลือครึ่งหนึ่ง",
      },
      {
        type: "mcq",
        q: "ขับ LED สีแดง (Vf = 2.0 V) ด้วยขา GPIO 3.3 V ต้องการกระแส 10 mA ต้องใช้ตัวต้านทานอย่างน้อยเท่าใด",
        choices: ["13 Ω", "130 Ω", "330 Ω", "1.3 kΩ"],
        answer: 1,
        explain: "R = (3.3 − 2.0) ÷ 0.01 = 130 Ω จากนั้นเลือกค่ามาตรฐานที่สูงกว่าเล็กน้อย เช่น 150 Ω",
      },
      {
        type: "tf",
        q: "กระแสไฟฟ้ามีหน่วยเป็นโวลต์ (V)",
        answer: false,
        explain: "กระแสมีหน่วยเป็นแอมแปร์ (A) ส่วนโวลต์เป็นหน่วยของแรงดัน",
      },
      {
        type: "mcq",
        q: "ตัวต้านทานมีแรงดันคร่อม 5 V และกระแสไหล 20 mA กำลังไฟฟ้าที่ตัวต้านทานเท่าใด",
        choices: ["0.1 W", "1 W", "4 W", "100 W"],
        answer: 0,
        explain: "P = V × I = 5 × 0.02 = 0.1 W ซึ่งยังต่ำกว่าพิกัด 0.25 W ของตัวต้านทานทั่วไป",
      },
      {
        type: "tf",
        q: "ในวงจรอนุกรม GPIO → ตัวต้านทาน → LED → GND ผลรวมของแรงดันคร่อมตัวต้านทานและ LED เท่ากับแรงดันของแหล่งจ่าย",
        answer: true,
        explain: "1.3 V (คร่อม R) + 2.0 V (คร่อม LED) = 3.3 V เป็นไปตามกฎแรงดันของเคอร์ชอฟฟ์",
      },
    ],
  },
};
