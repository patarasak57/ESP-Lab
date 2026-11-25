// ฉบับ UNO บทที่ 25 — เซนเซอร์อินฟราเรดหลบสิ่งกีดขวาง นับวัตถุ (บทใหม่สำหรับชุดเซนเซอร์)
// OUT → ขา 2, LED ขา 7
import { kitCircuit, lineFinder, KIT_CAMERA } from "./kit.js";

const SOURCE = `// บทที่ 25: นับวัตถุที่ผ่านด้วยเซนเซอร์อินฟราเรด
const int IR_PIN = 2;       // LOW = มีวัตถุอยู่ข้างหน้า
const int LED_PIN = 7;
int count = 0;
bool lastBlocked = false;

void setup() {
  Serial.begin(115200);
  pinMode(IR_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  bool blocked = (digitalRead(IR_PIN) == LOW);
  digitalWrite(LED_PIN, blocked);
  if (blocked && !lastBlocked) {
    count++;
    Serial.print("นับได้ ");
    Serial.print(count);
    Serial.println(" ชิ้น");
  }
  lastBlocked = blocked;
  delay(20);
}`;
const L = lineFinder(SOURCE);

const { circuit, wiringTable } = kitCircuit({
  modules: [{ id: "ir", variant: "obstacle", name: "โมดูลอินฟราเรด", row: 21,
    pinNames: ["VCC", "GND", "OUT"], pins: ["5V", "GND2", "D2"] }],
  leds: [{ id: "led", pin: 7, row: 13, color: "green" }],
});

