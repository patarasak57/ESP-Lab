// บทที่ 12 — Servo มอเตอร์
export default {
  id: "12",
  category: "sound",
  title: "Servo มอเตอร์",
  subtitle: "ควบคุมมุมของเซอร์โวด้วยสัญญาณ PWM",
  icon: "⚙️",
  duration: 45,
  objectives: [
    "อธิบายการควบคุมมุมเซอร์โวด้วยความกว้างพัลส์ได้",
    "ติดตั้งและใช้ไลบรารี ESP32Servo ได้",
    "ต่อไฟเลี้ยงเซอร์โวอย่างถูกต้องและปลอดภัยได้",
    "เขียนโปรแกรมสั่งเซอร์โวหมุนไปยังมุมที่ต้องการได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>เซอร์โวต่างจากมอเตอร์ธรรมดาอย่างไร</h2>
        <p>มอเตอร์ทั่วไปจ่ายไฟแล้วหมุนไม่หยุด แต่ <strong>เซอร์โว</strong> มีเฟือง ตัวต้านทานปรับค่าวัดตำแหน่ง
        และวงจรควบคุมอยู่ข้างใน จึง <strong>หมุนไปยังมุมที่สั่งแล้วหยุดค้างไว้</strong> (SG90 หมุนได้ 0–180°)
        เหมาะกับงานเปิด–ปิดฝา คันโยก หรือแขนกล</p>
        <h2>สั่งมุมด้วยความกว้างพัลส์</h2>
        <p>ESP32 ส่งพัลส์ทุก 20 ms (50 Hz) <strong>ความกว้างของพัลส์</strong> บอกมุม: พัลส์สั้นหมุนไปทางหนึ่ง พัลส์ยาวหมุนไปอีกทาง</p>`,
    },
    {
      type: "figure",
      caption: "ทุก 20 ms ส่งพัลส์หนึ่งครั้ง: 0.5 ms = 0°, ≈1.45 ms = 90°, 2.4 ms = 180°",
      svg: `
<svg viewBox="0 0 620 230" width="620" role="img" aria-label="ความกว้างพัลส์ควบคุมมุมเซอร์โว">
  ${[[0.5, "0°", 0], [1.45, "90°", 90], [2.4, "180°", 180]].map(([w, lab, ang], i) => {
    const y = 40 + i * 66;
    const pw = w * 30;
    const cx = 560, cy = y + 4;
    const a = (180 - ang) * Math.PI / 180;
    return `
    <text x="16" y="${y + 8}" style="font:600 13px var(--font-mono);fill:var(--text)">${w} ms</text>
    <polyline fill="none" style="stroke:var(--accent)" stroke-width="2.5" points="90,${y + 20} 100,${y + 20} 100,${y - 10} ${100 + pw},${y - 10} ${100 + pw},${y + 20} 400,${y + 20} 400,${y - 10} ${400 + pw},${y - 10} ${400 + pw},${y + 20} 470,${y + 20}"/>
    <path d="M${cx - 34} ${cy} A34 34 0 0 1 ${cx + 34} ${cy}" fill="none" style="stroke:var(--border-strong)" stroke-width="2"/>
    <line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(a) * 30}" y2="${cy - Math.sin(a) * 30}" style="stroke:var(--warn)" stroke-width="4" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${cy}" r="4" style="fill:var(--text)"/>
    <text x="${cx}" y="${cy + 22}" text-anchor="middle" style="font:600 13px var(--font-mono);fill:var(--warn)">${lab}</text>`;
  }).join("")}
  <line x1="100" y1="222" x2="400" y2="222" style="stroke:var(--text-3)"/>
  <text x="250" y="218" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">20 ms (50 Hz)</text>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>ไลบรารี ESP32Servo</h2>
        <p>คำสั่ง <code>Servo</code> ของ Arduino UNO ใช้กับ ESP32 ไม่ได้โดยตรง ให้ติดตั้งไลบรารี <strong>ESP32Servo</strong>
        ผ่าน Arduino IDE: แถบ <strong>Library Manager</strong> → ค้นหา <code>ESP32Servo</code> → Install
        จากนั้นใช้งานได้ 3 คำสั่งหลัก:</p>
        <ul>
          <li><code>Servo myServo;</code> สร้างตัวแปรเซอร์โว</li>
          <li><code>myServo.attach(ขา, 500, 2400);</code> ผูกกับขา GPIO และกำหนดความกว้างพัลส์ที่มุม 0° และ 180°</li>
          <li><code>myServo.write(มุม);</code> สั่งหมุนไปยังมุม 0–180</li>
        </ul>`,
    },
    {
      type: "callout",
      variant: "danger",
      title: "ไฟเลี้ยงเซอร์โว",
      html: "<p>SG90 ต้องการไฟ 5 V และกินกระแสกระชากได้ถึง 500–700 mA ตอนเริ่มหมุน ให้ต่อสายแดงที่ขา <strong>VIN</strong> (5 V จาก USB) ไม่ใช่ 3V3 และห้ามต่อกับขา GPIO ถ้าใช้หลายตัวพร้อมกันควรใช้แหล่งจ่ายแยก โดยต่อ GND ร่วมกับบอร์ด</p>",
    },
    {
      type: "callout",
      variant: "tip",
      title: "ทำไมบทนี้กลับด้านบอร์ด",
      html: "<p>ขา VIN อยู่แถวซ้ายของบอร์ด ซึ่งปกติถูกบอร์ดบังจนเสียบสายไม่ได้ ในบทนี้จึงหมุนบอร์ดกลับ 180° ให้แถว VIN, GND, D13 … อยู่ฝั่งที่มีรูว่าง (ตัวหนังสือบนบอร์ดจะกลับหัว)</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "เซอร์โว SG90 × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 5"],
    table: [
      { device: "ESP32 (หมุนกลับ 180°)", pin: "VIN, GND, D13", to: "แถว 5, 6, 7 คอลัมน์ b" },
      { device: "สายแดง", pin: "a5 (VIN 5 V)", to: "ราง +", wire: "#e5484d" },
      { device: "สายดำ", pin: "a6 (GND)", to: "ราง −", wire: "#222222" },
      { device: "สายเซอร์โว น้ำตาล", pin: "GND", to: "c24 → ราง −", wire: "#6b3a1e" },
      { device: "สายเซอร์โว แดง", pin: "VCC 5 V", to: "c25 → ราง +", wire: "#d8322a" },
      { device: "สายเซอร์โว ส้ม", pin: "สัญญาณ", to: "c26 ← สายส้มจาก a7 (D13)", wire: "#f08a24" },
    ],
    warnings: [
      { variant: "danger", title: "สายเซอร์โวต้องเรียงถูก", html: "<p>น้ำตาล = GND, แดง = 5 V (อยู่ตรงกลางเสมอ), ส้มหรือเหลือง = สัญญาณ ต่อกลับขั้วเซอร์โวอาจเสีย</p>" },
      { variant: "warn", title: "บอร์ดรีเซ็ตเองตอนเซอร์โวหมุน", html: "<p>เป็นอาการไฟตกจากกระแสกระชาก ลองเปลี่ยนสาย USB / พอร์ต USB ที่จ่ายไฟได้มากกว่า หรือต่อตัวเก็บประจุ 100–470 µF คร่อมราง + และ −</p>" },
      { variant: "tip", title: "อย่าบิดแขนเซอร์โวด้วยมือ", html: "<p>ขณะมีไฟ เซอร์โวจะออกแรงต้าน การฝืนอาจทำให้เฟืองพลาสติกข้างในหัก</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "servo_sweep.ino",
    source: `// บทที่ 12: Servo กวาดมุม
#include <ESP32Servo.h>

Servo myServo;
const int SERVO_PIN = 13;

void setup() {
  Serial.begin(115200);
  myServo.attach(SERVO_PIN, 500, 2400);   // ความกว้างพัลส์ 0.5–2.4 ms
}

void loop() {
  for (int angle = 0; angle <= 180; angle += 45) {
    myServo.write(angle);
    Serial.print("มุม = ");
    Serial.println(angle);
    delay(600);
  }
  for (int angle = 180; angle >= 0; angle -= 45) {
    myServo.write(angle);
    delay(300);
  }
}`,
    notes: {
      2: "<code>#include</code> นำไลบรารีเข้ามาใช้ ต้องติดตั้ง ESP32Servo ใน Library Manager ก่อน",
      4: "สร้างออบเจกต์ชื่อ <code>myServo</code> ถ้ามีหลายตัวก็สร้างหลายชื่อ",
      5: "ใช้ขา D13 ส่งสัญญาณ",
      9: "<code>attach(ขา, min, max)</code> ผูกเซอร์โวกับขา: พัลส์ 500 µs = 0° และ 2400 µs = 180° (ค่าที่เหมาะกับ SG90 ส่วนใหญ่)",
      13: "ลูปหมุนขึ้น: 0, 45, 90, 135, 180 — <code>angle += 45</code> คือเพิ่มทีละ 45",
      14: "<code>write(มุม)</code> สั่งหมุนไปมุมนั้น ไม่ต้องสั่งซ้ำ เซอร์โวจะค้างไว้เอง",
      17: "รอให้เซอร์โวหมุนถึงก่อนสั่งมุมต่อไป (SG90 ใช้ราว 0.1 วินาทีต่อ 60°)",
      19: "ลูปหมุนกลับ: 180, 135, 90, 45, 0 — <code>angle -= 45</code> ลดทีละ 45",
      21: "หมุนกลับเร็วกว่าตอนขึ้น",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [10, 135, 150], target: [8, 0, 24] },
    watch: [13],
    circuit: {
      breadboard: { rows: 30 },
      board: { row: 5, flip: true },
      parts: [{ id: "sv", type: "servo", pins: ["c24", "c25", "c26"], gpio: 13, at: { row: 25, front: 42 } }],
      wires: [
        { id: "vin", from: "a5", to: "A+:5", color: "red" },
        { id: "gnd", from: "a6", to: "A-:6", color: "black" },
        { id: "sg", from: "a24", to: "A-:24", color: "black" },
        { id: "sv5", from: "a25", to: "A+:25", color: "red" },
        { id: "sig", from: "a7", to: "a26", color: "orange", height: 10 },
      ],
    },
    labels: { pins: ["L14", "L13", "L12"], parts: { sv: "SG90" } },
    script: {
      setup: [
        { line: 8, action: (s) => s.serialBegin(115200) },
        { line: 9, action: (s) => s.servoAttach(13) },
      ],
      loop: [
        { line: 13, action: (s) => { s.vars.angle = 0; } },
        { line: 14, label: "up", action: (s) => s.servoWrite(13, s.vars.angle) },
        { line: 15, action: (s) => s.serialPrint("มุม = ") },
        { line: 16, action: (s) => s.serialPrintln(s.vars.angle) },
        { line: 17, delay: 600, action: (s) => { s.vars.angle += 45; return s.vars.angle <= 180 ? "up" : null; } },
        { line: 19, action: (s) => { s.vars.angle = 180; } },
        { line: 20, label: "down", action: (s) => s.servoWrite(13, s.vars.angle) },
        { line: 21, delay: 300, action: (s) => { s.vars.angle -= 45; return s.vars.angle >= 0 ? "down" : null; } },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "เซอร์โวรู้ว่าต้องหมุนไปมุมเท่าใดจากสิ่งใด",
        choices: ["ความถี่ของสัญญาณ", "ความกว้างของพัลส์ที่ส่งมาทุก 20 ms", "แรงดันไฟเลี้ยง", "จำนวนครั้งที่กดปุ่ม"],
        answer: 1,
        explain: "พัลส์กว้างประมาณ 0.5–2.4 ms แทนมุม 0–180°",
      },
      {
        type: "mcq",
        q: "ควรต่อสายแดง (ไฟเลี้ยง) ของ SG90 เข้ากับขาใดของ ESP32",
        choices: ["3V3", "VIN (5 V)", "GPIO 13", "EN"],
        answer: 1,
        explain: "SG90 ต้องการ 5 V และกระแสสูง ขา VIN จ่าย 5 V จาก USB ได้",
      },
      {
        type: "tf",
        q: "สายสีน้ำตาลของเซอร์โว SG90 คือสายสัญญาณ",
        answer: false,
        explain: "น้ำตาล = GND, แดง = VCC, ส้ม = สัญญาณ",
      },
      {
        type: "mcq",
        q: "myServo.write(90); จะทำให้เกิดอะไรขึ้น",
        choices: ["หมุนต่อเนื่อง 90 รอบ", "หมุนไปที่มุม 90° แล้วหยุดค้าง", "หมุนเพิ่มอีก 90° จากตำแหน่งเดิมทุกครั้ง", "หยุดจ่ายไฟให้เซอร์โว"],
        answer: 1,
        explain: "write() กำหนดมุมสัมบูรณ์ เรียกซ้ำด้วย 90 ก็ยังอยู่ที่ 90°",
      },
      {
        type: "mcq",
        q: "ลูป for (int angle = 0; angle <= 180; angle += 45) จะสั่งมุมใดบ้าง",
        choices: ["0, 45, 90, 135", "0, 45, 90, 135, 180", "45, 90, 135, 180", "0, 90, 180"],
        answer: 1,
        explain: "เงื่อนไข <= 180 รวม 180 ด้วย จึงได้ 5 ค่า",
      },
      {
        type: "tf",
        q: "ถ้าบอร์ดรีเซ็ตเองทุกครั้งที่เซอร์โวเริ่มหมุน สาเหตุที่เป็นไปได้คือไฟเลี้ยงไม่พอจากกระแสกระชาก",
        answer: true,
        explain: "แก้ด้วยแหล่งจ่ายที่แรงขึ้น หรือตัวเก็บประจุคร่อมไฟเลี้ยง",
      },
    ],
  },
};
