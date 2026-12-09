// ฉบับ UNO บทที่ 29 — โครงงาน: ที่จอดรถอัจฉริยะ (บทโครงงานวันที่ 2 ของการอบรม ไม่มีต้นฉบับ ESP32)
// HC-SR04 ทางเข้า (TRIG 7, ECHO 8) → เซอร์โวไม้กั้นขา 9 • IR ทางออกขา 2 นับรถออก • LED ว่าง ขา 5 / เต็ม ขา 6
// วงจรต่อยอดจากบทถังขยะ (บทที่ 11) แล้วเพิ่มโมดูล IR กับ LED 2 ดวงแบบบทชุดคิต
import smartBin from "./11-smart-bin.js";
import { kitCircuit, lineFinder } from "./kit.js";

const SOURCE = `// บทที่ 29: ที่จอดรถอัจฉริยะ
#include <Servo.h>

const int TRIG_PIN = 7;        // HC-SR04 ทางเข้า
const int ECHO_PIN = 8;
const int SERVO_PIN = 9;       // เซอร์โวไม้กั้น
const int EXIT_IR_PIN = 2;     // IR ทางออก: LOW = มีรถบัง
const int LED_FREE = 5;        // เขียว: ยังมีที่ว่าง
const int LED_FULL = 6;        // แดง: เต็ม
const int CAPACITY = 3;        // จำนวนช่องจอด
const int CAR_DISTANCE = 10;   // ใกล้กว่านี้ (cm) = มีรถรอหน้าไม้กั้น
const int GATE_CLOSED = 0;
const int GATE_OPEN = 90;

Servo gate;
int cars = 0;                  // รถที่จอดอยู่ตอนนี้
bool lastExit = false;         // IR ทางออกถูกบังในรอบก่อนหรือไม่

enum State { WAIT_CAR, GATE_UP };
State state = WAIT_CAR;
unsigned long clearSince = 0;  // เวลาล่าสุดที่ยังเห็นรถใต้ไม้กั้น

long readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long duration = pulseIn(ECHO_PIN, HIGH, 30000);
  return duration / 58;
}

void showStatus() {
  bool full = cars >= CAPACITY;
  digitalWrite(LED_FREE, full ? LOW : HIGH);
  digitalWrite(LED_FULL, full ? HIGH : LOW);
  Serial.print("ที่ว่าง: ");
  Serial.print(CAPACITY - cars);
  Serial.print(" / ");
  Serial.println(CAPACITY);
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(EXIT_IR_PIN, INPUT_PULLUP);   // ใช้ได้ทั้งโมดูล IR และปุ่มกดใน Wokwi
  pinMode(LED_FREE, OUTPUT);
  pinMode(LED_FULL, OUTPUT);
  gate.attach(SERVO_PIN, 500, 2400);
  gate.write(GATE_CLOSED);
  showStatus();
}

void loop() {
  long cm = readDistanceCm();
  bool carAtGate = cm > 0 && cm < CAR_DISTANCE;

  switch (state) {
    case WAIT_CAR:
      if (carAtGate && cars < CAPACITY) {
        gate.write(GATE_OPEN);
        Serial.println("รถเข้า: ยกไม้กั้น");
        clearSince = millis();
        state = GATE_UP;
      }
      break;
    case GATE_UP:
      if (carAtGate) {
        clearSince = millis();            // รถยังอยู่ใต้ไม้กั้น เริ่มนับใหม่
      } else if (millis() - clearSince > 2000) {
        gate.write(GATE_CLOSED);          // รถพ้นไปแล้ว 2 วินาที
        cars++;
        showStatus();
        state = WAIT_CAR;
      }
      break;
  }

  bool exitBlocked = digitalRead(EXIT_IR_PIN) == LOW;
  if (exitBlocked && !lastExit && cars > 0) {   // เพิ่งเริ่มบัง = รถ 1 คันออก
    cars--;
    Serial.println("รถออก");
    showStatus();
  }
  lastExit = exitBlocked;
  delay(100);
}`;
const L = lineFinder(SOURCE);

