// ฉบับ UNO บทที่ 29 — HC-SR04 วัดระยะด้วยคลื่นอัลตราโซนิก (บทเซนเซอร์จากชุดคิต ไม่มีต้นฉบับ ESP32)
// TRIG ขา 7, ECHO ขา 8 (UNO ใช้ 5 V ต่อตรงได้) • LED เขียว/เหลือง/แดง ขา 4/5/6 บอกระยะไกล–กลาง–ใกล้
// วงจร HC-SR04 ยกมาจากบทถังขยะ (บทที่ 11) ส่วน LED ใช้ kitCircuit แบบบทชุดคิต
import smartBin from "./11-smart-bin.js";
import { kitCircuit, lineFinder } from "./kit.js";

const SOURCE = `// บทที่ 29: วัดระยะด้วย HC-SR04 แสดงผลด้วยไฟ 3 ดวง
const int TRIG_PIN = 7;
const int ECHO_PIN = 8;
const int LED_FAR = 4;     // เขียว: ไกลกว่า 30 cm
const int LED_MID = 5;     // เหลือง: 10–30 cm
const int LED_NEAR = 6;    // แดง: ใกล้กว่า 10 cm

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(LED_FAR, OUTPUT);
  pinMode(LED_MID, OUTPUT);
  pinMode(LED_NEAR, OUTPUT);
}

void loop() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);          // ส่งพัลส์ 10 µs สั่งให้วัด
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long duration = pulseIn(ECHO_PIN, HIGH, 30000);  // เวลาไป-กลับ (µs)
  long cm = duration / 58;                // แปลงเป็นเซนติเมตร

  if (duration == 0) {
    Serial.println("ไม่พบวัตถุ (ไกลเกินไป)");
  } else {
    Serial.print("ระยะ = ");
    Serial.print(cm);
    Serial.println(" cm");
  }
  digitalWrite(LED_NEAR, (duration > 0 && cm < 10) ? HIGH : LOW);
  digitalWrite(LED_MID, (cm >= 10 && cm < 30) ? HIGH : LOW);
  digitalWrite(LED_FAR, (cm >= 30 || duration == 0) ? HIGH : LOW);
  delay(200);
}`;
const L = lineFinder(SOURCE);

// วงจร: LED 3 ดวงฝั่ง a–e (kitCircuit) + HC-SR04 ที่ c33–c36 กับสายไฟจากบทที่ 11 (ไม่เอาเซอร์โว)
const kit = kitCircuit({
  modules: [],
  leds: [
    { id: "ledg", pin: 4, row: 3, color: "green" },
    { id: "ledy", pin: 5, row: 8, color: "yellow" },
    { id: "ledr", pin: 6, row: 13, color: "red" },
  ],
  rows: 40,
});
const base = smartBin.sim.circuit;
const US_WIRES = ["vin", "gnd", "usv", "ust", "use", "usg"];
const circuit = {
  ...kit.circuit,
  parts: [...kit.circuit.parts, ...base.parts.filter((p) => p.id === "us").map((p) => ({ ...p }))],
  wires: [
    ...kit.circuit.wires,
    ...base.wires.filter((w) => US_WIRES.includes(w.id)).map((w) => (w.id === "gnd" ? { ...w, id: "gnd_us" } : { ...w })),
  ],
};

