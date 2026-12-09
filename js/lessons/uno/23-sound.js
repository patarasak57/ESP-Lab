// ฉบับ UNO บทที่ 23 — เซนเซอร์เสียง ตบมือเปิด–ปิดไฟ (บทใหม่สำหรับชุดเซนเซอร์)
// DO → ขา 2, LED ขา 7
import { kitCircuit, lineFinder, KIT_CAMERA } from "./kit.js";

const SOURCE = `// บทที่ 23: ตบมือเปิด–ปิดไฟด้วยเซนเซอร์เสียง
const int SOUND_DO = 2;     // HIGH ชั่วครู่เมื่อเสียงดังเกินระดับ
const int LED_PIN = 7;
const unsigned long IGNORE_MS = 300;   // ไม่นับเสียงซ้ำภายใน 0.3 วินาที
bool lightOn = false;
unsigned long lastClap = 0;

void setup() {
  Serial.begin(115200);
  pinMode(SOUND_DO, INPUT);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  if (digitalRead(SOUND_DO) == HIGH && millis() - lastClap > IGNORE_MS) {
    lastClap = millis();
    lightOn = !lightOn;
    digitalWrite(LED_PIN, lightOn);
    Serial.println(lightOn ? "ตบมือ → เปิดไฟ" : "ตบมือ → ปิดไฟ");
  }
}`;
const L = lineFinder(SOURCE);

const { circuit, wiringTable } = kitCircuit({
  modules: [{ id: "mic", variant: "sound", name: "โมดูลเซนเซอร์เสียง", row: 20,
    pinNames: ["VCC", "GND", "DO", "AO"], pins: ["5V", "GND2", "D2", null] }],
  leds: [{ id: "led", pin: 7, row: 13, color: "yellow" }],
});