// วงจร: เริ่มจากวงจรถังขยะ (HC-SR04 c33–c36, เซอร์โว h24–h26 ไฟจากราง) แล้วเพิ่มโมดูล IR + LED จาก kitCircuit
const base = smartBin.sim.circuit;
const kit = kitCircuit({
  modules: [{ id: "ir", variant: "obstacle", name: "โมดูล IR ทางออก", row: 16,
    pinNames: ["VCC", "GND", "OUT"], pins: ["5V", "GND2", "D2"] }],
  leds: [
    { id: "ledg", pin: 5, row: 3, color: "green" },
    { id: "ledr", pin: 6, row: 8, color: "red" },
  ],
  rows: 40,
});
const circuit = {
  ...kit.circuit,
  parts: [
    ...kit.circuit.parts,
    ...base.parts.map((p) => (p.id === "sv" ? { ...p, bin: false, gate: true } : { ...p })),
  ],
  wires: [...kit.circuit.wires, ...base.wires.map((w) => (w.id === "gnd" ? { ...w, id: "gnd_us" } : { ...w }))],
};

export default {
  id: "29",
  board: "uno",
  category: "project",
  title: "โครงงาน: ที่จอดรถอัจฉริยะ",
  subtitle: "รวม HC-SR04 เซอร์โว IR และ LED เป็นระบบไม้กั้นอัตโนมัติที่นับช่องจอดว่าง ด้วย state machine",
  icon: "🅿️",
  duration: 180,
  objectives: [
    "รวมเซนเซอร์และตัวขับหลายชนิดจากบทก่อนหน้าเป็นระบบเดียวได้",
    "ใช้ state machine แยกจังหวะ รอรถ → ยกไม้กั้น → รอรถผ่าน → ปิด ได้",
    "นับรถเข้า–ออกด้วยการตรวจขอบสัญญาณ แล้วคำนวณช่องจอดว่างได้",
    "ทดสอบระบบทีละส่วน และปรับค่าคงที่ให้เข้ากับแบบจำลองลานจอดของกลุ่มได้",
  ],

  principle: [
    {
      type: "html",
      html: `
        <h2>ภาพรวมของระบบ</h2>
        <p>ลานจอดจำลองมี <strong>ทางเข้า</strong> และ <strong>ทางออก</strong> แยกกัน และมีช่องจอดจำกัด (<code>CAPACITY</code>)</p>
        <ul>
          <li><strong>ทางเข้า:</strong> HC-SR04 วัดระยะรถหน้าไม้กั้น ถ้าใกล้กว่า 10 cm และยังมีที่ว่าง เซอร์โวยกไม้กั้นขึ้น</li>
          <li><strong>ปิดไม้กั้น:</strong> รอจนเซนเซอร์ไม่เห็นรถต่อเนื่อง 2 วินาที (รถผ่านไปแล้ว) จึงปิด แล้วนับรถเพิ่ม 1 คัน</li>
          <li><strong>ทางออก:</strong> โมดูล IR ตรวจรถที่ผ่าน นับรถลด 1 คันตอนเริ่มบัง</li>
          <li><strong>แสดงผล:</strong> LED เขียว = ยังมีที่ว่าง, LED แดง = เต็ม (ไม้กั้นไม่ยก) และพิมพ์จำนวนช่องว่างทาง Serial Monitor</li>
        </ul>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>อุปกรณ์</th><th>ขา UNO</th><th>มาจากบท</th></tr></thead>
          <tbody>
            <tr><td>HC-SR04 (TRIG / ECHO)</td><td>7 / 8</td><td>บทที่ 28 HC-SR04 และบทที่ 11 ถังขยะอัตโนมัติ</td></tr>
            <tr><td>เซอร์โว SG90 + ไม้กั้น</td><td>9</td><td>บทที่ 10 Servo</td></tr>
            <tr><td>โมดูล IR (OUT)</td><td>2</td><td>บทที่ 25 อินฟราเรด (หลักเดียวกับปุ่มบทที่ 6)</td></tr>
            <tr><td>LED เขียว / แดง</td><td>5 / 6</td><td>บทที่ 4 ไฟกะพริบ</td></tr>
          </tbody>
        </table></div>`,
    },
    {
      type: "figure",
      caption: "state machine ของไม้กั้นทางเข้า: ทำงานแยกจากการนับรถที่ทางออก ซึ่งตรวจทุกรอบ loop",
      svg: `
<svg viewBox="0 0 620 200" width="620" role="img" aria-label="แผนภาพสถานะ WAIT_CAR และ GATE_UP">
  <defs><marker id="a29" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--text-2)"/></marker></defs>
  <rect x="40" y="70" width="170" height="64" rx="32" style="fill:var(--surface-2);stroke:var(--accent)" stroke-width="2"/>
  <text x="125" y="98" text-anchor="middle" style="font:600 14px var(--font-mono);fill:var(--text)">WAIT_CAR</text>
  <text x="125" y="118" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">ไม้กั้นปิด 0°</text>
  <rect x="410" y="70" width="170" height="64" rx="32" style="fill:var(--surface-2);stroke:var(--accent)" stroke-width="2"/>
  <text x="495" y="98" text-anchor="middle" style="font:600 14px var(--font-mono);fill:var(--text)">GATE_UP</text>
  <text x="495" y="118" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">ไม้กั้นยก 90°</text>
  <path d="M190,74 C260,30 360,30 430,74" fill="none" style="stroke:var(--text-2)" stroke-width="2" marker-end="url(#a29)"/>
  <text x="310" y="34" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text)">มีรถ &lt; 10 cm และ cars &lt; CAPACITY</text>
  <path d="M430,130 C360,174 260,174 190,130" fill="none" style="stroke:var(--text-2)" stroke-width="2" marker-end="url(#a29)"/>
  <text x="310" y="190" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text)">ไม่เห็นรถนาน 2 วินาที → ปิด, cars++</text>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>ทำไมต้องรอ 2 วินาที</h2>
        <p>ถ้าปิดไม้กั้นทันทีที่เซนเซอร์ไม่เห็นรถ ไม้กั้นอาจฟาดลงบนรถที่ยังผ่านไม่พ้น หรือค่าระยะที่กระโดดเพียงครั้งเดียวก็ทำให้ปิดเร็วเกินไป
        โปรแกรมจึงจดเวลาล่าสุดที่ยังเห็นรถไว้ใน <code>clearSince</code> และปิดเมื่อ <code>millis() - clearSince &gt; 2000</code>
        ระหว่างรอ <code>loop()</code> ยังวนอยู่ จึงยังนับรถที่ทางออกได้ ไม่ต้องหยุดทั้งระบบด้วย <code>delay(2000)</code></p>
        <h2>นับรถออกด้วยขอบสัญญาณ</h2>
        <p>รถ 1 คันบังเซนเซอร์ IR อยู่หลายรอบ loop ถ้าลด <code>cars</code> ทุกรอบที่เห็น LOW ตัวเลขจะติดลบทันที
        จึงลดเฉพาะรอบที่ <strong>เพิ่งเริ่มบัง</strong> (<code>exitBlocked &amp;&amp; !lastExit</code>) แบบเดียวกับการกดปุ่มสลับรีเลย์ในบทที่ 17</p>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "ฝึกใน Wokwi ก่อนต่อจริง",
      html: "<p>Wokwi ไม่มีโมดูล IR ให้ใช้ <strong>ปุ่มกดต่อขา 2 ลง GND</strong> แทน กดปุ่ม = มีรถผ่านทางออก โค้ดตั้งขา 2 เป็น <code>INPUT_PULLUP</code> ไว้แล้ว จึงใช้ได้ทั้งปุ่มและโมดูล IR จริงโดยไม่ต้องแก้ ส่วน HC-SR04 ใน Wokwi ให้คลิกที่ตัวเซนเซอร์แล้วเลื่อนแถบระยะ</p>",
    },
    {
      type: "callout",
      variant: "info",
      title: "งานต่อยอด (สำหรับกลุ่มที่เสร็จเร็ว)",
      html: `<ul style="margin:0;padding-left:1.2em">
        <li>ไฟลานจอด: เพิ่ม LDR (บทที่ 8) เปิด LED ส่องสว่างเมื่อมืด</li>
        <li>ปุ่มเจ้าหน้าที่ (บทที่ 6): กดเพื่อยกไม้กั้นเองแม้ที่จอดเต็ม</li>
        <li>ไฟเหลืองกะพริบด้วย <code>millis()</code> (บทที่ 12) ระหว่างไม้กั้นยกค้าง</li>
        <li>ไม้กั้นทางออก: เพิ่มเซอร์โวตัวที่ 2 ยกเมื่อ IR เห็นรถ</li>
      </ul>`,
    },
  ],

  wiring: {
    parts: [
      "Arduino UNO R3 + สาย USB × 1", "HC-SR04 × 1", "เซอร์โว SG90 × 1 (ติดไม้ไอศกรีมเป็นไม้กั้น)",
      "โมดูล IR หลบสิ่งกีดขวาง × 1", "LED เขียว / แดง อย่างละ 1", "ตัวต้านทาน 220 Ω × 2",
      "เบรดบอร์ด × 1", "สายจัมเปอร์ผู้–ผู้ และผู้–เมีย", "กล่องกระดาษทำลานจอด + รถของเล่น",
    ],
    table: [
      ...kit.wiringTable,
      ...smartBin.wiring.table,
    ],
    warnings: [
      { variant: "tip", title: "ทดสอบทีละส่วน", html: "<p>อย่าต่อครบแล้วค่อยลอง ให้ต่อและทดสอบตามลำดับ: LED 2 ดวง → HC-SR04 (ดูระยะใน Serial Monitor) → เซอร์โว → IR แต่ละขั้นอัปโหลดโค้ดของบทเดิมทดสอบก่อนได้</p>" },
      { variant: "warn", title: "เซอร์โวกระชากไฟ", html: "<p>ถ้าบอร์ดรีเซ็ตเองหรือระยะที่วัดได้กระโดดตอนไม้กั้นขยับ ให้เปลี่ยนสาย USB หรือใช้ไฟ 5 V แยกให้เซอร์โว โดยต่อ GND ร่วมกับบอร์ด</p>" },
      { variant: "tip", title: "ปรับระยะ IR", html: "<p>หมุนตัวปรับสีฟ้าบนโมดูล IR จนไฟบนโมดูลติดเฉพาะตอนรถของเล่นผ่าน รถสีดำสะท้อนแสงน้อย ต้องผ่านใกล้กว่า</p>" },
    ],
  },

  code: {
    filename: "smart_parking.ino",
    source: SOURCE,
    notes: {
      [L("CAPACITY = 3")]: "จำนวนช่องจอดของลานจำลอง ปรับตามแบบของกลุ่ม",
      [L("CAR_DISTANCE = 10")]: "รถของเล่นอยู่ใกล้กว่า 10 cm = มารอหน้าไม้กั้น ปรับตามระยะที่ติดเซนเซอร์",
      [L("int cars = 0")]: "ตัวนับรถในลาน ใช้คำนวณช่องว่าง = CAPACITY − cars",
      [L("enum State")]: "2 สถานะของไม้กั้นทางเข้า เหมือนไฟจราจรในบทที่ 13",
      [L("unsigned long clearSince")]: "ต้องเป็น <code>unsigned long</code> เพราะเก็บค่าจาก <code>millis()</code>",
      [L("long readDistanceCm")]: "ฟังก์ชันวัดระยะเดียวกับบทที่ 11 ทุกบรรทัด",
      [L("void showStatus")]: "รวมการอัปเดตไฟและการพิมพ์ไว้ที่เดียว เรียกทุกครั้งที่จำนวนรถเปลี่ยน",
      [L("INPUT_PULLUP);")]: "โมดูล IR มีตัวดึงขึ้นอยู่แล้ว เปิด pull-up ภายในซ้ำก็ไม่เสียหาย และทำให้ใช้ปุ่มแทนใน Wokwi ได้",
      [L("bool carAtGate")]: "<code>cm &gt; 0</code> กันค่า 0 ตอนวัดไม่ได้ (pulseIn หมดเวลา)",
      [L("if (carAtGate && cars < CAPACITY)")]: "ยกไม้กั้นเฉพาะเมื่อมีรถและยังไม่เต็ม ถ้าเต็มจะรออยู่ใน WAIT_CAR",
      [L("clearSince = millis();            //")]: "ยังเห็นรถอยู่ → เลื่อนเวลาเริ่มนับออกไปเรื่อย ๆ",
      [L("millis() - clearSince > 2000")]: "ไม่เห็นรถติดต่อกันเกิน 2 วินาที จึงปิด ระหว่างนี้ loop ยังวนตรวจทางออกได้",
      [L("cars++")]: "นับรถเข้าตอนปิดไม้กั้น (รถผ่านเข้าไปแล้วจริง)",
      [L("bool exitBlocked")]: "IR ให้ LOW เมื่อมีวัตถุบัง",
      [L("if (exitBlocked && !lastExit")]: "<strong>ขอบสัญญาณ:</strong> รอบนี้บัง แต่รอบก่อนยังไม่บัง = รถคันใหม่เพิ่งมาถึง และกันตัวนับติดลบด้วย <code>cars &gt; 0</code>",
      [L("delay(100)")]: "อ่านทุก 0.1 วินาที เร็วพอสำหรับรถของเล่น และช่วยกันสัญญาณเด้งของปุ่มใน Wokwi",
    },
  },

  sim: {
    camera: { position: [20, 260, 220], target: [-4, 0, 8] },
    watch: [8, 9, 2, 5, 6],
    script: {
      lineTime: 1,
      setup: [
        { line: L("Serial.begin"), action: (s) => { s.serialBegin(115200); Object.assign(s.vars, { cars: 0, lastExit: false, state: "WAIT_CAR", clearSince: 0 }); } },
        { line: L("pinMode(TRIG_PIN"), action: (s) => s.pinMode(7, s.OUTPUT) },
        { line: L("pinMode(ECHO_PIN"), action: (s) => s.pinMode(8, s.INPUT) },
        { line: L("pinMode(EXIT_IR_PIN"), action: (s) => s.pinMode(2, s.INPUT_PULLUP) },
        { line: L("pinMode(LED_FREE"), action: (s) => s.pinMode(5, s.OUTPUT) },
        { line: L("pinMode(LED_FULL"), action: (s) => s.pinMode(6, s.OUTPUT) },
        { line: L("gate.attach"), action: (s) => s.servoAttach(9) },
        { line: L("gate.write(GATE_CLOSED);", 1), action: (s) => s.servoWrite(9, 0) },
        { line: L("showStatus();", 1), action: (s) => { s.vars.ret = "setupEnd"; return "status"; } },
        { line: L("showStatus();", 1), label: "setupEnd", action: () => "loopStart" },
      ],
      loop: [
        // readDistanceCm()
        { line: L("long cm = readDistanceCm"), label: "loopStart" },
        { line: L("digitalWrite(TRIG_PIN, LOW);", 1), action: (s) => s.digitalWrite(7, s.LOW) },
        { line: L("delayMicroseconds(2)"), action: (s) => s.delayMicroseconds(2) },
        { line: L("digitalWrite(TRIG_PIN, HIGH)"), action: (s) => s.digitalWrite(7, s.HIGH) },
        { line: L("delayMicroseconds(10)"), action: (s) => s.delayMicroseconds(10) },
        { line: L("digitalWrite(TRIG_PIN, LOW);", 2), action: (s) => s.digitalWrite(7, s.LOW) },
        { line: L("long duration"), action: (s) => { s.vars.duration = s.pulseIn(8); s.delayMicroseconds(s.vars.duration); } },
        { line: L("return duration / 58"), action: (s) => { s.vars.cm = Math.trunc(s.vars.duration / 58); } },
        { line: L("bool carAtGate"), action: (s) => { s.vars.carAtGate = s.vars.cm > 0 && s.vars.cm < 10; } },
        { line: L("switch (state)"), action: (s) => (s.vars.state === "WAIT_CAR" ? null : "gateUp") },
        // case WAIT_CAR
        { line: L("if (carAtGate && cars < CAPACITY)"), action: (s) => (s.vars.carAtGate && s.vars.cars < 3 ? null : "exit") },
        { line: L("gate.write(GATE_OPEN)"), action: (s) => s.servoWrite(9, 90) },
        { line: L("รถเข้า: ยกไม้กั้น"), action: (s) => s.serialPrintln("รถเข้า: ยกไม้กั้น") },
        { line: L("clearSince = millis();", 1), action: (s) => { s.vars.clearSince = s.millis(); } },
        { line: L("state = GATE_UP"), action: (s) => { s.vars.state = "GATE_UP"; return "exit"; } },
        // case GATE_UP
        { line: L("if (carAtGate) {"), label: "gateUp", action: (s) => (s.vars.carAtGate ? null : "elapsed") },
        { line: L("clearSince = millis();", 2), action: (s) => { s.vars.clearSince = s.millis(); return "exit"; } },
        { line: L("millis() - clearSince > 2000"), label: "elapsed", action: (s) => (s.millis() - s.vars.clearSince > 2000 ? null : "exit") },
        { line: L("gate.write(GATE_CLOSED);", 2), action: (s) => s.servoWrite(9, 0) },
        { line: L("cars++"), action: (s) => { s.vars.cars++; } },
        { line: L("showStatus();", 2), action: (s) => { s.vars.ret = "afterIn"; return "status"; } },
        { line: L("state = WAIT_CAR;"), label: "afterIn", action: (s) => { s.vars.state = "WAIT_CAR"; } },
        // นับรถออก
        { line: L("bool exitBlocked"), label: "exit", action: (s) => { s.vars.exitBlocked = s.digitalRead(2) === s.LOW; } },
        { line: L("if (exitBlocked && !lastExit"), action: (s) => (s.vars.exitBlocked && !s.vars.lastExit && s.vars.cars > 0 ? null : "last") },
        { line: L("cars--"), action: (s) => { s.vars.cars--; } },
        { line: L('Serial.println("รถออก")'), action: (s) => s.serialPrintln("รถออก") },
        { line: L("showStatus();", 3), action: (s) => { s.vars.ret = "last"; return "status"; } },
        { line: L("lastExit = exitBlocked"), label: "last", action: (s) => { s.vars.lastExit = s.vars.exitBlocked; } },
        { line: L("delay(100)"), delay: 100, action: () => 0 },
        // showStatus() — เรียกจากหลายที่ แล้วกระโดดกลับไปยัง s.vars.ret
        { line: L("bool full = cars"), label: "status", action: (s) => { s.vars.full = s.vars.cars >= 3; } },
        { line: L("digitalWrite(LED_FREE"), action: (s) => s.digitalWrite(5, s.vars.full ? s.LOW : s.HIGH) },
        { line: L("digitalWrite(LED_FULL"), action: (s) => s.digitalWrite(6, s.vars.full ? s.HIGH : s.LOW) },
        { line: L('Serial.print("ที่ว่าง: ")'), action: (s) => s.serialPrint("ที่ว่าง: ") },
        { line: L("Serial.print(CAPACITY - cars)"), action: (s) => s.serialPrint(3 - s.vars.cars) },
        { line: L('Serial.print(" / ")'), action: (s) => s.serialPrint(" / ") },
        { line: L("Serial.println(CAPACITY)"), action: (s) => { s.serialPrintln(3); return s.vars.ret; } },
      ],
    },
    inputs: [
      { type: "slider", part: "us", gpio: 8, label: "🚗 ระยะรถหน้าไม้กั้น", min: 2, max: 60, value: 40, unit: "cm",
        toInput: (v) => ({ pulseUs: v * 58 }), toPart: (v) => v },
      { type: "button", part: "ir", gpio: 2, idle: 1, icon: "🚙", label: "รถผ่านทางออก (บัง IR)" },
    ],
    circuit,
    labels: { pins: ["D7", "D8", "D9", "D2", "D5", "D6"], parts: { us: "ทางเข้า HC-SR04", sv: "ไม้กั้น", ir: "IR ทางออก", ledg: "ว่าง", ledr: "เต็ม" } },
  },

  quiz: {
    questions: [
      { type: "mcq", q: "ถ้า CAPACITY = 3 และ cars = 3 แล้วมีรถมารอหน้าไม้กั้น ระบบจะทำอะไร",
        choices: ["ยกไม้กั้นตามปกติ", "ไม่ยกไม้กั้น และไฟแดงติดอยู่", "ลด cars ลง 1", "รีเซ็ตบอร์ด"], answer: 1,
        explain: "เงื่อนไขยกไม้กั้นคือ carAtGate && cars < CAPACITY ซึ่ง 3 < 3 เป็นเท็จ และ showStatus() เปิดไฟแดงไว้แล้ว" },
      { type: "mcq", q: "ทำไมจึงใช้ millis() รอ 2 วินาทีก่อนปิดไม้กั้น แทน delay(2000)",
        choices: ["เพราะ delay ใช้กับเซอร์โวไม่ได้", "ระหว่างรอ loop ยังวนอยู่ จึงยังนับรถออกและเลื่อนเวลาได้ถ้ารถยังไม่พ้น", "เพราะ millis แม่นกว่า delay 10 เท่า", "ไม่มีเหตุผล ใช้แบบไหนก็ได้"], answer: 1,
        explain: "delay(2000) หยุดทั้งโปรแกรม ถ้ามีรถออกช่วงนั้นจะนับไม่ได้ และถ้ารถยังอยู่ใต้ไม้กั้นก็จะปิดใส่รถ" },
      { type: "tf", q: "ถ้าเขียน if (exitBlocked) { cars--; } โดยไม่ตรวจ lastExit รถ 1 คันที่ผ่านทางออกจะถูกนับเพียงครั้งเดียว", answer: false,
        explain: "รถบัง IR อยู่หลายรอบ loop จะลด cars ทุกรอบ ต้องนับเฉพาะขอบที่เพิ่งเริ่มบัง" },
      { type: "mcq", q: "ในโค้ดนี้ ตัวนับ cars เพิ่มขึ้นตอนไหน",
        choices: ["ตอน HC-SR04 เห็นรถครั้งแรก", "ตอนยกไม้กั้น", "ตอนปิดไม้กั้นหลังรถพ้นไป 2 วินาที", "ตอน IR ทางออกถูกบัง"], answer: 2,
        explain: "cars++ อยู่ในกิ่งที่ปิดไม้กั้น เพื่อให้นับเมื่อรถเข้าไปจริงแล้ว" },
      { type: "mcq", q: "ใน Wokwi ใช้อุปกรณ์ใดแทนโมดูล IR ทางออก",
        choices: ["ปุ่มกดต่อขา 2 ลง GND", "โพเทนชิโอมิเตอร์", "LDR", "ไม่ต้องใช้อะไร"], answer: 0,
        explain: "ปุ่มกดกับ INPUT_PULLUP ให้ LOW ตอนกด เหมือนโมดูล IR ที่ให้ LOW ตอนมีวัตถุบัง" },
      { type: "tf", q: "ขา ECHO ของ HC-SR04 ต่อเข้า UNO ได้โดยตรงโดยไม่ต้องใช้วงจรแบ่งแรงดัน", answer: true,
        explain: "UNO ทำงานที่ระดับลอจิก 5 V เท่ากับ HC-SR04" },
    ],
  },
};

