// บทที่ 23 — บัตร RFID (RC522)
const ALLOWED = "A1 B2 C3 D4";

export default {
  id: "23",
  category: "sensor",
  title: "บัตร RFID (RC522)",
  subtitle: "อ่านเลข UID ของบัตรผ่านบัส SPI แล้วตรวจสิทธิ์การเข้าใช้",
  icon: "🪪",
  duration: 55,
  objectives: [
    "อธิบายหลักการทำงานของ RFID ที่บัตรไม่ต้องมีแบตเตอรี่ได้",
    "อธิบายการสื่อสารแบบ SPI (SCK, MOSI, MISO, SS) และเทียบกับ I²C ได้",
    "อ่าน UID ของบัตร และแปลงเป็นข้อความเลขฐานสิบหกได้",
    "ตรวจสิทธิ์จาก UID และบอกข้อจำกัดด้านความปลอดภัยของวิธีนี้ได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>RFID: อ่านข้อมูลด้วยคลื่นวิทยุ</h2>
        <p>เครื่องอ่าน RC522 ปล่อยคลื่นวิทยุ <strong>13.56 MHz</strong> ออกมาตลอด เมื่อบัตรเข้าใกล้ (ราว 3–5 ซม.) ขดลวดในบัตรรับพลังงานจากคลื่น
        ไปเลี้ยงชิปขนาดเล็ก แล้วตอบกลับเลขประจำบัตร <strong>บัตรจึงไม่ต้องมีแบตเตอรี่</strong> หลักการเดียวกับบัตรรถไฟฟ้า บัตรเข้าอาคาร
        และบัตรนักศึกษาหลายแห่ง</p>
        <p><strong>UID (Unique Identifier)</strong> คือเลขประจำบัตร โดยทั่วไปยาว 4 ไบต์ เขียนเป็นเลขฐานสิบหก เช่น <code>A1 B2 C3 D4</code></p>
        <h2>บัส SPI: เร็วกว่า แต่ใช้สายมากกว่า I²C</h2>`,
    },
    {
      type: "figure",
      caption: "SPI ใช้สายข้อมูลแยกไป–กลับ และสาย SS เลือกอุปกรณ์แต่ละตัว ESP32 ค่าเริ่มต้น: SCK 18, MISO 19, MOSI 23, SS 5",
      svg: `
<svg viewBox="0 0 600 210" width="600" role="img" aria-label="การต่อบัส SPI ระหว่าง ESP32 กับ RC522">
  <rect x="30" y="30" width="130" height="150" rx="10" style="fill:var(--accent-soft);stroke:var(--accent)" stroke-width="2"/>
  <text x="95" y="56" text-anchor="middle" style="font:700 15px var(--font-sans);fill:var(--text)">ESP32</text>
  <rect x="440" y="30" width="130" height="150" rx="10" style="fill:#1f5fbf22;stroke:#1f5fbf" stroke-width="2"/>
  <text x="505" y="56" text-anchor="middle" style="font:700 15px var(--font-sans);fill:var(--text)">RC522</text>
  ${[["SCK", "18", "นาฬิกา →", "#2f6fd6"], ["MOSI", "23", "ข้อมูลไป →", "#2fa84f"], ["MISO", "19", "← ข้อมูลกลับ", "#8e4ec6"], ["SS", "5", "เลือกอุปกรณ์ →", "#f2c21b"]].map(([n, g, d, c], i) => {
    const y = 76 + i * 28;
    return `<line x1="160" y1="${y}" x2="440" y2="${y}" stroke="${c}" stroke-width="3"/>
    <text x="152" y="${y + 4}" text-anchor="end" style="font:600 11px var(--font-mono);fill:var(--text-2)">GPIO ${g}</text>
    <text x="448" y="${y + 4}" style="font:600 11px var(--font-mono);fill:var(--text-2)">${n}</text>
    <text x="300" y="${y - 5}" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text)">${d}</text>`;
  }).join("")}
  <text x="300" y="202" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">+ RST (รีเซ็ต) → GPIO 4, 3.3V, GND</text>
</svg>`,
    },
    {
      type: "html",
      html: `
        <div class="table-wrap"><table class="data">
          <thead><tr><th></th><th>I²C (บทที่ 16)</th><th>SPI (บทนี้)</th></tr></thead>
          <tbody>
            <tr><td>จำนวนสาย</td><td>2 (SDA, SCL)</td><td>4 (SCK, MOSI, MISO, SS)</td></tr>
            <tr><td>เลือกอุปกรณ์ด้วย</td><td>แอดเดรสในข้อมูล</td><td>สาย SS แยกต่อตัว</td></tr>
            <tr><td>ความเร็ว</td><td>ปานกลาง (100–400 kHz)</td><td>สูง (หลาย MHz)</td></tr>
            <tr><td>เหมาะกับ</td><td>เซนเซอร์ จอเล็ก</td><td>RFID, การ์ด SD, จอสี</td></tr>
          </tbody>
        </table></div>
        <h2>ขั้นตอนอ่านบัตร</h2>
        <ol>
          <li><code>rfid.PICC_IsNewCardPresent()</code> — มีบัตรใหม่เข้ามาหรือไม่</li>
          <li><code>rfid.PICC_ReadCardSerial()</code> — อ่าน UID เก็บไว้ใน <code>rfid.uid</code></li>
          <li>แปลงแต่ละไบต์เป็นข้อความฐานสิบหก แล้วเทียบกับ UID ที่อนุญาต</li>
          <li><code>rfid.PICC_HaltA()</code> — สั่งให้บัตรหยุด ไม่อ่านซ้ำจนกว่าจะแตะใหม่</li>
        </ol>
        <h2>หา UID ของบัตรตัวเอง</h2>
        <p>รันโปรแกรมนี้แล้วแตะบัตร ดู UID ใน Serial Monitor จากนั้นคัดลอกไปใส่ในค่า <code>ALLOWED</code></p>`,
    },
    {
      type: "callout",
      variant: "danger",
      title: "UID ไม่ใช่กุญแจที่ปลอดภัย",
      html: "<p>UID อ่านได้โดยไม่ต้องมีรหัส และคัดลอกลงบัตรปลอมได้ไม่ยาก การตรวจแค่ UID เหมาะกับงานเรียนรู้หรือระบบเช็กชื่อ <strong>ไม่เหมาะกับประตูห้องสำคัญ</strong> ห้ามนำไปอ่านบัตรของผู้อื่นโดยไม่ได้รับอนุญาต และถ้าเก็บ UID คู่กับชื่อบุคคล ถือเป็นข้อมูลส่วนบุคคลที่ต้องดูแล</p>",
    },
    {
      type: "callout",
      variant: "tip",
      title: "ติดตั้งไลบรารี",
      html: "<p>ใน Library Manager ค้นหา <strong>MFRC522</strong> (by GithubCommunity) แล้วติดตั้ง ส่วน SPI.h มากับ ESP32 อยู่แล้ว</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "โมดูล RFID RC522 + บัตร/พวงกุญแจ × 1", "LED เขียว × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ดขนาดยาว × 1", "สายจัมเปอร์ × 10"],
    table: [
      { device: "RC522", pin: "SDA SCK MOSI MISO IRQ GND RST 3.3V", to: "c24 ถึง c31 ตามลำดับ" },
      { device: "สายเหลือง", pin: "a12 (D5 = SS)", to: "a24 (SDA)", wire: "#f2c21b" },
      { device: "สายน้ำเงิน", pin: "a11 (D18 = SCK)", to: "a25 (SCK)", wire: "#2f6fd6" },
      { device: "สายเขียว", pin: "a5 (D23 = MOSI)", to: "a26 (MOSI)", wire: "#2fa84f" },
      { device: "สายม่วง", pin: "a10 (D19 = MISO)", to: "a27 (MISO)", wire: "#8e4ec6" },
      { device: "สายส้ม", pin: "a15 (D4)", to: "a30 (RST)", wire: "#f08a24" },
      { device: "สายแดง", pin: "a19 (3V3)", to: "a31 (3.3V)", wire: "#e5484d" },
      { device: "สายดำ", pin: "a29 (GND RC522) และ a18 (GND)", to: "ราง −", wire: "#222222" },
      { device: "LED", pin: "D2 ผ่าน 220 Ω", to: "a16→a32, ตัวต้านทาน c32→c35, ขา + d35, ขา − d36, a36→ราง −" },
    ],
    warnings: [
      { variant: "danger", title: "RC522 ใช้ไฟ 3.3 V เท่านั้น", html: "<p>ห้ามต่อขา 3.3V ของโมดูลเข้ากับ 5 V โมดูลจะเสียทันที</p>" },
      { variant: "warn", title: "ขาโมดูลใหม่มักยังไม่ได้บัดกรี", html: "<p>โมดูลมักมากับหัวเข็มที่ยังไม่ได้บัดกรี การเสียบแนบ ๆ จะอ่านไม่ได้เลย ต้องบัดกรีให้เรียบร้อยก่อนใช้</p>" },
      { variant: "tip", title: "ขา SDA ของ RC522 ไม่ใช่ I²C", html: "<p>ป้าย SDA บนโมดูลนี้ทำหน้าที่เป็น SS ของ SPI อย่าสับสนกับ SDA ของบทที่ 16 จึงต่อเข้า GPIO 5 ไม่ใช่ GPIO 21</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "rfid_access.ino",
    source: `// บทที่ 23: อ่านบัตร RFID
#include <SPI.h>
#include <MFRC522.h>

const int SS_PIN = 5;
const int RST_PIN = 4;
const int LED_PIN = 2;
MFRC522 rfid(SS_PIN, RST_PIN);
const String ALLOWED = "A1 B2 C3 D4";   // UID ของบัตรที่อนุญาต

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  SPI.begin();          // SCK 18, MISO 19, MOSI 23
  rfid.PCD_Init();
  Serial.println("แตะบัตรได้เลย");
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;
  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (i > 0) uid += " ";
    if (rfid.uid.uidByte[i] < 0x10) uid += "0";
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  uid.toUpperCase();
  Serial.println("UID: " + uid);
  if (uid == ALLOWED) {
    Serial.println("อนุญาต");
    digitalWrite(LED_PIN, HIGH);
    delay(2000);
    digitalWrite(LED_PIN, LOW);
  } else {
    Serial.println("ไม่อนุญาต");
  }
  rfid.PICC_HaltA();
}`,
    notes: {
      8: "สร้างออบเจกต์เครื่องอ่าน: ขา SS และขารีเซ็ต",
      9: "UID ที่อนุญาต ในงานจริงมักเก็บเป็นอาร์เรย์หลายใบ",
      14: "เริ่มบัส SPI ด้วยขาเริ่มต้นของ ESP32",
      15: "<code>PCD_Init()</code> เริ่มต้นชิป RC522 (PCD = เครื่องอ่าน, PICC = บัตร)",
      20: "ไม่มีบัตรใหม่ หรืออ่านไม่สำเร็จ → จบรอบนี้ทันที ไม่หยุดรอ",
      22: "วนทุกไบต์ของ UID (ปกติ 4 ไบต์)",
      23: "ใส่ช่องว่างคั่นระหว่างไบต์",
      24: "เลขน้อยกว่า 0x10 ต้องเติม 0 ข้างหน้า เช่น 7 → 07",
      25: "<code>String(ค่า, HEX)</code> แปลงตัวเลขเป็นข้อความฐานสิบหก",
      27: "แปลงเป็นตัวพิมพ์ใหญ่ ให้เทียบกับ ALLOWED ได้",
      29: "ตรวจสิทธิ์",
      32: "เปิด LED 2 วินาที แทนการปลดล็อกประตู",
      37: "<code>PICC_HaltA()</code> สั่งบัตรหยุด จะอ่านใหม่เมื่อยกออกแล้วแตะอีกครั้ง",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [14, 150, 180], target: [14, 2, 20] },
    watch: [2],
    inputs: [{
      type: "cards", part: "rc", cards: [
        { label: "บัตรที่อนุญาต", uid: ALLOWED, color: "#2f6fd6" },
        { label: "บัตรอื่น", uid: "5E 07 9C 12", color: "#d8322a" },
      ],
    }],
    circuit: {
      breadboard: { rows: 38 },
      board: { row: 5 },
      parts: [
        { id: "rc", type: "rc522", pins: ["c24", "c25", "c26", "c27", "c28", "c29", "c30", "c31"], at: { row: 28, front: 42 } },
        { id: "r1", type: "resistor", ohms: 220, from: "c32", to: "c35" },
        { id: "led", type: "led", color: "green", anode: "d35", cathode: "d36", gpio: 2 },
      ],
      wires: [
        { id: "ss", from: "a12", to: "a24", color: "yellow", height: 6 },
        { id: "sck", from: "a11", to: "a25", color: "blue", height: 9 },
        { id: "mosi", from: "a5", to: "a26", color: "green", height: 14 },
        { id: "miso", from: "a10", to: "a27", color: "purple", height: 11 },
        { id: "rst", from: "a15", to: "a30", color: "orange", height: 7 },
        { id: "v3", from: "a19", to: "a31", color: "red", height: 5 },
        { id: "g1", from: "a29", to: "A-:29", color: "black" },
        { id: "g0", from: "a18", to: "A-:18", color: "black" },
        { id: "wl", from: "a16", to: "a32", color: "green", height: 16 },
        { id: "wk", from: "a36", to: "A-:36", color: "black" },
      ],
      flows: [{ gpio: 2, path: ["b16", "wl", "r1", "led", "wk", "g0", "b18"] }],
    },
    labels: { pins: ["R0", "R5", "R6", "R7", "R10", "R13", "R14"], parts: { rc: "RC522", led: "ปลดล็อก" } },
    script: {
      lineTime: 2,
      setup: [
        { line: 12, action: (s) => s.serialBegin(115200) },
        { line: 13, action: (s) => s.pinMode(2, s.OUTPUT) },
        { line: 14 },
        { line: 15 },
        { line: 16, action: (s) => s.serialPrintln("แตะบัตรได้เลย") },
      ],
      loop: [
        { line: 20, action: (s) => (s.rfidNewCard() ? null : 0) },
        { line: 21, action: (s) => { s.vars.uid = s.rfidReadUid(); } },
        { line: 27 },
        { line: 28, action: (s) => s.serialPrintln("UID: " + s.vars.uid) },
        { line: 29, action: (s) => (s.vars.uid === ALLOWED ? null : "no") },
        { line: 30, action: (s) => s.serialPrintln("อนุญาต") },
        { line: 31, action: (s) => s.digitalWrite(2, s.HIGH) },
        { line: 32, delay: 2000 },
        { line: 33, action: (s) => { s.digitalWrite(2, s.LOW); return "halt"; } },
        { line: 35, label: "no", action: (s) => s.serialPrintln("ไม่อนุญาต") },
        { line: 37, label: "halt" },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "บัตร RFID แบบที่ใช้กับ RC522 ได้พลังงานจากที่ใด",
        choices: ["แบตเตอรี่ในบัตร", "คลื่นวิทยุจากเครื่องอ่าน", "แสงแดด", "สาย USB"],
        answer: 1,
        explain: "ขดลวดในบัตรเหนี่ยวนำพลังงานจากคลื่น 13.56 MHz ของเครื่องอ่าน",
      },
      {
        type: "mcq",
        q: "ขาเริ่มต้นของ SPI บน ESP32 คือข้อใด",
        choices: ["SCK 18, MISO 19, MOSI 23", "SCK 21, MISO 22, MOSI 23", "SCK 1, MISO 3, MOSI 5", "SCK 34, MISO 35, MOSI 36"],
        answer: 0,
        explain: "VSPI ค่าเริ่มต้นใช้ 18, 19, 23 และ SS ที่ 5",
      },
      {
        type: "mcq",
        q: "ข้อใดเป็นข้อแตกต่างระหว่าง SPI กับ I²C",
        choices: ["SPI ใช้สายน้อยกว่า", "SPI เลือกอุปกรณ์ด้วยสาย SS ส่วน I²C ใช้แอดเดรส", "I²C เร็วกว่าเสมอ", "ไม่แตกต่างกัน"],
        answer: 1,
        explain: "SPI ใช้สายมากกว่าแต่เร็วกว่า และแต่ละอุปกรณ์มีสาย SS ของตัวเอง",
      },
      {
        type: "tf",
        q: "ขา 3.3V ของโมดูล RC522 ต่อเข้ากับไฟ 5 V ได้ เพราะมีวงจรลดแรงดันในตัว",
        answer: false,
        explain: "RC522 ใช้ 3.3 V เท่านั้น ถ้าต่อ 5 V โมดูลจะเสีย",
      },
      {
        type: "mcq",
        q: "ทำไมต้องเติม \"0\" เมื่อไบต์มีค่าน้อยกว่า 0x10",
        choices: ["ให้ทุกไบต์เป็นเลขฐานสิบหก 2 หลักเสมอ เทียบ UID ได้ถูกต้อง", "เพื่อเพิ่มค่าไบต์", "เพื่อให้บัตรอ่านเร็วขึ้น", "ไม่จำเป็น เป็นแค่ความสวยงาม"],
        answer: 0,
        explain: "String(7, HEX) ได้ \"7\" ต้องเป็น \"07\" จึงจะตรงกับรูปแบบที่เก็บไว้",
      },
      {
        type: "tf",
        q: "การตรวจแค่ UID เหมาะกับการเรียนรู้หรือระบบเช็กชื่อ แต่ไม่ปลอดภัยพอสำหรับประตูห้องสำคัญ เพราะ UID คัดลอกได้",
        answer: true,
        explain: "ระบบที่ต้องการความปลอดภัยสูงต้องใช้บัตรที่มีการเข้ารหัสและยืนยันตัวตน",
      },
    ],
  },
};
