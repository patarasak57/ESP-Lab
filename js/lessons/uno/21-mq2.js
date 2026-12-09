// ฉบับ UNO บทที่ 21 — เซนเซอร์แก๊สและควัน MQ-2 (บทใหม่สำหรับชุดเซนเซอร์)
// AO → A0, LED เขียว/เหลือง/แดง ขา 5/6/7
import { kitCircuit, lineFinder, KIT_CAMERA } from "./kit.js";

const SOURCE = `// บทที่ 21: เตือนแก๊สรั่ว 3 ระดับด้วย MQ-2
const int GAS_AO = A0;
const int LED_OK = 5;       // เขียว: ปกติ
const int LED_WARN = 6;     // เหลือง: เฝ้าระวัง
const int LED_ALARM = 7;    // แดง: อันตราย
const int WARN_LEVEL = 300;
const int ALARM_LEVEL = 500;

void setup() {
  Serial.begin(115200);
  pinMode(LED_OK, OUTPUT);
  pinMode(LED_WARN, OUTPUT);
  pinMode(LED_ALARM, OUTPUT);
  Serial.println("อุ่นเครื่อง MQ-2...");
  delay(2000);              // สาธิต: ของจริงควรรอ 1–2 นาที
}

void loop() {
  int gas = analogRead(GAS_AO);
  Serial.print("gas = ");
  Serial.println(gas);
  digitalWrite(LED_OK, gas < WARN_LEVEL);
  digitalWrite(LED_WARN, gas >= WARN_LEVEL && gas < ALARM_LEVEL);
  digitalWrite(LED_ALARM, gas >= ALARM_LEVEL);
  delay(500);
}`;
const L = lineFinder(SOURCE);

const { circuit, wiringTable } = kitCircuit({
  modules: [{ id: "mq2", variant: "mq2", name: "โมดูล MQ-2", row: 20, threshold: 0.5,
    pinNames: ["VCC", "GND", "DO", "AO"], pins: ["5V", "GND2", null, "A0"] }],
  leds: [
    { id: "ledg", pin: 5, row: 3, color: "green" },
    { id: "ledy", pin: 6, row: 8, color: "yellow" },
    { id: "ledr", pin: 7, row: 13, color: "red" },
  ],
});

