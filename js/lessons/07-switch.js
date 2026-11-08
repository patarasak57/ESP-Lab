// บทที่ 7 — สวิตช์
export default {
  id: "07",
  category: "input",
  title: "สวิตช์",
  subtitle: "อ่านค่าปุ่มกดด้วย digitalRead() และ INPUT_PULLUP",
  icon: "🔘",
  duration: 45,
  objectives: [
    "อธิบายปัญหาขาอินพุตลอย (floating) และหลักการตัวต้านทาน pull-up ได้",
    "ใช้ pinMode(ขา, INPUT_PULLUP) และ digitalRead() อ่านสถานะปุ่มกดได้",
    "ใช้คำสั่ง if / else ตัดสินใจตามสถานะปุ่มได้",
    "ตรวจจับการเปลี่ยนสถานะ (กด/ปล่อย) และเข้าใจปัญหาสัญญาณเด้งของสวิตช์ได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>จากเอาต์พุตสู่อินพุต</h2>
        <p>บทก่อน ๆ ESP32 <em>ส่ง</em> สัญญาณออกไปขับ LED บทนี้กลับด้าน: ให้ ESP32 <em>อ่าน</em> สัญญาณจากปุ่มกด
        ด้วยคำสั่ง <code>digitalRead(ขา)</code> ซึ่งคืนค่าได้ 2 แบบ คือ <code>HIGH</code> (ใกล้ 3.3 V) หรือ <code>LOW</code> (ใกล้ 0 V)</p>
        <h2>ปัญหา: ขาลอย (Floating)</h2>
        <p>ถ้าต่อปุ่มระหว่างขา GPIO กับ GND เฉย ๆ ตอน <strong>กด</strong> ขาจะเป็น LOW แน่นอน แต่ตอน <strong>ปล่อย</strong>
        ขาไม่ได้ต่อกับอะไรเลย ค่าที่อ่านได้จะสุ่มเปลี่ยนไปมาตามสัญญาณรบกวน แม้แต่เอามือเข้าใกล้ก็เปลี่ยน</p>
        <h2>ทางแก้: ตัวต้านทาน Pull-up</h2>
        <p>ต่อตัวต้านทานค่าสูงจาก 3.3 V มาที่ขา เพื่อ "ดึง" ขาให้เป็น HIGH ตอนปล่อยปุ่ม เมื่อกดปุ่ม ขาจะต่อลง GND โดยตรง
        จึงกลายเป็น LOW (กระแสไหลผ่านตัวต้านทานค่าสูงเพียงเล็กน้อย ไม่ลัดวงจร)</p>`,
    },
    {
      type: "figure",
      caption: "Pull-up: ปล่อยปุ่ม → ขาอ่านได้ HIGH, กดปุ่ม → ขาต่อลง GND อ่านได้ LOW (ESP32 มีตัวต้านทานนี้อยู่ในชิปแล้ว)",
      svg: `
<svg viewBox="0 0 600 240" width="600" role="img" aria-label="วงจรตัวต้านทาน pull-up กับปุ่มกด สองสถานะ">
  ${[[0, false], [300, true]].map(([dx, pressed]) => `
  <g transform="translate(${dx} 0)">
    <text x="150" y="22" text-anchor="middle" style="font:600 14px var(--font-sans);fill:var(--text)">${pressed ? "กดปุ่ม" : "ปล่อยปุ่ม"}</text>
    <text x="60" y="52" style="font:600 13px var(--font-mono);fill:#e5484d">3.3 V</text>
    <line x1="80" y1="58" x2="80" y2="70" style="stroke:var(--text)" stroke-width="2.5"/>
    <polyline points="80,70 80,74 70,80 90,90 70,100 90,110 80,116 80,124" fill="none" style="stroke:var(--text)" stroke-width="2.5" stroke-linejoin="round"/>
    <text x="96" y="100" style="font:12px var(--font-mono);fill:var(--text-2)">pull-up ≈ 45 kΩ</text>
    <line x1="80" y1="124" x2="80" y2="140" style="stroke:var(--text)" stroke-width="2.5"/>
    <circle cx="80" cy="140" r="4" style="fill:var(--accent)"/>
    <line x1="80" y1="140" x2="190" y2="140" style="stroke:var(--accent)" stroke-width="2.5"/>
    <text x="196" y="136" style="font:600 13px var(--font-mono);fill:var(--accent)">GPIO 4</text>
    <text x="196" y="156" style="font:700 15px var(--font-mono);fill:${pressed ? "var(--info)" : "#e5484d"}">= ${pressed ? "LOW" : "HIGH"}</text>
    <line x1="80" y1="140" x2="80" y2="164" style="stroke:var(--text)" stroke-width="2.5"/>
    <circle cx="80" cy="166" r="3" style="fill:var(--text)"/><circle cx="80" cy="196" r="3" style="fill:var(--text)"/>
    <line x1="80" y1="166" x2="${pressed ? 80 : 100}" y2="${pressed ? 196 : 188}" style="stroke:var(--text)" stroke-width="3"/>
    <text x="104" y="186" style="font:12px var(--font-sans);fill:var(--text-2)">ปุ่ม</text>
    <line x1="80" y1="196" x2="80" y2="212" style="stroke:var(--text)" stroke-width="2.5"/>
    <line x1="64" y1="212" x2="96" y2="212" style="stroke:var(--text)" stroke-width="2.5"/>
    <line x1="70" y1="218" x2="90" y2="218" style="stroke:var(--text)" stroke-width="2"/>
    <line x1="76" y1="224" x2="84" y2="224" style="stroke:var(--text)" stroke-width="1.5"/>
    <text x="104" y="222" style="font:12px var(--font-mono);fill:var(--text-2)">GND</text>
  </g>`).join("")}
  <line x1="300" y1="30" x2="300" y2="230" style="stroke:var(--border)" stroke-dasharray="4 4"/>
</svg>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "INPUT_PULLUP = ไม่ต้องหาตัวต้านทานมาต่อเอง",
      html: "<p>ESP32 มีตัวต้านทาน pull-up อยู่ในชิป เปิดใช้ด้วย <code>pinMode(4, INPUT_PULLUP)</code> วงจรจึงเหลือแค่ปุ่มต่อระหว่างขากับ GND สิ่งที่ต้องจำคือตรรกะ <strong>กลับด้าน</strong>: กด = LOW, ปล่อย = HIGH</p>",
    },
    {
      type: "html",
      html: `
        <h2>ตัดสินใจด้วย if / else</h2>
        <p><code>if (เงื่อนไข) { … } else { … }</code> ถ้าเงื่อนไขเป็นจริงทำในวงเล็บแรก ถ้าไม่จริงทำใน <code>else</code>
        การเปรียบเทียบต้องใช้ <code>==</code> (เท่ากับ) หรือ <code>!=</code> (ไม่เท่ากับ)</p>
        <h2>ปุ่มกด 4 ขา</h2>
        <p>ปุ่มกดแบบที่ใช้กับเบรดบอร์ดมี 4 ขา ขาที่หันเข้าหากันข้ามร่องกลาง <strong>ต่อถึงกันเสมอ</strong>
        เมื่อกดปุ่ม แถวบนและแถวล่างจึงเชื่อมกัน วางปุ่มคร่อมร่องกลางเพื่อไม่ให้ขาลัดกันในแถวเดียว</p>`,
    },
    {
      type: "callout",
      variant: "warn",
      title: "สัญญาณเด้ง (Bounce)",
      html: "<p>หน้าสัมผัสโลหะในปุ่มจะกระทบกระดอนไปมาหลายครั้งในช่วงไม่กี่มิลลิวินาทีแรกที่กด ถ้าอ่านเร็วเกินไปอาจนับการกด 1 ครั้งเป็นหลายครั้ง วิธีง่ายที่สุดคือหน่วงเวลาสั้น ๆ เช่น <code>delay(20)</code> ระหว่างการอ่านแต่ละรอบ</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "ปุ่มกด 4 ขา (6 × 6 mm) × 1", "LED สีแดง × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 5"],
    table: [
      { device: "ปุ่มกด", pin: "4 ขา", to: "คร่อมร่องกลาง ที่ e21, f21, e23, f23" },
      { device: "สายเหลือง", pin: "a15 (แถวของ D4)", to: "a21 (ขาบนของปุ่ม)", wire: "#f2c21b" },
      { device: "สายดำ", pin: "a23 (ขาล่างของปุ่ม)", to: "ราง −", wire: "#222222" },
      { device: "สายแดง", pin: "a16 (แถวของ D2)", to: "a25", wire: "#e5484d" },
      { device: "ตัวต้านทาน 220 Ω", pin: "2 ขา", to: "c25 และ c29" },
      { device: "LED", pin: "ขายาว (+) / ขาสั้น (−)", to: "d29 / d30" },
      { device: "สายดำ", pin: "a30 และ a18 (GND)", to: "ราง −", wire: "#222222" },
    ],
    figure: {
      caption: "ปุ่มต่อระหว่าง GPIO 4 กับ GND (ใช้ pull-up ภายใน) และ LED ต่อที่ GPIO 2 เหมือนบทที่ 5",
      svg: `
<svg viewBox="0 0 560 220" width="560" role="img" aria-label="วงจรปุ่มกดที่ GPIO 4 และ LED ที่ GPIO 2">
  <rect x="20" y="30" width="120" height="160" rx="10" style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="1.5"/>
  <text x="80" y="58" text-anchor="middle" style="font:600 15px var(--font-sans);fill:var(--text)">ESP32</text>
  <g style="font:12px var(--font-mono);fill:var(--text-2)" text-anchor="end"><text x="132" y="84">D4</text><text x="132" y="134">D2</text><text x="132" y="176">GND</text></g>
  <polyline points="140,80 230,80" fill="none" style="stroke:#f2c21b" stroke-width="3"/>
  <circle cx="232" cy="80" r="3.5" style="fill:var(--text)"/><circle cx="272" cy="80" r="3.5" style="fill:var(--text)"/>
  <line x1="232" y1="80" x2="268" y2="66" style="stroke:var(--text)" stroke-width="3"/>
  <line x1="250" y1="58" x2="250" y2="70" style="stroke:var(--text)" stroke-width="2"/><line x1="240" y1="58" x2="260" y2="58" style="stroke:var(--text)" stroke-width="2"/>
  <text x="252" y="106" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">ปุ่มกด</text>
  <polyline points="272,80 480,80 480,172" fill="none" style="stroke:var(--text)" stroke-width="2.5"/>
  <polyline points="140,130 200,130 206,118 218,142 230,118 242,142 254,118 266,142 272,130 330,130" fill="none" style="stroke:var(--text)" stroke-width="2.5" stroke-linejoin="round"/>
  <text x="236" y="160" text-anchor="middle" style="font:600 12px var(--font-mono);fill:var(--text)">220 Ω</text>
  <polygon points="330,116 330,144 354,130" style="fill:#e5484d55;stroke:#e5484d" stroke-width="2.5" stroke-linejoin="round"/>
  <line x1="354" y1="116" x2="354" y2="144" style="stroke:#e5484d" stroke-width="2.5"/>
  <polyline points="354,130 480,130" fill="none" style="stroke:var(--text)" stroke-width="2.5"/>
  <polyline points="480,172 140,172" fill="none" style="stroke:var(--text)" stroke-width="3"/>
  <text x="490" y="128" style="font:12px var(--font-sans);fill:var(--text-2)">GND</text>
</svg>`,
    },
    warnings: [
      { variant: "warn", title: "หมุนปุ่มให้ถูกทิศ", html: "<p>ถ้าวางปุ่มผิดทิศ 90° ขาที่ต่อกันเสมอจะอยู่คนละแถว ทำให้ขาอ่านได้ LOW ตลอดเวลาแม้ไม่ได้กด ให้วางคร่อมร่องกลางตามภาพในฉาก 3 มิติ</p>" },
      { variant: "tip", title: "ไม่ต้องใช้ตัวต้านทานกับปุ่ม", html: "<p>เพราะใช้ INPUT_PULLUP ภายในชิปแล้ว ถ้าใช้ <code>INPUT</code> ธรรมดา ต้องต่อตัวต้านทาน 10 kΩ จาก 3V3 มาที่ขาเอง</p>" },
      { variant: "danger", title: "ห้ามต่อปุ่มระหว่าง 3V3 กับ GND", html: "<p>กดแล้วจะเป็นการลัดวงจรไฟเลี้ยงโดยตรง ปุ่มต้องต่อระหว่าง <strong>ขา GPIO</strong> กับ GND</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "button_led.ino",
    source: `// บทที่ 7: สวิตช์ปุ่มกด
const int BUTTON_PIN = 4;   // ปุ่มกดต่อขา D4
const int LED_PIN = 2;      // LED ต่อขา D2
int lastState = HIGH;       // สถานะปุ่มรอบก่อน

void setup() {
  Serial.begin(115200);
  pinMode(BUTTON_PIN, INPUT_PULLUP);   // เปิดตัวต้านทาน pull-up ภายใน
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  int state = digitalRead(BUTTON_PIN);  // อ่านสถานะปุ่ม
  if (state == LOW) {                   // กด → ขาถูกดึงลง GND
    digitalWrite(LED_PIN, HIGH);
  } else {
    digitalWrite(LED_PIN, LOW);
  }
  if (state != lastState) {             // พิมพ์เฉพาะตอนสถานะเปลี่ยน
    Serial.println(state == LOW ? "กดปุ่ม" : "ปล่อยปุ่ม");
    lastState = state;
  }
  delay(20);
}`,
    notes: {
      4: "จำสถานะรอบก่อนไว้ เพื่อเปรียบเทียบว่ามีการเปลี่ยนแปลงหรือไม่ เริ่มต้นเป็น HIGH (ยังไม่กด)",
      8: "<code>INPUT_PULLUP</code> ตั้งขาเป็นอินพุตและเปิดตัวต้านทาน pull-up ในชิป → ปล่อย = HIGH, กด = LOW",
      13: "<code>digitalRead()</code> อ่านระดับแรงดันของขา ได้ HIGH หรือ LOW แล้วเก็บไว้ในตัวแปร state",
      14: "<code>==</code> คือ \"เท่ากับหรือไม่\" (ระวังสับสนกับ <code>=</code> ที่แปลว่ากำหนดค่า) — เป็นจริงเมื่อกดปุ่ม",
      15: "เงื่อนไขจริง (กดอยู่) → เปิด LED",
      16: "<code>else</code> ทำเมื่อเงื่อนไขเป็นเท็จ (ปล่อยปุ่ม)",
      17: "ปล่อยปุ่ม → ปิด LED",
      19: "<code>!=</code> คือ \"ไม่เท่ากับ\" — จริงเฉพาะรอบที่สถานะเพิ่งเปลี่ยน ทำให้ไม่พิมพ์ข้อความซ้ำทุก 20 ms",
      20: "<code>เงื่อนไข ? ค่า1 : ค่า2</code> เลือกข้อความสั้น ๆ ในบรรทัดเดียว (เรียกว่า ternary operator)",
      21: "บันทึกสถานะปัจจุบันไว้ใช้เทียบในรอบถัดไป",
      23: "หน่วง 20 ms ลดปัญหาสัญญาณเด้งของหน้าสัมผัสปุ่ม",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [10, 88, 92], target: [8, -2, 0] },
    watch: [4, 2],
    inputs: [{ type: "button", part: "btn1", gpio: 4, label: "ปุ่ม D4" }],
    circuit: {
      breadboard: { rows: 30 },
      board: { row: 5 },
      parts: [
        { id: "btn1", type: "button", from: "e21", to: "f23" },
        { id: "r1", type: "resistor", ohms: 220, from: "c25", to: "c29" },
        { id: "led1", type: "led", color: "red", anode: "d29", cathode: "d30", gpio: 2 },
      ],
      wires: [
        { id: "wb", from: "a15", to: "a21", color: "yellow", height: 6 },
        { id: "wbg", from: "a23", to: "A-:23", color: "black" },
        { id: "w1", from: "a16", to: "a25", color: "red", height: 13 },
        { id: "w2", from: "a30", to: "A-:30", color: "black" },
        { id: "w3", from: "a18", to: "A-:18", color: "black" },
      ],
      flows: [{ gpio: 2, path: ["b16", "w1", "r1", "led1", "w2", "w3", "b18"] }],
    },
    labels: { pins: ["R10", "R11", "R13"], parts: { btn1: "กดค้างที่นี่", led1: "LED" } },
    script: {
      setup: [
        { line: 7, action: (s) => s.serialBegin(115200) },
        { line: 8, action: (s) => s.pinMode(4, s.INPUT_PULLUP) },
        { line: 9, action: (s) => s.pinMode(2, s.OUTPUT) },
      ],
      loop: [
        { line: 13, action: (s) => { s.vars.state = s.digitalRead(4); } },
        { line: 14, action: (s) => (s.vars.state === s.LOW ? null : "else") },
        { line: 15, action: (s) => { s.digitalWrite(2, s.HIGH); return "check"; } },
        { line: 17, label: "else", action: (s) => s.digitalWrite(2, s.LOW) },
        { line: 19, label: "check", action: (s) => (s.vars.state !== (s.vars.last ?? s.HIGH) ? null : "wait") },
        { line: 20, action: (s) => s.serialPrintln(s.vars.state === s.LOW ? "กดปุ่ม" : "ปล่อยปุ่ม") },
        { line: 21, action: (s) => { s.vars.last = s.vars.state; } },
        { line: 23, label: "wait", delay: 20 },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "ตั้งขาเป็น INPUT_PULLUP และต่อปุ่มลง GND ขณะ \"ไม่กด\" ปุ่ม digitalRead() จะได้ค่าใด",
        choices: ["HIGH", "LOW", "สุ่มไปมา", "0.5"],
        answer: 0,
        explain: "ตัวต้านทาน pull-up ดึงขาขึ้นไปที่ 3.3 V จึงอ่านได้ HIGH",
      },
      {
        type: "mcq",
        q: "ถ้าใช้ pinMode(4, INPUT) ธรรมดา และต่อปุ่มระหว่างขา 4 กับ GND โดยไม่มีตัวต้านทาน ตอนปล่อยปุ่มจะเกิดอะไรขึ้น",
        choices: ["อ่านได้ HIGH เสมอ", "อ่านได้ LOW เสมอ", "ค่าลอย อ่านได้สุ่มไม่แน่นอน", "บอร์ดรีเซ็ต"],
        answer: 2,
        explain: "ขาไม่ได้ต่อกับแรงดันใดเลย (floating) จึงไวต่อสัญญาณรบกวน",
      },
      {
        type: "tf",
        q: "if (state = LOW) ให้ผลเหมือนกับ if (state == LOW)",
        answer: false,
        explain: "= คือการกำหนดค่าให้ state ส่วน == คือการเปรียบเทียบ เป็นข้อผิดพลาดที่พบบ่อยมาก",
      },
      {
        type: "mcq",
        q: "ทำไมโค้ดตัวอย่างจึงพิมพ์ข้อความเฉพาะเมื่อ state != lastState",
        choices: [
          "เพื่อไม่ให้ข้อความซ้ำท่วม Serial Monitor ทุก 20 ms",
          "เพราะ Serial พิมพ์ได้ครั้งเดียว",
          "เพื่อให้ LED สว่างขึ้น",
          "เพราะ digitalRead อ่านได้รอบเว้นรอบ",
        ],
        answer: 0,
        explain: "การตรวจจับการเปลี่ยนสถานะทำให้พิมพ์เพียงครั้งเดียวต่อการกดหรือปล่อย",
      },
      {
        type: "mcq",
        q: "การใส่ delay(20) ใน loop() ช่วยแก้ปัญหาใด",
        choices: ["LED ร้อน", "สัญญาณเด้งของหน้าสัมผัสปุ่ม", "Wi-Fi หลุด", "แรงดันตก"],
        answer: 1,
        explain: "หน้าสัมผัสโลหะกระดอนในช่วงไม่กี่มิลลิวินาทีแรก การหน่วงเวลาช่วยไม่ให้อ่านการกดซ้ำหลายครั้ง",
      },
      {
        type: "tf",
        q: "เมื่อใช้ INPUT_PULLUP การกดปุ่มจะทำให้ digitalRead() ได้ค่า LOW",
        answer: true,
        explain: "กดแล้วขาต่อลง GND โดยตรง จึงอ่านได้ LOW (ตรรกะกลับด้าน)",
      },
    ],
  },
};
