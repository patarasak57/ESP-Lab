// บทที่ 21 — PIR ตรวจจับการเคลื่อนไหว
export default {
  id: "21",
  category: "sensor",
  title: "PIR ตรวจจับการเคลื่อนไหว",
  subtitle: "ทำไฟทางเดินอัตโนมัติที่เปิดเมื่อมีคนผ่าน และปิดเองเมื่อไม่มีคน",
  icon: "🚶",
  duration: 40,
  objectives: [
    "อธิบายหลักการทำงานของเซนเซอร์ PIR ได้",
    "ต่อโมดูล HC-SR501 และปรับตัวตั้งค่าบนโมดูลได้",
    "ใช้ digitalRead() ร่วมกับ millis() ทำไฟค้างหลังการเคลื่อนไหวครั้งสุดท้ายได้",
    "บอกข้อจำกัดและสาเหตุของการจับผิดพลาดของ PIR ได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>PIR "เห็น" ความร้อนที่เคลื่อนที่</h2>
        <p>PIR (Passive Infrared) ไม่ได้ปล่อยคลื่นอะไรออกไป (จึงเรียกว่า passive) แต่รับ <strong>รังสีอินฟราเรดจากความร้อนร่างกาย</strong>
        ข้างในมีตัวรับ 2 ช่อง เมื่อคนเดินผ่าน ความร้อนจะเข้าช่องหนึ่งก่อนอีกช่อง เกิดความต่างที่วงจรตรวจจับได้
        โดมสีขาวคือเลนส์เฟรสเนลที่รวมแสงจากหลายมุม ทำให้ครอบคลุมพื้นที่กว้าง</p>
        <p><strong>คนยืนนิ่ง ๆ จะจับไม่ได้</strong> เพราะไม่มีการเปลี่ยนแปลง ระบบจึงต้องออกแบบเผื่อกรณีนี้</p>`,
    },
    {
      type: "figure",
      caption: "ขา OUT เป็น HIGH เมื่อพบการเคลื่อนไหว โปรแกรมจดเวลาล่าสุดไว้ แล้วปิดไฟเมื่อไม่มีการเคลื่อนไหวครบ 5 วินาที",
      svg: `
<svg viewBox="0 0 620 200" width="620" role="img" aria-label="กราฟสัญญาณ PIR และสถานะไฟเทียบกับเวลา">
  <text x="10" y="50" style="font:600 12px var(--font-mono);fill:var(--text)">PIR OUT</text>
  <polyline fill="none" style="stroke:var(--accent)" stroke-width="3" points="90,62 130,62 130,30 190,30 190,62 240,62 240,30 300,30 300,62 610,62"/>
  <text x="10" y="130" style="font:600 12px var(--font-mono);fill:var(--text)">ไฟ LED</text>
  <polyline fill="none" stroke="#e0a800" stroke-width="3" points="90,142 130,142 130,110 520,110 520,142 610,142"/>
  <line x1="300" y1="70" x2="300" y2="165" style="stroke:var(--text-3)" stroke-dasharray="4 4"/>
  <line x1="520" y1="118" x2="520" y2="165" style="stroke:var(--text-3)" stroke-dasharray="4 4"/>
  <line x1="300" y1="160" x2="520" y2="160" style="stroke:var(--warn)" stroke-width="2"/>
  <text x="410" y="182" text-anchor="middle" style="font:600 12px var(--font-sans);fill:var(--warn)">HOLD_MS = 5 วินาที นับจากการเคลื่อนไหวครั้งสุดท้าย</text>
  <text x="160" y="22" text-anchor="middle" style="font:11px var(--font-sans);fill:var(--text-2)">คนเดินผ่าน</text>
  <text x="270" y="22" text-anchor="middle" style="font:11px var(--font-sans);fill:var(--text-2)">ขยับอีกครั้ง</text>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>โมดูล HC-SR501</h2>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>ส่วนประกอบ</th><th>หน้าที่</th></tr></thead>
          <tbody>
            <tr><td>ขา VCC</td><td>ไฟเลี้ยง <strong>5 V</strong> (5–20 V) จึงต่อจากขา VIN</td></tr>
            <tr><td>ขา OUT</td><td>เอาต์พุต <strong>3.3 V</strong> ต่อเข้าขา GPIO ได้โดยตรง ไม่ต้องแบ่งแรงดัน</td></tr>
            <tr><td>ตัวปรับ Sensitivity</td><td>ระยะจับ ประมาณ 3–7 เมตร</td></tr>
            <tr><td>ตัวปรับ Time delay</td><td>เวลาที่ OUT ค้าง HIGH ประมาณ 3 วินาที – 5 นาที (แนะนำตั้งต่ำสุด แล้วให้โปรแกรมคุมเวลาเอง)</td></tr>
            <tr><td>จัมเปอร์ H / L</td><td>H = จับซ้ำได้ขณะ OUT ค้าง (แนะนำ), L = จับครั้งเดียวจนกว่าจะหมดเวลา</td></tr>
          </tbody>
        </table></div>
        <h2>แนวคิดของโปรแกรม</h2>
        <p>แทนที่จะใช้ <code>delay(5000)</code> ซึ่งทำให้บอร์ดไม่รับรู้อะไรเลยระหว่างรอ เราจด <code>lastMotion = millis()</code>
        ทุกครั้งที่พบการเคลื่อนไหว แล้วตรวจว่า <code>millis() - lastMotion &gt;= HOLD_MS</code> ถ้าคนยังขยับอยู่ เวลาก็ถูกต่อไปเรื่อย ๆ
        ไฟจึงไม่ดับใส่หน้าคน ใช้เทคนิคจากบทที่ 14 โดยตรง</p>`,
    },
    {
      type: "callout",
      variant: "warn",
      title: "จับผิดพลาดได้จากอะไรบ้าง",
      html: `<ul style="margin:0;padding-left:1.2em">
        <li><strong>ช่วงอุ่นเครื่อง:</strong> หลังจ่ายไฟต้องรอ 30–60 วินาที ระหว่างนี้ OUT อาจเปลี่ยนเองแบบสุ่ม</li>
        <li><strong>แหล่งความร้อน/ลม:</strong> แอร์ พัดลม แสงแดด หรือสัตว์เลี้ยงทำให้จับผิดได้</li>
        <li><strong>สัญญาณรบกวนจาก Wi-Fi:</strong> เสาอากาศ ESP32 ที่อยู่ใกล้โมดูลมากอาจทำให้จับผิด ให้วางห่างอย่างน้อยไม่กี่เซนติเมตร</li>
        <li><strong>กระจกกั้น:</strong> PIR มองผ่านกระจกไม่ได้ เพราะกระจกกันอินฟราเรดช่วงนี้</li>
      </ul>`,
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "PIR HC-SR501 × 1", "LED × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 2", "สายจัมเปอร์ × 5"],
    table: [
      { device: "ESP32", pin: "แถวขวา / แถวซ้าย", to: "1:j5–j19 / 2:a5–a19 (คร่อมเบรดบอร์ด 2 แผ่น)" },
      { device: "PIR", pin: "VCC / OUT / GND", to: "2:h26 / 2:h27 / 2:h28" },
      { device: "สายแดง", pin: "2:e19 (VIN 5 V)", to: "2:j26 (VCC)", wire: "#e5484d" },
      { device: "สายเหลือง", pin: "2:e14 (D27)", to: "2:j27 (OUT)", wire: "#f2c21b" },
      { device: "สายดำ", pin: "2:j28 และ 2:e18 (GND)", to: "ราง − แผ่น 2", wire: "#222222" },
      { device: "ตัวต้านทาน 220 Ω", pin: "จาก D25", to: "2:e12 → 2:f12" },
      { device: "LED", pin: "ขายาว (+) / ขาสั้น (−)", to: "2:h12 / 2:h11 แล้ว 2:j11 → ราง −" },
    ],
    warnings: [
      { variant: "warn", title: "ลำดับขาบางรุ่นไม่เหมือนกัน", html: "<p>เปิดฝาโดมดูตัวหนังสือบนแผ่นวงจรก่อนต่อ บางยี่ห้อสลับตำแหน่ง VCC กับ GND ถ้าต่อผิดโมดูลอาจเสีย</p>" },
      { variant: "tip", title: "ตั้งค่าโมดูลก่อนทดลอง", html: "<p>หมุนตัวปรับ Time delay ทวนเข็มนาฬิกาจนสุด (เวลาสั้นสุด) และตั้งจัมเปอร์ที่ H เพื่อให้โปรแกรมคุมเวลาเองได้เต็มที่</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "pir_light.ino",
    source: `// บทที่ 21: ไฟอัตโนมัติด้วยเซนเซอร์ PIR
const int PIR_PIN = 27;
const int LED_PIN = 25;
const unsigned long HOLD_MS = 5000;   // ไฟค้างนานเท่าไรหลังไม่มีการเคลื่อนไหว
unsigned long lastMotion = 0;
bool lightOn = false;

void setup() {
  Serial.begin(115200);
  pinMode(PIR_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  // delay(30000);   // ของจริง: รอ PIR อุ่นเครื่อง 30–60 วินาที
}

void loop() {
  if (digitalRead(PIR_PIN) == HIGH) {
    lastMotion = millis();
    if (!lightOn) {
      lightOn = true;
      digitalWrite(LED_PIN, HIGH);
      Serial.println("พบการเคลื่อนไหว → เปิดไฟ");
    }
  }
  if (lightOn && millis() - lastMotion >= HOLD_MS) {
    lightOn = false;
    digitalWrite(LED_PIN, LOW);
    Serial.println("ไม่มีการเคลื่อนไหว → ปิดไฟ");
  }
}`,
    notes: {
      4: "เวลาที่ไฟค้างหลังการเคลื่อนไหวครั้งสุดท้าย ใช้ <code>unsigned long</code> ให้ตรงกับ millis()",
      5: "จดเวลาการเคลื่อนไหวล่าสุด",
      6: "จำว่าไฟเปิดอยู่หรือไม่ เพื่อพิมพ์ข้อความเฉพาะตอนเปลี่ยนสถานะ",
      10: "โมดูล PIR มีเอาต์พุตของตัวเอง ใช้ <code>INPUT</code> ธรรมดา ไม่ต้อง pull-up",
      12: "ในงานจริงให้เปิดบรรทัดนี้ ในการจำลองเว้นไว้เพื่อไม่ต้องรอ",
      16: "HIGH = พบการเคลื่อนไหว",
      17: "ต่อเวลาออกไปทุกครั้งที่ยังเห็นการเคลื่อนไหว",
      18: "<code>!lightOn</code> = ไฟยังไม่ติด ทำครั้งเดียวตอนเปลี่ยนสถานะ",
      24: "ไฟติดอยู่ <em>และ</em> ไม่มีการเคลื่อนไหวครบเวลา → ปิดไฟ",
      26: "ปิดไฟ",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [6, 160, 205], target: [6, 6, 28] },
    watch: [27, 25],
    inputs: [{ type: "button", part: "pir", gpio: 27, activeLow: false, icon: "🚶", label: "มีคนเคลื่อนไหว" }],
    circuit: {
      breadboard: { rows: 34, count: 2 },
      board: { row: 5 },
      parts: [
        { id: "pir", type: "pir", pins: ["2:h26", "2:h27", "2:h28"] },
        { id: "rr", type: "resistor", ohms: 220, from: "2:e12", to: "2:f12" },
        { id: "led", type: "led", color: "yellow", anode: "2:h12", cathode: "2:h11", gpio: 25 },
      ],
      wires: [
        { id: "v5", from: "2:e19", to: "2:j26", color: "red", height: 8 },
        { id: "sig", from: "2:e14", to: "2:j27", color: "yellow", height: 12 },
        { id: "g1", from: "2:j28", to: "2:J-:28", color: "black" },
        { id: "g0", from: "2:e18", to: "2:J-:18", color: "black", height: 6 },
        { id: "k", from: "2:j11", to: "2:J-:11", color: "black" },
      ],
      flows: [{ gpio: 25, path: ["2:c12", "rr", "led", "k", "g0", "2:c18"] }],
    },
    labels: { pins: ["L9", "L7", "L13", "L14"], parts: { pir: "PIR", led: "ไฟ" } },
    script: {
      lineTime: 2,
      setup: [
        { line: 9, action: (s) => s.serialBegin(115200) },
        { line: 10, action: (s) => s.pinMode(27, s.INPUT) },
        { line: 11, action: (s) => s.pinMode(25, s.OUTPUT) },
      ],
      loop: [
        { line: 16, action: (s) => (s.digitalRead(27) === s.HIGH ? null : "chk") },
        { line: 17, action: (s) => { s.vars.last = s.millis(); } },
        { line: 18, action: (s) => (!s.vars.on ? null : "chk") },
        { line: 19, action: (s) => { s.vars.on = true; } },
        { line: 20, action: (s) => s.digitalWrite(25, s.HIGH) },
        { line: 21, action: (s) => s.serialPrintln("พบการเคลื่อนไหว → เปิดไฟ") },
        { line: 24, label: "chk", action: (s) => (s.vars.on && s.millis() - s.vars.last >= 5000 ? null : 0) },
        { line: 25, action: (s) => { s.vars.on = false; } },
        { line: 26, action: (s) => s.digitalWrite(25, s.LOW) },
        { line: 27, action: (s) => s.serialPrintln("ไม่มีการเคลื่อนไหว → ปิดไฟ") },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "เซนเซอร์ PIR ตรวจจับอะไร",
        choices: ["เสียงสะท้อน", "การเปลี่ยนแปลงของรังสีอินฟราเรดจากความร้อนที่เคลื่อนที่", "สนามแม่เหล็ก", "ความชื้นในอากาศ"],
        answer: 1,
        explain: "PIR รับอินฟราเรดจากร่างกาย และตรวจจับเมื่อมีการเปลี่ยนแปลงระหว่างตัวรับ 2 ช่อง",
      },
      {
        type: "tf",
        q: "PIR จับคนที่ยืนนิ่งสนิทได้ตลอดเวลา",
        answer: false,
        explain: "ถ้าไม่มีการเคลื่อนไหว ความร้อนที่ตัวรับทั้งสองช่องไม่ต่างกัน จึงจับไม่ได้",
      },
      {
        type: "mcq",
        q: "โมดูล HC-SR501 ใช้ไฟเลี้ยงและให้สัญญาณ OUT ระดับใด",
        choices: ["เลี้ยง 3.3 V / OUT 5 V", "เลี้ยง 5 V / OUT 3.3 V", "เลี้ยง 12 V / OUT 12 V", "เลี้ยง 5 V / OUT 5 V"],
        answer: 1,
        explain: "OUT เป็น 3.3 V จึงต่อเข้า ESP32 ได้เลย แต่ไฟเลี้ยงต้อง 5 V ขึ้นไป",
      },
      {
        type: "mcq",
        q: "เหตุใดจึงเขียน lastMotion = millis(); ทุกครั้งที่พบการเคลื่อนไหว",
        choices: ["เพื่อต่อเวลาเปิดไฟตราบใดที่ยังมีการเคลื่อนไหว", "เพื่อให้ไฟกะพริบ", "เพื่อรีเซ็ตบอร์ด", "เพื่ออ่านอุณหภูมิ"],
        answer: 0,
        explain: "เวลานับถอยหลังเริ่มใหม่ทุกครั้งที่เห็นการเคลื่อนไหว ไฟจึงดับหลังการเคลื่อนไหวครั้งสุดท้ายครบเวลา",
      },
      {
        type: "tf",
        q: "หลังจ่ายไฟให้ PIR ควรรอประมาณ 30–60 วินาทีก่อนเชื่อถือค่าที่อ่านได้",
        answer: true,
        explain: "ช่วงอุ่นเครื่องขา OUT อาจเปลี่ยนเองแบบสุ่ม",
      },
      {
        type: "mcq",
        q: "ข้อใดอาจทำให้ PIR จับผิดพลาด",
        choices: ["ลมร้อนจากแอร์หรือแสงแดดส่องตรง", "ใช้ขา GPIO 27", "ใช้ millis()", "ต่อ GND ร่วมกัน"],
        answer: 0,
        explain: "แหล่งความร้อนที่เปลี่ยนแปลงเร็วทำให้ตัวรับสองช่องต่างกันเหมือนมีคนเดินผ่าน",
      },
    ],
  },
};
