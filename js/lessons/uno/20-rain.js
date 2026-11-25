// ฉบับ UNO บทที่ 20 — เซนเซอร์น้ำฝน (บทใหม่สำหรับชุดเซนเซอร์ ไม่มีต้นฉบับ ESP32)
// AO → A0, DO → ขา 2, LED เตือนขา 7
import { kitCircuit, lineFinder, KIT_CAMERA } from "./kit.js";

const SOURCE = `// บทที่ 20: เซนเซอร์น้ำฝน — อ่านทั้ง AO และ DO
const int RAIN_AO = A0;   // แอนะล็อก: แห้ง ≈ 1000, เปียกมาก ≈ 300
const int RAIN_DO = 2;    // ดิจิทัล: LOW = น้ำเกินระดับที่ตั้งไว้
const int LED_PIN = 7;    // ไฟเตือนฝนตก

void setup() {
  Serial.begin(115200);
  pinMode(RAIN_DO, INPUT);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  int raw = analogRead(RAIN_AO);
  bool raining = (digitalRead(RAIN_DO) == LOW);
  digitalWrite(LED_PIN, raining ? HIGH : LOW);

  Serial.print("AO = ");
  Serial.print(raw);
  if (raw > 800) {
    Serial.println("  แห้ง");
  } else if (raw > 500) {
    Serial.println("  ฝนปรอย");
  } else {
    Serial.println("  ฝนตกหนัก");
  }
  delay(500);
}`;
const L = lineFinder(SOURCE);

const { circuit, wiringTable } = kitCircuit({
  modules: [{ id: "rain", variant: "rain", name: "โมดูลน้ำฝน", row: 20, threshold: 0.4,
    pinNames: ["VCC", "GND", "DO", "AO"], pins: ["5V", "GND2", "D2", "A0"] }],
  leds: [{ id: "led", pin: 7, row: 13, color: "red" }],
});

