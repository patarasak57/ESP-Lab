// บทที่ 22 — Keypad ใส่รหัส
const PASSWORD = "1234";

export default {
  id: "22",
  category: "sensor",
  title: "Keypad ใส่รหัส",
  subtitle: "อ่านปุ่มกดแบบเมทริกซ์ แล้วตรวจรหัสผ่านด้วย String",
  icon: "🔢",
  duration: 50,
  objectives: [
    "อธิบายการสแกนปุ่มกดแบบเมทริกซ์ แถว × คอลัมน์ ได้",
    "ใช้ไลบรารี Keypad อ่านตัวอักษรจากปุ่มกดได้",
    "ใช้ String สะสมตัวอักษรและเปรียบเทียบรหัสผ่านได้",
    "เลือกขา GPIO ที่เหมาะกับการสแกนปุ่ม และหลีกเลี่ยงขาที่มีข้อจำกัดได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>ปุ่ม 16 ปุ่ม ใช้สายแค่ 8 เส้น</h2>
        <p>ถ้าต่อปุ่มละขาจะเปลืองขา GPIO มาก Keypad จึงจัดปุ่มเป็น <strong>เมทริกซ์</strong>: ทุกปุ่มอยู่ตรงจุดตัดของแถวกับคอลัมน์
        เมื่อกดปุ่ม สายแถวกับสายคอลัมน์ของปุ่มนั้นจะต่อถึงกัน ปุ่ม 4 × 4 = 16 ปุ่มจึงใช้สายเพียง 4 + 4 = 8 เส้น</p>
        <h2>การสแกน</h2>
        <p>ESP32 ดึงทีละแถวให้เป็น LOW แล้วอ่านทุกคอลัมน์ (ที่ pull-up ไว้) ถ้าคอลัมน์ไหนเป็น LOW แสดงว่าปุ่มตรงจุดตัดนั้นถูกกด
        ทำวนทุกแถวหลายสิบครั้งต่อวินาที ไลบรารี <strong>Keypad</strong> ทำขั้นตอนนี้และกันสัญญาณเด้งให้แล้ว เราแค่เรียก <code>keypad.getKey()</code></p>`,
    },
    {
      type: "figure",
      caption: "สแกนแถว R2 (ดึงเป็น LOW): ถ้ากดปุ่ม 5 คอลัมน์ C2 จะอ่านได้ LOW จึงรู้ว่าเป็นปุ่ม 5",
      svg: `
<svg viewBox="0 0 600 270" width="600" role="img" aria-label="การสแกนเมทริกซ์ปุ่มกด">
  ${["R1", "R2", "R3", "R4"].map((t, r) => `
  <line x1="70" y1="${50 + r * 52}" x2="300" y2="${50 + r * 52}" style="stroke:${r === 1 ? "var(--danger)" : "var(--border-strong)"}" stroke-width="${r === 1 ? 4 : 2}"/>
  <text x="60" y="${54 + r * 52}" text-anchor="end" style="font:600 12px var(--font-mono);fill:${r === 1 ? "var(--danger)" : "var(--text-2)"}">${t}</text>`).join("")}
  ${["C1", "C2", "C3"].map((t, c) => `
  <line x1="${110 + c * 80}" y1="26" x2="${110 + c * 80}" y2="232" style="stroke:${c === 1 ? "var(--accent)" : "var(--border-strong)"}" stroke-width="${c === 1 ? 4 : 2}"/>
  <text x="${110 + c * 80}" y="252" text-anchor="middle" style="font:600 12px var(--font-mono);fill:${c === 1 ? "var(--accent)" : "var(--text-2)"}">${t}</text>`).join("")}
  ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((k, i) => {
    const c = i % 3, r = (i - c) / 3, hot = k === "5";
    return `<rect x="${94 + c * 80}" y="${34 + r * 52}" width="32" height="32" rx="6" style="fill:${hot ? "var(--warn)" : "var(--surface-2)"};stroke:var(--border-strong)"/>
    <text x="${110 + c * 80}" y="${55 + r * 52}" text-anchor="middle" style="font:700 15px var(--font-mono);fill:${hot ? "#000" : "var(--text)"}">${k}</text>`;
  }).join("")}
  <g style="font:13px var(--font-sans);fill:var(--text)">
    <text x="340" y="70">1. ESP32 สั่ง <tspan style="fill:var(--danger);font-weight:700">R2 = LOW</tspan></text>
    <text x="340" y="104">2. นิ้วกดปุ่ม 5 → R2 ต่อกับ C2</text>
    <text x="340" y="138">3. อ่าน <tspan style="fill:var(--accent);font-weight:700">C2 = LOW</tspan></text>
    <text x="340" y="172">4. สรุปได้ว่าปุ่มคือ 5</text>
    <text x="340" y="206" style="fill:var(--text-2)">ทำซ้ำทุกแถวอย่างรวดเร็ว</text>
  </g>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>เก็บรหัสด้วย String</h2>
        <p><code>String</code> คือชนิดข้อมูลข้อความ ใช้ <code>+=</code> ต่อท้ายได้ และ <code>==</code> เปรียบเทียบได้
        ขั้นตอนของเรา: กดตัวเลข → ต่อเข้า <code>input</code>, กด <code>#</code> → ตรวจรหัส, กด <code>*</code> → ล้าง</p>
        <h2>เลือกขาอย่างไร</h2>
        <p>การสแกนต้องใช้ขาที่เป็นเอาต์พุตได้และมี pull-up จึงใช้ <strong>D34, D35, VP, VN ไม่ได้</strong> (รับเข้าอย่างเดียว ไม่มี pull-up)
        และเลี่ยง <strong>D12</strong> ซึ่งเป็นขาที่ถ้าถูกดึงเป็น HIGH ตอนบูต บอร์ดอาจเปิดไม่ขึ้น
        บทนี้ใช้ D13, D14, D27, D26 เป็นแถว และ D25, D33, D32 เป็นคอลัมน์ ไม่ต่อคอลัมน์ที่ 4 (A–D) เพื่อประหยัดขา</p>`,
    },
    {
      type: "callout",
      variant: "warn",
      title: "ความปลอดภัยของรหัส",
      html: "<p>โค้ดตัวอย่างเก็บรหัสเป็นข้อความตรง ๆ และพิมพ์ทุกปุ่มออก Serial เพื่อการเรียนรู้เท่านั้น ระบบจริงไม่ควรแสดงรหัส ควรจำกัดจำนวนครั้งที่ใส่ผิด (ทำในโครงงานบทที่ 29) และไม่ควรใส่รหัสจริงไว้ในโค้ดที่อัปขึ้น GitHub</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "Keypad เมมเบรน 4×4 × 1", "LED เขียว × 1", "LED แดง × 1", "ตัวต้านทาน 220 Ω × 2", "เบรดบอร์ด × 2", "สายจัมเปอร์ × 11"],
    table: [
      { device: "ESP32", pin: "แถวขวา / แถวซ้าย", to: "1:j5–j19 / 2:a5–a19 (คร่อมเบรดบอร์ด 2 แผ่น)" },
      { device: "Keypad", pin: "R1 R2 R3 R4 C1 C2 C3 C4 (8 เส้น)", to: "2:h20 ถึง 2:h27 ตามลำดับ" },
      { device: "สายแถว", pin: "D13 / D14 / D27 / D26", to: "2:e17→j20, 2:e15→j21, 2:e14→j22, 2:e13→j23", wire: "#e5484d" },
      { device: "สายคอลัมน์", pin: "D25 / D33 / D32", to: "2:e12→j24, 2:e11→j25, 2:e10→j26", wire: "#2f6fd6" },
      { device: "LED แดง (รหัสผิด)", pin: "D23 ผ่าน 220 Ω", to: "1:e5→f5, ขา + 1:c5, ขา − 1:c4 → 1:a4 → ราง −" },
      { device: "LED เขียว (รหัสถูก)", pin: "D22 ผ่าน 220 Ω", to: "1:e6→f6, ขา + 1:c6, ขา − 1:c7 → 1:a7 → ราง −" },
      { device: "สายดำ", pin: "1:f18 (GND)", to: "ราง − แผ่น 1", wire: "#222222" },
    ],
    warnings: [
      { variant: "warn", title: "ลำดับสายบนเมมเบรน", html: "<p>มองจากด้านหน้า สายเรียงจากซ้าย: แถว 1–4 แล้วคอลัมน์ 1–4 ถ้าปุ่มที่ได้ไม่ตรงกับที่กด ให้ตรวจลำดับหรือแก้ <code>rowPins</code> และ <code>colPins</code> ในโค้ด</p>" },
      { variant: "tip", title: "ไม่ต้องใช้ตัวต้านทานกับ Keypad", html: "<p>ไลบรารีเปิด pull-up ภายในของ ESP32 ให้แล้ว ต่อสายตรงได้เลย</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "keypad_password.ino",
    source: `// บทที่ 22: ใส่รหัสด้วย Keypad
#include <Keypad.h>

const byte ROWS = 4, COLS = 3;
char keys[ROWS][COLS] = {
  {'1', '2', '3'},
  {'4', '5', '6'},
  {'7', '8', '9'},
  {'*', '0', '#'}
};
byte rowPins[ROWS] = {13, 14, 27, 26};
byte colPins[COLS] = {25, 33, 32};
Keypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);

