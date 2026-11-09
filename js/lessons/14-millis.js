// บทที่ 14 — ทำหลายงานพร้อมกันด้วย millis()
export default {
  id: "14",
  category: "prog",
  title: "ทำหลายงานพร้อมกันด้วย millis()",
  subtitle: "เลิกใช้ delay() เพื่อให้บอร์ดตอบสนองได้ตลอดเวลา",
  icon: "⏱️",
  duration: 50,
  objectives: [
    "อธิบายปัญหาของ delay() ที่ทำให้โปรแกรมหยุดรอได้",
    "ใช้ millis() ตรวจว่าเวลาผ่านไปครบตามที่กำหนดหรือยังได้",
    "เขียนโปรแกรมให้ LED สองดวงกะพริบด้วยจังหวะต่างกันพร้อมกันได้",
    "เลือกชนิดข้อมูล unsigned long สำหรับเก็บเวลาได้ถูกต้อง",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>ปัญหาของ delay()</h2>
        <p>ระหว่าง <code>delay(500)</code> ESP32 <strong>หยุดทำทุกอย่าง</strong> อ่านปุ่มไม่ได้ อ่านเซนเซอร์ไม่ได้ ตอบมือถือไม่ได้
        ถ้าต้องการ LED A กะพริบทุก 500 ms และ LED B ทุก 300 ms พร้อมกัน ใช้ delay() ทำให้จังหวะถูกต้องไม่ได้เลย
        เพราะรอของดวงหนึ่งจะไปขวางอีกดวง ในงาน IoT ปัญหานี้หนักขึ้นอีก เพราะบอร์ดต้องดูแลการเชื่อมต่อ Wi-Fi ตลอดเวลา</p>
        <h2>แนวคิดใหม่: ดูนาฬิกาแทนการนอนรอ</h2>
        <p><code>millis()</code> บอกว่าบอร์ดทำงานมาแล้วกี่มิลลิวินาที เปรียบเหมือนเราต้มไข่ 10 นาที:
        แทนที่จะยืนจ้องหม้อ (delay) เราจดเวลาที่เริ่ม แล้วไปทำงานอื่น และ <strong>เหลือบดูนาฬิกาเป็นระยะ</strong>
        เมื่อเวลาปัจจุบัน − เวลาที่จดไว้ ≥ 10 นาที ก็ปิดไฟ</p>`,
    },
    {
      type: "figure",
      caption: "บน: delay() ทำงานทีละอย่าง • ล่าง: millis() วน loop เร็ว ๆ แล้วทำแต่ละงานเมื่อถึงเวลาของงานนั้น",
      svg: `
<svg viewBox="0 0 640 230" width="640" role="img" aria-label="เปรียบเทียบการทำงานด้วย delay และ millis">
  <text x="10" y="22" style="font:600 13px var(--font-sans);fill:var(--text)">ใช้ delay()</text>
  ${[0, 1, 2, 3].map((i) => `<rect x="${110 + i * 130}" y="10" width="${i % 2 ? 78 : 130}" height="22" rx="4" style="fill:${i % 2 ? "#22c55e55" : "#ff3b3b55"};stroke:var(--border-strong)"/>`).join("")}
  <text x="175" y="26" text-anchor="middle" style="font:11px var(--font-sans);fill:var(--text)">รอ A 500 ms</text>
  <text x="279" y="26" text-anchor="middle" style="font:11px var(--font-sans);fill:var(--text)">รอ B 300</text>
  <text x="110" y="52" style="font:12px var(--font-sans);fill:var(--danger)">❌ ระหว่างรอ ทำอย่างอื่นไม่ได้ และจังหวะของ A กับ B ปนกัน</text>
  <text x="10" y="102" style="font:600 13px var(--font-sans);fill:var(--text)">ใช้ millis()</text>
  <line x1="110" y1="96" x2="630" y2="96" style="stroke:var(--border-strong)"/>
  ${Array.from({ length: 27 }, (_, i) => `<line x1="${110 + i * 20}" y1="88" x2="${110 + i * 20}" y2="104" style="stroke:var(--text-3)"/>`).join("")}
  <text x="370" y="80" text-anchor="middle" style="font:11px var(--font-sans);fill:var(--text-3)">loop() วนเร็วมาก เช็กเวลาทุกรอบ (ขีดเล็ก)</text>
  <text x="70" y="140" style="font:600 12px var(--font-mono);fill:#ff3b3b">LED A</text>
  <polyline fill="none" stroke="#ff3b3b" stroke-width="3" points="110,148 210,148 210,128 310,128 310,148 410,148 410,128 510,128 510,148 610,148 610,128 630,128"/>
  <text x="70" y="190" style="font:600 12px var(--font-mono);fill:#22c55e">LED B</text>
  <polyline fill="none" stroke="#22c55e" stroke-width="3" points="110,198 170,198 170,178 230,178 230,198 290,198 290,178 350,178 350,198 410,198 410,178 470,178 470,198 530,198 530,178 590,178 590,198 630,198"/>
  <text x="110" y="224" style="font:12px var(--font-sans);fill:var(--ok)">✅ แต่ละดวงสลับตามจังหวะของตัวเอง 500 ms และ 300 ms พร้อมกัน</text>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>สูตรประจำ (จำไว้ใช้ได้ทุกงาน)</h2>
        <pre class="tl-code">unsigned long last = 0;
...
if (millis() - last >= INTERVAL) {
  last = millis();
  // ทำงานที่ต้องทำทุก INTERVAL
}</pre>
        <ul>
          <li><code>unsigned long</code> — เก็บเลขบวกได้ถึงราว 4,295 ล้าน (≈ 49.7 วันในหน่วย ms) ถ้าใช้ <code>int</code> จะล้นเร็วกว่ามาก</li>
          <li>เขียนเป็น <code>millis() - last &gt;= ช่วงเวลา</code> เสมอ ไม่ใช่ <code>millis() &gt;= last + ช่วงเวลา</code>
          แบบแรกยังถูกต้องแม้ตัวนับ millis() วนกลับไปเริ่มที่ 0 หลังเปิดเครื่องครบ 49.7 วัน</li>
        </ul>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "การจำลองในบทนี้",
      html: "<p>บอร์ดจริงวน loop() หลายแสนรอบต่อวินาที ในฉากจำลองให้แต่ละบรรทัดใช้เวลา 2 ms ไฮไลต์จึงวิ่งเร็วมากที่ 1× — ตั้งความเร็ว 0.25× หรือกด ⏭ ทีละบรรทัด เพื่อดูว่า loop() วนผ่านเงื่อนไขซ้ำ ๆ โดยไม่หยุดรอ และข้ามโค้ดในวงเล็บเมื่อยังไม่ครบเวลา</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "LED แดง × 1", "LED เขียว × 1", "ตัวต้านทาน 220 Ω × 2", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 5"],
    table: [
      { device: "สายแดง (LED A)", pin: "a16 (แถวของ D2)", to: "a25", wire: "#e5484d" },
      { device: "ตัวต้านทาน 220 Ω", pin: "2 ขา", to: "c25 และ c29" },
      { device: "LED แดง", pin: "ขายาว (+) / ขาสั้น (−)", to: "d29 / d30" },
      { device: "สายเขียว (LED B)", pin: "a15 (แถวของ D4)", to: "a20", wire: "#2fa84f" },
      { device: "ตัวต้านทาน 220 Ω", pin: "2 ขา", to: "c20 และ c23" },
      { device: "LED เขียว", pin: "ขายาว (+) / ขาสั้น (−)", to: "d23 / d24" },
      { device: "สายดำ", pin: "a30, a24 และ a18 (GND)", to: "ราง −", wire: "#222222" },
    ],
    warnings: [
      { variant: "tip", title: "วงจรเดียวกับบทที่ 4", html: "<p>ต่างกันแค่ตัวต้านทานเป็น 220 Ω ทั้งสองดวง และ LED B เป็นสีเขียว ถ้ายังมีวงจรบทที่ 4 อยู่ เปลี่ยนแค่ตัวต้านทานกับ LED</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "two_blinks_millis.ino",
    source: `// บทที่ 14: ทำหลายงานพร้อมกันด้วย millis()
const int LED_A = 2;
const int LED_B = 4;
unsigned long lastA = 0;   // เวลาที่สลับ LED A ครั้งล่าสุด
unsigned long lastB = 0;   // เวลาที่สลับ LED B ครั้งล่าสุด
int stateA = LOW;
int stateB = LOW;

void setup() {
  pinMode(LED_A, OUTPUT);
  pinMode(LED_B, OUTPUT);
}

void loop() {
  unsigned long now = millis();
  if (now - lastA >= 500) {     // ครบ 500 ms → สลับ LED A
    lastA = now;
    stateA = !stateA;
    digitalWrite(LED_A, stateA);
  }
  if (now - lastB >= 300) {     // ครบ 300 ms → สลับ LED B
    lastB = now;
    stateB = !stateB;
    digitalWrite(LED_B, stateB);
  }
}`,
    notes: {
      4: "<code>unsigned long</code> = จำนวนเต็มไม่ติดลบขนาดใหญ่ ชนิดเดียวกับที่ millis() คืนค่า ใช้เก็บเวลาเสมอ",
      6: "จำสถานะปัจจุบันของ LED เพื่อสลับกลับไปมา",
      10: "ตั้งขาทั้งสองเป็นเอาต์พุตตามปกติ",
      15: "อ่านเวลาครั้งเดียวต่อรอบ เก็บไว้ใน now ให้ทั้งสองงานใช้เวลาเดียวกัน",
      16: "ตรวจว่าตั้งแต่สลับครั้งล่าสุดผ่านไปครบ 500 ms หรือยัง — <strong>ถ้ายังไม่ครบก็ข้ามไปเลย ไม่รอ</strong>",
      17: "จดเวลาที่สลับครั้งนี้ไว้ เพื่อนับรอบถัดไป",
      18: "<code>!</code> คือกลับค่า: LOW → HIGH, HIGH → LOW",
      19: "สั่งขาตามสถานะใหม่",
      21: "งานที่สอง ตรวจด้วยหลักเดียวกันแต่ช่วงเวลา 300 ms — ทำงานได้พร้อมกันเพราะไม่มีใครหยุดรอ",
      24: "สลับ LED B",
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
        { id: "r2", type: "resistor", ohms: 220, from: "c20", to: "c23" },
        { id: "led2", type: "led", color: "green", anode: "d23", cathode: "d24", gpio: 4 },
      ],
      wires: [
        { id: "w1", from: "a16", to: "a25", color: "red", height: 12 },
        { id: "w2", from: "a30", to: "A-:30", color: "black" },
        { id: "w4", from: "a15", to: "a20", color: "green", height: 6 },
        { id: "w5", from: "a24", to: "A-:24", color: "black" },
        { id: "w3", from: "a18", to: "A-:18", color: "black" },
      ],
      flows: [
        { gpio: 2, path: ["b16", "w1", "r1", "led1", "w2", "w3", "b18"] },
        { gpio: 4, path: ["b15", "w4", "r2", "led2", "w5", "w3", "b18"], color: 0x7dff9a },
      ],
    },
    labels: { pins: ["R11", "R10", "R13"], parts: { led1: "A · 500 ms", led2: "B · 300 ms" } },
    script: {
      lineTime: 2,    // แต่ละบรรทัดใช้เวลาบอร์ด 2 ms (บอร์ดจริงเร็วกว่านี้มาก) — ถ้ามากกว่านี้จังหวะ 500 ms จะคลาดเคลื่อน
      setup: [
        { line: 10, action: (s) => s.pinMode(2, s.OUTPUT) },
        { line: 11, action: (s) => s.pinMode(4, s.OUTPUT) },
      ],
      loop: [
        { line: 15, action: (s) => { s.vars.now = s.millis(); s.vars.lastA ??= 0; s.vars.lastB ??= 0; } },
        { line: 16, action: (s) => (s.vars.now - s.vars.lastA >= 500 ? null : "checkB") },
        { line: 17, action: (s) => { s.vars.lastA = s.vars.now; } },
        { line: 18, action: (s) => { s.vars.stateA = s.vars.stateA ? 0 : 1; } },
        { line: 19, action: (s) => s.digitalWrite(2, s.vars.stateA) },
        { line: 21, label: "checkB", action: (s) => (s.vars.now - s.vars.lastB >= 300 ? null : 0) },
        { line: 22, action: (s) => { s.vars.lastB = s.vars.now; } },
        { line: 23, action: (s) => { s.vars.stateB = s.vars.stateB ? 0 : 1; } },
        { line: 24, action: (s) => s.digitalWrite(4, s.vars.stateB) },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "ข้อเสียหลักของ delay() คืออะไร",
        choices: ["ทำให้บอร์ดร้อน", "ระหว่างรอ โปรแกรมหยุดทำงานทั้งหมด ตอบสนองอย่างอื่นไม่ได้", "ใช้ได้เฉพาะเลขคู่", "ทำให้ Wi-Fi เร็วขึ้น"],
        answer: 1,
        explain: "delay() หยุดการทำงานของ loop() จนกว่าจะครบเวลา",
      },
      {
        type: "mcq",
        q: "ควรเก็บค่าที่ได้จาก millis() ในตัวแปรชนิดใด",
        choices: ["int", "float", "unsigned long", "bool"],
        answer: 2,
        explain: "millis() คืนค่าชนิด unsigned long ซึ่งเก็บได้ถึงประมาณ 49.7 วัน",
      },
      {
        type: "mcq",
        q: "เงื่อนไขใดเขียนถูกต้องสำหรับ \"ทำงานทุก 1000 ms\"",
        choices: ["if (millis() == 1000)", "if (millis() - last >= 1000)", "if (last >= 1000)", "if (millis() > 1000) delay(1000);"],
        answer: 1,
        explain: "เทียบระยะเวลาที่ผ่านไปตั้งแต่ครั้งล่าสุด และใช้ >= เพราะ loop() อาจไม่ได้ตรวจตรงมิลลิวินาทีพอดี",
      },
      {
        type: "tf",
        q: "หลังจากทำงานตามเงื่อนไขแล้ว ต้องอัปเดตตัวแปร last ให้เป็นเวลาปัจจุบัน ไม่งั้นงานจะทำซ้ำทุกรอบ loop()",
        answer: true,
        explain: "ถ้าไม่อัปเดต last เงื่อนไขจะเป็นจริงตลอดหลังครบเวลาครั้งแรก",
      },
      {
        type: "mcq",
        q: "stateA = !stateA; ทำอะไร",
        choices: ["ตั้ง stateA เป็น 0 เสมอ", "กลับค่า LOW ↔ HIGH", "เพิ่มค่า 1", "ลบตัวแปรทิ้ง"],
        answer: 1,
        explain: "! คือ NOT กลับค่าความจริง จึงใช้สลับสถานะได้สั้น ๆ",
      },
      {
        type: "tf",
        q: "ใช้ millis() แล้วยังต้องใส่ delay(500) ไว้ท้าย loop() เพื่อให้ LED กะพริบ",
        answer: false,
        explain: "ไม่ต้องใส่ เพราะการตรวจเวลาทำหน้าที่แทน delay แล้ว ถ้าใส่ก็จะกลับไปมีปัญหาเดิม",
      },
    ],
  },
};