export default {
  id: "25",
  board: "uno",
  category: "sensor",
  title: "อินฟราเรดหลบสิ่งกีดขวาง นับวัตถุ",
  subtitle: "ตรวจวัตถุตรงหน้าด้วยแสงอินฟราเรดสะท้อน แล้วนับจำนวนชิ้นที่ผ่านด้วยการจับขอบสัญญาณ",
  icon: "📦",
  duration: 40,
  objectives: [
    "อธิบายการตรวจจับวัตถุด้วยแสงอินฟราเรดสะท้อนได้",
    "บอกปัจจัยที่ทำให้ระยะตรวจจับเปลี่ยน เช่น สีและผิววัตถุได้",
    "นับเหตุการณ์ด้วยการจับขอบสัญญาณ (edge detection) ได้",
    "เปรียบเทียบเซนเซอร์อินฟราเรดกับ HC-SR04 ได้",
  ],

  principle: [
    {
      type: "html",
      html: `
        <h2>ส่งแสงแล้วรอแสงสะท้อน</h2>
        <p>โมดูลมี LED 2 ดวงวางคู่กัน ดวงใส (หรือฟ้าอ่อน) คือ <strong>ตัวส่งอินฟราเรด</strong> ดวงสีดำคือ <strong>ตัวรับ</strong>
        ถ้าไม่มีอะไรข้างหน้า แสงพุ่งออกไปไม่กลับมา แต่ถ้ามีวัตถุ แสงจะ <strong>สะท้อนกลับ</strong> เข้าตัวรับ
        วงจร LM393 จึงดึงขา OUT ลงเป็น <strong>LOW</strong> และไฟบนโมดูลติด ระยะตรวจจับประมาณ 2–30 cm ปรับได้ด้วยตัวปรับสีฟ้า</p>
        <div class="table-wrap"><table class="data">
          <thead><tr><th></th><th>อินฟราเรดสะท้อน</th><th>HC-SR04 (คลื่นเสียง)</th></tr></thead>
          <tbody>
            <tr><td>บอกได้</td><td>มี / ไม่มีวัตถุ</td><td>ระยะทางเป็นเซนติเมตร</td></tr>
            <tr><td>ระยะ</td><td>2–30 cm</td><td>2–400 cm</td></tr>
            <tr><td>ข้อจำกัด</td><td>วัตถุสีดำหรือผิวด้านสะท้อนแสงน้อย จับได้ใกล้กว่า แสงแดดรบกวน</td><td>ผ้านุ่มหรือพื้นผิวเอียงดูดซับ/เบี่ยงเสียง</td></tr>
            <tr><td>การเขียนโปรแกรม</td><td>digitalRead() อย่างเดียว</td><td>ต้องวัดเวลาสะท้อนด้วย pulseIn()</td></tr>
          </tbody>
        </table></div>
        <h2>นับเมื่อ "เพิ่งเริ่มบัง" เท่านั้น</h2>
        <p>ถ้านับทุกครั้งที่อ่านได้ LOW วัตถุชิ้นเดียวที่ค้างอยู่หน้าเซนเซอร์ครึ่งวินาทีจะถูกนับหลายสิบครั้ง
        โปรแกรมจึงจำสถานะรอบก่อนไว้ใน <code>lastBlocked</code> แล้วนับเฉพาะตอน <strong>รอบก่อนไม่บัง แต่รอบนี้บัง</strong>
        เรียกว่าการจับ <strong>ขอบขาขึ้นของเหตุการณ์</strong> (edge detection)</p>`,
    },
    {
      type: "figure",
      caption: "นับ +1 เฉพาะจังหวะที่สถานะเปลี่ยนจาก \"ไม่บัง\" เป็น \"บัง\" ไม่ว่าวัตถุจะค้างอยู่นานเท่าไร",
      svg: `
<svg viewBox="0 0 620 150" width="620" role="img" aria-label="สัญญาณบังและจังหวะที่นับวัตถุ">
  <text x="10" y="48" style="font:600 12px var(--font-mono);fill:var(--text)">blocked</text>
  <polyline fill="none" style="stroke:var(--accent)" stroke-width="3" points="80,60 130,60 130,28 260,28 260,60 340,60 340,28 380,28 380,60 450,60 450,28 560,28 560,60 600,60"/>
  <g style="font:600 12px var(--font-sans);fill:var(--ok)">
    <text x="130" y="96" text-anchor="middle">+1</text><text x="340" y="96" text-anchor="middle">+1</text><text x="450" y="96" text-anchor="middle">+1</text>
  </g>
  <g style="stroke:var(--ok)" stroke-width="2"><line x1="130" y1="66" x2="130" y2="82"/><line x1="340" y1="66" x2="340" y2="82"/><line x1="450" y1="66" x2="450" y2="82"/></g>
  <text x="330" y="132" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">count = 1, 2, 3 — ช่วงที่บังค้างอยู่ไม่ถูกนับซ้ำ</text>
</svg>`,
    },
  ],

  wiring: {
    parts: ["Arduino UNO R3 + สาย USB × 1", "โมดูลอินฟราเรดหลบสิ่งกีดขวาง × 1", "LED เขียว × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์", "กล่องหรือกระดาษสีขาวสำหรับทดสอบ"],
    table: wiringTable,
    warnings: [
      { variant: "tip", title: "ทดสอบด้วยวัตถุหลายสี", html: "<p>ลองยื่นกระดาษสีขาวและสีดำเข้าหาเซนเซอร์ช้า ๆ แล้วจดระยะที่ไฟบนโมดูลเริ่มติด สีดำจะต้องเข้าใกล้กว่ามาก เพราะดูดกลืนอินฟราเรด</p>" },
      { variant: "warn", title: "หันหนีแสงแดดและหลอดไส้", html: "<p>แสงเหล่านี้มีอินฟราเรดมาก ทำให้ OUT เป็น LOW เองได้แม้ไม่มีวัตถุ</p>" },
    ],
  },

  code: {
    filename: "ir_counter.ino",
    source: SOURCE,
    notes: {
      [L("IR_PIN = 2")]: "OUT ของโมดูลเป็น LOW เมื่อพบวัตถุ (active LOW)",
      [L("int count")]: "ตัวนับจำนวนวัตถุ เริ่มที่ 0",
      [L("bool lastBlocked")]: "สถานะของรอบก่อน ใช้หาจังหวะที่ \"เพิ่งเริ่มบัง\"",
      [L("bool blocked")]: "แปลง LOW ให้เป็นความหมายที่อ่านง่าย: blocked = true เมื่อมีวัตถุ",
      [L("digitalWrite(LED_PIN, blocked)")]: "ไฟเขียวติดตลอดที่มีวัตถุบัง",
      [L("if (blocked && !lastBlocked)")]: "รอบนี้บัง <em>และ</em> รอบก่อนไม่บัง = วัตถุชิ้นใหม่เพิ่งมาถึง",
      [L("count++")]: "เพิ่มค่าทีละ 1 (เหมือน count = count + 1)",
      [L("lastBlocked = blocked")]: "จำสถานะไว้เทียบในรอบถัดไป ต้องอยู่นอก if เพื่ออัปเดตทุกรอบ",
      [L("delay(20)")]: "อ่าน 50 ครั้งต่อวินาที เร็วพอสำหรับวัตถุที่ผ่านด้วยมือหรือสายพานช้า ๆ",
    },
  },

  sim: {
    camera: KIT_CAMERA,
    watch: [2, 7],
    inputs: [{ type: "button", part: "ir", gpio: 2, idle: 1, icon: "✋", label: "เอาวัตถุมาบังเซนเซอร์" }],
    circuit,
    labels: { pins: ["D2", "D7", "5V"], parts: { ir: "เซนเซอร์อินฟราเรด", led: "ไฟ" } },
    script: {
      setup: [
        { line: L("Serial.begin"), action: (s) => s.serialBegin(115200) },
        { line: L("pinMode(IR_PIN"), action: (s) => s.pinMode(2, s.INPUT) },
        { line: L("pinMode(LED_PIN"), action: (s) => s.pinMode(7, s.OUTPUT) },
      ],
      loop: [
        { line: L("bool blocked"), action: (s) => { s.vars.blocked = s.digitalRead(2) === s.LOW; } },
        { line: L("digitalWrite(LED_PIN, blocked)"), action: (s) => s.digitalWrite(7, s.vars.blocked ? s.HIGH : s.LOW) },
        { line: L("if (blocked && !lastBlocked)"), action: (s) => (s.vars.blocked && !s.vars.last ? null : "save") },
        { line: L("count++"), action: (s) => { s.vars.count = (s.vars.count ?? 0) + 1; } },
        { line: L('Serial.print("นับได้'), action: (s) => s.serialPrint("นับได้ ") },
        { line: L("Serial.print(count)"), action: (s) => s.serialPrint(s.vars.count) },
        { line: L('" ชิ้น"'), action: (s) => s.serialPrintln(" ชิ้น") },
        { line: L("lastBlocked = blocked"), label: "save", action: (s) => { s.vars.last = s.vars.blocked; } },
        { line: L("delay(20)"), delay: 20 },
      ],
    },
  },

  quiz: {
    questions: [
      { type: "mcq", q: "โมดูลอินฟราเรดหลบสิ่งกีดขวางรู้ได้อย่างไรว่ามีวัตถุ",
        choices: ["รับแสงอินฟราเรดที่สะท้อนกลับจากวัตถุ", "วัดเวลาสะท้อนของคลื่นเสียง", "วัดความร้อนของวัตถุ", "วัดน้ำหนักวัตถุ"], answer: 0,
        explain: "ตัวส่งปล่อยอินฟราเรดออกไป ถ้ามีวัตถุ แสงสะท้อนกลับเข้าตัวรับ" },
      { type: "mcq", q: "วัตถุสีใดที่เซนเซอร์ต้องเข้าใกล้มากที่สุดจึงจะตรวจจับได้",
        choices: ["สีขาว", "สีดำ", "สีเหลือง", "กระจกเงา"], answer: 1,
        explain: "สีดำดูดกลืนอินฟราเรด แสงสะท้อนกลับน้อย" },
      { type: "tf", q: "ขา OUT ของโมดูลในบทนี้เป็น LOW เมื่อพบวัตถุ", answer: true,
        explain: "เป็นแบบ active LOW จึงเขียน blocked = (digitalRead(IR_PIN) == LOW)" },
      { type: "mcq", q: "ถ้าลบเงื่อนไข !lastBlocked ออก เหลือ if (blocked) จะเกิดอะไรขึ้น",
        choices: ["วัตถุที่บังค้างไว้จะถูกนับซ้ำหลายครั้ง", "นับไม่ได้เลย", "LED ไม่ติด", "ไม่มีผลต่างกัน"], answer: 0,
        explain: "ทุกรอบที่ยังบังอยู่จะเข้า if และเพิ่ม count" },
      { type: "mcq", q: "งานใดเหมาะกับ HC-SR04 มากกว่าเซนเซอร์อินฟราเรดในบทนี้",
        choices: ["วัดระดับน้ำในถังเป็นเซนติเมตร", "นับกล่องที่ผ่านสายพาน", "ตรวจว่ามีมือยื่นมาหรือไม่", "หุ่นยนต์หลบกำแพงระยะใกล้"], answer: 0,
        explain: "HC-SR04 บอกระยะเป็นตัวเลขได้ ส่วนเซนเซอร์อินฟราเรดบอกได้แค่ มี/ไม่มี" },
      { type: "tf", q: "บรรทัด lastBlocked = blocked; ต้องอยู่ภายใน if เพื่อให้นับถูกต้อง", answer: false,
        explain: "ต้องอัปเดตทุกรอบ ไม่อย่างนั้นเมื่อวัตถุออกไป lastBlocked จะค้างเป็น true และนับชิ้นถัดไปไม่ได้" },
    ],
  },
};
