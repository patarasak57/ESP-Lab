// ฉบับ UNO บทที่ 24 — เซนเซอร์สั่นสะเทือน SW-420 และเซนเซอร์เอียง SW-520D (บทใหม่สำหรับชุดเซนเซอร์)
// สั่น → ขา 2, เอียง → ขา 3, LED เตือนขา 7
import { kitCircuit, lineFinder, KIT_CAMERA } from "./kit.js";

const SOURCE = `// บทที่ 24: กล่องกันขโมยด้วยเซนเซอร์สั่นสะเทือนและเซนเซอร์เอียง
const int VIB_PIN = 2;      // SW-420: HIGH = มีการสั่น
const int TILT_PIN = 3;     // SW-520D: HIGH = ถูกเอียง
const int LED_ALARM = 7;
const unsigned long ALARM_MS = 3000;   // เตือนค้าง 3 วินาทีหลังเหตุการณ์ล่าสุด
unsigned long alarmStart = 0;
bool alarm = false;

void setup() {
  Serial.begin(115200);
  pinMode(VIB_PIN, INPUT);
  pinMode(TILT_PIN, INPUT);
  pinMode(LED_ALARM, OUTPUT);
}

void loop() {
  bool shaken = digitalRead(VIB_PIN) == HIGH;
  bool tilted = digitalRead(TILT_PIN) == HIGH;
  if (shaken || tilted) {
    if (!alarm) Serial.println(shaken ? "มีการสั่น!" : "กล่องถูกเอียง!");
    alarm = true;
    alarmStart = millis();
  }
  if (alarm && millis() - alarmStart >= ALARM_MS) {
    alarm = false;
    Serial.println("กลับสู่ปกติ");
  }
  digitalWrite(LED_ALARM, alarm);
}`;
const L = lineFinder(SOURCE);

const { circuit, wiringTable } = kitCircuit({
  modules: [
    { id: "vib", variant: "vibration", name: "โมดูลสั่นสะเทือน SW-420", row: 18,
      pinNames: ["VCC", "GND", "DO"], pins: ["5V", "GND2", "D2"] },
    { id: "tilt", variant: "tilt", name: "โมดูลเอียง SW-520D", row: 25,
      pinNames: ["VCC", "GND", "DO"], pins: ["5V", "GND3", "D3"] },
  ],
  leds: [{ id: "led", pin: 7, row: 9, color: "red" }],
});