const int LED_OK = 22, LED_BAD = 23;
const String PASSWORD = "1234";
String input = "";

void setup() {
  Serial.begin(115200);
  pinMode(LED_OK, OUTPUT);
  pinMode(LED_BAD, OUTPUT);
}

void loop() {
  char key = keypad.getKey();
  if (key == NO_KEY) return;
  Serial.println(key);          // เพื่อการเรียนรู้เท่านั้น
  if (key == '*') {             // ล้างที่กรอกไว้
    input = "";
  } else if (key == '#') {      // ยืนยันรหัส
    bool ok = (input == PASSWORD);
    digitalWrite(ok ? LED_OK : LED_BAD, HIGH);
    Serial.println(ok ? "รหัสถูกต้อง" : "รหัสผิด");
    delay(1000);
    digitalWrite(LED_OK, LOW);
    digitalWrite(LED_BAD, LOW);
    input = "";
  } else {
    input += key;
  }
}`,
    notes: {
      2: "ติดตั้งไลบรารี <strong>Keypad</strong> (by Mark Stanley, Alexander Brevig) จาก Library Manager",
      4: "ใช้ 4 แถว 3 คอลัมน์ เพราะไม่ได้ต่อคอลัมน์ A–D",
      5: "อาร์เรย์ 2 มิติ: <code>keys[แถว][คอลัมน์]</code> บอกว่าแต่ละตำแหน่งคือตัวอักษรอะไร อักขระเดี่ยวใช้ <code>' '</code>",
      11: "ขาที่ต่อสายแถว เรียงตามลำดับ R1–R4",
      12: "ขาที่ต่อสายคอลัมน์ C1–C3",
      13: "สร้างออบเจกต์ Keypad จากข้อมูลทั้งหมด",
      16: "<code>String</code> เก็บข้อความ",
      17: "สะสมตัวอักษรที่กด เริ่มจากข้อความว่าง",
      26: "<code>getKey()</code> ไม่รอ: คืนตัวอักษรเมื่อมีการกดใหม่ ไม่งั้นคืน <code>NO_KEY</code>",
      27: "ไม่มีการกด → จบรอบนี้ทันที",
      30: "<code>*</code> = เริ่มกรอกใหม่",
      32: "<code>==</code> เปรียบเทียบ String ได้เลย ผลเป็น true/false เก็บใน bool",
      33: "เลือกขาด้วย <code>? :</code>: ถูก = เขียว, ผิด = แดง",
      35: "แสดงผล 1 วินาที (ช่วงนี้ไม่รับปุ่ม ปุ่มที่กดจะหายไป)",
      40: "ปุ่มอื่น ๆ (ตัวเลข) ต่อท้าย input",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [8, 215, 255], target: [8, 0, 52] },
    watch: [22, 23],
    inputs: [{ type: "keypad", part: "kp", label: "Keypad" }],
    circuit: {
      breadboard: { rows: 30, count: 2 },
      board: { row: 5 },
      parts: [
        { id: "kp", type: "keypad", pins: ["2:h20", "2:h21", "2:h22", "2:h23", "2:h24", "2:h25", "2:h26", "2:h27"], at: { row: 22, front: 62 } },
        { id: "rb", type: "resistor", ohms: 220, from: "1:e5", to: "1:f5" },
        { id: "ledb", type: "led", color: "red", anode: "1:c5", cathode: "1:c4", gpio: 23 },
        { id: "rg", type: "resistor", ohms: 220, from: "1:e6", to: "1:f6" },
        { id: "ledg", type: "led", color: "green", anode: "1:c6", cathode: "1:c7", gpio: 22 },
      ],
      wires: [
        { id: "r1", from: "2:e17", to: "2:j20", color: "red", height: 6 },
        { id: "r2", from: "2:e15", to: "2:j21", color: "orange", height: 8 },
        { id: "r3", from: "2:e14", to: "2:j22", color: "yellow", height: 10 },
        { id: "r4", from: "2:e13", to: "2:j23", color: "green", height: 12 },
        { id: "c1", from: "2:e12", to: "2:j24", color: "blue", height: 14 },
        { id: "c2", from: "2:e11", to: "2:j25", color: "purple", height: 16 },
        { id: "c3", from: "2:e10", to: "2:j26", color: "white", height: 18 },
        { id: "kb", from: "1:a4", to: "1:A-:4", color: "black" },
        { id: "kg", from: "1:a7", to: "1:A-:7", color: "black" },
        { id: "wg", from: "1:f18", to: "1:A-:18", color: "black", height: 10 },
      ],
      flows: [
        { gpio: 23, path: ["1:g5", "rb", "ledb", "kb", "wg", "1:g18"] },
        { gpio: 22, path: ["1:g6", "rg", "ledg", "kg", "wg", "1:g18"], color: 0x7dff9a },
      ],
    },
    labels: { pins: ["R0", "R1", "R13"], parts: { kp: "กดปุ่มได้เลย" } },
    script: {
      lineTime: 2,
      setup: [
        { line: 20, action: (s) => { s.serialBegin(115200); s.vars.input = ""; } },
        { line: 21, action: (s) => s.pinMode(22, s.OUTPUT) },
        { line: 22, action: (s) => s.pinMode(23, s.OUTPUT) },
      ],
      loop: [
        { line: 26, action: (s) => { s.vars.key = s.keypadGetKey(); } },
        { line: 27, action: (s) => (s.vars.key === null ? 0 : null) },
        { line: 28, action: (s) => s.serialPrintln(s.vars.key) },
        { line: 29, action: (s) => (s.vars.key === "*" ? null : "hash") },
        { line: 30, action: (s) => { s.vars.input = ""; return 0; } },
        { line: 31, label: "hash", action: (s) => (s.vars.key === "#" ? null : "add") },
        { line: 32, action: (s) => { s.vars.ok = s.vars.input === PASSWORD; } },
        { line: 33, action: (s) => s.digitalWrite(s.vars.ok ? 22 : 23, s.HIGH) },
        { line: 34, action: (s) => s.serialPrintln(s.vars.ok ? "รหัสถูกต้อง" : "รหัสผิด") },
        { line: 35, delay: 1000 },
        { line: 36, action: (s) => s.digitalWrite(22, s.LOW) },
        { line: 37, action: (s) => s.digitalWrite(23, s.LOW) },
        { line: 38, action: (s) => { s.vars.input = ""; return 0; } },
        { line: 40, label: "add", action: (s) => { s.vars.input += s.vars.key; } },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "Keypad 4×4 ใช้สายสัญญาณกี่เส้น",
        choices: ["4", "8", "16", "32"],
        answer: 1,
        explain: "แถว 4 เส้น + คอลัมน์ 4 เส้น ปุ่มแต่ละปุ่มอยู่ตรงจุดตัด",
      },
      {
        type: "mcq",
        q: "ขาใดไม่เหมาะจะใช้สแกน Keypad",
        choices: ["D13", "D27", "D34", "D25"],
        answer: 2,
        explain: "D34 รับเข้าอย่างเดียวและไม่มี pull-up ภายใน",
      },
      {
        type: "mcq",
        q: "keypad.getKey() คืนอะไรเมื่อไม่มีการกดปุ่มใหม่",
        choices: ["รอจนกว่าจะมีการกด", "NO_KEY", "ตัวอักษรล่าสุด", "−1 เสมอ"],
        answer: 1,
        explain: "getKey() ไม่หยุดรอ จึงเขียนร่วมกับงานอื่นใน loop() ได้",
      },
      {
        type: "tf",
        q: "ถ้า input เก็บ \"12\" แล้วทำ input += '3'; ค่าของ input จะเป็น \"123\"",
        answer: true,
        explain: "+= กับ String คือการต่อข้อความ ไม่ใช่การบวกเลข",
      },
      {
        type: "mcq",
        q: "ในโค้ดตัวอย่าง ถ้ากด 1 2 3 4 # จะเกิดอะไรขึ้น",
        choices: ["LED เขียวติด 1 วินาที", "LED แดงติด 1 วินาที", "ล้างรหัสโดยไม่มีไฟ", "บอร์ดรีเซ็ต"],
        answer: 0,
        explain: "input == \"1234\" จึงเปิด LED_OK แล้วล้างรหัส",
      },
      {
        type: "tf",
        q: "การเก็บรหัสจริงไว้ในโค้ดแล้วอัปโหลดขึ้น GitHub แบบสาธารณะถือว่าปลอดภัย",
        answer: false,
        explain: "ใครก็อ่านรหัสได้ ควรแยกไว้ในไฟล์ที่ไม่อัปโหลด และระบบจริงควรจำกัดการลองผิด",
      },
    ],
  },
};