export default {
  id: "29",
  board: "uno",
  category: "sensor",
  title: "HC-SR04 วัดระยะด้วยคลื่นอัลตราโซนิก",
  subtitle: "ส่งเสียงความถี่สูงแล้วจับเวลาเสียงสะท้อน แปลงเป็นระยะทาง และแสดงระยะใกล้–กลาง–ไกลด้วยไฟ 3 ดวง",
  icon: "📏",
  duration: 45,
  objectives: [
    "อธิบายหลักการวัดระยะจากเวลาที่เสียงเดินทางไป–กลับได้",
    "ต่อ HC-SR04 กับ UNO และสั่งวัดด้วยพัลส์ TRIG 10 µs ได้",
    "ใช้ pulseIn() วัดความยาวพัลส์ ECHO แล้วแปลงเป็นเซนติเมตรได้",
    "จัดการกรณีวัดไม่ได้ (pulseIn หมดเวลา) และรู้ข้อจำกัดของเซนเซอร์ได้",
  ],

  principle: [
    {
      type: "html",
      html: `
        <h2>วัดระยะด้วยเสียงสะท้อน</h2>
        <p>HC-SR04 มี "ตา" 2 ข้าง ข้างหนึ่งเป็นลำโพง (T) อีกข้างเป็นไมโครโฟน (R) ทำงานที่ความถี่ <strong>40 kHz</strong>
        ซึ่งสูงเกินกว่าหูคนจะได้ยิน ขั้นตอนการวัดหนึ่งครั้ง:</p>
        <ol>
          <li>บอร์ดส่งพัลส์ HIGH ยาว 10 µs เข้าขา <strong>TRIG</strong> เพื่อสั่งให้วัด</li>
          <li>เซนเซอร์ยิงเสียง 40 kHz ออกไป 8 ลูก แล้วตั้งขา <strong>ECHO</strong> เป็น HIGH</li>
          <li>เมื่อเสียงชนวัตถุแล้วสะท้อนกลับมาถึงไมโครโฟน ขา ECHO กลับเป็น LOW</li>
          <li>บอร์ดวัดว่า ECHO เป็น HIGH นานกี่ไมโครวินาทีด้วย <code>pulseIn()</code> = เวลาที่เสียงเดินทาง <strong>ไป–กลับ</strong></li>
        </ol>
        <h2>แปลงเวลาเป็นระยะทาง</h2>
        <p>เสียงเดินทางในอากาศราว 343 m/s = <strong>0.0343 cm/µs</strong> และเวลาที่วัดได้เป็นระยะไป–กลับ จึงต้องหารด้วย 2:</p>
        <p style="text-align:center;font:600 16px var(--font-mono)">ระยะ (cm) = เวลา (µs) × 0.0343 ÷ 2 ≈ เวลา ÷ 58</p>
        <p>ตัวอย่าง: ECHO เป็น HIGH นาน 1160 µs → 1160 ÷ 58 = 20 cm</p>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>ขา</th><th>ต่อกับ UNO</th><th>หน้าที่</th></tr></thead>
          <tbody>
            <tr><td class="pin">VCC</td><td>5V</td><td>ไฟเลี้ยง 5 V</td></tr>
            <tr><td class="pin">TRIG</td><td>7</td><td>รับพัลส์สั่งวัด (เอาต์พุตจากบอร์ด)</td></tr>
            <tr><td class="pin">ECHO</td><td>8</td><td>ส่งพัลส์ที่ยาวเท่ากับเวลาไป–กลับ (อินพุตของบอร์ด)</td></tr>
            <tr><td class="pin">GND</td><td>GND</td><td>กราวด์</td></tr>
          </tbody>
        </table></div>
        <p style="margin-top:14px">UNO ทำงานที่ 5 V เท่ากับ HC-SR04 จึงต่อขา ECHO เข้าบอร์ดได้โดยตรง (ESP32 ต้องใช้วงจรแบ่งแรงดัน)</p>`,
    },
    {
      type: "figure",
      caption: "จังหวะสัญญาณ: พัลส์ TRIG 10 µs สั่งวัด แล้ว ECHO เป็น HIGH นานเท่ากับเวลาที่เสียงเดินทางไป–กลับ",
      svg: `
<svg viewBox="0 0 620 210" width="620" role="img" aria-label="แผนภาพจังหวะสัญญาณ TRIG และ ECHO ของ HC-SR04">
  <g style="font:600 13px var(--font-mono);fill:var(--text)">
    <text x="20" y="56">TRIG</text><text x="20" y="116">เสียง</text><text x="20" y="176">ECHO</text>
  </g>
  <polyline fill="none" style="stroke:var(--accent)" stroke-width="2.5" points="80,62 140,62 140,36 165,36 165,62 600,62"/>
  <text x="152" y="28" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">10 µs</text>
  <g style="stroke:var(--text-2)" stroke-width="2">
    <path d="M170,112 l4,-10 l4,20 l4,-20 l4,20 l4,-20 l4,20 l4,-20 l4,20 l4,-10" fill="none"/>
    <path d="M470,112 l4,-6 l4,12 l4,-12 l4,12 l4,-12 l4,12 l4,-6" fill="none"/>
  </g>
  <text x="190" y="140" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">ส่ง 8 ลูก 40 kHz</text>
  <text x="485" y="140" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">เสียงสะท้อนกลับ</text>
  <polyline fill="none" style="stroke:#30a46c" stroke-width="2.5" points="80,182 220,182 220,156 470,156 470,182 600,182"/>
  <line x1="220" y1="196" x2="470" y2="196" style="stroke:var(--text-3)" marker-start="url(#a29)" marker-end="url(#a29)"/>
  <defs><marker id="a29" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--text-3)"/></marker></defs>
  <text x="345" y="150" text-anchor="middle" style="font:600 12px var(--font-sans);fill:var(--text)">pulseIn(ECHO_PIN, HIGH) = เวลาไป–กลับ</text>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>เมื่อวัดไม่ได้</h2>
        <p>ถ้าไม่มีวัตถุสะท้อนเสียงกลับมา <code>pulseIn(ECHO_PIN, HIGH, 30000)</code> จะรอไม่เกิน 30000 µs (ราว 5 เมตรไป–กลับ)
        แล้วคืนค่า <strong>0</strong> โปรแกรมจึงต้องตรวจ <code>duration == 0</code> ก่อน ไม่งั้นจะเข้าใจผิดว่ามีวัตถุอยู่ที่ 0 cm
        บทนี้ถือว่าวัดไม่ได้ = ไกล จึงเปิดไฟเขียว</p>
        <h2>ข้อจำกัดที่ต้องรู้</h2>
        <ul>
          <li>วัดได้ราว <strong>2–400 cm</strong> ใกล้กว่า 2 cm เสียงสะท้อนกลับเร็วเกินจนจับไม่ทัน</li>
          <li>มุมรับราว 15° วัตถุที่อยู่เยื้องไปด้านข้างอาจมองไม่เห็น</li>
          <li>ผิวนุ่ม (ผ้า ฟองน้ำ) ดูดซับเสียง และผิวเอียงสะท้อนเสียงไปทางอื่น ทำให้ค่ากระโดดหรือเป็น 0</li>
          <li>ควรเว้นระหว่างการวัดแต่ละครั้งอย่างน้อย 60 ms ไม่งั้นเสียงสะท้อนรอบก่อนจะปนเข้ามา</li>
        </ul>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "นำไปใช้ต่อ",
      html: "<p>บทที่ 11 ใช้ระยะที่วัดได้สั่งเซอร์โวเปิดฝาถังขยะ และบทที่ 28 ใช้ตรวจรถหน้าไม้กั้นที่จอดรถ ทั้งสองบทใช้ฟังก์ชันวัดระยะชุดเดียวกับบทนี้</p>",
    },
  ],

  wiring: {
    parts: ["Arduino UNO R3 + สาย USB × 1", "HC-SR04 × 1", "LED เขียว / เหลือง / แดง อย่างละ 1", "ตัวต้านทาน 220 Ω × 3", "เบรดบอร์ด × 1", "สายจัมเปอร์ผู้–ผู้", "ไม้บรรทัด หรือตลับเมตร"],
    table: [
      ...kit.wiringTable,
      ...smartBin.wiring.table.filter((r) => !/เซอร์โว|j24|j25|แถว 40/.test(`${r.device} ${r.pin} ${r.to}`)),
    ],
    warnings: [
      { variant: "warn", title: "อย่าสลับ VCC กับ GND", html: "<p>HC-SR04 เสียทันทีถ้าต่อไฟกลับขั้ว อ่านชื่อขาที่พิมพ์บนแผ่นให้ดี ลำดับปกติคือ VCC, TRIG, ECHO, GND จากซ้ายไปขวาเมื่อหันลำโพงออกจากตัว</p>" },
      { variant: "tip", title: "ทดสอบด้วยไม้บรรทัด", html: "<p>วางหนังสือหรือกล่องแข็งตั้งตรงห่างจากเซนเซอร์ 10, 20 และ 30 cm แล้วเทียบกับค่าใน Serial Monitor ถ้าคลาดเคลื่อนเกิน 1–2 cm ให้ตรวจว่าวัตถุตั้งฉากกับเซนเซอร์หรือไม่</p>" },
    ],
  },

  code: {
    filename: "hc_sr04_distance.ino",
    source: SOURCE,
    notes: {
      [L("TRIG_PIN = 7")]: "TRIG เป็นเอาต์พุตจากบอร์ด ใช้ขาดิจิทัลใดก็ได้",
      [L("ECHO_PIN = 8")]: "ECHO เป็นอินพุต UNO รับ 5 V ได้ ต่อตรงไม่ต้องแบ่งแรงดัน",
      [L("digitalWrite(TRIG_PIN, LOW);", 1)]: "ดึง TRIG ลงก่อนสั้น ๆ ให้แน่ใจว่าพัลส์ที่ส่งต่อไปเริ่มจาก LOW",
      [L("digitalWrite(TRIG_PIN, HIGH)")]: "พัลส์ HIGH อย่างน้อย 10 µs = สั่งให้เซนเซอร์ยิงเสียง",
      [L("long duration")]: "<code>pulseIn()</code> รอให้ ECHO เป็น HIGH แล้วจับเวลาจนกลับเป็น LOW (µs) อาร์กิวเมนต์ที่ 3 = รอไม่เกิน 30 ms ถ้าเกินคืนค่า 0",
      [L("long cm")]: "หาร 58 = คูณ 0.0343 (ความเร็วเสียง cm/µs) แล้วหาร 2 (ไป–กลับ)",
      [L("if (duration == 0)")]: "0 = ไม่มีเสียงสะท้อนกลับในเวลาที่กำหนด ไม่ใช่วัตถุอยู่ที่ 0 cm",
      [L("digitalWrite(LED_NEAR")]: "ใกล้กว่า 10 cm ไฟแดงติด (ต้องตรวจ duration > 0 ด้วย เพราะวัดไม่ได้ก็ได้ cm = 0)",
      [L("digitalWrite(LED_MID")]: "10–29 cm ไฟเหลืองติด",
      [L("digitalWrite(LED_FAR")]: "30 cm ขึ้นไป หรือวัดไม่ได้ ไฟเขียวติด",
      [L("delay(200)")]: "เว้นอย่างน้อย 60 ms ระหว่างการวัด ไม่ให้เสียงสะท้อนรอบก่อนปน",
    },
  },

  sim: {
    camera: { position: [20, 247.5, 209.5], target: [-6, 0, 4] },
    watch: [7, 8, 4, 5, 6],
    inputs: [{
      type: "slider", part: "us", gpio: 8, label: "✋ ระยะวัตถุ (600 = ไม่มีวัตถุ)", min: 2, max: 600, value: 50, unit: "cm",
      toInput: (v) => ({ pulseUs: v >= 517 ? 0 : v * 58 }), toPart: (v) => Math.min(v, 400),
    }],
    circuit,
    labels: { pins: ["D7", "D8", "D4", "D5", "D6", "5V"], parts: { us: "HC-SR04", ledg: "ไกล", ledy: "กลาง", ledr: "ใกล้" } },
    script: {
      setup: [
        { line: L("Serial.begin"), action: (s) => s.serialBegin(115200) },
        { line: L("pinMode(TRIG_PIN"), action: (s) => s.pinMode(7, s.OUTPUT) },
        { line: L("pinMode(ECHO_PIN"), action: (s) => s.pinMode(8, s.INPUT) },
        { line: L("pinMode(LED_FAR"), action: (s) => s.pinMode(4, s.OUTPUT) },
        { line: L("pinMode(LED_MID"), action: (s) => s.pinMode(5, s.OUTPUT) },
        { line: L("pinMode(LED_NEAR"), action: (s) => s.pinMode(6, s.OUTPUT) },
      ],
      loop: [
        { line: L("digitalWrite(TRIG_PIN, LOW);", 1), action: (s) => s.digitalWrite(7, s.LOW) },
        { line: L("delayMicroseconds(2)"), action: (s) => s.delayMicroseconds(2) },
        { line: L("digitalWrite(TRIG_PIN, HIGH)"), action: (s) => s.digitalWrite(7, s.HIGH) },
        { line: L("delayMicroseconds(10)"), action: (s) => s.delayMicroseconds(10) },
        { line: L("digitalWrite(TRIG_PIN, LOW);", 2), action: (s) => s.digitalWrite(7, s.LOW) },
        { line: L("long duration"), action: (s) => { s.vars.duration = s.pulseIn(8); s.delayMicroseconds(s.vars.duration || 30000); } },
        { line: L("long cm"), action: (s) => { s.vars.cm = Math.trunc(s.vars.duration / 58); } },
        { line: L("if (duration == 0)"), action: (s) => (s.vars.duration === 0 ? null : "print") },
        { line: L("ไม่พบวัตถุ"), action: (s) => { s.serialPrintln("ไม่พบวัตถุ (ไกลเกินไป)"); return "leds"; } },
        { line: L('Serial.print("ระยะ'), label: "print", action: (s) => s.serialPrint("ระยะ = ") },
        { line: L("Serial.print(cm)"), action: (s) => s.serialPrint(s.vars.cm) },
        { line: L('Serial.println(" cm")'), action: (s) => s.serialPrintln(" cm") },
        { line: L("digitalWrite(LED_NEAR"), label: "leds", action: (s) => s.digitalWrite(6, s.vars.duration > 0 && s.vars.cm < 10 ? s.HIGH : s.LOW) },
        { line: L("digitalWrite(LED_MID"), action: (s) => s.digitalWrite(5, s.vars.cm >= 10 && s.vars.cm < 30 ? s.HIGH : s.LOW) },
        { line: L("digitalWrite(LED_FAR"), action: (s) => s.digitalWrite(4, s.vars.cm >= 30 || s.vars.duration === 0 ? s.HIGH : s.LOW) },
        { line: L("delay(200)"), delay: 200 },
      ],
    },
  },

  quiz: {
    questions: [
      { type: "mcq", q: "ECHO เป็น HIGH นาน 1160 µs วัตถุอยู่ห่างประมาณเท่าใด",
        choices: ["10 cm", "20 cm", "58 cm", "116 cm"], answer: 1,
        explain: "ระยะ ≈ เวลา ÷ 58 = 1160 ÷ 58 = 20 cm" },
      { type: "mcq", q: "ทำไมสูตรต้องหารด้วย 2 (เวลา × 0.0343 ÷ 2)",
        choices: ["เพราะเซนเซอร์มีลำโพง 2 ตัว", "เพราะเวลาที่วัดได้เป็นระยะไป–กลับ", "เพราะใช้ไฟ 5 V", "เพื่อแปลงเมตรเป็นเซนติเมตร"], answer: 1,
        explain: "เสียงเดินทางไปถึงวัตถุแล้วสะท้อนกลับ ระยะถึงวัตถุจึงเป็นครึ่งหนึ่งของระยะที่เสียงเดินทาง" },
      { type: "mcq", q: "บอร์ดสั่งให้ HC-SR04 เริ่มวัดได้อย่างไร",
        choices: ["อ่านค่าขา ECHO ด้วย analogRead()", "ส่งพัลส์ HIGH ยาว 10 µs เข้าขา TRIG", "จ่ายไฟเข้าขา VCC ค้างไว้", "ส่งข้อความผ่าน Serial"], answer: 1,
        explain: "พัลส์ TRIG 10 µs คือคำสั่งให้เซนเซอร์ยิงเสียง 40 kHz ออกไป" },
      { type: "tf", q: "ถ้า pulseIn() คืนค่า 0 แปลว่ามีวัตถุอยู่ชิดเซนเซอร์ที่ระยะ 0 cm", answer: false,
        explain: "0 แปลว่ารอเกินเวลาที่กำหนด (30 ms) โดยไม่มีเสียงสะท้อนกลับ คือไม่พบวัตถุหรือไกลเกินไป" },
      { type: "mcq", q: "วัตถุชนิดใดที่ HC-SR04 วัดระยะได้ยากที่สุด",
        choices: ["กล่องกระดาษแข็งตั้งตรง", "ผนังห้อง", "หมอนหรือผ้านุ่ม", "หนังสือเล่มหนา"], answer: 2,
        explain: "ผิวนุ่มดูดซับเสียง เสียงสะท้อนกลับมาน้อยจนเซนเซอร์จับไม่ได้หรือค่ากระโดด" },
      { type: "mcq", q: "ถ้าระยะที่วัดได้เป็น 15 cm ไฟดวงใดติด",
        choices: ["เขียว", "เหลือง", "แดง", "ติดทั้ง 3 ดวง"], answer: 1,
        explain: "15 อยู่ในช่วง 10–29 cm จึงเข้าเงื่อนไข cm >= 10 && cm < 30 ของไฟเหลืองเท่านั้น" },
    ],
  },
};