export default {
  id: "20",
  board: "uno",
  category: "sensor",
  title: "เซนเซอร์น้ำฝน",
  subtitle: "อ่านค่าน้ำบนแผ่นรับน้ำฝนได้ทั้งแบบแอนะล็อก (AO) และดิจิทัล (DO) แล้วแยกระดับฝน",
  icon: "🌧️",
  duration: 40,
  objectives: [
    "อธิบายหลักการทำงานของแผ่นรับน้ำฝนและวงจรเปรียบเทียบ LM393 บนโมดูลได้",
    "บอกความแตกต่างระหว่างขา AO และ DO ของโมดูลเซนเซอร์ได้",
    "ปรับระดับการทำงานของ DO ด้วยตัวปรับบนโมดูลได้",
    "เขียนโปรแกรมแยกระดับฝนจากค่า analogRead() ด้วย if / else if ได้",
  ],

  principle: [
    {
      type: "html",
      html: `
        <h2>น้ำฝนทำให้ความต้านทานลดลง</h2>
        <p>แผ่นรับน้ำฝนมีลายทองแดง 2 ชุดวางสลับกันเหมือนหวี ตอนแห้งลายทั้งสองไม่ต่อถึงกัน ความต้านทานสูงมาก
        เมื่อมีหยดน้ำมาเชื่อมระหว่างลาย น้ำ (ซึ่งมีแร่ธาตุละลายอยู่) จะนำไฟฟ้าได้เล็กน้อย ความต้านทานจึงลดลง
        <strong>ยิ่งน้ำมาก ความต้านทานยิ่งต่ำ</strong></p>
        <p>แผ่นรับน้ำต่อกับแผงวงจรเล็กอีกแผ่นที่ทำหน้าที่เป็น <strong>วงจรแบ่งแรงดัน</strong> (คล้ายบทที่ 8 LDR)
        แล้วส่งแรงดันออกมาที่ขา AO และส่งต่อเข้าวงจรเปรียบเทียบ <strong>LM393</strong> เพื่อสร้างสัญญาณดิจิทัลที่ขา DO</p>
        <h2>ขา AO กับ DO ต่างกันอย่างไร</h2>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>ขา</th><th>สัญญาณ</th><th>อ่านด้วย</th><th>เหมาะกับ</th></tr></thead>
          <tbody>
            <tr><td class="pin">AO</td><td>แรงดัน 0–5 V ต่อเนื่อง (แห้ง = สูง, เปียก = ต่ำ)</td><td><code>analogRead()</code> ได้ 0–1023</td><td>วัดว่าฝนตกมากน้อยแค่ไหน</td></tr>
            <tr><td class="pin">DO</td><td>HIGH หรือ LOW เท่านั้น (LOW = น้ำเกินระดับ)</td><td><code>digitalRead()</code></td><td>แค่อยากรู้ว่าฝนตกหรือไม่</td></tr>
          </tbody>
        </table></div>
        <p>ระดับที่ DO เปลี่ยนจาก HIGH เป็น LOW ตั้งได้ด้วย <strong>ตัวปรับสีฟ้า</strong> บนโมดูล
        เมื่อ DO เป็น LOW ไฟ LED เล็กบนโมดูลจะติด ใช้ตรวจการตั้งค่าได้โดยไม่ต้องเขียนโปรแกรม</p>`,
    },
    {
      type: "figure",
      caption: "ค่า AO ลดลงเมื่อน้ำบนแผ่นมากขึ้น โปรแกรมแบ่งเป็น 3 ระดับ ส่วน DO เปลี่ยนเป็น LOW เมื่อเลยระดับที่ตั้งด้วยตัวปรับ",
      svg: `
<svg viewBox="0 0 620 210" width="620" role="img" aria-label="กราฟค่า AO ของเซนเซอร์น้ำฝนเทียบกับปริมาณน้ำ">
  <line x1="70" y1="20" x2="70" y2="170" style="stroke:var(--text-3)"/>
  <line x1="70" y1="170" x2="590" y2="170" style="stroke:var(--text-3)"/>
  <text x="60" y="34" text-anchor="end" style="font:12px var(--font-mono);fill:var(--text-2)">1000</text>
  <text x="60" y="170" text-anchor="end" style="font:12px var(--font-mono);fill:var(--text-2)">300</text>
  <rect x="70" y="20" width="520" height="38" style="fill:var(--ok)" opacity="0.12"/>
  <rect x="70" y="58" width="520" height="58" style="fill:var(--warn)" opacity="0.12"/>
  <rect x="70" y="116" width="520" height="54" style="fill:var(--danger)" opacity="0.12"/>
  <text x="580" y="44" text-anchor="end" style="font:600 12px var(--font-sans);fill:var(--text)">raw &gt; 800 แห้ง</text>
  <text x="580" y="92" text-anchor="end" style="font:600 12px var(--font-sans);fill:var(--text)">500–800 ฝนปรอย</text>
  <text x="580" y="150" text-anchor="end" style="font:600 12px var(--font-sans);fill:var(--text)">raw ≤ 500 ฝนตกหนัก</text>
  <polyline fill="none" style="stroke:var(--accent)" stroke-width="3" points="70,26 160,30 230,48 300,80 380,118 460,148 590,162"/>
  <line x1="300" y1="20" x2="300" y2="190" style="stroke:var(--text-3)" stroke-dasharray="4 4"/>
  <text x="300" y="204" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">ระดับที่ตั้งด้วยตัวปรับ → DO = LOW, ไฟบนโมดูลติด</text>
  <text x="330" y="186" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">ปริมาณน้ำบนแผ่น →</text>
</svg>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "ยืดอายุแผ่นรับน้ำ",
      html: "<p>ลายทองแดงที่มีไฟเลี้ยงตลอดเวลาจะเกิดสนิมเร็วเมื่อเปียก (ไฟฟ้าเร่งการกัดกร่อน) งานจริงนิยมต่อ VCC ของโมดูลกับขาดิจิทัล แล้วเปิดไฟเฉพาะตอนจะอ่านค่า เช่น ทุก 1 นาที</p>",
    },
  ],

  wiring: {
    parts: ["Arduino UNO R3 + สาย USB × 1", "โมดูลเซนเซอร์น้ำฝน (แผ่นรับน้ำ + แผงวงจร LM393) × 1", "LED แดง × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ผู้–ผู้ และผู้–เมีย"],
    table: wiringTable,
    warnings: [
      { variant: "warn", title: "อย่าให้น้ำโดนแผงวงจร", html: "<p>หยดน้ำลงได้เฉพาะแผ่นรับน้ำ แผงวงจรเล็กและบอร์ด UNO ต้องแห้งเสมอ ทดลองด้วยนิ้วชื้นหรือฟองน้ำหมาด ๆ แทนการเทน้ำ</p>" },
      { variant: "tip", title: "ปรับตัวปรับก่อนทดลอง", html: "<p>หยดน้ำ 2–3 หยดบนแผ่น แล้วหมุนตัวปรับจนไฟ DO บนโมดูลเพิ่งติด จะได้ระดับ \"ฝนเริ่มตก\" ที่ต้องการ</p>" },
    ],
  },

  code: {
    filename: "rain_sensor.ino",
    source: SOURCE,
    notes: {
      [L("RAIN_AO = A0")]: "ขา AO ต่อขาแอนะล็อก A0 ค่าโดยประมาณ: แห้ง ≈ 1000 เปียกมาก ≈ 300 ของจริงต่างกันตามรุ่นและไฟเลี้ยง ให้ดูค่าจริงใน Serial Monitor ก่อน",
      [L("RAIN_DO = 2")]: "ขา DO เป็นดิจิทัล โมดูลขับแรงดันออกมาเอง จึงใช้ <code>INPUT</code> ธรรมดา",
      [L("int raw")]: "อ่านค่าแอนะล็อก 0–1023 (ADC 10 บิตของ UNO)",
      [L("bool raining")]: "DO เป็น <strong>LOW เมื่อเปียก</strong> (กลับด้านกับที่หลายคนคาด) จึงเทียบกับ <code>LOW</code>",
      [L("raining ? HIGH : LOW")]: "ตัวดำเนินการ <code>? :</code> เลือกค่า: ถ้า raining เป็นจริงได้ HIGH ไม่จริงได้ LOW",
      [L("Serial.print(raw)")]: "<code>Serial.print</code> ไม่ขึ้นบรรทัดใหม่ ข้อความถัดไปจึงต่อท้ายบรรทัดเดียวกัน",
      [L("if (raw > 800)")]: "ค่าสูง = แห้ง ตรวจจากระดับแห้งสุดก่อน",
      [L("else if (raw > 500)")]: "มาถึงบรรทัดนี้แปลว่า raw ≤ 800 แล้ว จึงเขียนแค่ <code>raw &gt; 500</code> ก็พอ",
      [L("delay(500)")]: "อ่านทุกครึ่งวินาที ฝนเปลี่ยนช้า ไม่ต้องอ่านถี่",
    },
  },

  sim: {
    camera: KIT_CAMERA,
    watch: [14, 2, 7],
    inputs: [{
      type: "slider", part: "rain", gpio: 14, label: "🌧️ น้ำบนแผ่นรับน้ำฝน", min: 0, max: 100, value: 0, unit: "%",
      toAnalog: (v) => (1000 - v * 7) * 4, toPart: (v) => v / 100,
      also: [{ gpio: 2, toInput: (v) => ({ digital: v >= 40 ? 0 : 1 }) }],
    }],
    circuit,
    labels: { pins: ["D2", "A0", "D7", "5V"], parts: { rain: "เซนเซอร์น้ำฝน", led: "ไฟเตือน" } },
    script: {
      setup: [
        { line: L("Serial.begin"), action: (s) => s.serialBegin(115200) },
        { line: L("pinMode(RAIN_DO"), action: (s) => s.pinMode(2, s.INPUT) },
        { line: L("pinMode(LED_PIN"), action: (s) => s.pinMode(7, s.OUTPUT) },
      ],
      loop: [
        { line: L("int raw"), action: (s) => { s.vars.raw = s.analogRead(14); } },
        { line: L("bool raining"), action: (s) => { s.vars.rain = s.digitalRead(2) === s.LOW; } },
        { line: L("raining ? HIGH : LOW"), action: (s) => s.digitalWrite(7, s.vars.rain ? s.HIGH : s.LOW) },
        { line: L('Serial.print("AO'), action: (s) => s.serialPrint("AO = ") },
        { line: L("Serial.print(raw)"), action: (s) => s.serialPrint(s.vars.raw) },
        { line: L("if (raw > 800)"), action: (s) => (s.vars.raw > 800 ? null : "mid") },
        { line: L('"  แห้ง"'), action: (s) => { s.serialPrintln("  แห้ง"); return "wait"; } },
        { line: L("else if (raw > 500)"), label: "mid", action: (s) => (s.vars.raw > 500 ? null : "heavy") },
        { line: L('"  ฝนปรอย"'), action: (s) => { s.serialPrintln("  ฝนปรอย"); return "wait"; } },
        { line: L('"  ฝนตกหนัก"'), label: "heavy", action: (s) => s.serialPrintln("  ฝนตกหนัก") },
        { line: L("delay(500)"), label: "wait", delay: 500 },
      ],
    },
  },

  quiz: {
    questions: [
      { type: "mcq", q: "เมื่อมีน้ำบนแผ่นรับน้ำฝนมากขึ้น ความต้านทานระหว่างลายทองแดงเป็นอย่างไร",
        choices: ["สูงขึ้น", "ลดลง", "เท่าเดิม", "เป็นศูนย์ทันที"], answer: 1,
        explain: "น้ำเชื่อมลายทองแดงทั้งสองชุดและนำไฟฟ้าได้เล็กน้อย ยิ่งน้ำมากความต้านทานยิ่งต่ำ" },
      { type: "mcq", q: "ถ้าต้องการรู้ว่าฝนตก \"มากหรือน้อย\" ควรอ่านขาใดของโมดูล",
        choices: ["DO ด้วย digitalRead()", "AO ด้วย analogRead()", "VCC", "GND"], answer: 1,
        explain: "AO ให้ค่าต่อเนื่อง 0–1023 บอกระดับได้ ส่วน DO บอกได้แค่ เกิน/ไม่เกิน ระดับที่ตั้ง" },
      { type: "tf", q: "ขา DO ของโมดูลน้ำฝนเป็น LOW เมื่อแผ่นรับน้ำเปียกเกินระดับที่ตั้งไว้", answer: true,
        explain: "วงจร LM393 ดึงขา DO ลง LOW และไฟ DO บนโมดูลจะติด" },
      { type: "mcq", q: "ระดับที่ขา DO เปลี่ยนสถานะปรับได้ด้วยอะไร",
        choices: ["แก้ค่าในโค้ด", "ตัวปรับ (trimmer) สีฟ้าบนโมดูล", "เปลี่ยนสาย USB", "กดปุ่ม RESET"], answer: 1,
        explain: "ตัวปรับตั้งแรงดันอ้างอิงของวงจรเปรียบเทียบ LM393" },
      { type: "mcq", q: "ถ้า raw = 650 โปรแกรมในบทนี้จะพิมพ์ข้อความใด",
        choices: ["แห้ง", "ฝนปรอย", "ฝนตกหนัก", "ไม่พิมพ์อะไร"], answer: 1,
        explain: "650 ไม่มากกว่า 800 แต่มากกว่า 500 จึงเข้าเงื่อนไข else if" },
      { type: "tf", q: "การจ่ายไฟให้แผ่นรับน้ำตลอดเวลาช่วยให้ลายทองแดงไม่เป็นสนิม", answer: false,
        explain: "ไฟฟ้าเร่งการกัดกร่อนเมื่อแผ่นเปียก งานจริงจึงจ่ายไฟเฉพาะตอนอ่านค่า" },
    ],
  },
};