export default {
  id: "24",
  board: "uno",
  category: "sensor",
  title: "เซนเซอร์สั่นสะเทือนและเซนเซอร์เอียง",
  subtitle: "ทำกล่องกันขโมยที่เตือนเมื่อถูกเคาะ เขย่า หรือถูกยกจนเอียง",
  icon: "📳",
  duration: 45,
  objectives: [
    "อธิบายโครงสร้างภายในของสวิตช์สั่นสะเทือน SW-420 และสวิตช์เอียง SW-520D ได้",
    "อ่านเซนเซอร์ดิจิทัล 2 ตัวพร้อมกันและรวมเงื่อนไขด้วย || ได้",
    "ทำให้สัญญาณเตือนค้างตามเวลาด้วย millis() ได้",
    "เลือกใช้เซนเซอร์สั่นหรือเซนเซอร์เอียงให้เหมาะกับงานได้",
  ],

  principle: [
    {
      type: "html",
      html: `
        <h2>สวิตช์ 2 แบบที่ไม่ต้องกด</h2>
        <p>ทั้งสองเซนเซอร์คือ <strong>สวิตช์กลไกเล็ก ๆ ในหลอด</strong> ที่เปิด–ปิดเองตามการเคลื่อนไหว
        แล้ววงจร LM393 บนโมดูลแปลงให้เป็นสัญญาณดิจิทัลที่สะอาดขึ้นที่ขา DO</p>
        <div class="table-wrap"><table class="data">
          <thead><tr><th></th><th>SW-420 (สั่นสะเทือน)</th><th>SW-520D (เอียง)</th></tr></thead>
          <tbody>
            <tr><td>ข้างในมี</td><td>สปริงขดรอบแกนโลหะ</td><td>ลูกบอลโลหะ 2 ลูก</td></tr>
            <tr><td>ตอนอยู่นิ่ง</td><td>สปริงแตะแกน วงจรต่อ</td><td>ตั้งตรง ลูกบอลแตะขั้ว วงจรต่อ</td></tr>
            <tr><td>ตอนเกิดเหตุ</td><td>เคาะ/สั่น สปริงสะบัดออก วงจรขาดเป็นช่วงสั้น ๆ</td><td>เอียงเกินราว 15–45° ลูกบอลกลิ้งออก วงจรขาดค้างไว้</td></tr>
            <tr><td>DO ในบทนี้</td><td>HIGH ชั่วครู่ขณะสั่น</td><td>HIGH ตลอดที่ยังเอียงอยู่</td></tr>
            <tr><td>เหมาะกับ</td><td>ตรวจการเคาะ งัด ทุบ</td><td>ตรวจการยก ล้ม พลิกคว่ำ</td></tr>
          </tbody>
        </table></div>
        <h2>ทำให้ไฟเตือนค้าง</h2>
        <p>สัญญาณสั่นเกิดแค่ชั่วครู่ ถ้าเปิดไฟเฉพาะตอน DO เป็น HIGH จะเห็นไฟแวบเดียว
        โปรแกรมจึงจด <code>alarmStart = millis()</code> ทุกครั้งที่เกิดเหตุ และปิดไฟเมื่อไม่มีเหตุการณ์ใหม่ครบ 3 วินาที
        เหมือนไฟทางเดิน PIR ในบทที่ 18</p>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "ทิศการติดตั้งเซนเซอร์เอียงสำคัญ",
      html: "<p>ติด SW-520D ให้หลอด <strong>ตั้งตรง</strong> ตอนกล่องวางปกติ ถ้าติดนอนตั้งแต่แรก ลูกบอลจะไม่แตะขั้ว DO จะบอกว่า \"เอียง\" ตลอดเวลา ลองเอียงทีละทิศแล้วดูไฟ DO บนโมดูลเพื่อตรวจมุมที่ทำงาน</p>",
    },
  ],

  wiring: {
    parts: ["Arduino UNO R3 + สาย USB × 1", "โมดูลเซนเซอร์สั่นสะเทือน SW-420 × 1", "โมดูลเซนเซอร์เอียง SW-520D × 1", "LED แดง × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์"],
    table: wiringTable,
    warnings: [
      { variant: "warn", title: "ตรวจว่าโมดูลของเราให้ HIGH หรือ LOW", html: "<p>โมดูลแต่ละยี่ห้อกลับสถานะไม่เหมือนกัน เปิด Serial Monitor แล้วพิมพ์ค่า digitalRead() ของแต่ละขาขณะนิ่งและขณะเขย่า ถ้าได้กลับด้าน ให้เปลี่ยน <code>== HIGH</code> เป็น <code>== LOW</code> ในบรรทัดที่อ่านเซนเซอร์ตัวนั้น</p>" },
    ],
  },

  code: {
    filename: "anti_theft_box.ino",
    source: SOURCE,
    notes: {
      [L("ALARM_MS = 3000")]: "เวลาที่ไฟเตือนค้างหลังเหตุการณ์ล่าสุด",
      [L("bool shaken")]: "ผลการเปรียบเทียบเก็บเป็น bool ได้เลย อ่านโค้ดต่อได้ง่ายกว่าเขียน digitalRead ซ้ำหลายที่",
      [L("if (shaken || tilted)")]: "<code>||</code> = \"หรือ\" เกิดเหตุอย่างใดอย่างหนึ่งก็เตือน",
      [L("if (!alarm)")]: "พิมพ์ข้อความเฉพาะครั้งแรกที่เริ่มเตือน ไม่ให้ Serial Monitor เต็มไปด้วยข้อความซ้ำ",
      [L("alarmStart = millis()")]: "ต่อเวลาเตือนออกไปทุกครั้งที่ยังมีเหตุการณ์",
      [L("if (alarm && millis()")]: "เตือนอยู่ <em>และ</em> เงียบครบ 3 วินาที → กลับสู่ปกติ",
      [L("digitalWrite(LED_ALARM, alarm)")]: "สั่ง LED ตามตัวแปร alarm ทุกรอบ ไม่ต้องเขียน digitalWrite หลายที่",
    },
  },

  sim: {
    camera: KIT_CAMERA,
    watch: [2, 3, 7],
    inputs: [
      { type: "button", part: "vib", gpio: 2, activeLow: false, idle: 0, icon: "🔨", label: "เคาะกล่อง" },
      { type: "button", part: "tilt", gpio: 3, activeLow: false, idle: 0, icon: "↗️", label: "เอียงกล่อง" },
    ],
    circuit,
    labels: { pins: ["D2", "D3", "D7", "5V"], parts: { vib: "SW-420", tilt: "SW-520D", led: "ไฟเตือน" } },
    script: {
      lineTime: 2,
      setup: [
        { line: L("Serial.begin"), action: (s) => s.serialBegin(115200) },
        { line: L("pinMode(VIB_PIN"), action: (s) => s.pinMode(2, s.INPUT) },
        { line: L("pinMode(TILT_PIN"), action: (s) => s.pinMode(3, s.INPUT) },
        { line: L("pinMode(LED_ALARM"), action: (s) => s.pinMode(7, s.OUTPUT) },
      ],
      loop: [
        { line: L("bool shaken"), action: (s) => { s.vars.shaken = s.digitalRead(2) === s.HIGH; } },
        { line: L("bool tilted"), action: (s) => { s.vars.tilted = s.digitalRead(3) === s.HIGH; } },
        { line: L("if (shaken || tilted)"), action: (s) => (s.vars.shaken || s.vars.tilted ? null : "chk") },
        { line: L("if (!alarm)"), action: (s) => { if (!s.vars.alarm) s.serialPrintln(s.vars.shaken ? "มีการสั่น!" : "กล่องถูกเอียง!"); } },
        { line: L("alarm = true"), action: (s) => { s.vars.alarm = true; } },
        { line: L("alarmStart = millis()"), action: (s) => { s.vars.start = s.millis(); } },
        { line: L("if (alarm && millis()"), label: "chk", action: (s) => (s.vars.alarm && s.millis() - s.vars.start >= 3000 ? null : "out") },
        { line: L("alarm = false"), action: (s) => { s.vars.alarm = false; } },
        { line: L("กลับสู่ปกติ"), action: (s) => s.serialPrintln("กลับสู่ปกติ") },
        { line: L("digitalWrite(LED_ALARM, alarm)"), label: "out", action: (s) => s.digitalWrite(7, s.vars.alarm ? s.HIGH : s.LOW) },
      ],
    },
  },

  quiz: {
    questions: [
      { type: "mcq", q: "ภายในสวิตช์เอียง SW-520D มีอะไรที่ทำให้วงจรต่อหรือขาด",
        choices: ["ลูกบอลโลหะ", "ขดลวดความร้อน", "ไมโครโฟน", "ตัวเก็บประจุ"], answer: 0,
        explain: "เมื่อเอียง ลูกบอลโลหะกลิ้งออกจากขั้ว วงจรจึงขาด" },
      { type: "mcq", q: "ถ้าต้องการตรวจว่ามีคนพยายามงัดหรือทุบกล่อง ควรใช้เซนเซอร์ใดเป็นหลัก",
        choices: ["SW-420 สั่นสะเทือน", "SW-520D เอียง", "LDR", "DHT11"], answer: 0,
        explain: "การงัดหรือทุบทำให้เกิดการสั่น ส่วนเซนเซอร์เอียงเหมาะกับการยกหรือพลิก" },
      { type: "tf", q: "if (shaken || tilted) จะทำงานเมื่อเกิดเหตุการณ์อย่างใดอย่างหนึ่ง", answer: true,
        explain: "|| คือ \"หรือ\" จริงเมื่อเงื่อนไขใดเงื่อนไขหนึ่งเป็นจริง" },
      { type: "mcq", q: "เหตุใดโปรแกรมจึงใช้ alarmStart = millis(); แทนการเปิดไฟเฉพาะตอน DO เป็น HIGH",
        choices: ["สัญญาณสั่นเกิดแค่ชั่วครู่ ต้องให้ไฟเตือนค้างไว้ระยะหนึ่ง", "เพื่อให้ Serial เร็วขึ้น", "เพราะ digitalWrite ใช้กับ bool ไม่ได้", "เพื่อปิดเซนเซอร์"], answer: 0,
        explain: "ไฟจะค้าง 3 วินาทีนับจากเหตุการณ์ล่าสุด มองเห็นได้ทัน" },
      { type: "tf", q: "ควรติด SW-520D แบบนอนราบตั้งแต่แรกเพื่อให้ไวที่สุด", answer: false,
        explain: "ถ้านอนตั้งแต่แรก ลูกบอลไม่แตะขั้ว เซนเซอร์จะบอกว่าเอียงตลอดเวลา ต้องติดหลอดตั้งตรงตอนปกติ" },
      { type: "mcq", q: "ถ้าโมดูลของเราให้ DO เป็น LOW เมื่อสั่น ควรแก้โค้ดอย่างไร",
        choices: ["เปลี่ยน == HIGH เป็น == LOW ในบรรทัดที่อ่าน VIB_PIN", "เปลี่ยน ALARM_MS เป็น 0", "ลบ pinMode", "สลับสาย 5V กับ GND"], answer: 0,
        explain: "แก้เงื่อนไขการอ่านให้ตรงกับพฤติกรรมของโมดูลจริง ห้ามสลับสายไฟเลี้ยง" },
    ],
  },
};
