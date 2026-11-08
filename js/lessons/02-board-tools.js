// บทที่ 2 — รู้จักบอร์ดและเครื่องมือ
export default {
  id: "02",
  category: "start",
  title: "รู้จักบอร์ดและเครื่องมือ",
  subtitle: "ขาของ DevKit V1, ติดตั้ง Arduino IDE และอัปโหลดโปรแกรมแรก",
  icon: "🧰",
  duration: 45,
  objectives: [
    "ระบุส่วนประกอบสำคัญบนบอร์ด ESP32 DevKit V1 และหน้าที่ของแต่ละส่วนได้",
    "แยกกลุ่มขาไฟเลี้ยง กราวด์ GPIO และขาที่ควรหลีกเลี่ยงได้",
    "ติดตั้ง Arduino IDE และแพ็กเกจบอร์ด ESP32 ได้",
    "อัปโหลดโปรแกรมแรกและแก้ปัญหาอัปโหลดไม่ผ่านเบื้องต้นได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>ส่วนประกอบบนบอร์ด DevKit V1</h2>
        <ul>
          <li><strong>โมดูล ESP32-WROOM-32</strong> (ฝาโลหะ) — มีชิป ESP32 และหน่วยความจำแฟลช 4 MB อยู่ข้างใน ปลายที่มีลายทองคือเสาอากาศ</li>
          <li><strong>พอร์ต micro-USB</strong> — จ่ายไฟและอัปโหลดโปรแกรม</li>
          <li><strong>ชิปแปลง USB เป็น Serial</strong> (CP2102 หรือ CH340 แล้วแต่ผู้ผลิต) — ให้คอมพิวเตอร์คุยกับ ESP32 ได้</li>
          <li><strong>เรกูเลเตอร์ 3.3 V</strong> — ลดไฟ 5 V จาก USB ให้เหลือ 3.3 V</li>
          <li><strong>ปุ่ม EN</strong> — รีเซ็ตบอร์ด (เริ่มโปรแกรมใหม่) และ <strong>ปุ่ม BOOT</strong> — เข้าโหมดอัปโหลด</li>
          <li><strong>LED สีแดง</strong> = มีไฟเลี้ยง, <strong>LED สีน้ำเงิน</strong> = ต่อกับ GPIO 2 สั่งเปิด/ปิดได้ด้วยโปรแกรม</li>
        </ul>`,
    },
    { type: "tool", tool: "board3d", note: "เปิดบอร์ด 3 มิติ แตะแต่ละชิ้นส่วนและแต่ละขาเพื่อดูหน้าที่ ลองใช้ตัวกรอง \"ระวังตอนบูต\" และ \"รับเข้าอย่างเดียว\"" },
    {
      type: "html",
      html: `
        <h2>กลุ่มขาที่ต้องรู้จัก</h2>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>กลุ่ม</th><th>ขา</th><th>ใช้ทำอะไร</th></tr></thead>
          <tbody>
            <tr><td>ไฟเลี้ยง</td><td class="pin">3V3, VIN</td><td>3V3 จ่ายไฟ 3.3 V ให้เซนเซอร์ / VIN รับหรือให้ไฟ 5 V</td></tr>
            <tr><td>กราวด์</td><td class="pin">GND (2 ขา)</td><td>จุด 0 V ทุกวงจรต้องต่อ GND ร่วมกับบอร์ด</td></tr>
            <tr><td>GPIO ทั่วไป</td><td class="pin">D4, D5, D13–D33</td><td>อินพุต/เอาต์พุตดิจิทัล PWM และอีกหลายหน้าที่</td></tr>
            <tr><td>รับเข้าอย่างเดียว</td><td class="pin">VP, VN, D34, D35</td><td>อ่านค่าได้อย่างเดียว เหมาะกับเซนเซอร์แอนะล็อก</td></tr>
            <tr><td>ควรหลีกเลี่ยง</td><td class="pin">TX0, RX0</td><td>ใช้สื่อสารกับคอมพิวเตอร์ ถ้าต่ออุปกรณ์จะอัปโหลดไม่ได้</td></tr>
            <tr><td>ระวังตอนบูต</td><td class="pin">D2, D5, D12, D15</td><td>ใช้ได้ แต่ห้ามถูกดึงสถานะผิดตอนเปิดเครื่อง</td></tr>
          </tbody>
        </table></div>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "ชื่อบนบอร์ด vs เลขในโค้ด",
      html: "<p>ป้าย <code>D2</code> บนบอร์ดหมายถึง GPIO 2 ในโค้ดเขียนแค่ตัวเลข เช่น <code>pinMode(2, OUTPUT)</code> แต่ระวังขาที่ป้ายไม่ตรงกับเลข เช่น <code>VP</code> = GPIO 36, <code>TX2</code> = GPIO 17</p>",
    },
    {
      type: "html",
      html: `
        <h2>ขั้นตอนการทำงาน: จากโค้ดสู่บอร์ด</h2>`,
    },
    {
      type: "figure",
      caption: "เขียนโค้ดใน Arduino IDE → คอมไพล์ → อัปโหลดผ่าน USB → บอร์ดรันโปรแกรม → ดูผลใน Serial Monitor",
      svg: `
<svg viewBox="0 0 660 130" width="660" role="img" aria-label="ขั้นตอนเขียนโค้ด คอมไพล์ อัปโหลด รัน และดูผล">
  <defs><marker id="ar2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--accent)"/></marker></defs>
  <g style="font-family:var(--font-sans)">
    ${[["✍️", "เขียนโค้ด", "ไฟล์ .ino"], ["⚙️", "คอมไพล์", "ปุ่ม ✓ Verify"], ["⬆️", "อัปโหลด", "ปุ่ม → Upload"], ["🔁", "บอร์ดรัน", "setup + loop"], ["🖥️", "ดูผล", "Serial Monitor"]]
      .map(([e, t, s], i) => `
    <rect x="${10 + i * 132}" y="20" width="110" height="90" rx="14" style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="1.5"/>
    <text x="${65 + i * 132}" y="52" text-anchor="middle" style="font-size:22px">${e}</text>
    <text x="${65 + i * 132}" y="78" text-anchor="middle" style="fill:var(--text);font-size:14px;font-weight:600">${t}</text>
    <text x="${65 + i * 132}" y="97" text-anchor="middle" style="fill:var(--text-2);font-size:11px">${s}</text>
    ${i < 4 ? `<line x1="${122 + i * 132}" y1="65" x2="${140 + i * 132}" y2="65" style="stroke:var(--accent)" stroke-width="2.5" marker-end="url(#ar2)"/>` : ""}`).join("")}
  </g>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>ติดตั้งเครื่องมือ (ทำครั้งเดียว)</h2>
        <ol>
          <li>ดาวน์โหลดและติดตั้ง <strong>Arduino IDE 2</strong> จากเว็บไซต์ arduino.cc (มีทั้ง Windows, macOS, Linux)</li>
          <li>เปิด Arduino IDE ไปที่แถบ <strong>Boards Manager</strong> (ไอคอนบอร์ดด้านซ้าย) ค้นหา <code>esp32</code>
            แล้วติดตั้ง <strong>esp32 by Espressif Systems</strong></li>
          <li>เสียบสาย USB แล้วเลือก <strong>Tools → Board → esp32 → ESP32 Dev Module</strong>
            (หรือ DOIT ESP32 DEVKIT V1)</li>
          <li>เลือก <strong>Tools → Port</strong>: Windows จะเป็น <code>COM3</code>, <code>COM4</code>…
            ส่วน macOS จะเป็น <code>/dev/cu.usbserial-…</code> หรือ <code>/dev/cu.SLAB_USBtoUART</code></li>
          <li>กดปุ่ม <strong>Upload (→)</strong> รอจนขึ้น "Done uploading"</li>
          <li>เปิด <strong>Serial Monitor</strong> (ไอคอนแว่นขยายมุมขวาบน) ตั้งความเร็ว <strong>115200 baud</strong></li>
        </ol>`,
    },
    {
      type: "callout",
      variant: "warn",
      title: "อัปโหลดไม่ผ่าน? ตรวจตามนี้",
      html: `<ul style="margin:0;padding-left:1.2em">
        <li><strong>ไม่เห็นพอร์ต</strong> — เปลี่ยนสาย USB (อาจเป็นสายชาร์จอย่างเดียว) หรือติดตั้งไดรเวอร์ CP210x / CH340 ตามชิปบนบอร์ด</li>
        <li><strong>ขึ้น Connecting…____ แล้ว error</strong> — กดปุ่ม <code>BOOT</code> ค้างไว้ตอนขึ้น Connecting… แล้วปล่อยเมื่อเริ่มเขียนข้อมูล</li>
        <li><strong>Serial Monitor เป็นตัวอักษรแปลก ๆ</strong> — ตั้ง baud ไม่ตรงกับ Serial.begin()</li>
        <li><strong>อัปโหลดแล้วไม่มีอะไรเกิดขึ้น</strong> — กดปุ่ม <code>EN</code> หนึ่งครั้งเพื่อรีเซ็ต</li>
      </ul>`,
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "เบรดบอร์ด × 1", "สาย micro-USB × 1"],
    table: [
      { device: "ESP32 แถวขวา (D23 … 3V3)", pin: "15 ขา", to: "คอลัมน์ b แถว 5–19 ของเบรดบอร์ด" },
      { device: "ESP32 แถวซ้าย (EN … VIN)", pin: "15 ขา", to: "คอลัมน์ j แถว 5–19 ของเบรดบอร์ด" },
      { device: "สาย USB", pin: "micro-USB", to: "พอร์ตบนบอร์ด ↔ คอมพิวเตอร์" },
    ],
    figure: {
      caption: "วาง ESP32 คร่อมร่องกลางของเบรดบอร์ด คอลัมน์ a จะเหลือว่างไว้เสียบสายต่อจากขาแถวขวา",
      svg: `
<svg viewBox="0 0 520 220" width="520" role="img" aria-label="ภาพบอร์ด ESP32 วางคร่อมร่องกลางของเบรดบอร์ด">
  <rect x="10" y="10" width="500" height="200" rx="10" fill="#f1f0ea" stroke="#d4d2c8"/>
  <rect x="20" y="100" width="480" height="18" fill="#dcdad1"/>
  ${Array.from({ length: 24 }, (_, i) => [0, 1, 2, 3, 4, 7, 8, 9, 10, 11].map((c) =>
    `<rect x="${32 + i * 19}" y="${30 + c * 15}" width="6" height="6" fill="#3a3a3a"/>`).join("")).join("")}
  <rect x="88" y="44" width="300" height="152" rx="6" fill="#16181b" opacity="0.92"/>
  <rect x="88" y="62" width="104" height="116" rx="3" fill="#c9cdd3"/>
  <text x="140" y="125" text-anchor="middle" style="font:600 12px var(--font-mono);fill:#555">ESP32</text>
  <rect x="372" y="104" width="26" height="30" rx="2" fill="#b8bcc2"/>
  ${Array.from({ length: 15 }, (_, i) => `<circle cx="${108 + i * 19}" cy="48" r="4" fill="#d9a93a"/><circle cx="${108 + i * 19}" cy="192" r="4" fill="#d9a93a"/>`).join("")}
  <text x="22" y="36" style="font:600 11px var(--font-mono);fill:var(--accent)">a</text>
  <text x="22" y="51" style="font:600 11px var(--font-mono);fill:#888">b</text>
  <text x="22" y="201" style="font:600 11px var(--font-mono);fill:#888">j</text>
  <text x="250" y="24" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--accent)">← คอลัมน์ a ว่าง ใช้เสียบสายต่อจาก D23 … 3V3 →</text>
</svg>`,
    },
    warnings: [
      { variant: "tip", title: "บทนี้ยังไม่ต้องต่ออุปกรณ์ภายนอก", html: "<p>เราใช้ LED สีน้ำเงินบนบอร์ด (GPIO 2) ทดสอบว่าอัปโหลดสำเร็จ</p>" },
      { variant: "warn", title: "บอร์ดกว้างเกือบเต็มเบรดบอร์ด", html: "<p>DevKit V1 กว้าง 1 นิ้ว เมื่อวางคร่อมร่องจะเหลือรูว่างแค่ด้านเดียว (คอลัมน์ a) บางคนจึงใช้เบรดบอร์ด 2 แผ่นวางชิดกัน</p>" },
      { variant: "danger", title: "กดบอร์ดลงตรง ๆ", html: "<p>เสียบและถอดบอร์ดด้วยการโยกเบา ๆ ทีละด้าน อย่างัดด้วยไขควง ขาอาจงอหรือ PCB ร้าว</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "first_upload.ino",
    source: `// บทที่ 2: โปรแกรมแรก — ทดสอบการอัปโหลด
const int ONBOARD_LED = 2;   // LED สีน้ำเงินบนบอร์ด
int count = 0;               // ตัวแปรนับรอบ

void setup() {
  Serial.begin(115200);
  pinMode(ONBOARD_LED, OUTPUT);
  Serial.println("อัปโหลดสำเร็จ! บอร์ดพร้อมใช้งาน");
}

void loop() {
  count = count + 1;
  Serial.print("รอบที่ ");
  Serial.println(count);
  digitalWrite(ONBOARD_LED, HIGH);
  delay(200);
  digitalWrite(ONBOARD_LED, LOW);
  delay(800);
}`,
    notes: {
      2: "<code>const int</code> ประกาศค่าคงที่ชนิดจำนวนเต็ม ตั้งชื่อให้สื่อความหมาย อ่านโค้ดง่ายกว่าเขียนเลข 2 ลอย ๆ",
      3: "<code>int count = 0</code> สร้าง <strong>ตัวแปร</strong> ชื่อ count เริ่มต้นที่ 0 ค่าในตัวแปรเปลี่ยนได้ระหว่างโปรแกรมทำงาน",
      6: "เปิด Serial ที่ 115200 baud",
      7: "ตั้งขา LED บนบอร์ดเป็นเอาต์พุต",
      8: "ข้อความนี้ขึ้นครั้งเดียว ถ้าเห็นใน Serial Monitor แปลว่าอัปโหลดสำเร็จ (ถ้าไม่เห็น กดปุ่ม EN เพื่อรีเซ็ต)",
      12: "เพิ่มค่าตัวแปร count ทีละ 1 ทุกรอบ (เขียนสั้น ๆ ได้ว่า <code>count++</code>)",
      14: "พิมพ์ค่าในตัวแปร — สังเกตว่าไม่มีเครื่องหมาย \" \" เพราะต้องการค่า ไม่ใช่คำว่า count",
      15: "LED บนบอร์ดติด",
      16: "ติดสั้น ๆ 200 ms",
      17: "LED ดับ",
      18: "ดับนาน 800 ms — รวม 1 รอบ = 1 วินาที เห็นเป็นไฟกะพริบสั้น ๆ คล้ายไฟสถานะ",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [-6, 64, 64], target: [-8, 0, 0] },
    watch: [2],
    circuit: { breadboard: { rows: 30 }, board: { row: 5 } },
    labels: { pins: ["R11"] },
    script: {
      setup: [
        { line: 6, action: (s) => s.serialBegin(115200) },
        { line: 7, action: (s) => s.pinMode(2, s.OUTPUT) },
        { line: 8, action: (s) => s.serialPrintln("อัปโหลดสำเร็จ! บอร์ดพร้อมใช้งาน") },
      ],
      loop: [
        { line: 12, action: (s) => { s.vars.count = (s.vars.count ?? 0) + 1; } },
        { line: 13, action: (s) => s.serialPrint("รอบที่ ") },
        { line: 14, action: (s) => s.serialPrintln(s.vars.count) },
        { line: 15, action: (s) => s.digitalWrite(2, s.HIGH) },
        { line: 16, delay: 200 },
        { line: 17, action: (s) => s.digitalWrite(2, s.LOW) },
        { line: 18, delay: 800 },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "ถ้าต้องการรีเซ็ตให้โปรแกรมเริ่มทำงานใหม่ตั้งแต่ setup() ควรกดปุ่มใด",
        choices: ["BOOT", "EN", "กดทั้งสองปุ่มค้างไว้", "ถอดสาย USB อย่างเดียวเท่านั้น"],
        answer: 1,
        explain: "ปุ่ม EN ต่อกับขา Enable ของชิป กดแล้วบอร์ดรีเซ็ต ส่วนปุ่ม BOOT ใช้เข้าโหมดอัปโหลด",
      },
      {
        type: "mcq",
        q: "ขาใดเป็น \"รับเข้าอย่างเดียว\" ใช้ขับ LED ไม่ได้",
        choices: ["D2", "D23", "D34", "D13"],
        answer: 2,
        explain: "GPIO 34, 35, 36 (VP) และ 39 (VN) เป็นอินพุตอย่างเดียว",
      },
      {
        type: "mcq",
        q: "อัปโหลดแล้วขึ้น \"Connecting…\" ค้างจนเกิด error วิธีแก้แรกที่ควรลองคือ",
        choices: [
          "กดปุ่ม BOOT ค้างไว้ขณะขึ้น Connecting…",
          "เปลี่ยน baud ใน Serial Monitor",
          "ลบบรรทัด Serial.begin ออก",
          "ต่อขา 3V3 เข้ากับ GND",
        ],
        answer: 0,
        explain: "การกด BOOT ค้างช่วยให้ชิปเข้าโหมดรับโปรแกรม (ส่วนต่อ 3V3 กับ GND คือการลัดวงจร ห้ามทำ)",
      },
      {
        type: "tf",
        q: "ไม่ควรต่ออุปกรณ์ภายนอกเข้ากับขา TX0 และ RX0 เพราะขาทั้งสองใช้สื่อสารกับคอมพิวเตอร์ตอนอัปโหลดและใช้ Serial Monitor",
        answer: true,
        explain: "TX0 (GPIO 1) และ RX0 (GPIO 3) ต่ออยู่กับชิปแปลง USB เป็น Serial",
      },
      {
        type: "mcq",
        q: "ในโค้ด Serial.println(count); จะแสดงผลอะไร",
        choices: ["คำว่า count", "ค่าตัวเลขที่เก็บอยู่ในตัวแปร count", "ไม่แสดงอะไรเลย", "แสดง error"],
        answer: 1,
        explain: "ไม่มีเครื่องหมายคำพูด จึงเป็นการพิมพ์ค่าของตัวแปร ถ้าเขียน \"count\" จะได้คำว่า count",
      },
      {
        type: "tf",
        q: "LED สีน้ำเงินบนบอร์ด DevKit V1 ต่ออยู่กับ GPIO 2 จึงทดลองโปรแกรมไฟกะพริบได้ทันทีโดยไม่ต้องต่ออุปกรณ์เพิ่ม",
        answer: true,
        explain: "ใช้ digitalWrite(2, HIGH/LOW) สั่ง LED บนบอร์ดได้เลย",
      },
    ],
  },
};
