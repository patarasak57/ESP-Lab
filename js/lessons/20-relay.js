// บทที่ 20 — รีเลย์ คุมไฟดวงใหญ่ด้วยสัญญาณเล็ก
export default {
  id: "20",
  category: "sensor",
  title: "รีเลย์ คุมอุปกรณ์กำลังสูง",
  subtitle: "ใช้ขา GPIO สั่งเปิด–ปิดปั๊ม พัดลม หรือหลอดไฟ อย่างปลอดภัย",
  icon: "🔌",
  duration: 50,
  objectives: [
    "อธิบายเหตุผลที่ขา GPIO ขับโหลดกำลังสูงโดยตรงไม่ได้",
    "อธิบายการทำงานของรีเลย์และขั้ว COM, NO, NC ได้",
    "เขียนโปรแกรมคุมรีเลย์แบบ active LOW และสลับสถานะด้วยการตรวจขอบสัญญาณปุ่มได้",
    "บอกข้อควรระวังด้านความปลอดภัยเมื่อทำงานกับไฟ 220 V ได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "callout",
      variant: "danger",
      title: "⚠️ ความปลอดภัยต้องมาก่อน",
      html: "<p><strong>ไฟบ้าน 220 V เป็นอันตรายถึงชีวิต</strong> ในบทเรียนนี้ทดลองกับไฟแรงดันต่ำ (ถ่าน/อะแดปเตอร์ไม่เกิน 12 V) เท่านั้น ห้ามต่อไฟบ้านโดยไม่มีอาจารย์หรือผู้มีความรู้ด้านไฟฟ้าควบคุม ห้ามต่อไฟ 220 V บนเบรดบอร์ดเด็ดขาด และห้ามแตะขั้วสกรูของรีเลย์ขณะมีไฟ</p>",
    },
    {
      type: "html",
      html: `
        <h2>ทำไมต้องมีรีเลย์</h2>
        <p>ขา GPIO จ่ายได้เพียงราว 3.3 V และ 20 mA แค่พอขับ LED ปั๊มน้ำ พัดลม หรือหลอดไฟต้องการแรงดันและกระแสสูงกว่ามาก
        ถ้าต่อตรง ๆ บอร์ดจะเสีย <strong>รีเลย์</strong> คือสวิตช์ที่ใช้ไฟฟ้าสั่ง: กระแสเล็ก ๆ ไหลผ่านคอยล์ สร้างสนามแม่เหล็กดึงหน้าสัมผัสให้ต่อกัน
        (ได้ยินเสียง "คลิก") วงจรฝั่งควบคุมกับฝั่งโหลด <strong>แยกจากกันทางไฟฟ้า</strong></p>`,
    },
    {
      type: "figure",
      caption: "ฝั่งซ้าย: ESP32 สั่งคอยล์ • ฝั่งขวา: หน้าสัมผัสต่อโหลด แยกวงจรกัน — คอยล์ทำงาน → COM ต่อกับ NO → โหลดทำงาน",
      svg: `
<svg viewBox="0 0 620 230" width="620" role="img" aria-label="หลักการทำงานของรีเลย์">
  <rect x="210" y="30" width="200" height="170" rx="10" style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="2"/>
  <text x="310" y="22" text-anchor="middle" style="font:600 13px var(--font-sans);fill:var(--text)">รีเลย์</text>
  <path d="M250 80 q10 -14 20 0 q10 -14 20 0 q10 -14 20 0" fill="none" stroke="#b5623a" stroke-width="3"/>
  <text x="280" y="102" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">คอยล์</text>
  <line x1="130" y1="80" x2="250" y2="80" stroke="#f08a24" stroke-width="3"/>
  <line x1="310" y1="80" x2="370" y2="80" style="stroke:var(--text-2)" stroke-width="2"/>
  <text x="125" y="74" text-anchor="end" style="font:600 12px var(--font-mono);fill:#f08a24">IN (GPIO)</text>
  <rect x="20" y="60" width="0" height="0"/>
  <circle cx="300" cy="150" r="5" style="fill:var(--text)"/>
  <circle cx="380" cy="130" r="5" style="fill:var(--text)"/>
  <circle cx="380" cy="170" r="5" style="fill:var(--text)"/>
  <line x1="300" y1="150" x2="378" y2="132" style="stroke:var(--warn)" stroke-width="4"/>
  <line x1="300" y1="150" x2="230" y2="150" style="stroke:var(--text)" stroke-width="2.5"/>
  <line x1="380" y1="130" x2="470" y2="130" style="stroke:var(--text)" stroke-width="2.5"/>
  <line x1="380" y1="170" x2="470" y2="170" style="stroke:var(--border-strong)" stroke-width="2.5" stroke-dasharray="5 4"/>
  <text x="222" y="146" text-anchor="end" style="font:600 12px var(--font-mono);fill:var(--text)">COM</text>
  <text x="478" y="134" style="font:600 12px var(--font-mono);fill:var(--text)">NO → โหลด</text>
  <text x="478" y="174" style="font:600 12px var(--font-mono);fill:var(--text-3)">NC</text>
  <text x="310" y="218" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">ไฟแรงดันสูงอยู่ฝั่งหน้าสัมผัสเท่านั้น ไม่ไหลเข้า ESP32</text>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>ขั้วต่อสาย 3 ขั้ว</h2>
        <ul>
          <li><strong>COM</strong> (Common) — ขั้วร่วม</li>
          <li><strong>NO</strong> (Normally Open) — ปกติ <em>ไม่ต่อ</em> กับ COM คอยล์ทำงานจึงต่อ → ใช้เป็นหลัก (ไฟดับ = โหลดดับ ปลอดภัยกว่า)</li>
          <li><strong>NC</strong> (Normally Closed) — ปกติ <em>ต่อ</em> กับ COM คอยล์ทำงานจึงตัด</li>
        </ul>
        <h2>Active LOW: สั่ง LOW แล้วติด</h2>
        <p>โมดูลรีเลย์ส่วนใหญ่ทำงานเมื่อขา IN เป็น <strong>LOW</strong> ซึ่งกลับกับ LED ที่เรียนมา จึงตั้งชื่อค่าคงที่
        <code>RELAY_ON = LOW</code> ให้อ่านง่าย และ <strong>ตั้งขาเป็น HIGH ก่อนเรียก pinMode(OUTPUT)</strong>
        เพื่อไม่ให้รีเลย์กระตุกตอนบอร์ดเริ่มทำงาน ซึ่งสำคัญมากถ้าคุมปั๊มหรือมอเตอร์</p>
        <h2>กดสลับด้วยการตรวจขอบสัญญาณ</h2>
        <p>ต้องการกดครั้งหนึ่งเปิด กดอีกครั้งปิด จึงต้องทำงานเฉพาะ <strong>จังหวะเริ่มกด</strong> คือสถานะเปลี่ยนจาก HIGH เป็น LOW
        (<code>button != lastButton</code> แล้วตรวจว่า <code>button == LOW</code>) ไม่ใช่ทุกรอบที่กดค้าง</p>
        <p>หน้าสัมผัสของปุ่มจะเด้งไปมาหลายครั้งในไม่กี่มิลลิวินาที <strong>ทั้งตอนกดและตอนปล่อย</strong>
        ถ้าหน่วงเฉพาะตอนกด การเด้งตอนปล่อยจะดูเหมือนกดใหม่ แล้วรีเลย์สลับซ้ำ
        จึงหน่วง <code>delay(50)</code> ทุกครั้งที่ปุ่มเปลี่ยนสถานะ</p>`,
    },
    {
      type: "callout",
      variant: "warn",
      title: "โมดูล 5 V กับสัญญาณ 3.3 V",
      html: "<p>โมดูลรีเลย์ 5 V บางรุ่น ใช้ HIGH 3.3 V จาก ESP32 แล้วรีเลย์ยังไม่ดับ เพราะแรงดันยังไม่สูงพอจะปิดออปโตคัปเปลอร์ ถ้าเจออาการนี้ให้เลือกรุ่นที่ระบุว่ารองรับ 3.3 V trigger หรือใช้ทรานซิสเตอร์ช่วยขับ</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "โมดูลรีเลย์ 1 ช่อง 5 V × 1", "ปุ่มกด 4 ขา × 1", "หลอดไฟ 5 V (หรือ LED แรงสูง) + รางถ่าน × 1", "เบรดบอร์ด × 2", "สายจัมเปอร์ × 8"],
    table: [
      { device: "ESP32", pin: "แถวขวา / แถวซ้าย", to: "1:j5–j19 / 2:a5–a19 (คร่อมเบรดบอร์ด 2 แผ่น)" },
      { device: "รีเลย์", pin: "IN / VCC / GND", to: "2:h22 / 2:h23 / 2:h24" },
      { device: "สายส้ม", pin: "2:e13 (D26)", to: "2:j22 (IN)", wire: "#f08a24" },
      { device: "สายแดง", pin: "2:e19 (VIN 5 V)", to: "2:j23 (VCC)", wire: "#e5484d" },
      { device: "สายดำ", pin: "2:j24 และ 2:e18 (GND)", to: "ราง − แผ่น 2", wire: "#222222" },
      { device: "ปุ่มกด", pin: "4 ขา", to: "1:e24, 1:f24, 1:e26, 1:f26" },
      { device: "สายเหลือง", pin: "1:i15 (D4)", to: "1:i24", wire: "#f2c21b" },
      { device: "สายดำ", pin: "1:a26 และ 1:f18 (GND)", to: "ราง − แผ่น 1", wire: "#222222" },
      { device: "ฝั่งโหลด", pin: "COM / NO", to: "ถ่าน (+) / หลอดไฟ แล้วหลอดไฟกลับเข้าถ่าน (−)" },
    ],
    warnings: [
      { variant: "danger", title: "ทดลองด้วยไฟแรงดันต่ำเท่านั้น", html: "<p>ห้ามต่อ 220 V ระหว่างเรียนรู้ ถ้าจะใช้จริงต้องอยู่ในกล่องปิดมิดชิด ใช้สายและฟิวส์ที่เหมาะสม และให้ช่างไฟตรวจ</p>" },
      { variant: "warn", title: "ดูพิกัดหน้าสัมผัส", html: "<p>โมดูลทั่วไประบุ 10 A 250 VAC / 10 A 30 VDC แต่โหลดที่มีมอเตอร์ เช่น ปั๊มน้ำ มีกระแสกระชากสูงมาก ควรเผื่อพิกัดไว้ 2–3 เท่า</p>" },
      { variant: "tip", title: "ถ้าบอร์ดรีเซ็ตตอนรีเลย์ทำงาน", html: "<p>เกิดจากไฟตกหรือสัญญาณรบกวนจากคอยล์ ลองเลี้ยงรีเลย์จากแหล่งจ่ายแยก (ต่อ GND ร่วมกัน) หรือเพิ่มตัวเก็บประจุ 100 µF คร่อมไฟเลี้ยง</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "relay_toggle.ino",
    source: `// บทที่ 20: สั่งรีเลย์ด้วยปุ่มกด
const int RELAY_PIN = 26;
const int BUTTON_PIN = 4;
const int RELAY_ON = LOW;      // โมดูลส่วนใหญ่ active LOW
const int RELAY_OFF = HIGH;
bool relayOn = false;
int lastButton = HIGH;

void setup() {
  Serial.begin(115200);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  digitalWrite(RELAY_PIN, RELAY_OFF);   // ตั้งค่าก่อนเปิดเอาต์พุต กันรีเลย์กระตุกตอนบูต
  pinMode(RELAY_PIN, OUTPUT);
}

void loop() {
  int button = digitalRead(BUTTON_PIN);
  if (button != lastButton) {                  // ปุ่มเปลี่ยนสถานะ (กดหรือปล่อย)
    if (button == LOW) {                       // เปลี่ยนเป็น LOW = เพิ่งกด (ขอบขาลง)
      relayOn = !relayOn;
      digitalWrite(RELAY_PIN, relayOn ? RELAY_ON : RELAY_OFF);
      Serial.println(relayOn ? "รีเลย์: เปิด" : "รีเลย์: ปิด");
    }
    delay(50);                                 // กันสัญญาณเด้ง ทั้งตอนกดและตอนปล่อย
  }
  lastButton = button;
}`,
    notes: {
      4: "ตั้งชื่อค่าคงที่ให้สื่อความหมาย ถ้าเปลี่ยนเป็นโมดูล active HIGH ก็แก้แค่สองบรรทัดนี้",
      6: "<code>bool</code> เก็บได้แค่ true/false ใช้จำว่ารีเลย์เปิดอยู่หรือไม่",
      7: "จำสถานะปุ่มรอบก่อน เพื่อหาจังหวะที่เปลี่ยน",
      12: "เขียนค่าลงขาก่อนตั้งเป็นเอาต์พุต ขาจะเป็น HIGH ตั้งแต่เริ่ม รีเลย์จึงไม่กระตุก",
      13: "เปิดเป็นเอาต์พุต",
      17: "อ่านปุ่ม (pull-up: กด = LOW)",
      18: "ทำเฉพาะรอบที่สถานะปุ่มต่างจากรอบก่อน ถ้ากดค้างหรือปล่อยค้างจะไม่เข้าเงื่อนไขซ้ำ",
      19: "<strong>ขอบขาลง:</strong> เปลี่ยนแล้วเป็น LOW = เพิ่งกดพอดี (ถ้าเป็น HIGH คือเพิ่งปล่อย ไม่ต้องสลับ)",
      20: "สลับสถานะ",
      21: "เลือกค่าที่จะเขียนด้วย <code>? :</code> ตามสถานะใหม่",
      24: "หน่วงสั้น ๆ ให้หน้าสัมผัสหยุดเด้ง ทำทั้งตอนกดและตอนปล่อย ไม่งั้นการเด้งตอนปล่อยจะถูกนับเป็นการกดใหม่",
      26: "จำสถานะไว้เทียบในรอบถัดไป",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [28, 195, 240], target: [20, 2, 42] },
    watch: [26, 4],
    sound: true,
    inputs: [{ type: "button", part: "btn1", gpio: 4, label: "ปุ่ม D4" }],
    circuit: {
      breadboard: { rows: 30, count: 2 },
      board: { row: 5 },
      parts: [
        { id: "relay", type: "relay", pins: ["2:h22", "2:h23", "2:h24"], gpio: 26, at: { row: 12, front: 42 } },
        { id: "btn1", type: "button", from: "1:e24", to: "1:f26" },
      ],
      wires: [
        { id: "sig", from: "2:e13", to: "2:j22", color: "orange", height: 10 },
        { id: "v5", from: "2:e19", to: "2:j23", color: "red", height: 6 },
        { id: "g0", from: "2:e18", to: "2:J-:18", color: "black", height: 8 },
        { id: "g1", from: "2:j24", to: "2:J-:24", color: "black" },
        { id: "wbtn", from: "1:i15", to: "1:i24", color: "yellow", height: 8 },
        { id: "wbg", from: "1:a26", to: "1:A-:26", color: "black" },
        { id: "wgnd", from: "1:f18", to: "1:A-:18", color: "black", height: 10 },
      ],
    },
    labels: { pins: ["L8", "L13", "L14", "R10", "R13"], parts: { relay: "รีเลย์", btn1: "กดที่นี่" } },
    script: {
      lineTime: 2,
      setup: [
        { line: 10, action: (s) => s.serialBegin(115200) },
        { line: 11, action: (s) => s.pinMode(4, s.INPUT_PULLUP) },
        { line: 12, action: (s) => s.digitalWrite(26, s.HIGH) },
        { line: 13, action: (s) => s.pinMode(26, s.OUTPUT) },
      ],
      loop: [
        { line: 17, action: (s) => { s.vars.button = s.digitalRead(4); } },
        { line: 18, action: (s) => (s.vars.button !== (s.vars.last ?? s.HIGH) ? null : "end") },
        { line: 19, action: (s) => (s.vars.button === s.LOW ? null : "debounce") },
        { line: 20, action: (s) => { s.vars.on = !s.vars.on; } },
        { line: 21, action: (s) => s.digitalWrite(26, s.vars.on ? s.LOW : s.HIGH) },
        { line: 22, action: (s) => s.serialPrintln(s.vars.on ? "รีเลย์: เปิด" : "รีเลย์: ปิด") },
        { line: 24, label: "debounce", delay: 50 },
        { line: 26, label: "end", action: (s) => { s.vars.last = s.vars.button; } },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "เหตุใดจึงต่อปั๊มน้ำเข้ากับขา GPIO โดยตรงไม่ได้",
        choices: ["เพราะขา GPIO จ่ายได้แค่ราว 3.3 V 20 mA ปั๊มต้องการมากกว่านั้นมาก", "เพราะปั๊มใช้ Wi-Fi", "เพราะต้องใช้ขา ADC", "ต่อได้ถ้าเขียนโค้ดถูก"],
        answer: 0,
        explain: "ต้องใช้รีเลย์หรือทรานซิสเตอร์เป็นตัวกลางขับโหลดกำลังสูง",
      },
      {
        type: "mcq",
        q: "ถ้าต้องการให้โหลดทำงานเฉพาะตอนคอยล์รีเลย์ทำงาน ควรต่อโหลดที่ขั้วใด",
        choices: ["COM กับ NO", "COM กับ NC", "VCC กับ GND", "IN กับ GND"],
        answer: 0,
        explain: "NO ปกติไม่ต่อกับ COM จะต่อเมื่อคอยล์ทำงาน",
      },
      {
        type: "mcq",
        q: "โมดูลรีเลย์แบบ active LOW จะทำงานเมื่อใด",
        choices: ["ขา IN เป็น HIGH", "ขา IN เป็น LOW", "ขา VCC เป็น LOW", "เมื่อถอดสาย GND"],
        answer: 1,
        explain: "active LOW คือสั่งงานด้วย LOW โมดูลส่วนใหญ่เป็นแบบนี้",
      },
      {
        type: "tf",
        q: "เขียน digitalWrite(ขา, HIGH) ก่อน pinMode(ขา, OUTPUT) ช่วยกันรีเลย์ active LOW กระตุกตอนบอร์ดเริ่มทำงาน",
        answer: true,
        explain: "ขาเป็น HIGH ทันทีที่กลายเป็นเอาต์พุต จึงไม่มีช่วง LOW สั้น ๆ",
      },
      {
        type: "mcq",
        q: "ถ้าหน่วง delay(50) เฉพาะตอนเริ่มกด แต่ไม่หน่วงตอนปล่อยปุ่ม จะเกิดอะไรได้",
        choices: ["รีเลย์ไม่ทำงานเลย", "การเด้งตอนปล่อยถูกนับเป็นการกดใหม่ รีเลย์สลับซ้ำ", "บอร์ดรีเซ็ต", "ไม่มีผลอะไร"],
        answer: 1,
        explain: "หน้าสัมผัสเด้งทั้งตอนกดและตอนปล่อย ช่วงเด้งตอนปล่อยมีจังหวะ HIGH → LOW ซึ่งดูเหมือนเพิ่งกด จึงต้องหน่วงทุกครั้งที่สถานะเปลี่ยน",
      },
      {
        type: "tf",
        q: "นักศึกษาสามารถต่อไฟบ้าน 220 V บนเบรดบอร์ดเพื่อทดลองรีเลย์ได้ถ้าระวังตัว",
        answer: false,
        explain: "ห้ามเด็ดขาด เบรดบอร์ดไม่ได้ออกแบบให้ทนไฟบ้าน มีอันตรายถึงชีวิตและไฟไหม้",
      },
    ],
  },
};
