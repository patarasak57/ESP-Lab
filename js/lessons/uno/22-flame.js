// ฉบับ UNO บทที่ 22 — เซนเซอร์ตรวจจับเปลวไฟ (บทใหม่สำหรับชุดเซนเซอร์)
// DO → ขา 2, AO → A0, LED เตือนขา 7
import { kitCircuit, lineFinder, KIT_CAMERA } from "./kit.js";

const SOURCE = `// บทที่ 22: เตือนไฟไหม้ด้วยเซนเซอร์เปลวไฟ
const int FLAME_DO = 2;     // LOW = พบเปลวไฟ
const int FLAME_AO = A0;    // ยิ่งไฟใกล้หรือแรง ค่ายิ่งต่ำ
const int LED_ALARM = 7;

void setup() {
  Serial.begin(115200);
  pinMode(FLAME_DO, INPUT);
  pinMode(LED_ALARM, OUTPUT);
}

void loop() {
  int ir = analogRead(FLAME_AO);
  if (digitalRead(FLAME_DO) == LOW) {
    Serial.print("พบเปลวไฟ! AO = ");
    Serial.println(ir);
    digitalWrite(LED_ALARM, HIGH);
    delay(100);
    digitalWrite(LED_ALARM, LOW);
    delay(100);
  } else {
    digitalWrite(LED_ALARM, LOW);
    delay(300);
  }
}`;
const L = lineFinder(SOURCE);

const { circuit, wiringTable } = kitCircuit({
  modules: [{ id: "flame", variant: "flame", name: "โมดูลเปลวไฟ", row: 20, threshold: 0.3,
    pinNames: ["VCC", "GND", "DO", "AO"], pins: ["5V", "GND2", "D2", "A0"] }],
  leds: [{ id: "led", pin: 7, row: 13, color: "red" }],
});

