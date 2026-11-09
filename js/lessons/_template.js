// =============================================================
// แม่แบบบทเรียน — คัดลอกไฟล์นี้เป็น xx-ชื่อบท.js แล้วแก้เนื้อหา
// จากนั้นเพิ่ม { id: "xx", file: "./xx-ชื่อบท.js" } ใน /js/lessons/index.js
// (ไฟล์ที่ขึ้นต้นด้วย _ จะไม่ถูกโหลดเพราะไม่ได้อยู่ในทะเบียน)
// ทุกช่องที่เป็น html เขียน HTML ได้ เช่น <strong>, <code>, <ul>
// =============================================================
export default {
  id: "xx",                 // ต้องตรงกับ id ใน index.js
  category: "led",          // start | basic | led | input | sound | prog | display | sensor | iot | project (ดู CATEGORIES ใน index.js)
  title: "ชื่อบท",
  subtitle: "คำอธิบายสั้น 1 บรรทัด แสดงบนการ์ดหน้าแรก",
  icon: "💡",               // อีโมจิ 1 ตัว
  duration: 45,             // เวลาเรียนโดยประมาณ (นาที)
  // status: "draft",       // ใส่ไว้ถ้าเนื้อหายังไม่เสร็จ จะแสดงป้าย "กำลังจัดทำ"
  objectives: [
    "วัตถุประสงค์ข้อที่ 1",
    "วัตถุประสงค์ข้อที่ 2",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  // array ของ block เรียงจากบนลงล่าง ชนิดที่รองรับ:
  //   { type: "html",    html: "<h2>..</h2><p>..</p>" }
  //   { type: "callout", variant: "tip" | "warn" | "danger" | "ok", title: "..", html: "<p>..</p>" }
  //   { type: "figure",  svg: "<svg ...>...</svg>", caption: ".." }   ← ใช้ style="fill:var(--text)" เพื่อรองรับโหมดมืด
  //   { type: "tool",    tool: "ohm" | "resistor" | "breadboard" | "led-r" | "pwm" | "board3d", note: "..", options: {} }
  //        ← ฝังเครื่องมือโต้ตอบในหน้า (board3d แสดงเป็นลิงก์) options เช่น pwm: { mode: "blink" }, ohm: { solve: "R" }
  principle: [
    { type: "html", html: "<h2>หัวข้อ</h2><p>เนื้อหา...</p>" },
    { type: "callout", variant: "tip", title: "เกร็ดความรู้", html: "<p>...</p>" },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "LED × 1"],
    table: [
      // device = อุปกรณ์, pin = ขาของอุปกรณ์, to = ต่อไปที่, wire = สีสาย (ไม่ใส่ก็ได้)
      { device: "LED", pin: "ขายาว (+)", to: "GPIO 2 (ผ่าน R 220 Ω)", wire: "#e5484d" },
      { device: "LED", pin: "ขาสั้น (−)", to: "GND", wire: "#222222" },
    ],
    figure: { svg: "<svg viewBox='0 0 100 50'></svg>", caption: "แผนภาพวงจร" },
    warnings: [
      { variant: "danger", title: "ข้อควรระวัง", html: "<p>...</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "sketch.ino",
    source: `void setup() {
  pinMode(2, OUTPUT);
}

void loop() {
}`,
    // คำอธิบายรายบรรทัด: { เลขบรรทัด: "html" }
    notes: {
      2: "ตั้งขา 2 เป็นเอาต์พุต",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  // ดูตัวอย่างเต็มที่ 05-blink.js — ใส่ sim: null ถ้ายังไม่มีฉากจำลอง
  sim: {
    camera: { position: [6, 88, 92], target: [4, -2, 0] },
    watch: [2],                                // ขา GPIO ที่แสดงสถานะใต้ฉาก
    circuit: {
      breadboard: { rows: 30 },                // count: 2 = เบรดบอร์ด 2 แผ่น ใช้ขาได้ทั้งสองฝั่ง (ชื่อรู "1:g16", "2:c19")
      board: { row: 5 },                       // ขาแรกของ ESP32 (ฝั่งเสาอากาศ) เสียบแถว 5 → ขา D2 อยู่แถว 16, GND (ขวา) แถว 18
      parts: [                                 // ชนิดที่รองรับ: ดู PLACERS ใน js/engine/sim-scene.js
        { id: "r1", type: "resistor", ohms: 220, from: "c25", to: "c29" },
        { id: "led1", type: "led", color: "red", anode: "d29", cathode: "d30", gpio: 2 },
      ],
      wires: [                                 // สี: red black yellow green blue orange white purple
        { id: "w1", from: "a16", to: "a25", color: "red" },
        { id: "w2", from: "a30", to: "A-:30", color: "black" },   // รางไฟ: "A-:แถว", "A+:แถว", "J-:แถว", "J+:แถว"
        { id: "w3", from: "a18", to: "A-:18", color: "black" },
      ],
      flows: [{ gpio: 2, path: ["b16", "w1", "r1", "led1", "w2", "w3", "b18"] }],
    },
    labels: { pins: ["R11", "R13"], parts: { r1: "220 Ω", led1: "LED" } },
    // line = เลขบรรทัดในโค้ด, action(sim) = สิ่งที่บรรทัดนั้นทำ, delay = ms ของ delay()
    // action คืนค่า "ชื่อ label" ได้ เพื่อกระโดดไปขั้นที่มี label นั้น (ใช้ทำ if/else)
    script: {
      // lineTime: 20,                         // ใส่เมื่อโค้ดใช้ millis() โดยไม่มี delay() (ms ของบอร์ดต่อบรรทัด)
      setup: [
        { line: 2, action: (sim) => sim.pinMode(2, sim.OUTPUT) },
      ],
      loop: [
        { line: 6, action: (sim) => sim.digitalWrite(2, sim.HIGH) },
        { line: 7, delay: 500 },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      // ปรนัย: answer = index ของตัวเลือกที่ถูก (เริ่มที่ 0)
      { type: "mcq", q: "คำถาม?", choices: ["ก", "ข", "ค", "ง"], answer: 0, explain: "เหตุผล" },
      // ถูก/ผิด: answer = true หรือ false
      { type: "tf", q: "ข้อความ", answer: true, explain: "เหตุผล" },
    ],
  },
};