export default {
  id: "23",
  board: "uno",
  category: "sensor",
  title: "เซนเซอร์เสียง ตบมือเปิดไฟ",
  subtitle: "จับเสียงตบมือด้วยไมโครโฟน แล้วสลับไฟเปิด–ปิด โดยกันการนับซ้ำด้วย millis()",
  icon: "👏",
  duration: 40,
  objectives: [
    "อธิบายการทำงานของโมดูลเซนเซอร์เสียงที่มีไมโครโฟนและวงจรเปรียบเทียบได้",
    "ปรับความไวของโมดูลให้จับเสียงตบมือแต่ไม่จับเสียงพูดได้",
    "ใช้ millis() กันการนับเสียงซ้ำ (debounce) ได้",
    "สลับสถานะด้วยตัวดำเนินการ ! ได้",
  ],

  principle: [
    {
      type: "html",
      html: `
        <h2>ไมโครโฟนแปลงเสียงเป็นไฟฟ้า</h2>
        <p>เสียงคือการสั่นของอากาศ ไมโครโฟนแบบ <strong>electret</strong> บนโมดูลมีแผ่นบางที่สั่นตามเสียง
        แล้วเปลี่ยนเป็นแรงดันไฟฟ้าที่ขึ้นลงเร็วมาก (หลายร้อยถึงหลายพันครั้งต่อวินาที)
        วงจร <strong>LM393</strong> เปรียบเทียบแรงดันนี้กับระดับที่ตั้งด้วยตัวปรับ ถ้าเสียงดังเกิน ขา DO จะเปลี่ยนสถานะ <strong>ชั่วครู่</strong></p>
        <h2>ทำไมต้องกันการนับซ้ำ</h2>
        <p>เสียงตบมือ 1 ครั้งทำให้ DO กระตุกหลายครั้งภายในเสี้ยววินาที (เหมือนปุ่มกดที่เด้งในบทที่ 6)
        ถ้าสลับไฟทุกครั้งที่เห็น HIGH ไฟจะกะพริบมั่ว เราจึงจดเวลาที่นับครั้งล่าสุดไว้ใน <code>lastClap</code>
        แล้ว <strong>ไม่สนใจเสียงที่ตามมาภายใน 300 ms</strong> เทคนิคเดียวกับบทที่ 12 (millis)</p>`,
    },
    {
      type: "figure",
      caption: "เสียงตบมือ 1 ครั้งทำให้ DO กระตุกหลายครั้ง โปรแกรมนับเฉพาะครั้งแรก แล้วไม่สนใจช่วง 300 ms ถัดไป",
      svg: `
<svg viewBox="0 0 620 170" width="620" role="img" aria-label="สัญญาณ DO ของเซนเซอร์เสียงและช่วงที่ไม่นับซ้ำ">
  <text x="10" y="48" style="font:600 12px var(--font-mono);fill:var(--text)">DO</text>
  <polyline fill="none" style="stroke:var(--accent)" stroke-width="3" points="60,60 120,60 120,28 128,28 128,60 136,60 136,28 141,28 141,60 150,60 150,28 154,28 154,60 400,60 400,28 408,28 408,60 416,60 416,28 420,28 420,60 600,60"/>
  <rect x="120" y="80" width="150" height="18" rx="4" style="fill:var(--warn)" opacity="0.25"/>
  <rect x="400" y="80" width="150" height="18" rx="4" style="fill:var(--warn)" opacity="0.25"/>
  <text x="195" y="93" text-anchor="middle" style="font:11px var(--font-sans);fill:var(--text)">ไม่นับซ้ำ 300 ms</text>
  <text x="475" y="93" text-anchor="middle" style="font:11px var(--font-sans);fill:var(--text)">ไม่นับซ้ำ 300 ms</text>
  <text x="10" y="138" style="font:600 12px var(--font-mono);fill:var(--text)">ไฟ</text>
  <polyline fill="none" stroke="#e0a800" stroke-width="3" points="60,150 120,150 120,120 400,120 400,150 600,150"/>
  <text x="120" y="20" text-anchor="middle" style="font:11px var(--font-sans);fill:var(--text-2)">ตบครั้งที่ 1 → เปิด</text>
  <text x="400" y="20" text-anchor="middle" style="font:11px var(--font-sans);fill:var(--text-2)">ตบครั้งที่ 2 → ปิด</text>
</svg>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "ปรับความไวให้พอดี",
      html: "<p>หมุนตัวปรับจนไฟ DO บนโมดูล <strong>ดับ</strong> ตอนห้องเงียบ แล้วหมุนกลับทีละน้อยจนตบมือแล้วไฟ DO กะพริบ ถ้าไวเกินไป เสียงพูดหรือเสียงพัดลมก็ทำให้ไฟสลับเองได้ (บางรุ่นไฟ DO ติดตอนเงียบและ DO เป็น LOW เมื่อมีเสียง ให้ดูจาก Serial Monitor แล้วเปลี่ยน HIGH ในโค้ดเป็น LOW)</p>",
    },
  ],

  wiring: {
    parts: ["Arduino UNO R3 + สาย USB × 1", "โมดูลเซนเซอร์เสียง (KY-038 หรือเทียบเท่า) × 1", "LED เหลือง × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์"],
    table: wiringTable,
    warnings: [
      { variant: "tip", title: "ขา AO ของโมดูลเสียง", html: "<p>AO ให้รูปคลื่นเสียงที่เปลี่ยนเร็วมาก การ analogRead() ทีละครั้งมักได้ค่าใกล้ ๆ เดิม จึงไม่เหมาะกับการวัดระดับเสียง บทนี้ใช้เฉพาะ DO</p>" },
    ],
  },

  code: {
    filename: "clap_switch.ino",
    source: SOURCE,
    notes: {
      [L("IGNORE_MS = 300")]: "ช่วงเวลาที่ไม่นับเสียงซ้ำ ถ้าตบเร็วแล้วไฟไม่สลับให้ลดค่า ถ้ายังสลับมั่วให้เพิ่มค่า",
      [L("bool lightOn")]: "จำสถานะไฟปัจจุบัน",
      [L("unsigned long lastClap")]: "เวลา (จาก millis) ที่นับเสียงตบมือครั้งล่าสุด",
      [L("if (digitalRead(SOUND_DO) == HIGH")]: "สองเงื่อนไขต้องจริงพร้อมกัน: มีเสียงดัง <em>และ</em> ผ่านไปเกิน 300 ms นับจากครั้งก่อน",
      [L("lastClap = millis()")]: "จดเวลาไว้ทันที เพื่อไม่นับเสียงสะท้อนที่ตามมา",
      [L("lightOn = !lightOn")]: "<code>!</code> กลับค่า true ↔ false จึงสลับเปิด/ปิดได้ในบรรทัดเดียว",
      [L("digitalWrite(LED_PIN, lightOn)")]: "true = HIGH, false = LOW",
    },
  },

  sim: {
    camera: KIT_CAMERA,
    watch: [2, 7],
    inputs: [{ type: "button", part: "mic", gpio: 2, activeLow: false, idle: 0, icon: "👏", label: "ตบมือ (กดสั้น ๆ)" }],
    circuit,
    labels: { pins: ["D2", "D7", "5V"], parts: { mic: "เซนเซอร์เสียง", led: "ไฟ" } },
    script: {
      lineTime: 2,
      setup: [
        { line: L("Serial.begin"), action: (s) => s.serialBegin(115200) },
        { line: L("pinMode(SOUND_DO"), action: (s) => s.pinMode(2, s.INPUT) },
        { line: L("pinMode(LED_PIN"), action: (s) => s.pinMode(7, s.OUTPUT) },
      ],
      loop: [
        { line: L("if (digitalRead(SOUND_DO) == HIGH"), action: (s) => (s.digitalRead(2) === s.HIGH && s.millis() - (s.vars.last ?? -1000) > 300 ? null : 0) },
        { line: L("lastClap = millis()"), action: (s) => { s.vars.last = s.millis(); } },
        { line: L("lightOn = !lightOn"), action: (s) => { s.vars.on = !s.vars.on; } },
        { line: L("digitalWrite(LED_PIN, lightOn)"), action: (s) => s.digitalWrite(7, s.vars.on ? s.HIGH : s.LOW) },
        { line: L("Serial.println(lightOn"), action: (s) => s.serialPrintln(s.vars.on ? "ตบมือ → เปิดไฟ" : "ตบมือ → ปิดไฟ") },
      ],
    },
  },

  quiz: {
    questions: [
      { type: "mcq", q: "ไมโครโฟนบนโมดูลเซนเซอร์เสียงทำหน้าที่อะไร",
        choices: ["แปลงการสั่นของอากาศเป็นแรงดันไฟฟ้า", "ปล่อยเสียงออกมา", "วัดอุณหภูมิ", "ส่งอินฟราเรด"], answer: 0,
        explain: "แผ่นบางในไมโครโฟน electret สั่นตามเสียงแล้วเปลี่ยนเป็นสัญญาณไฟฟ้า" },
      { type: "mcq", q: "เหตุใดต้องไม่นับเสียงซ้ำภายใน 300 ms",
        choices: ["เสียงตบมือครั้งเดียวทำให้ DO กระตุกหลายครั้ง", "เพื่อประหยัดไฟ", "เพราะ Serial ส่งข้อมูลช้า", "เพราะ LED ร้อน"], answer: 0,
        explain: "ถ้าไม่กัน ไฟจะสลับหลายรอบจากการตบมือครั้งเดียว" },
      { type: "tf", q: "lightOn = !lightOn; ทำให้ค่าของ lightOn สลับระหว่าง true และ false", answer: true,
        explain: "! คือนิเสธ (NOT) กลับค่าความจริง" },
      { type: "mcq", q: "ถ้าคุยกันเสียงดังแล้วไฟสลับเอง ควรแก้อย่างไรก่อน",
        choices: ["หมุนตัวปรับลดความไวของโมดูล", "เปลี่ยนไปใช้ขา A0", "เพิ่ม delay(5000) ใน setup", "ถอดสาย GND"], answer: 0,
        explain: "ลดความไวให้จับเฉพาะเสียงดังแหลมอย่างการตบมือ" },
      { type: "mcq", q: "เหตุใดบทนี้ไม่ใช้ analogRead() จากขา AO วัดเสียง",
        choices: ["สัญญาณเสียงเปลี่ยนเร็วมาก การอ่านทีละครั้งไม่บอกความดังได้ดี", "ขา AO อันตราย", "UNO ไม่มีขาแอนะล็อก", "AO ใช้ได้แค่กับ ESP32"], answer: 0,
        explain: "รูปคลื่นเสียงขึ้นลงหลายร้อยครั้งต่อวินาที อ่านค่าเดียวอาจตรงจังหวะที่ค่าเป็นกลางพอดี" },
      { type: "tf", q: "โปรแกรมในบทนี้ใช้ delay() เพื่อกันการนับซ้ำ", answer: false,
        explain: "ใช้ millis() เทียบเวลา บอร์ดจึงไม่หยุดรอและยังตรวจเสียงได้ตลอด" },
    ],
  },
};
