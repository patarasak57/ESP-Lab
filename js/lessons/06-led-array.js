// บทที่ 6 — ไฟวิ่งด้วยอาร์เรย์
const PINS = [23, 22, 21, 19];

export default {
  id: "06",
  category: "led",
  title: "ไฟวิ่งด้วยอาร์เรย์",
  subtitle: "ควบคุม LED หลายดวงด้วยอาร์เรย์และลูป for",
  icon: "🚥",
  duration: 45,
  objectives: [
    "สร้างอาร์เรย์เก็บหมายเลขขาหลายขา และเข้าถึงสมาชิกด้วยดัชนีได้",
    "อธิบายส่วนประกอบ 3 ส่วนของลูป for ได้",
    "ใช้ลูป for ควบคุม LED หลายดวงให้ติดเรียงกันเป็นไฟวิ่งได้",
    "เลือกขา GPIO ที่เหมาะสม และหลีกเลี่ยงขา TX0/RX0 ได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>ปัญหา: LED หลายดวง โค้ดยาวซ้ำ ๆ</h2>
        <p>ถ้ามี LED 4 ดวง แล้วเขียนแบบบทที่ 5 ต้องเขียน <code>digitalWrite</code> และ <code>delay</code> ซ้ำกันถึง 12 บรรทัด
        ถ้าเพิ่มเป็น 10 ดวงยิ่งยาว แก้ไขก็ยาก วิธีที่ดีกว่าคือเก็บหมายเลขขาไว้ใน <strong>อาร์เรย์</strong>
        แล้วใช้ <strong>ลูป for</strong> ทำซ้ำ</p>
        <h2>อาร์เรย์ (Array)</h2>
        <p>อาร์เรย์คือ "กล่องหลายช่องเรียงกัน" ใช้ชื่อเดียว แต่ละช่องมีหมายเลขประจำช่องเรียกว่า <strong>ดัชนี (index)</strong>
        ซึ่ง <strong>เริ่มนับจาก 0</strong></p>`,
    },
    {
      type: "figure",
      caption: "อาร์เรย์ LEDS มี 4 ช่อง ดัชนี 0–3 — LEDS[0] คือ 23, LEDS[3] คือ 19",
      svg: `
<svg viewBox="0 0 560 170" width="560" role="img" aria-label="ภาพอาร์เรย์ 4 ช่องเก็บเลขขา 23 22 21 19">
  <text x="20" y="78" style="font:600 16px var(--font-mono);fill:var(--text)">LEDS</text>
  ${[[23, "#ff3b3b"], [22, "#f2c21b"], [21, "#22c55e"], [19, "#3b82f6"]].map(([v, c], i) => `
  <rect x="${100 + i * 110}" y="45" width="100" height="56" rx="8" style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="2"/>
  <text x="${150 + i * 110}" y="81" text-anchor="middle" style="font:700 22px var(--font-mono);fill:var(--text)">${v}</text>
  <text x="${150 + i * 110}" y="126" text-anchor="middle" style="font:600 13px var(--font-mono);fill:var(--accent)">LEDS[${i}]</text>
  <circle cx="${150 + i * 110}" cy="25" r="9" fill="${c}"/>
  <text x="${150 + i * 110}" y="152" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">ช่องที่ ${i + 1}</text>`).join("")}
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>ลูป for</h2>
        <p><code>for (int i = 0; i &lt; N; i++) { … }</code> มี 3 ส่วนคั่นด้วย <code>;</code></p>
        <ol>
          <li><strong>เริ่มต้น</strong> <code>int i = 0</code> — สร้างตัวนับ i เริ่มที่ 0 (ทำครั้งเดียว)</li>
          <li><strong>เงื่อนไข</strong> <code>i &lt; N</code> — ตรวจก่อนทุกรอบ ถ้าจริงทำต่อ ถ้าเท็จออกจากลูป</li>
          <li><strong>เพิ่มค่า</strong> <code>i++</code> — หลังจบแต่ละรอบ เพิ่ม i ขึ้น 1</li>
        </ol>
        <p>เมื่อ N = 4 ลูปจะทำงาน 4 รอบ โดย i = 0, 1, 2, 3 ซึ่งตรงกับดัชนีของอาร์เรย์พอดี
        จึงเขียน <code>LEDS[i]</code> เพื่อหยิบขาทีละขาได้</p>`,
    },
    {
      type: "callout",
      variant: "warn",
      title: "ทำไมข้ามขา TX0 และ RX0",
      html: "<p>บนแถวขวาของบอร์ด ขาถัดจาก D22 คือ TX0 และ RX0 ซึ่งใช้สื่อสารกับคอมพิวเตอร์ ถ้าต่อ LED จะอัปโหลดโปรแกรมไม่ได้และ Serial Monitor เพี้ยน บทนี้จึงข้ามไปใช้ D21 และ D19</p>",
    },
    {
      type: "callout",
      variant: "tip",
      title: "ลองท้าทาย: ไฟวิ่งไป–กลับ",
      html: "<p>เพิ่มลูปที่สองหลังลูปแรก ให้วิ่งย้อนกลับ: <code>for (int i = N - 2; i &gt; 0; i--)</code> จะได้ไฟวิ่งไปกลับเหมือนไฟหน้ารถในภาพยนตร์ไซไฟ</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "LED แดง เหลือง เขียว น้ำเงิน อย่างละ 1", "ตัวต้านทาน 220 Ω × 4", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 10"],
    table: [
      { device: "LED แดง (LEDS[0])", pin: "ขา +", to: "GPIO 23 ผ่าน 220 Ω", wire: "#e5484d" },
      { device: "LED เหลือง (LEDS[1])", pin: "ขา +", to: "GPIO 22 ผ่าน 220 Ω", wire: "#f2c21b" },
      { device: "LED เขียว (LEDS[2])", pin: "ขา +", to: "GPIO 21 ผ่าน 220 Ω", wire: "#2fa84f" },
      { device: "LED น้ำเงิน (LEDS[3])", pin: "ขา +", to: "GPIO 19 ผ่าน 220 Ω", wire: "#2f6fd6" },
      { device: "LED ทุกดวง", pin: "ขา −", to: "ราง − ฝั่ง j", wire: "#222222" },
      { device: "สายดำ", pin: "ราง − ฝั่ง j (แถว 30)", to: "ราง − ฝั่ง a (แถว 30)", wire: "#222222" },
      { device: "สายดำ", pin: "a18 (GND ของบอร์ด)", to: "ราง − ฝั่ง a", wire: "#222222" },
    ],
    figure: {
      caption: "รูปแบบเดียวกัน 4 ชุด: GPIO → 220 Ω → LED → GND (บนเบรดบอร์ด ตัวต้านทานเสียบคร่อมร่องกลางจาก e ไป f)",
      svg: `
<svg viewBox="0 0 560 250" width="560" role="img" aria-label="วงจร LED 4 ชุดต่อกับ GPIO 23 22 21 19">
  <rect x="20" y="20" width="110" height="210" rx="10" style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="1.5"/>
  <text x="75" y="44" text-anchor="middle" style="font:600 15px var(--font-sans);fill:var(--text)">ESP32</text>
  ${[[23, "#ff3b3b"], [22, "#f2c21b"], [21, "#22c55e"], [19, "#3b82f6"]].map(([p, c], i) => {
    const y = 70 + i * 40;
    return `<text x="122" y="${y + 4}" text-anchor="end" style="font:12px var(--font-mono);fill:var(--text-2)">${p}</text>
    <polyline points="130,${y} 190,${y} 196,${y - 9} 206,${y + 9} 216,${y - 9} 226,${y + 9} 236,${y - 9} 246,${y + 9} 252,${y} 300,${y}" fill="none" style="stroke:var(--text)" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="300,${y - 11} 300,${y + 11} 320,${y}" fill="${c}" style="stroke:var(--text)" stroke-width="1.5"/>
    <line x1="320" y1="${y - 11}" x2="320" y2="${y + 11}" style="stroke:var(--text)" stroke-width="2"/>
    <polyline points="320,${y} 420,${y}" fill="none" style="stroke:var(--text)" stroke-width="2"/>`;
  }).join("")}
  <polyline points="420,70 420,215 130,215" fill="none" style="stroke:var(--text)" stroke-width="3"/>
  <text x="125" y="219" text-anchor="end" style="font:12px var(--font-mono);fill:var(--text-2)">GND</text>
  <text x="440" y="150" style="font:12px var(--font-sans);fill:var(--text-2)">GND ร่วม</text>
  <text x="222" y="244" text-anchor="middle" style="font:12px var(--font-mono);fill:var(--text-2)">220 Ω × 4</text>
</svg>`,
    },
    warnings: [
      { variant: "warn", title: "รางลบสองฝั่งไม่ได้ต่อกันเอง", html: "<p>LED อยู่ฝั่ง f–j จึงต่อกราวด์ลงราง − ฝั่ง j แต่ GND ของบอร์ดอยู่ฝั่ง a ต้องใช้สายดำเชื่อมราง − ทั้งสองฝั่งเข้าหากัน ถ้าลืม LED ทุกดวงจะไม่ติด</p>" },
      { variant: "tip", title: "เรียงสีตามลำดับในอาร์เรย์", html: "<p>วาง LED ตามลำดับ แดง → เหลือง → เขียว → น้ำเงิน ให้ตรงกับ LEDS[0] → LEDS[3] จะตรวจลำดับไฟวิ่งได้ง่าย</p>" },
      { variant: "danger", title: "ต้องมีตัวต้านทานทุกดวง", html: "<p>อย่าใช้ตัวต้านทานตัวเดียวร่วมกันหลาย LED ความสว่างจะไม่เท่ากันและ LED บางดวงอาจไม่ติด</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "led_chaser.ino",
    source: `// บทที่ 6: ไฟวิ่งด้วยอาร์เรย์
const int LEDS[] = {23, 22, 21, 19};   // ขาของ LED 4 ดวง
const int N = 4;                       // จำนวน LED
const int SPEED = 150;                 // เวลาติดแต่ละดวง (ms)

void setup() {
  for (int i = 0; i < N; i++) {
    pinMode(LEDS[i], OUTPUT);
  }
}

void loop() {
  for (int i = 0; i < N; i++) {
    digitalWrite(LEDS[i], HIGH);
    delay(SPEED);
    digitalWrite(LEDS[i], LOW);
  }
}`,
    notes: {
      2: "ประกาศอาร์เรย์ชื่อ <code>LEDS</code> เก็บเลขขา 4 ตัวใน <code>{ }</code> วงเล็บเหลี่ยมว่าง <code>[]</code> ให้คอมไพเลอร์นับจำนวนช่องเอง",
      3: "เก็บจำนวน LED ไว้ใช้เป็นเงื่อนไขของลูป ถ้าเพิ่ม LED ก็แก้ทั้งอาร์เรย์และค่านี้",
      4: "เปลี่ยนค่าเดียวที่นี่ ไฟวิ่งทั้งชุดจะเร็วขึ้นหรือช้าลง",
      7: "ลูป for ใน setup(): i = 0, 1, 2, 3 รวม 4 รอบ",
      8: "<code>LEDS[i]</code> หยิบเลขขาทีละช่อง → ตั้งทุกขาเป็น OUTPUT ด้วยบรรทัดเดียว",
      13: "ลูปไฟวิ่ง: ทำ 3 บรรทัดข้างในซ้ำกับ LED ทีละดวง",
      14: "เปิด LED ดวงที่ i",
      15: "ค้างไว้ SPEED มิลลิวินาที",
      16: "ปิด LED ดวงนั้น แล้ว i++ ไปดวงถัดไป เมื่อครบ 4 ดวง loop() เริ่มใหม่ที่ดวงแรก",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [12, 92, 96], target: [8, -2, 0] },
    watch: PINS,
    circuit: {
      breadboard: { rows: 30 },
      board: { row: 5 },
      parts: [
        { id: "r1", type: "resistor", ohms: 220, from: "e21", to: "f21" },
        { id: "r2", type: "resistor", ohms: 220, from: "e23", to: "f23" },
        { id: "r3", type: "resistor", ohms: 220, from: "e25", to: "f25" },
        { id: "r4", type: "resistor", ohms: 220, from: "e27", to: "f27" },
        { id: "led1", type: "led", color: "red", anode: "h21", cathode: "h22", gpio: 23 },
        { id: "led2", type: "led", color: "yellow", anode: "h23", cathode: "h24", gpio: 22 },
        { id: "led3", type: "led", color: "green", anode: "h25", cathode: "h26", gpio: 21 },
        { id: "led4", type: "led", color: "blue", anode: "h27", cathode: "h28", gpio: 19 },
      ],
      wires: [
        { id: "w1", from: "a5", to: "a21", color: "red", height: 6 },
        { id: "w2", from: "a6", to: "a23", color: "yellow", height: 10 },
        { id: "w3", from: "a9", to: "a25", color: "green", height: 14 },
        { id: "w4", from: "a10", to: "a27", color: "blue", height: 18 },
        { id: "g1", from: "j22", to: "J-:22", color: "black" },
        { id: "g2", from: "j24", to: "J-:24", color: "black" },
        { id: "g3", from: "j26", to: "J-:26", color: "black" },
        { id: "g4", from: "j28", to: "J-:28", color: "black" },
        { id: "gb", from: "J-:30", to: "A-:30", color: "black" },
        { id: "gnd", from: "a18", to: "A-:18", color: "black" },
      ],
      flows: [
        { gpio: 23, path: ["b5", "w1", "r1", "led1", "g1", "gb", "gnd", "b18"] },
        { gpio: 22, path: ["b6", "w2", "r2", "led2", "g2", "gb", "gnd", "b18"] },
        { gpio: 21, path: ["b9", "w3", "r3", "led3", "g3", "gb", "gnd", "b18"] },
        { gpio: 19, path: ["b10", "w4", "r4", "led4", "g4", "gb", "gnd", "b18"] },
      ],
    },
    labels: { pins: ["R0", "R1", "R4", "R5", "R13"], parts: { led1: "[0]", led2: "[1]", led3: "[2]", led4: "[3]" } },
    script: {
      setup: [
        { line: 7, label: "sfor", action: (s) => { s.vars.i ??= 0; } },
        { line: 8, action: (s) => { s.pinMode(PINS[s.vars.i], s.OUTPUT); s.vars.i++; return s.vars.i < 4 ? "sfor" : null; } },
      ],
      loop: [
        { line: 13, action: (s) => { s.vars.i = 0; } },
        { line: 14, label: "body", action: (s) => s.digitalWrite(PINS[s.vars.i], s.HIGH) },
        { line: 15, delay: 150 },
        { line: 16, action: (s) => { s.digitalWrite(PINS[s.vars.i], s.LOW); s.vars.i++; return s.vars.i < 4 ? "body" : null; } },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "กำหนด const int LEDS[] = {23, 22, 21, 19}; ค่าของ LEDS[1] คือเท่าใด",
        choices: ["23", "22", "21", "1"],
        answer: 1,
        explain: "ดัชนีเริ่มจาก 0: LEDS[0] = 23, LEDS[1] = 22",
      },
      {
        type: "mcq",
        q: "อาร์เรย์ที่มี 4 ช่อง ช่องสุดท้ายมีดัชนีเท่าใด",
        choices: ["4", "3", "5", "0"],
        answer: 1,
        explain: "ดัชนีเริ่มที่ 0 ช่องสุดท้ายจึงเป็น N − 1 = 3",
      },
      {
        type: "mcq",
        q: "ลูป for (int i = 0; i < 4; i++) ทำงานกี่รอบ",
        choices: ["3 รอบ", "4 รอบ", "5 รอบ", "ไม่สิ้นสุด"],
        answer: 1,
        explain: "i = 0, 1, 2, 3 รวม 4 รอบ เมื่อ i = 4 เงื่อนไข i < 4 เป็นเท็จ จึงออกจากลูป",
      },
      {
        type: "tf",
        q: "ในภาษา C/C++ ดัชนีของอาร์เรย์เริ่มนับจาก 1",
        answer: false,
        explain: "เริ่มนับจาก 0 เสมอ",
      },
      {
        type: "mcq",
        q: "ถ้าต้องการให้ไฟวิ่งเร็วขึ้น 2 เท่า ควรแก้โค้ดตรงไหนที่ง่ายที่สุด",
        choices: ["เปลี่ยน SPEED จาก 150 เป็น 75", "เปลี่ยน N เป็น 2", "ลบลูป for ใน setup()", "เปลี่ยน i++ เป็น i--"],
        answer: 0,
        explain: "SPEED คือเวลาติดของแต่ละดวง ลดลงครึ่งหนึ่งทำให้วิ่งเร็วขึ้น 2 เท่า",
      },
      {
        type: "tf",
        q: "ไม่ควรต่อ LED เข้ากับขา TX0 และ RX0 เพราะขาทั้งสองใช้สื่อสารกับคอมพิวเตอร์",
        answer: true,
        explain: "จะทำให้อัปโหลดไม่ได้หรือ Serial Monitor อ่านค่าผิดพลาด",
      },
    ],
  },
};
