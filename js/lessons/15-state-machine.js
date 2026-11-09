// บทที่ 15 — สถานะของระบบ (state machine): ไฟจราจรพร้อมปุ่มขอข้ามถนน
// ใช้เบรดบอร์ด 2 แผ่น: LED RGB อยู่แผ่น 2 (ขาซ้าย D25–D27), ปุ่มอยู่แผ่น 1 (ขาขวา D4)
const setColor = (s, r, g, b) => { s.digitalWrite(25, r); s.digitalWrite(26, g); s.digitalWrite(27, b); };

export default {
  id: "15",
  category: "prog",
  title: "สถานะของระบบ (State machine)",
  subtitle: "ไฟจราจรพร้อมปุ่มขอข้ามถนน ด้วย enum, switch-case และ millis()",
  icon: "🚦",
  duration: 60,
  objectives: [
    "ออกแบบระบบเป็นสถานะ (state) และเงื่อนไขการเปลี่ยนสถานะได้",
    "ใช้ enum และ switch-case เขียน state machine ได้",
    "รวม millis() กับการอ่านปุ่ม ให้ระบบตอบสนองได้ทันทีระหว่างรอเวลา",
    "ผสมสีด้วย LED RGB แบบแคโทดร่วมได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>มองระบบเป็น "สถานะ"</h2>
        <p>อุปกรณ์รอบตัวหลายอย่างทำงานเป็นขั้น ๆ เช่น ไฟจราจร (เขียว → เหลือง → แดง) เครื่องซักผ้า (ซัก → ล้าง → ปั่น)
        หรือระบบกันขโมย (ปิด → เฝ้าระวัง → เตือนภัย) ในแต่ละช่วงเวลาระบบอยู่ได้ <strong>สถานะเดียว</strong>
        และย้ายไปสถานะอื่นเมื่อเกิด <strong>เหตุการณ์</strong> เช่น หมดเวลา หรือมีคนกดปุ่ม
        การเขียนโปรแกรมแบบนี้เรียกว่า <strong>state machine</strong> ทำให้โค้ดเป็นระเบียบ เพิ่มสถานะใหม่ได้ง่าย และไม่ต้องใช้ delay()</p>`,
    },
    {
      type: "figure",
      caption: "แผนภาพสถานะของไฟจราจร: วงกลม = สถานะ, ลูกศร = เงื่อนไขที่ทำให้เปลี่ยนสถานะ",
      svg: `
<svg viewBox="0 0 620 250" width="620" role="img" aria-label="แผนภาพสถานะไฟจราจร เขียว เหลือง แดง">
  <defs><marker id="ar15" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--text-2)"/></marker></defs>
  <circle cx="110" cy="110" r="56" fill="#22c55e33" stroke="#22c55e" stroke-width="3"/>
  <text x="110" y="106" text-anchor="middle" style="font:700 16px var(--font-mono);fill:var(--text)">GREEN</text>
  <text x="110" y="126" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">รถวิ่งได้</text>
  <circle cx="310" cy="110" r="56" fill="#f2c21b33" stroke="#e0a800" stroke-width="3"/>
  <text x="310" y="106" text-anchor="middle" style="font:700 16px var(--font-mono);fill:var(--text)">YELLOW</text>
  <text x="310" y="126" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">เตรียมหยุด</text>
  <circle cx="510" cy="110" r="56" fill="#ff3b3b33" stroke="#ff3b3b" stroke-width="3"/>
  <text x="510" y="106" text-anchor="middle" style="font:700 16px var(--font-mono);fill:var(--text)">RED</text>
  <text x="510" y="126" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">คนข้ามได้</text>
  <g style="stroke:var(--text-2)" stroke-width="2.5" fill="none" marker-end="url(#ar15)">
    <path d="M168 110 L252 110"/>
    <path d="M368 110 L452 110"/>
    <path d="M500 168 Q310 260 120 168"/>
  </g>
  <g style="font:12px var(--font-sans);fill:var(--text)" text-anchor="middle">
    <text x="210" y="96">ครบ 6 วินาที</text><text x="210" y="80">หรือ กดปุ่ม</text>
    <text x="410" y="96">ครบ 2 วินาที</text>
    <text x="310" y="232">ครบ 5 วินาที</text>
  </g>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>เครื่องมือในภาษา C++</h2>
        <ul>
          <li><code>enum State { GREEN, YELLOW, RED };</code> — ตั้งชื่อให้สถานะ อ่านง่ายกว่าใช้เลข 0, 1, 2</li>
          <li><code>switch (state) { case GREEN: … break; }</code> — เลือกทำโค้ดตามสถานะปัจจุบัน
            <strong>อย่าลืม <code>break;</code></strong> ไม่งั้นจะทำ case ถัดไปต่อด้วย</li>
          <li><code>enteredAt</code> — จดเวลาที่เข้าสถานะ แล้วใช้ <code>millis() - enteredAt</code> นับเวลาที่อยู่ในสถานะนั้น (เทคนิคจากบทที่ 14)</li>
        </ul>
        <h2>LED RGB: 3 สีในดวงเดียว</h2>
        <p>LED RGB แบบ <strong>แคโทดร่วม</strong> มี 4 ขา ขายาวที่สุดต่อ GND อีก 3 ขาคือแดง เขียว น้ำเงิน
        แต่ละขาต้องมีตัวต้านทานของตัวเอง เปิดหลายสีพร้อมกันจะได้สีผสม</p>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>R</th><th>G</th><th>B</th><th>ได้สี</th></tr></thead>
          <tbody>
            <tr><td>HIGH</td><td>LOW</td><td>LOW</td><td>🔴 แดง</td></tr>
            <tr><td>LOW</td><td>HIGH</td><td>LOW</td><td>🟢 เขียว</td></tr>
            <tr><td>HIGH</td><td>HIGH</td><td>LOW</td><td>🟡 เหลือง</td></tr>
            <tr><td>LOW</td><td>HIGH</td><td>HIGH</td><td>🩵 ฟ้า</td></tr>
            <tr><td>HIGH</td><td>LOW</td><td>HIGH</td><td>🟣 ม่วง</td></tr>
            <tr><td>HIGH</td><td>HIGH</td><td>HIGH</td><td>⚪ ขาว</td></tr>
          </tbody>
        </table></div>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "ทำไมบทนี้ใช้เบรดบอร์ด 2 แผ่น",
      html: "<p>บอร์ด DevKit V1 กว้างเกือบเต็มเบรดบอร์ด วางบนแผ่นเดียวจะเสียบสายได้แค่ขาแถวขวา ถ้าวางคร่อมเบรดบอร์ด 2 แผ่นที่ชิดกัน จะเหลือรูว่างแถวละ 4 รูทั้งสองฝั่ง ใช้ขาได้ครบทุกขา บทนี้ใช้ D25–D27 (แถวซ้าย) ร่วมกับ D4 (แถวขวา)</p>",
    },
    {
      type: "callout",
      variant: "warn",
      title: "ลองต่อยอด: ไฟเขียวขั้นต่ำ",
      html: "<p>ตอนนี้ถ้ามีคนกดปุ่มตลอด ไฟเขียวจะเปลี่ยนเป็นเหลืองทันที รถไม่ได้วิ่งเลย ลองแก้ให้กดปุ่มแล้วเปลี่ยนได้เฉพาะเมื่อไฟเขียวติดมาแล้วอย่างน้อย 3 วินาที (<code>elapsed &gt;= 3000 &amp;&amp; …</code>)</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "LED RGB แคโทดร่วม × 1", "ตัวต้านทาน 220 Ω × 3", "ปุ่มกด 4 ขา × 1", "เบรดบอร์ด × 2", "สายจัมเปอร์ × 7"],
    table: [
      { device: "ESP32", pin: "แถวขวา / แถวซ้าย", to: "1:j5–j19 / 2:a5–a19 (คร่อมเบรดบอร์ด 2 แผ่น)" },
      { device: "ตัวต้านทาน 220 Ω × 3", pin: "จาก D25, D26, D27", to: "2:e12→f12, 2:e13→f13, 2:e14→f14 (คร่อมร่องกลาง)" },
      { device: "LED RGB", pin: "R / ขาร่วม (−) / G / B", to: "2:h22 / 2:h23 / 2:h24 / 2:h25" },
      { device: "สายแดง", pin: "2:j12", to: "2:j22 (ขา R)", wire: "#e5484d" },
      { device: "สายเขียว", pin: "2:j13", to: "2:j24 (ขา G)", wire: "#2fa84f" },
      { device: "สายน้ำเงิน", pin: "2:j14", to: "2:j25 (ขา B)", wire: "#2f6fd6" },
      { device: "สายดำ", pin: "2:j23 (ขาร่วม) และ 2:e18 (GND)", to: "ราง − ของแผ่น 2", wire: "#222222" },
      { device: "ปุ่มกด", pin: "4 ขา", to: "1:e24, 1:f24, 1:e26, 1:f26" },
      { device: "สายเหลือง", pin: "1:i15 (D4)", to: "1:i24 (ขาปุ่ม)", wire: "#f2c21b" },
      { device: "สายดำ", pin: "1:a26 (ขาปุ่ม) และ 1:f18 (GND)", to: "ราง − ของแผ่น 1", wire: "#222222" },
    ],
    warnings: [
      { variant: "warn", title: "หาขายาวของ LED RGB ก่อน", html: "<p>ขายาวที่สุดคือขาร่วม (−) เรียงขาจากซ้าย: R, ขาร่วม, G, B ถ้าเป็นรุ่น <strong>แอโนดร่วม</strong> (ขาร่วมต่อ 3V3) ตรรกะจะกลับด้าน: LOW = ติด</p>" },
      { variant: "tip", title: "จัดวางเบรดบอร์ด 2 แผ่น", html: "<p>วางสองแผ่นชิดกันตามแนวยาว (ถ้ารางไฟตรงกลางขวางอยู่ ให้ถอดรางไฟออกหนึ่งข้าง) แล้วกดบอร์ดลงให้แถวขวาอยู่คอลัมน์ j ของแผ่นแรก แถวซ้ายอยู่คอลัมน์ a ของแผ่นที่สอง</p>" },
      { variant: "danger", title: "ตัวต้านทานแยกทุกสี", html: "<p>ห้ามใช้ตัวต้านทานตัวเดียวที่ขาร่วม เพราะสีที่ Vf ต่ำ (แดง) จะแย่งกระแสจนสีอื่นไม่ติด</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "traffic_light.ino",
    source: `// บทที่ 15: ไฟจราจรด้วย state machine
const int PIN_R = 25, PIN_G = 26, PIN_B = 27;   // LED RGB (แคโทดร่วม)
const int BUTTON_PIN = 4;                         // ปุ่มขอข้ามถนน

enum State { GREEN, YELLOW, RED };
State state = GREEN;
unsigned long enteredAt = 0;   // เวลาที่เข้าสถานะปัจจุบัน

void setColor(int r, int g, int b) {
  digitalWrite(PIN_R, r);
  digitalWrite(PIN_G, g);
  digitalWrite(PIN_B, b);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_R, OUTPUT);
  pinMode(PIN_G, OUTPUT);
  pinMode(PIN_B, OUTPUT);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  setColor(LOW, HIGH, LOW);   // เริ่มที่ไฟเขียว
  Serial.println("สถานะ: GREEN");
}

void loop() {
  unsigned long elapsed = millis() - enteredAt;
  switch (state) {
    case GREEN:
      if (elapsed >= 6000 || digitalRead(BUTTON_PIN) == LOW) {
        state = YELLOW; enteredAt = millis();
        setColor(HIGH, HIGH, LOW);          // แดง + เขียว = เหลือง
        Serial.println("สถานะ: YELLOW");
      }
      break;
    case YELLOW:
      if (elapsed >= 2000) {
        state = RED; enteredAt = millis();
        setColor(HIGH, LOW, LOW);
        Serial.println("สถานะ: RED (คนข้ามได้)");
      }
      break;
    case RED:
      if (elapsed >= 5000) {
        state = GREEN; enteredAt = millis();
        setColor(LOW, HIGH, LOW);
        Serial.println("สถานะ: GREEN");
      }
      break;
  }
}`,
    notes: {
      2: "ประกาศค่าคงที่หลายตัวในบรรทัดเดียวด้วยเครื่องหมาย <code>,</code>",
      5: "<code>enum</code> สร้างชนิดข้อมูลใหม่ชื่อ State ที่มีค่าได้ 3 แบบ (ภายในคือ 0, 1, 2)",
      6: "ตัวแปรเก็บสถานะปัจจุบัน เริ่มที่ GREEN",
      7: "จดเวลาที่เข้าสถานะ ใช้คำนวณว่าอยู่ในสถานะนั้นมานานเท่าไร",
      9: "ฟังก์ชันช่วยตั้งสีทีเดียว 3 ขา ลดโค้ดซ้ำ",
      20: "ปุ่มใช้ pull-up ภายในเหมือนบทที่ 7: กด = LOW",
      26: "เวลาที่อยู่ในสถานะปัจจุบันมาแล้ว (ms)",
      27: "<code>switch</code> กระโดดไปยัง <code>case</code> ที่ตรงกับสถานะ",
      29: "<code>||</code> คือ \"หรือ\": ครบ 6 วินาที <em>หรือ</em> มีคนกดปุ่ม อย่างใดอย่างหนึ่งก็เปลี่ยนสถานะ",
      30: "เปลี่ยนสถานะและจดเวลาใหม่ — 2 คำสั่งในบรรทัดเดียวคั่นด้วย <code>;</code>",
      31: "เปิดแดงกับเขียวพร้อมกันได้สีเหลือง",
      34: "<code>break;</code> จบ case นี้ ถ้าลืม โปรแกรมจะทำโค้ดของ case YELLOW ต่อทันที",
      36: "เหลืองค้าง 2 วินาที (ไม่สนใจปุ่ม)",
      43: "แดงค้าง 5 วินาที ให้คนข้ามถนน แล้วกลับไปเขียว",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [10, 150, 150], target: [6, 0, 6] },
    watch: [25, 26, 27, 4],
    inputs: [{ type: "button", part: "btn1", gpio: 4, label: "ปุ่มขอข้ามถนน (D4)" }],
    circuit: {
      breadboard: { rows: 30, count: 2 },
      board: { row: 5 },
      parts: [
        { id: "rr", type: "resistor", ohms: 220, from: "2:e12", to: "2:f12" },
        { id: "rg", type: "resistor", ohms: 220, from: "2:e13", to: "2:f13" },
        { id: "rb", type: "resistor", ohms: 220, from: "2:e14", to: "2:f14" },
        { id: "rgb", type: "rgb", pins: ["2:h22", "2:h23", "2:h24", "2:h25"], gpio: { r: 25, g: 26, b: 27 } },
        { id: "btn1", type: "button", from: "1:e24", to: "1:f26" },
      ],
      wires: [
        { id: "wr", from: "2:j12", to: "2:j22", color: "red", height: 6 },
        { id: "wg", from: "2:j13", to: "2:j24", color: "green", height: 10 },
        { id: "wb", from: "2:j14", to: "2:j25", color: "blue", height: 14 },
        { id: "wk", from: "2:j23", to: "2:J-:23", color: "black" },
        { id: "wgnd2", from: "2:e18", to: "2:J-:18", color: "black", height: 8 },
        { id: "wbtn", from: "1:i15", to: "1:i24", color: "yellow", height: 8 },
        { id: "wbg", from: "1:a26", to: "1:A-:26", color: "black" },
        { id: "wgnd1", from: "1:f18", to: "1:A-:18", color: "black", height: 10 },
      ],
    },
    labels: { pins: ["R10", "R13", "L7", "L8", "L9", "L13"], parts: { rgb: "ไฟจราจร", btn1: "กดค้างที่นี่" } },
    script: {
      lineTime: 2,
      setup: [
        { line: 16, action: (s) => s.serialBegin(115200) },
        { line: 17, action: (s) => s.pinMode(25, s.OUTPUT) },
        { line: 18, action: (s) => s.pinMode(26, s.OUTPUT) },
        { line: 19, action: (s) => s.pinMode(27, s.OUTPUT) },
        { line: 20, action: (s) => s.pinMode(4, s.INPUT_PULLUP) },
        { line: 21, action: (s) => setColor(s, 0, 1, 0) },
        { line: 22, action: (s) => { s.serialPrintln("สถานะ: GREEN"); s.vars.state = "GREEN"; s.vars.enteredAt = 0; } },
      ],
      loop: [
        { line: 26, action: (s) => { s.vars.elapsed = s.millis() - s.vars.enteredAt; } },
        { line: 27, action: (s) => ({ GREEN: "cG", YELLOW: "cY", RED: "cR" })[s.vars.state] },
        { line: 29, label: "cG", action: (s) => (s.vars.elapsed >= 6000 || s.digitalRead(4) === s.LOW ? null : "bG") },
        { line: 30, action: (s) => { s.vars.state = "YELLOW"; s.vars.enteredAt = s.millis(); } },
        { line: 31, action: (s) => setColor(s, 1, 1, 0) },
        { line: 32, action: (s) => s.serialPrintln("สถานะ: YELLOW") },
        { line: 34, label: "bG", action: () => 0 },
        { line: 36, label: "cY", action: (s) => (s.vars.elapsed >= 2000 ? null : "bY") },
        { line: 37, action: (s) => { s.vars.state = "RED"; s.vars.enteredAt = s.millis(); } },
        { line: 38, action: (s) => setColor(s, 1, 0, 0) },
        { line: 39, action: (s) => s.serialPrintln("สถานะ: RED (คนข้ามได้)") },
        { line: 41, label: "bY", action: () => 0 },
        { line: 43, label: "cR", action: (s) => (s.vars.elapsed >= 5000 ? null : "bR") },
        { line: 44, action: (s) => { s.vars.state = "GREEN"; s.vars.enteredAt = s.millis(); } },
        { line: 45, action: (s) => setColor(s, 0, 1, 0) },
        { line: 46, action: (s) => s.serialPrintln("สถานะ: GREEN") },
        { line: 48, label: "bR", action: () => 0 },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "ใน state machine ระบบอยู่ได้กี่สถานะในเวลาเดียวกัน",
        choices: ["ทุกสถานะพร้อมกัน", "สถานะเดียว", "สองสถานะ", "ไม่มีสถานะ"],
        answer: 1,
        explain: "ในแต่ละช่วงเวลาระบบอยู่สถานะเดียว และย้ายเมื่อเงื่อนไขเป็นจริง",
      },
      {
        type: "mcq",
        q: "ถ้าลืมเขียน break; ท้าย case GREEN จะเกิดอะไรขึ้น",
        choices: ["คอมไพล์ไม่ผ่านทุกครั้ง", "โปรแกรมทำโค้ดของ case YELLOW ต่อทันที", "บอร์ดรีเซ็ต", "ไม่มีผลอะไร"],
        answer: 1,
        explain: "switch จะไหลลงไปทำ case ถัดไป (fall-through) จนกว่าจะเจอ break",
      },
      {
        type: "mcq",
        q: "ต้องการให้ LED RGB แคโทดร่วมแสดงสีเหลือง ต้องสั่งขาใดเป็น HIGH",
        choices: ["R อย่างเดียว", "R และ G", "G และ B", "R, G และ B"],
        answer: 1,
        explain: "แสงแดงผสมเขียวได้เหลือง (ถ้าเปิดครบสามสีจะได้ขาว)",
      },
      {
        type: "tf",
        q: "ขาที่ยาวที่สุดของ LED RGB แบบแคโทดร่วมต้องต่อกับ GND",
        answer: true,
        explain: "ขาร่วมเป็นขั้วลบของทั้งสามสี",
      },
      {
        type: "mcq",
        q: "ทำไมโค้ดนี้จึงตอบสนองการกดปุ่มได้ทันทีระหว่างไฟเขียว",
        choices: ["เพราะใช้ delay(6000)", "เพราะ loop() วนตรวจทั้งเวลาและปุ่มทุกรอบโดยไม่หยุดรอ", "เพราะปุ่มต่อกับ GND", "เพราะใช้ enum"],
        answer: 1,
        explain: "ใช้ millis() นับเวลาแทน delay() จึงอ่านปุ่มได้ตลอดเวลา",
      },
      {
        type: "tf",
        q: "เมื่อเปลี่ยนสถานะ ต้องอัปเดต enteredAt = millis() เพื่อเริ่มนับเวลาของสถานะใหม่",
        answer: true,
        explain: "ไม่งั้น elapsed จะนับต่อจากสถานะเก่า ทำให้สถานะใหม่จบเร็วผิดปกติ",
      },
    ],
  },
};