export default {
  id: "22",
  board: "uno",
  category: "sensor",
  title: "เซนเซอร์ตรวจจับเปลวไฟ",
  subtitle: "รับแสงอินฟราเรดจากเปลวไฟ แล้วกะพริบไฟเตือนและรายงานความแรงทาง Serial Monitor",
  icon: "🕯️",
  duration: 40,
  objectives: [
    "อธิบายว่าเซนเซอร์เปลวไฟตรวจจับเปลวไฟจากรังสีอินฟราเรดได้อย่างไร",
    "บอกข้อจำกัดเรื่องมุมรับ ระยะ และแสงแดดของเซนเซอร์เปลวไฟได้",
    "ใช้ DO ตัดสินใจและใช้ AO บอกความแรงในโปรแกรมเดียวกันได้",
    "ทดสอบเซนเซอร์กับเปลวไฟจริงอย่างปลอดภัยได้",
  ],

  principle: [
    {
      type: "html",
      html: `
        <h2>เปลวไฟปล่อยอินฟราเรด</h2>
        <p>เปลวไฟปล่อยแสงออกมาหลายช่วงคลื่น รวมทั้ง <strong>อินฟราเรดช่วง 760–1100 nm</strong> ซึ่งตาเรามองไม่เห็น
        ตัวรับบนโมดูล (หน้าตาเหมือน LED สีดำ) คือ <strong>โฟโตทรานซิสเตอร์</strong> ที่มีฟิลเตอร์กรองให้ผ่านเฉพาะอินฟราเรด
        เมื่อได้รับอินฟราเรดมากขึ้นจะนำกระแสมากขึ้น แรงดันที่ขา AO จึง <strong>ลดลง</strong></p>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>ขา</th><th>ไม่มีไฟ</th><th>มีเปลวไฟ</th></tr></thead>
          <tbody>
            <tr><td class="pin">AO</td><td>ค่าสูง (ประมาณ 1000)</td><td>ค่าลดลง ยิ่งใกล้ยิ่งต่ำ</td></tr>
            <tr><td class="pin">DO</td><td>HIGH</td><td>LOW และไฟ DO บนโมดูลติด</td></tr>
          </tbody>
        </table></div>
        <h2>ข้อจำกัดที่ต้องรู้</h2>
        <ul>
          <li><strong>มุมรับประมาณ 60°</strong> ต้องหันตัวรับไปทางที่อาจเกิดไฟ</li>
          <li><strong>ระยะประมาณ 1 เมตร</strong> สำหรับเปลวไฟเล็ก เช่น ไฟแช็กหรือเทียน</li>
          <li><strong>แสงแดดและหลอดไส้</strong> มีอินฟราเรดมาก ทำให้ DO ทำงานผิดได้ ควรทดลองในที่ร่ม</li>
          <li>เป็นอุปกรณ์เพื่อการเรียนรู้ ไม่ใช่เครื่องตรวจจับไฟไหม้ตามมาตรฐานอาคาร</li>
        </ul>`,
    },
    {
      type: "html",
      html: `
        <h2>แนวคิดของโปรแกรม</h2>
        <p>ใช้ <strong>DO</strong> ตัดสินว่ามีไฟหรือไม่ (ตั้งระดับด้วยตัวปรับบนโมดูล) แล้วอ่าน <strong>AO</strong>
        มาแสดงประกอบว่าไฟแรงหรือใกล้แค่ไหน เมื่อพบไฟ LED จะกะพริบเร็ว (ติด 100 ms ดับ 100 ms) ซึ่งเห็นชัดกว่าการติดค้าง</p>`,
    },
    {
      type: "callout",
      variant: "danger",
      title: "ความปลอดภัยเมื่อทดลองกับไฟจริง",
      html: `<ul style="margin:0;padding-left:1.2em">
        <li>ใช้เทียนหรือไฟแช็กภายใต้การดูแลของวิทยากร ห่างเซนเซอร์อย่างน้อย 20 cm</li>
        <li>วางบนโต๊ะที่ไม่ติดไฟ เก็บกระดาษ สายไฟ และแอลกอฮอล์ให้ห่าง</li>
        <li>เตรียมภาชนะใส่น้ำหรือผ้าชุบน้ำไว้ใกล้ ๆ ห้ามทดลองใกล้เซนเซอร์แก๊ส MQ-2 ที่กำลังทดสอบด้วยแก๊ส</li>
      </ul>`,
    },
  ],

  wiring: {
    parts: ["Arduino UNO R3 + สาย USB × 1", "โมดูลเซนเซอร์เปลวไฟ × 1", "LED แดง × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์", "เทียนไข (ทดลองกับของจริง)"],
    table: wiringTable,
    warnings: [
      { variant: "tip", title: "โมดูล 3 ขา", html: "<p>บางรุ่นมีแค่ VCC, GND, DO (ไม่มี AO) ให้ตัดบรรทัด analogRead และการพิมพ์ค่า AO ออก โปรแกรมส่วนที่เหลือใช้ได้เหมือนเดิม</p>" },
    ],
  },

  code: {
    filename: "flame_alarm.ino",
    source: SOURCE,
    notes: {
      [L("FLAME_DO = 2")]: "DO เป็น LOW เมื่อพบเปลวไฟ (ไฟ DO บนโมดูลติด)",
      [L("FLAME_AO = A0")]: "AO ยิ่งต่ำ แปลว่าอินฟราเรดยิ่งมาก คือไฟใกล้หรือแรงขึ้น",
      [L("int ir")]: "อ่านค่าความแรงไว้ก่อน ใช้แสดงผลเมื่อพบไฟ",
      [L("if (digitalRead(FLAME_DO) == LOW)")]: "ใช้ DO ตัดสินใจ ระดับที่ไวแค่ไหนปรับด้วยตัวปรับบนโมดูล ไม่ต้องแก้โค้ด",
      [L("digitalWrite(LED_ALARM, HIGH)")]: "กะพริบเร็ว 5 ครั้งต่อวินาที ดึงความสนใจได้ดีกว่าไฟติดค้าง",
      [L("} else {")]: "ไม่มีไฟ: ปิดไฟเตือนแล้วรอ 300 ms ก่อนตรวจใหม่",
    },
  },

  sim: {
    camera: KIT_CAMERA,
    watch: [14, 2, 7],
    inputs: [{
      type: "slider", part: "flame", gpio: 14, label: "🕯️ ความแรงของเปลวไฟ", min: 0, max: 100, value: 0, unit: "%",
      toAnalog: (v) => (1010 - v * 9) * 4, toPart: (v) => v / 100,
      also: [{ gpio: 2, toInput: (v) => ({ digital: v >= 30 ? 0 : 1 }) }],
    }],
    circuit,
    labels: { pins: ["D2", "A0", "D7", "5V"], parts: { flame: "เซนเซอร์เปลวไฟ", led: "ไฟเตือน" } },
    script: {
      setup: [
        { line: L("Serial.begin"), action: (s) => s.serialBegin(115200) },
        { line: L("pinMode(FLAME_DO"), action: (s) => s.pinMode(2, s.INPUT) },
        { line: L("pinMode(LED_ALARM"), action: (s) => s.pinMode(7, s.OUTPUT) },
      ],
      loop: [
        { line: L("int ir"), action: (s) => { s.vars.ir = s.analogRead(14); } },
        { line: L("if (digitalRead(FLAME_DO) == LOW)"), action: (s) => (s.digitalRead(2) === s.LOW ? null : "none") },
        { line: L('Serial.print("พบเปลวไฟ'), action: (s) => s.serialPrint("พบเปลวไฟ! AO = ") },
        { line: L("Serial.println(ir)"), action: (s) => s.serialPrintln(s.vars.ir) },
        { line: L("digitalWrite(LED_ALARM, HIGH)"), action: (s) => s.digitalWrite(7, s.HIGH) },
        { line: L("delay(100)", 1), delay: 100 },
        { line: L("digitalWrite(LED_ALARM, LOW)", 1), action: (s) => s.digitalWrite(7, s.LOW) },
        { line: L("delay(100)", 2), delay: 100, action: () => 0 },
        { line: L("digitalWrite(LED_ALARM, LOW)", 2), label: "none", action: (s) => s.digitalWrite(7, s.LOW) },
        { line: L("delay(300)"), delay: 300 },
      ],
    },
  },

  quiz: {
    questions: [
      { type: "mcq", q: "เซนเซอร์เปลวไฟในบทนี้ตรวจจับอะไรจากเปลวไฟ",
        choices: ["ความร้อนที่ผิวสัมผัส", "รังสีอินฟราเรด", "ควัน", "เสียง"], answer: 1,
        explain: "ตัวรับเป็นโฟโตทรานซิสเตอร์ที่ไวต่ออินฟราเรดช่วง 760–1100 nm" },
      { type: "mcq", q: "เมื่อเปลวไฟเข้าใกล้เซนเซอร์มากขึ้น ค่า AO เป็นอย่างไร",
        choices: ["สูงขึ้น", "ลดลง", "คงที่", "สลับไปมา"], answer: 1,
        explain: "อินฟราเรดมากขึ้น โฟโตทรานซิสเตอร์นำกระแสมากขึ้น แรงดัน AO จึงลดลง" },
      { type: "tf", q: "แสงแดดอาจทำให้เซนเซอร์เปลวไฟแจ้งเตือนผิดพลาด", answer: true,
        explain: "แสงแดดมีอินฟราเรดปริมาณมาก ควรทดลองในที่ร่ม" },
      { type: "mcq", q: "ในโปรแกรมบทนี้ ใช้ขาใดตัดสินว่ามีไฟหรือไม่",
        choices: ["AO", "DO", "VCC", "ขา 7"], answer: 1,
        explain: "if (digitalRead(FLAME_DO) == LOW) ใช้ DO ตัดสินใจ ส่วน AO ใช้แสดงความแรง" },
      { type: "mcq", q: "มุมรับของเซนเซอร์เปลวไฟประมาณเท่าใด",
        choices: ["10°", "60°", "180°", "360°"], answer: 1,
        explain: "ประมาณ 60° จึงต้องหันตัวรับไปยังจุดที่อาจเกิดไฟ" },
      { type: "tf", q: "โมดูลเซนเซอร์เปลวไฟราคาถูกใช้แทนเครื่องตรวจจับไฟไหม้ตามมาตรฐานอาคารได้", answer: false,
        explain: "เป็นอุปกรณ์เพื่อการเรียนรู้ ไม่ผ่านการรับรองมาตรฐานความปลอดภัย" },
    ],
  },
};