export default {
  id: "21",
  board: "uno",
  category: "sensor",
  title: "MQ-2 ตรวจแก๊สและควัน",
  subtitle: "วัดความเข้มข้นของแก๊สติดไฟและควัน แล้วแสดงสถานะ 3 ระดับด้วยไฟเขียว เหลือง แดง",
  icon: "🔥",
  duration: 45,
  objectives: [
    "อธิบายหลักการทำงานของเซนเซอร์แก๊สชนิดสารกึ่งตัวนำ (MQ series) ได้",
    "บอกเหตุผลที่ต้องอุ่นเครื่องเซนเซอร์ MQ-2 ก่อนใช้งานได้",
    "กำหนดเกณฑ์หลายระดับและใช้นิพจน์ตรรกะ && ควบคุม LED ได้",
    "ทดสอบเซนเซอร์แก๊สอย่างปลอดภัยได้",
  ],

  principle: [
    {
      type: "html",
      html: `
        <h2>เซนเซอร์แก๊สทำงานด้วยความร้อน</h2>
        <p>ข้างในตะแกรงโลหะของ MQ-2 มี <strong>ขดลวดความร้อน</strong> และสาร <strong>ดีบุกออกไซด์ (SnO₂)</strong>
        เมื่อสารนี้ร้อนประมาณ 200–300 °C ในอากาศสะอาดจะมีความต้านทานสูง แต่เมื่อเจอแก๊สที่ติดไฟได้หรือควัน
        แก๊สจะทำปฏิกิริยากับออกซิเจนที่ผิวสาร ทำให้ <strong>ความต้านทานลดลง</strong> แรงดันที่ขา AO จึงสูงขึ้น</p>
        <p>MQ-2 ไวต่อ <strong>LPG (แก๊สหุงต้ม) โพรเพน มีเทน ไฮโดรเจน แอลกอฮอล์ และควัน</strong>
        แต่แยกไม่ได้ว่าเป็นแก๊สชนิดไหน จึงเหมาะกับงาน "เตือนว่ามีบางอย่างผิดปกติ" มากกว่าวัดค่าความเข้มข้นที่แม่นยำ</p>
        <h2>ทำไมต้องอุ่นเครื่อง</h2>
        <p>ขดลวดต้องใช้เวลาให้สารร้อนจนคงที่ ช่วงแรกหลังจ่ายไฟค่าจะสูงผิดปกติแล้วค่อย ๆ ลดลง
        ควรรออย่างน้อย <strong>1–2 นาที</strong> ก่อนเชื่อค่า (เซนเซอร์ใหม่ที่ไม่เคยใช้ ผู้ผลิตแนะนำให้เปิดทิ้งไว้ 24 ชั่วโมงครั้งแรก)
        ขดลวดกินไฟราว <strong>150 mA</strong> ตัวเซนเซอร์จึงร้อนเมื่อจับ</p>
        <h2>แบ่งสถานะ 3 ระดับ</h2>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>ค่า gas</th><th>สถานะ</th><th>ไฟ</th></tr></thead>
          <tbody>
            <tr><td>น้อยกว่า 300</td><td>ปกติ</td><td>เขียว</td></tr>
            <tr><td>300–499</td><td>เฝ้าระวัง</td><td>เหลือง</td></tr>
            <tr><td>500 ขึ้นไป</td><td>อันตราย</td><td>แดง</td></tr>
          </tbody>
        </table></div>
        <p>ตัวเลข 300 และ 500 เป็นค่าตัวอย่าง ต้องปรับจากค่าที่อ่านได้จริงในห้องที่ใช้งาน
        (อากาศสะอาดมักได้ 100–250 ขึ้นกับเซนเซอร์แต่ละตัว)</p>`,
    },
    {
      type: "callout",
      variant: "danger",
      title: "ทดสอบอย่างปลอดภัย",
      html: `<ul style="margin:0;padding-left:1.2em">
        <li>ใช้แก๊สจาก <strong>ไฟแช็กที่ไม่จุดไฟ</strong> กดปล่อยแก๊สใกล้เซนเซอร์ 1–2 วินาที หรือใช้แอลกอฮอล์ล้างมือ</li>
        <li><strong>ห้ามจุดไฟใกล้เซนเซอร์</strong> ขณะทดสอบด้วยแก๊ส และทำในห้องที่อากาศถ่ายเท</li>
        <li>ตัวเซนเซอร์ร้อนขณะทำงาน อย่าจับตะแกรงโลหะ</li>
        <li>บทนี้เป็นการเรียนรู้หลักการ <strong>ไม่ใช่</strong> อุปกรณ์เตือนภัยที่ผ่านมาตรฐาน อย่าใช้แทนเครื่องตรวจแก๊สในบ้านจริง</li>
      </ul>`,
    },
  ],

  wiring: {
    parts: ["Arduino UNO R3 + สาย USB × 1", "โมดูล MQ-2 × 1", "LED เขียว, เหลือง, แดง อย่างละ 1", "ตัวต้านทาน 220 Ω × 3", "เบรดบอร์ด × 1", "สายจัมเปอร์"],
    table: wiringTable,
    warnings: [
      { variant: "warn", title: "ต้องใช้ไฟ 5 V", html: "<p>ขดลวดความร้อนของ MQ-2 ต้องการ 5 V และกระแสราว 150 mA ต่อ VCC กับขา 5V ของ UNO (ไม่ใช่ 3.3V) และไม่ควรต่อ MQ หลายตัวพร้อมกันจากพอร์ต USB เดียว</p>" },
      { variant: "tip", title: "ขา DO ไม่ได้ใช้ในบทนี้", html: "<p>บทนี้อ่านค่าละเอียดจาก AO แล้วตัดสินใจในโปรแกรม ขา DO จึงปล่อยว่างได้ ถ้าต้องการแค่สถานะเกิน/ไม่เกิน ใช้ DO กับ digitalRead() แบบบทเซนเซอร์น้ำฝน</p>" },
    ],
  },

  code: {
    filename: "gas_alarm.ino",
    source: SOURCE,
    notes: {
      [L("WARN_LEVEL = 300")]: "ตั้งเกณฑ์เป็นค่าคงที่ไว้ด้านบน ปรับทีหลังง่าย ไม่ต้องไล่หาตัวเลขในโค้ด",
      [L("อุ่นเครื่อง MQ-2")]: "บอกผู้ใช้ว่ากำลังรอ ระหว่างนี้ค่าที่อ่านยังเชื่อไม่ได้",
      [L("delay(2000)")]: "สาธิตให้รอสั้น ๆ งานจริงควรเปลี่ยนเป็น 60000–120000 (1–2 นาที)",
      [L("int gas")]: "ค่าแอนะล็อก 0–1023 ยิ่งมีแก๊สหรือควันมาก ค่ายิ่งสูง",
      [L("gas < WARN_LEVEL")]: "นิพจน์เปรียบเทียบให้ผลเป็น <code>true</code>/<code>false</code> ซึ่ง digitalWrite() ตีความเป็น HIGH/LOW ได้ทันที ไม่ต้องเขียน if",
      [L("&&")]: "<code>&amp;&amp;</code> = \"และ\" ไฟเหลืองติดเมื่อค่าอยู่ระหว่าง 300 ถึง 499 เท่านั้น",
      [L("gas >= ALARM_LEVEL")]: "ไฟแดงติดเมื่อค่าตั้งแต่ 500 ขึ้นไป ไฟ 3 ดวงจึงติดพร้อมกันไม่ได้",
    },
  },

  sim: {
    camera: KIT_CAMERA,
    watch: [14, 5, 6, 7],
    inputs: [{
      type: "slider", part: "mq2", gpio: 14, label: "💨 แก๊สหรือควันรอบเซนเซอร์", min: 0, max: 100, value: 0, unit: "%",
      toAnalog: (v) => (150 + v * 7) * 4, toPart: (v) => v / 100,
    }],
    circuit,
    labels: { pins: ["A0", "D5", "D6", "D7", "5V"], parts: { mq2: "MQ-2", ledg: "ปกติ", ledy: "เฝ้าระวัง", ledr: "อันตราย" } },
    script: {
      setup: [
        { line: L("Serial.begin"), action: (s) => s.serialBegin(115200) },
        { line: L("pinMode(LED_OK"), action: (s) => s.pinMode(5, s.OUTPUT) },
        { line: L("pinMode(LED_WARN"), action: (s) => s.pinMode(6, s.OUTPUT) },
        { line: L("pinMode(LED_ALARM"), action: (s) => s.pinMode(7, s.OUTPUT) },
        { line: L("อุ่นเครื่อง MQ-2"), action: (s) => s.serialPrintln("อุ่นเครื่อง MQ-2...") },
        { line: L("delay(2000)"), delay: 2000 },
      ],
      loop: [
        { line: L("int gas"), action: (s) => { s.vars.gas = s.analogRead(14); } },
        { line: L('Serial.print("gas'), action: (s) => s.serialPrint("gas = ") },
        { line: L("Serial.println(gas)"), action: (s) => s.serialPrintln(s.vars.gas) },
        { line: L("gas < WARN_LEVEL"), action: (s) => s.digitalWrite(5, s.vars.gas < 300 ? s.HIGH : s.LOW) },
        { line: L("&&"), action: (s) => s.digitalWrite(6, s.vars.gas >= 300 && s.vars.gas < 500 ? s.HIGH : s.LOW) },
        { line: L("gas >= ALARM_LEVEL"), action: (s) => s.digitalWrite(7, s.vars.gas >= 500 ? s.HIGH : s.LOW) },
        { line: L("delay(500)"), delay: 500 },
      ],
    },
  },

  quiz: {
    questions: [
      { type: "mcq", q: "เมื่อ MQ-2 เจอแก๊สติดไฟหรือควัน ค่าที่อ่านจากขา AO เป็นอย่างไร",
        choices: ["สูงขึ้น", "ลดลง", "เป็น 0 ทันที", "ไม่เปลี่ยน"], answer: 0,
        explain: "ความต้านทานของสาร SnO₂ ลดลง แรงดันที่ AO จึงสูงขึ้น" },
      { type: "mcq", q: "เหตุใดต้องรอ 1–2 นาทีหลังจ่ายไฟให้ MQ-2",
        choices: ["รอให้ขดลวดทำให้สารรับแก๊สร้อนจนค่าคงที่", "รอให้ Arduino บูต", "รอให้ Serial Monitor เปิด", "ไม่จำเป็นต้องรอ"], answer: 0,
        explain: "ช่วงแรกสารยังร้อนไม่คงที่ ค่าจะสูงผิดปกติแล้วค่อย ๆ ลดลง" },
      { type: "tf", q: "MQ-2 บอกได้ว่าแก๊สที่ตรวจพบเป็น LPG หรือแอลกอฮอล์", answer: false,
        explain: "MQ-2 ไวต่อแก๊สหลายชนิดแต่แยกชนิดไม่ได้ เหมาะกับการเตือนความผิดปกติ" },
      { type: "mcq", q: "ถ้า gas = 420 ไฟดวงใดติด (เกณฑ์ 300 และ 500)",
        choices: ["เขียว", "เหลือง", "แดง", "เหลืองและแดง"], answer: 1,
        explain: "420 ≥ 300 และ < 500 จึงเข้าเงื่อนไขไฟเหลืองเพียงดวงเดียว" },
      { type: "mcq", q: "วิธีทดสอบ MQ-2 ที่ปลอดภัยที่สุดคือข้อใด",
        choices: ["จุดไฟแช็กจ่อเซนเซอร์", "กดไฟแช็กปล่อยแก๊สใกล้เซนเซอร์โดยไม่จุดไฟ", "เทน้ำมันลงบนโมดูล", "เผากระดาษในห้องปิด"], answer: 1,
        explain: "ปล่อยแก๊สสั้น ๆ โดยไม่จุดไฟ ในห้องที่อากาศถ่ายเท" },
      { type: "tf", q: "digitalWrite(LED_OK, gas < WARN_LEVEL); ใช้ได้เพราะผลของการเปรียบเทียบ (true/false) ถูกตีความเป็น HIGH/LOW", answer: true,
        explain: "true มีค่าเป็น 1 (HIGH) และ false มีค่าเป็น 0 (LOW)" },
    ],
  },
};
