// บทที่ 13 — ถังขยะอัตโนมัติ (โครงงาน: Ultrasonic + Servo)
export default {
  id: "13",
  category: "project",
  title: "ถังขยะอัตโนมัติ",
  subtitle: "วัดระยะด้วย HC-SR04 แล้วสั่งเซอร์โวเปิดฝาถัง",
  icon: "🗑️",
  duration: 90,
  objectives: [
    "อธิบายหลักการวัดระยะด้วยคลื่นอัลตราโซนิกและคำนวณระยะจากเวลาได้",
    "ต่อวงจรแบ่งแรงดันลดสัญญาณ ECHO 5 V ให้ปลอดภัยต่อ ESP32 ได้",
    "แยกโค้ดเป็นฟังก์ชัน readDistanceCm() และเรียกใช้ใน loop() ได้",
    "รวมเซนเซอร์และเซอร์โวเป็นระบบอัตโนมัติ และออกแบบการต่อยอดได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>โจทย์โครงงาน</h2>
        <p>ทำถังขยะที่ <strong>เปิดฝาเองเมื่อมีคนยื่นมือเข้ามาใกล้กว่า 20 cm</strong> ค้างไว้ 3 วินาทีแล้วปิด
        ไม่ต้องสัมผัสฝาถัง ช่วยลดการแพร่เชื้อ — รวมความรู้จากบทก่อน ๆ: อินพุตดิจิทัล (บทที่ 7) เซอร์โว (บทที่ 12)
        if/else และฟังก์ชัน</p>`,
    },
    {
      type: "figure",
      caption: "ผังการทำงาน: วัดระยะ → ตัดสินใจ → สั่งเซอร์โว → วนซ้ำ",
      svg: `
<svg viewBox="0 0 640 210" width="640" role="img" aria-label="ผังงานถังขยะอัตโนมัติ">
  <defs><marker id="ar13" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--text-2)"/></marker></defs>
  <g style="font-family:var(--font-sans);font-size:13px">
    <rect x="10" y="80" width="120" height="50" rx="25" style="fill:var(--accent-soft);stroke:var(--accent)" stroke-width="2"/>
    <text x="70" y="102" text-anchor="middle" style="fill:var(--text);font-weight:600">วัดระยะ</text>
    <text x="70" y="119" text-anchor="middle" style="fill:var(--text-2);font-size:11px">HC-SR04</text>
    <polygon points="250,60 330,105 250,150 170,105" style="fill:var(--warn-soft);stroke:var(--warn)" stroke-width="2"/>
    <text x="250" y="101" text-anchor="middle" style="fill:var(--text);font-weight:600">ระยะ</text>
    <text x="250" y="119" text-anchor="middle" style="fill:var(--text);font-weight:600">&lt; 20 cm ?</text>
    <rect x="390" y="20" width="150" height="50" rx="10" style="fill:var(--ok-soft);stroke:var(--ok)" stroke-width="2"/>
    <text x="465" y="42" text-anchor="middle" style="fill:var(--text);font-weight:600">เปิดฝา 90°</text>
    <text x="465" y="60" text-anchor="middle" style="fill:var(--text-2);font-size:11px">ค้างไว้ 3 วินาที</text>
    <rect x="390" y="140" width="150" height="50" rx="10" style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="2"/>
    <text x="465" y="170" text-anchor="middle" style="fill:var(--text);font-weight:600">ปิดฝา 0°</text>
  </g>
  <g style="stroke:var(--text-2)" stroke-width="2" fill="none" marker-end="url(#ar13)">
    <path d="M130 105 L168 105"/>
    <path d="M300 88 L388 50"/>
    <path d="M300 122 L388 160"/>
    <path d="M540 45 L600 45 L600 200 L70 200 L70 133"/>
    <path d="M540 165 L600 165"/>
  </g>
  <g style="font:600 12px var(--font-sans)"><text x="330" y="60" style="fill:var(--ok)">ใช่</text><text x="330" y="160" style="fill:var(--text-2)">ไม่</text></g>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>HC-SR04 วัดระยะอย่างไร</h2>
        <ol>
          <li>ESP32 ส่งพัลส์ <strong>HIGH 10 µs</strong> เข้าขา <code>TRIG</code></li>
          <li>เซนเซอร์ยิงคลื่นเสียง 40 kHz (หูไม่ได้ยิน) 8 ลูกออกไป</li>
          <li>ขา <code>ECHO</code> เป็น HIGH ค้างไว้จนกว่าได้ยินเสียงสะท้อนกลับมา</li>
          <li>ESP32 วัดความยาวพัลส์ ECHO ด้วย <code>pulseIn()</code> ได้เวลาไป–กลับเป็นไมโครวินาที</li>
        </ol>
        <p>เสียงเดินทางในอากาศราว 343 m/s = 0.0343 cm/µs และต้องเดินทาง <em>ไปและกลับ</em> ดังนั้น
        <code>ระยะ (cm) = เวลา (µs) × 0.0343 ÷ 2 ≈ เวลา ÷ 58</code> เช่น ECHO นาน 1160 µs → 20 cm</p>`,
    },
    {
      type: "callout",
      variant: "danger",
      title: "ECHO ส่งสัญญาณ 5 V — ต้องลดแรงดันก่อนเข้า ESP32",
      html: "<p>HC-SR04 รุ่นมาตรฐานใช้ไฟ 5 V และขา ECHO ส่ง HIGH = 5 V ซึ่งเกินที่ขา GPIO ทนได้ ใช้วงจรแบ่งแรงดัน 1 kΩ + 2.2 kΩ: 5 × 2.2 ÷ 3.2 ≈ 3.4 V (ใกล้ 3.3 V ปลอดภัย) ส่วนขา TRIG รับ 3.3 V จาก ESP32 ได้ตรง ๆ — หรือเลือกใช้รุ่น HC-SR04P ที่ทำงานที่ 3.3 V ได้ จะไม่ต้องใช้ตัวต้านทาน</p>",
    },
    {
      type: "html",
      html: `
        <h2>แยกงานเป็นฟังก์ชัน</h2>
        <p>โค้ดวัดระยะมีหลายบรรทัด จึงรวบไว้ในฟังก์ชัน <code>long readDistanceCm()</code> แล้วเรียกจาก loop()
        ด้วยบรรทัดเดียว อ่านง่ายและนำไปใช้ซ้ำได้ <code>long</code> คือจำนวนเต็มที่เก็บค่าได้กว้างกว่า int
        และ <code>return</code> คือคืนผลลัพธ์กลับไปยังจุดที่เรียก สังเกตในการจำลอง: เมื่อถึงบรรทัด 29
        การไฮไลต์จะกระโดดเข้าไปในฟังก์ชัน (บรรทัด 11–17) ก่อน แล้วค่อยกลับมา</p>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "แนวคิดต่อยอดโครงงาน",
      html: `<ul style="margin:0;padding-left:1.2em">
        <li>ติดเซนเซอร์ตัวที่สองในถัง วัดว่าขยะใกล้เต็มหรือยัง แล้วเปิด LED แดงเตือน</li>
        <li>นับจำนวนครั้งที่เปิดฝาต่อวัน แล้วส่งข้อมูลผ่าน Wi-Fi ไปแสดงบนมือถือ (ย้ายขา ECHO ไปขา ADC1 ไม่จำเป็น เพราะเป็นขาดิจิทัล)</li>
        <li>เพิ่ม Piezo ส่งเสียง \"ติ๊ด\" ตอนเปิดฝา (บทที่ 11)</li>
      </ul>`,
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "HC-SR04 × 1", "เซอร์โว SG90 × 1", "ตัวต้านทาน 1 kΩ × 1", "ตัวต้านทาน 2.2 kΩ × 1", "เบรดบอร์ดขนาดยาว (40 แถวขึ้นไป) × 1", "สายจัมเปอร์ × 13", "กล่องหรือถังขยะขนาดเล็ก"],
    table: [
      { device: "ESP32 (หมุนกลับ 180°)", pin: "VIN, GND, D13, D27, D26", to: "แถว 5, 6, 7, 10, 11 คอลัมน์ b" },
      { device: "ราง + / − ฝั่ง a", pin: "a5 (VIN), a6 (GND)", to: "ราง A+ / A−", wire: "#e5484d" },
      { device: "สายเชื่อมราง", pin: "A+ / A− แถว 40", to: "J+ / J− แถว 40", wire: "#e5484d" },
      { device: "HC-SR04", pin: "VCC, TRIG, ECHO, GND", to: "c33, c34, c35, c36" },
      { device: "สายแดง", pin: "a33 (VCC)", to: "ราง A+", wire: "#e5484d" },
      { device: "สายเขียว", pin: "a11 (D26)", to: "a34 (TRIG)", wire: "#2fa84f" },
      { device: "ตัวต้านทาน 1 kΩ", pin: "จาก ECHO", to: "e35 → e32" },
      { device: "ตัวต้านทาน 2.2 kΩ", pin: "จุดกลาง → GND", to: "d32 → d29 แล้ว a29 → ราง −" },
      { device: "สายเหลือง", pin: "a10 (D27)", to: "a32 (จุดกลางวงจรแบ่งแรงดัน)", wire: "#f2c21b" },
      { device: "สายดำ", pin: "a36 (GND เซนเซอร์)", to: "ราง A−", wire: "#222222" },
      { device: "เซอร์โว", pin: "น้ำตาล / แดง / ส้ม", to: "h24 / h25 / h26 (สายดำ j24 → J−, สายแดง j25 → J+)" },
      { device: "สายส้ม", pin: "a7 (D13)", to: "j26 (สัญญาณเซอร์โว)", wire: "#f08a24" },
    ],
    figure: {
      caption: "ภาพรวมการต่อ: HC-SR04 และเซอร์โวใช้ไฟ 5 V จาก VIN • ECHO ผ่านวงจรแบ่งแรงดันก่อนเข้า D27",
      svg: `
<svg viewBox="0 0 620 250" width="620" role="img" aria-label="แผนภาพการต่อ ESP32 กับ HC-SR04 และเซอร์โว">
  <rect x="20" y="30" width="120" height="190" rx="10" style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="1.5"/>
  <text x="80" y="56" text-anchor="middle" style="font:600 15px var(--font-sans);fill:var(--text)">ESP32</text>
  <g style="font:12px var(--font-mono);fill:var(--text-2)" text-anchor="end">
    <text x="132" y="84">VIN</text><text x="132" y="110">D26</text><text x="132" y="136">D27</text><text x="132" y="172">D13</text><text x="132" y="206">GND</text>
  </g>
  <rect x="300" y="60" width="120" height="100" rx="8" style="fill:#1f5fbf22;stroke:#1f5fbf" stroke-width="2"/>
  <text x="360" y="84" text-anchor="middle" style="font:600 13px var(--font-sans);fill:var(--text)">HC-SR04</text>
  <g style="font:11px var(--font-mono);fill:var(--text-2)"><text x="306" y="104">VCC</text><text x="306" y="122">TRIG</text><text x="306" y="140">ECHO</text><text x="306" y="156">GND</text></g>
  <rect x="470" y="150" width="120" height="70" rx="8" style="fill:#2f6fd622;stroke:#2f6fd6" stroke-width="2"/>
  <text x="530" y="178" text-anchor="middle" style="font:600 13px var(--font-sans);fill:var(--text)">Servo SG90</text>
  <text x="530" y="198" text-anchor="middle" style="font:11px var(--font-mono);fill:var(--text-2)">GND · 5V · SIG</text>
  <polyline points="140,80 260,80 260,100 300,100" fill="none" style="stroke:#e5484d" stroke-width="2.5"/>
  <polyline points="260,80 600,80 600,150" fill="none" style="stroke:#e5484d" stroke-width="2.5"/>
  <polyline points="140,106 280,106 280,118 300,118" fill="none" style="stroke:#2fa84f" stroke-width="2.5"/>
  <polyline points="300,136 250,136" fill="none" style="stroke:var(--text)" stroke-width="2"/>
  <polyline points="250,136 244,128 238,144 232,128 226,144 220,136" fill="none" style="stroke:var(--text)" stroke-width="2"/>
  <text x="235" y="122" text-anchor="middle" style="font:11px var(--font-mono);fill:var(--text-2)">1k</text>
  <polyline points="220,136 140,136" fill="none" style="stroke:#f2c21b" stroke-width="2.5"/>
  <circle cx="200" cy="136" r="3.5" style="fill:var(--text)"/>
  <polyline points="200,136 200,150 192,156 208,164 192,172 208,180 200,186 200,206" fill="none" style="stroke:var(--text)" stroke-width="2"/>
  <text x="214" y="176" style="font:11px var(--font-mono);fill:var(--text-2)">2.2k</text>
  <polyline points="140,172 450,172 450,200 470,200" fill="none" style="stroke:#f08a24" stroke-width="2.5"/>
  <polyline points="140,206 610,206 610,190 590,190" fill="none" style="stroke:var(--text)" stroke-width="2.5"/>
  <polyline points="300,152 290,152 290,206" fill="none" style="stroke:var(--text)" stroke-width="2"/>
</svg>`,
    },
    warnings: [
      { variant: "danger", title: "ห้ามต่อ ECHO เข้าขา GPIO ตรง ๆ", html: "<p>ต้องผ่านตัวต้านทาน 1 kΩ / 2.2 kΩ ตามแผนภาพ (เว้นแต่ใช้ HC-SR04P ที่เลี้ยงด้วย 3.3 V)</p>" },
      { variant: "warn", title: "เชื่อมรางสองฝั่งให้ครบ", html: "<p>เซนเซอร์ใช้รางฝั่ง a ส่วนเซอร์โวใช้รางฝั่ง j ต้องมีสายแดงและดำเชื่อม A+ กับ J+ และ A− กับ J− ที่ปลายเบรดบอร์ด</p>" },
      { variant: "tip", title: "ทดสอบทีละส่วน", html: "<p>ต่อและทดสอบ HC-SR04 ให้อ่านระยะได้ก่อน (ดูใน Serial Monitor) แล้วค่อยต่อเซอร์โว จะหาจุดผิดพลาดได้ง่ายกว่าต่อทั้งหมดพร้อมกัน</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "smart_bin.ino",
    source: `// บทที่ 13: ถังขยะอัตโนมัติ
#include <ESP32Servo.h>

const int TRIG_PIN = 26;
const int ECHO_PIN = 27;
const int SERVO_PIN = 13;
const int OPEN_DISTANCE = 20;    // ใกล้กว่านี้ (cm) = เปิดฝา
Servo lid;

long readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);         // ส่งพัลส์ 10 µs
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long duration = pulseIn(ECHO_PIN, HIGH, 30000);  // เวลาไป-กลับ (µs)
  return duration / 58;                 // แปลงเป็นเซนติเมตร
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  lid.attach(SERVO_PIN, 500, 2400);
  lid.write(0);                         // ปิดฝาไว้ก่อน
}

void loop() {
  long cm = readDistanceCm();
  Serial.print("ระยะ = ");
  Serial.print(cm);
  Serial.println(" cm");
  if (cm > 0 && cm < OPEN_DISTANCE) {
    lid.write(90);                      // มีคนอยู่ใกล้ → เปิดฝา
    delay(3000);                        // ค้างไว้ 3 วินาที
  } else {
    lid.write(0);                       // ไม่มีใคร → ปิดฝา
  }
  delay(200);
}`,
    notes: {
      7: "ค่าระยะเปิดฝา ปรับได้ตามความสูงและตำแหน่งที่ติดเซนเซอร์",
      8: "ตั้งชื่อออบเจกต์เซอร์โวว่า lid (ฝา) ให้สื่อความหมาย",
      10: "ประกาศฟังก์ชัน: <code>long</code> = ชนิดของค่าที่คืนกลับ, <code>readDistanceCm</code> = ชื่อ, <code>()</code> = ไม่รับค่าเข้า",
      11: "ดึง TRIG ลง LOW ก่อน เพื่อให้พัลส์ที่จะส่งสะอาด",
      12: "<code>delayMicroseconds()</code> หน่วงเวลาเป็นไมโครวินาที (1/1000 ของ ms)",
      13: "เริ่มพัลส์ TRIG",
      14: "ค้าง HIGH 10 µs ตามที่ HC-SR04 กำหนด",
      15: "จบพัลส์ — เซนเซอร์เริ่มยิงคลื่นเสียง",
      16: "<code>pulseIn(ขา, HIGH, timeout)</code> วัดว่า ECHO เป็น HIGH นานกี่ µs ถ้าเกิน 30000 µs (ไกลเกิน ~5 m) คืนค่า 0",
      17: "<code>return</code> คืนระยะเป็น cm กลับไปยังบรรทัดที่เรียกฟังก์ชัน",
      24: "ผูกเซอร์โวกับ D13 เหมือนบทที่ 12",
      25: "เริ่มต้นด้วยฝาปิด",
      29: "เรียกฟังก์ชัน → โปรแกรมกระโดดไปทำบรรทัด 11–17 แล้วนำค่าที่ return มาเก็บใน cm",
      33: "<code>&amp;&amp;</code> คือ \"และ\": ต้องจริงทั้งสองเงื่อนไข — cm > 0 กันกรณีวัดไม่ได้ (คืน 0)",
      34: "มีคนใกล้ → เปิดฝา 90°",
      35: "ค้างฝาเปิด 3 วินาที ระหว่างนี้ไม่วัดระยะ",
      37: "ไม่มีใครอยู่ใกล้ → ปิดฝา (สั่ง 0° ซ้ำได้ เซอร์โวไม่ขยับถ้าอยู่ที่ 0° แล้ว)",
      39: "วัดใหม่ทุก ~0.2 วินาที",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [20, 175, 190], target: [-6, 4, 36] },
    watch: [27, 13],
    inputs: [{
      type: "slider", part: "us", gpio: 27, label: "✋ ระยะมือ", min: 2, max: 100, value: 50, unit: "cm",
      toInput: (v) => ({ pulseUs: v * 58 }), toPart: (v) => v,
    }],
    circuit: {
      breadboard: { rows: 40 },
      board: { row: 5, flip: true },
      parts: [
        { id: "us", type: "ultrasonic", pins: ["c33", "c34", "c35", "c36"], distance: 50 },
        { id: "r1", type: "resistor", ohms: 1000, from: "e35", to: "e32" },
        { id: "r2", type: "resistor", ohms: 2200, from: "d32", to: "d29" },
        { id: "sv", type: "servo", bin: true, pins: ["h24", "h25", "h26"], gpio: 13, at: { row: 22, front: 70 } },
      ],
      wires: [
        { id: "vin", from: "a5", to: "A+:5", color: "red" },
        { id: "gnd", from: "a6", to: "A-:6", color: "black" },
        { id: "bp", from: "A+:40", to: "J+:40", color: "red", height: 10 },
        { id: "bn", from: "A-:40", to: "J-:40", color: "black", height: 14 },
        { id: "svg", from: "j24", to: "J-:24", color: "black" },
        { id: "svv", from: "j25", to: "J+:25", color: "red" },
        { id: "svs", from: "a7", to: "j26", color: "orange", height: 18 },
        { id: "usv", from: "a33", to: "A+:34", color: "red" },
        { id: "ust", from: "a11", to: "a34", color: "green", height: 12 },
        { id: "use", from: "a10", to: "a32", color: "yellow", height: 8 },
        { id: "usg", from: "a36", to: "A-:36", color: "black" },
        { id: "r2g", from: "a29", to: "A-:29", color: "black" },
      ],
    },
    labels: { pins: ["L14", "L13", "L12", "L9", "L8"], parts: { us: "HC-SR04", sv: "Servo + ฝาถัง" } },
    script: {
      setup: [
        { line: 21, action: (s) => s.serialBegin(115200) },
        { line: 22, action: (s) => s.pinMode(26, s.OUTPUT) },
        { line: 23, action: (s) => s.pinMode(27, s.INPUT) },
        { line: 24, action: (s) => s.servoAttach(13) },
        { line: 25, action: (s) => s.servoWrite(13, 0) },
      ],
      loop: [
        // readDistanceCm()
        { line: 11, action: (s) => s.digitalWrite(26, s.LOW) },
        { line: 12, action: (s) => s.delayMicroseconds(2) },
        { line: 13, action: (s) => s.digitalWrite(26, s.HIGH) },
        { line: 14, action: (s) => s.delayMicroseconds(10) },
        { line: 15, action: (s) => s.digitalWrite(26, s.LOW) },
        { line: 16, action: (s) => { s.vars.duration = s.pulseIn(27); s.delayMicroseconds(s.vars.duration); } },
        { line: 17, action: (s) => { s.vars.ret = Math.trunc(s.vars.duration / 58); } },
        { line: 29, action: (s) => { s.vars.cm = s.vars.ret; } },
        { line: 30, action: (s) => s.serialPrint("ระยะ = ") },
        { line: 31, action: (s) => s.serialPrint(s.vars.cm) },
        { line: 32, action: (s) => s.serialPrintln(" cm") },
        { line: 33, action: (s) => (s.vars.cm > 0 && s.vars.cm < 20 ? null : "else") },
        { line: 34, action: (s) => s.servoWrite(13, 90) },
        { line: 35, delay: 3000, action: () => "end" },
        { line: 37, label: "else", action: (s) => s.servoWrite(13, 0) },
        { line: 39, label: "end", delay: 200 },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "ECHO เป็น HIGH นาน 580 µs วัตถุอยู่ห่างประมาณเท่าใด",
        choices: ["5 cm", "10 cm", "20 cm", "58 cm"],
        answer: 1,
        explain: "ระยะ ≈ เวลา ÷ 58 = 580 ÷ 58 = 10 cm",
      },
      {
        type: "mcq",
        q: "ทำไมสูตรคำนวณระยะต้องหารด้วย 2 (เวลา × 0.0343 ÷ 2)",
        choices: [
          "เพราะเสียงเดินทางไปถึงวัตถุแล้วสะท้อนกลับ เวลาที่วัดได้จึงเป็นระยะไป–กลับ",
          "เพราะเซนเซอร์มีลำโพง 2 ตัว",
          "เพราะใช้ไฟ 5 V",
          "เพื่อแปลงเมตรเป็นเซนติเมตร",
        ],
        answer: 0,
        explain: "ระยะที่ต้องการคือขาไปอย่างเดียว จึงหารครึ่ง",
      },
      {
        type: "mcq",
        q: "หน้าที่ของตัวต้านทาน 1 kΩ และ 2.2 kΩ ที่ขา ECHO คืออะไร",
        choices: ["จำกัดกระแส LED", "แบ่งแรงดัน 5 V ให้เหลือประมาณ 3.3 V ก่อนเข้า ESP32", "pull-up ให้ปุ่มกด", "เพิ่มระยะการวัด"],
        answer: 1,
        explain: "5 × 2.2 ÷ (1 + 2.2) ≈ 3.4 V ปลอดภัยสำหรับขา GPIO",
      },
      {
        type: "tf",
        q: "ขา TRIG ของ HC-SR04 ต่อเข้ากับขา GPIO ของ ESP32 ได้โดยตรง",
        answer: true,
        explain: "TRIG เป็นอินพุตของเซนเซอร์ รับสัญญาณ 3.3 V จาก ESP32 ได้ ปัญหาแรงดันเกินอยู่ที่ขา ECHO",
      },
      {
        type: "mcq",
        q: "ในเงื่อนไข if (cm > 0 && cm < 20) ส่วน cm > 0 มีไว้เพื่ออะไร",
        choices: [
          "กันกรณีวัดไม่ได้ (pulseIn หมดเวลาและคืน 0) ซึ่งจะทำให้ฝาเปิดเองโดยไม่มีใคร",
          "เพื่อให้เซอร์โวหมุนเร็วขึ้น",
          "เพราะ C++ ไม่รองรับตัวเลขบวก",
          "ไม่มีผลใด ๆ",
        ],
        answer: 0,
        explain: "ถ้าวัตถุไกลเกินหรือเสียงไม่สะท้อน pulseIn คืน 0 ซึ่งน้อยกว่า 20 — ต้องกรองออก",
      },
      {
        type: "tf",
        q: "เมื่อโปรแกรมทำงานถึงบรรทัด long cm = readDistanceCm(); จะกระโดดไปทำคำสั่งในฟังก์ชัน readDistanceCm() ก่อน แล้วนำค่าที่ return กลับมาเก็บใน cm",
        answer: true,
        explain: "นี่คือการเรียกฟังก์ชัน ดูได้จากไฮไลต์ในแท็บจำลอง 3 มิติที่กระโดดไปบรรทัด 11–17",
      },
      {
        type: "mcq",
        q: "ระหว่างที่ฝาเปิดค้าง 3 วินาที (delay(3000)) ระบบทำอะไรได้บ้าง",
        choices: ["วัดระยะต่อเนื่อง", "ไม่ทำอะไรเลยจนกว่า delay จะจบ", "ส่งข้อมูลผ่าน Wi-Fi อัตโนมัติ", "ปิดฝาก่อนเวลาได้ถ้าไม่มีคน"],
        answer: 1,
        explain: "delay() หยุดโปรแกรมทั้งหมด ถ้าต้องการทำหลายอย่างพร้อมกันต้องเปลี่ยนไปใช้ millis() (หัวข้อต่อยอด)",
      },
    ],
  },
};
