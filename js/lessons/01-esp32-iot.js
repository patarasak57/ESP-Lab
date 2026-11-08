// บทที่ 1 — ESP32 และ IoT
export default {
  id: "01",
  category: "start",
  title: "ESP32 และ IoT",
  subtitle: "รู้จักไมโครคอนโทรลเลอร์ ESP32 และแนวคิด Internet of Things",
  icon: "🌐",
  duration: 30,
  objectives: [
    "อธิบายความหมายของ IoT และยกตัวอย่างระบบ IoT ในชีวิตประจำวันได้",
    "บอกองค์ประกอบ 4 ส่วนของระบบ IoT: รับรู้ ประมวลผล สื่อสาร และสั่งงาน",
    "บอกจุดเด่นของ ESP32 เทียบกับไมโครคอนโทรลเลอร์ทั่วไปได้",
    "อ่านข้อความจากบอร์ดผ่าน Serial Monitor ได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>IoT คืออะไร</h2>
        <p><strong>IoT (Internet of Things)</strong> คือการทำให้ "สิ่งของ" รอบตัว เช่น หลอดไฟ ปั๊มน้ำ ถังขยะ หรือเครื่องวัดอุณหภูมิ
        เชื่อมต่ออินเทอร์เน็ตได้ จึง <em>ส่งข้อมูล</em> ให้เราดูจากที่ไหนก็ได้ และ <em>รับคำสั่ง</em> จากเราหรือจากระบบอัตโนมัติได้</p>
        <p>ทุกระบบ IoT มีงาน 4 อย่างวนกันอยู่:</p>
        <ol>
          <li><strong>รับรู้ (Sense)</strong> — เซนเซอร์วัดค่าจากโลกจริง เช่น แสง อุณหภูมิ ระยะทาง</li>
          <li><strong>ประมวลผล (Process)</strong> — ไมโครคอนโทรลเลอร์อ่านค่าแล้วตัดสินใจตามโปรแกรม</li>
          <li><strong>สื่อสาร (Connect)</strong> — ส่งข้อมูลผ่าน Wi-Fi หรือ Bluetooth ไปยังคลาวด์/มือถือ</li>
          <li><strong>สั่งงาน (Act)</strong> — ขับอุปกรณ์ เช่น เปิดไฟ หมุนมอเตอร์ ส่งเสียงเตือน</li>
        </ol>`,
    },
    {
      type: "figure",
      caption: "ตัวอย่างระบบ IoT รดน้ำต้นไม้: เซนเซอร์ความชื้น → ESP32 → Wi-Fi → แอปบนมือถือ และสั่งปั๊มน้ำกลับมาได้",
      svg: `
<svg viewBox="0 0 640 220" width="640" role="img" aria-label="แผนภาพระบบ IoT จากเซนเซอร์ผ่าน ESP32 และ Wi-Fi ไปยังคลาวด์และมือถือ">
  <defs><marker id="ar1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--text-2)"/></marker></defs>
  <g style="font-family:var(--font-sans);font-size:13px">
    <rect x="10" y="30" width="120" height="64" rx="12" style="fill:var(--info-soft);stroke:var(--info)" stroke-width="1.5"/>
    <text x="70" y="57" text-anchor="middle" style="fill:var(--text);font-weight:600">🌱 เซนเซอร์</text>
    <text x="70" y="77" text-anchor="middle" style="fill:var(--text-2);font-size:12px">วัดความชื้นดิน</text>
    <rect x="10" y="126" width="120" height="64" rx="12" style="fill:var(--warn-soft);stroke:var(--warn)" stroke-width="1.5"/>
    <text x="70" y="153" text-anchor="middle" style="fill:var(--text);font-weight:600">💧 ปั๊มน้ำ</text>
    <text x="70" y="173" text-anchor="middle" style="fill:var(--text-2);font-size:12px">อุปกรณ์ที่ถูกสั่ง</text>
    <rect x="200" y="62" width="130" height="96" rx="12" style="fill:var(--accent-soft);stroke:var(--accent)" stroke-width="2"/>
    <text x="265" y="100" text-anchor="middle" style="fill:var(--text);font-weight:700;font-size:15px">ESP32</text>
    <text x="265" y="122" text-anchor="middle" style="fill:var(--text-2);font-size:12px">ประมวลผล +</text>
    <text x="265" y="138" text-anchor="middle" style="fill:var(--text-2);font-size:12px">Wi-Fi ในตัว</text>
    <ellipse cx="455" cy="110" rx="62" ry="40" style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="1.5"/>
    <text x="455" y="106" text-anchor="middle" style="fill:var(--text);font-weight:600">☁️ คลาวด์</text>
    <text x="455" y="124" text-anchor="middle" style="fill:var(--text-2);font-size:12px">เก็บ/แสดงข้อมูล</text>
    <rect x="560" y="70" width="64" height="84" rx="12" style="fill:var(--surface);stroke:var(--text-2)" stroke-width="1.5"/>
    <text x="592" y="118" text-anchor="middle" style="font-size:24px">📱</text>
  </g>
  <g style="stroke:var(--text-2)" stroke-width="2" fill="none" marker-end="url(#ar1)">
    <path d="M130 62 L198 92"/>
    <path d="M200 132 L132 158"/>
    <path d="M332 104 L390 104" stroke-dasharray="5 4"/>
    <path d="M390 118 L334 118" stroke-dasharray="5 4"/>
    <path d="M518 104 L557 104"/>
    <path d="M557 120 L519 120"/>
  </g>
  <g style="font-family:var(--font-sans);font-size:11px;fill:var(--text-3)" text-anchor="middle">
    <text x="160" y="62">รับรู้</text><text x="166" y="170">สั่งงาน</text><text x="360" y="96">Wi-Fi</text><text x="538" y="96">ดูผล</text>
  </g>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>ไมโครคอนโทรลเลอร์คืออะไร</h2>
        <p>ไมโครคอนโทรลเลอร์ (Microcontroller) คือ "คอมพิวเตอร์จิ๋วบนชิปเดียว" ที่มีซีพียู หน่วยความจำ และขาเข้า–ออก (GPIO)
        อยู่ในตัว ไม่มีจอหรือคีย์บอร์ด แต่ต่อกับเซนเซอร์และอุปกรณ์ไฟฟ้าได้โดยตรง เหมาะกับงานควบคุมที่ต้องทำซ้ำตลอดเวลา
        กินไฟน้อย และราคาถูก</p>
        <h2>ทำไมต้อง ESP32</h2>
        <p>ESP32 เป็นไมโครคอนโทรลเลอร์ที่มี <strong>Wi-Fi และ Bluetooth ในตัว</strong> จึงเหมาะกับงาน IoT เป็นพิเศษ
        เทียบกับบอร์ดยอดนิยมรุ่นเก่าอย่าง Arduino UNO ได้ดังนี้:</p>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>คุณสมบัติ</th><th>ESP32 (DevKit V1)</th><th>Arduino UNO</th></tr></thead>
          <tbody>
            <tr><td>ซีพียู</td><td>2 แกน 240 MHz</td><td>1 แกน 16 MHz</td></tr>
            <tr><td>หน่วยความจำ RAM</td><td>520 KB</td><td>2 KB</td></tr>
            <tr><td>หน่วยความจำโปรแกรม</td><td>4 MB</td><td>32 KB</td></tr>
            <tr><td>Wi-Fi / Bluetooth</td><td>✅ มีในตัว</td><td>❌ ไม่มี</td></tr>
            <tr><td>ระดับแรงดันลอจิก</td><td><strong>3.3 V</strong></td><td>5 V</td></tr>
            <tr><td>ADC (อ่านแอนะล็อก)</td><td>12 บิต (0–4095)</td><td>10 บิต (0–1023)</td></tr>
            <tr><td>ขาสัมผัส (Touch)</td><td>10 ขา</td><td>ไม่มี</td></tr>
          </tbody>
        </table></div>`,
    },
    {
      type: "callout",
      variant: "warn",
      title: "ESP32 ทำงานที่ 3.3 V",
      html: "<p>ขา GPIO ของ ESP32 รับแรงดันได้ไม่เกิน 3.3 V ถ้าต่อเซนเซอร์ที่ส่งสัญญาณ 5 V เข้ามาตรง ๆ ขาอาจเสียได้ — ต้องใช้วงจรแบ่งแรงดันหรือโมดูลแปลงระดับ</p>",
    },
    {
      type: "html",
      html: `
        <h2>Serial Monitor: หน้าต่างคุยกับบอร์ด</h2>
        <p>บอร์ดไม่มีจอ เราจึงให้บอร์ด "พิมพ์ข้อความ" กลับมาที่คอมพิวเตอร์ผ่านสาย USB ด้วยคำสั่ง <code>Serial.println()</code>
        แล้วเปิดดูในหน้าต่าง <strong>Serial Monitor</strong> ของ Arduino IDE เป็นเครื่องมือสำคัญที่สุดในการตรวจว่าโปรแกรมทำงานถูกต้องหรือไม่
        ในบทนี้เราจะให้ ESP32 แนะนำตัวเองผ่าน Serial Monitor</p>`,
    },
    { type: "tool", tool: "board3d", note: "หมุนดูบอร์ด ESP32 จริงแบบ 3 มิติ ก่อนไปรู้จักแต่ละส่วนอย่างละเอียดในบทที่ 2" },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "สาย micro-USB (แบบส่งข้อมูลได้) × 1", "คอมพิวเตอร์ที่ติดตั้ง Arduino IDE"],
    table: [
      { device: "สาย USB", pin: "หัว micro-USB", to: "พอร์ต USB บนบอร์ด ESP32" },
      { device: "สาย USB", pin: "หัว USB-A / USB-C", to: "พอร์ต USB ของคอมพิวเตอร์" },
    ],
    warnings: [
      { variant: "tip", title: "บทนี้ไม่ต้องต่ออุปกรณ์เพิ่ม", html: "<p>เสียบสาย USB อย่างเดียว บอร์ดจะได้รับไฟ 5 V และคุยกับคอมพิวเตอร์ผ่านสายเส้นเดียวกัน สังเกต LED สีแดงบนบอร์ดต้องติด</p>" },
      { variant: "warn", title: "สายชาร์จอย่างเดียวใช้ไม่ได้", html: "<p>สาย USB บางเส้นมีแต่สายไฟ ไม่มีสายข้อมูล บอร์ดจะติดไฟแต่คอมพิวเตอร์มองไม่เห็นพอร์ต ถ้าเจอปัญหานี้ให้ลองเปลี่ยนสาย</p>" },
      { variant: "danger", title: "อย่าวางบอร์ดบนโลหะ", html: "<p>ขาด้านล่างของบอร์ดเป็นโลหะเปลือย ถ้าวางบนโต๊ะเหล็กหรือแผ่นอะลูมิเนียมขณะเสียบไฟ ขาจะลัดวงจรกันได้ ให้วางบนเบรดบอร์ดหรือพื้นผิวที่ไม่นำไฟฟ้า</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "hello_esp32.ino",
    source: `// บทที่ 1: สวัสดี ESP32
void setup() {
  Serial.begin(115200);
  Serial.println("สวัสดี ESP32!");
  Serial.print("รุ่นชิป: ");
  Serial.println(ESP.getChipModel());
  Serial.print("จำนวนแกน CPU: ");
  Serial.println(ESP.getChipCores());
  Serial.print("ความถี่ CPU (MHz): ");
  Serial.println(getCpuFrequencyMhz());
}

void loop() {
  Serial.print("ทำงานมาแล้ว ");
  Serial.print(millis() / 1000);
  Serial.println(" วินาที");
  delay(1000);
}`,
    notes: {
      1: "บรรทัดที่ขึ้นต้นด้วย <code>//</code> คือคอมเมนต์ บอร์ดไม่สนใจ มีไว้ให้คนอ่าน",
      2: "<code>setup()</code> ทำงานครั้งเดียวเมื่อบอร์ดเริ่มทำงาน",
      3: "<code>Serial.begin(115200)</code> เปิดการสื่อสารกับคอมพิวเตอร์ที่ความเร็ว 115200 บิตต่อวินาที — ใน Serial Monitor ต้องเลือก 115200 baud ให้ตรงกัน",
      4: "<code>println</code> พิมพ์ข้อความแล้ว <strong>ขึ้นบรรทัดใหม่</strong> ข้อความภาษาไทยใส่ในเครื่องหมาย \" \" ได้เลย",
      5: "<code>print</code> พิมพ์ข้อความแต่ <strong>ไม่ขึ้นบรรทัดใหม่</strong> ข้อความถัดไปจะต่อท้ายบรรทัดเดิม",
      6: "<code>ESP.getChipModel()</code> ถามชื่อรุ่นชิปจากตัว ESP32 เอง",
      8: "<code>ESP.getChipCores()</code> จำนวนแกนซีพียู ESP32 รุ่นนี้มี 2 แกน",
      10: "<code>getCpuFrequencyMhz()</code> ความเร็วซีพียูเป็นเมกะเฮิรตซ์ (ค่าเริ่มต้น 240)",
      13: "<code>loop()</code> ทำงานวนซ้ำตลอดเวลาหลัง setup() จบ",
      15: "<code>millis()</code> คืนเวลาเป็นมิลลิวินาทีตั้งแต่บอร์ดเริ่มทำงาน หารด้วย 1000 จึงได้หน่วยวินาที (เป็นจำนวนเต็ม เศษถูกตัดทิ้ง)",
      17: "<code>delay(1000)</code> รอ 1 วินาที แล้ว loop() จะเริ่มรอบใหม่ — จึงเห็นข้อความใหม่ทุก ๆ 1 วินาที",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [-6, 70, 70], target: [-8, 0, 2] },
    circuit: { breadboard: { rows: 30 }, board: { row: 5 } },
    script: {
      setup: [
        { line: 3, action: (s) => s.serialBegin(115200) },
        { line: 4, action: (s) => s.serialPrintln("สวัสดี ESP32!") },
        { line: 5, action: (s) => s.serialPrint("รุ่นชิป: ") },
        { line: 6, action: (s) => s.serialPrintln("ESP32-D0WD-V3") },
        { line: 7, action: (s) => s.serialPrint("จำนวนแกน CPU: ") },
        { line: 8, action: (s) => s.serialPrintln(2) },
        { line: 9, action: (s) => s.serialPrint("ความถี่ CPU (MHz): ") },
        { line: 10, action: (s) => s.serialPrintln(240) },
      ],
      loop: [
        { line: 14, action: (s) => s.serialPrint("ทำงานมาแล้ว ") },
        { line: 15, action: (s) => s.serialPrint(Math.floor(s.millis() / 1000)) },
        { line: 16, action: (s) => s.serialPrintln(" วินาที") },
        { line: 17, delay: 1000 },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "ข้อใดอธิบายความหมายของ IoT ได้ถูกต้องที่สุด",
        choices: [
          "การทำให้สิ่งของเชื่อมต่ออินเทอร์เน็ต เพื่อส่งข้อมูลและรับคำสั่งได้",
          "การเขียนโปรแกรมบนคอมพิวเตอร์ตั้งโต๊ะ",
          "ระบบปฏิบัติการสำหรับโทรศัพท์มือถือ",
          "การเก็บไฟล์ไว้บนแฟลชไดรฟ์",
        ],
        answer: 0,
        explain: "IoT คือการทำให้สิ่งของรอบตัวเชื่อมต่ออินเทอร์เน็ต รับรู้ ส่งข้อมูล และถูกสั่งงานจากระยะไกลได้",
      },
      {
        type: "mcq",
        q: "ในระบบรดน้ำต้นไม้อัตโนมัติ \"เซนเซอร์วัดความชื้นดิน\" ทำหน้าที่ส่วนใดของระบบ IoT",
        choices: ["สั่งงาน (Act)", "รับรู้ (Sense)", "สื่อสาร (Connect)", "จัดเก็บข้อมูลบนคลาวด์"],
        answer: 1,
        explain: "เซนเซอร์วัดค่าจากโลกจริงเข้ามา จึงเป็นส่วนรับรู้ ส่วนปั๊มน้ำคือส่วนสั่งงาน",
      },
      {
        type: "mcq",
        q: "จุดเด่นที่ทำให้ ESP32 เหมาะกับงาน IoT มากกว่า Arduino UNO คือข้อใด",
        choices: ["ใช้ไฟ 5 V", "มี Wi-Fi และ Bluetooth ในตัว", "มีจอแสดงผลในตัว", "ใช้ภาษา Python เท่านั้น"],
        answer: 1,
        explain: "ESP32 มี Wi-Fi และ Bluetooth ในตัว จึงเชื่อมต่ออินเทอร์เน็ตได้โดยไม่ต้องเพิ่มโมดูล",
      },
      {
        type: "tf",
        q: "ขา GPIO ของ ESP32 รับสัญญาณ 5 V ได้โดยตรงอย่างปลอดภัย",
        answer: false,
        explain: "ESP32 ทำงานที่ระดับลอจิก 3.3 V แรงดัน 5 V อาจทำให้ขาเสียหาย ต้องลดระดับแรงดันก่อน",
      },
      {
        type: "mcq",
        q: "Serial.print() กับ Serial.println() ต่างกันอย่างไร",
        choices: [
          "println ขึ้นบรรทัดใหม่หลังพิมพ์ ส่วน print ไม่ขึ้นบรรทัดใหม่",
          "print ใช้กับตัวเลข println ใช้กับข้อความเท่านั้น",
          "println พิมพ์เร็วกว่า",
          "ไม่ต่างกัน",
        ],
        answer: 0,
        explain: "ln ย่อมาจาก line — println จะขึ้นบรรทัดใหม่หลังพิมพ์เสร็จ",
      },
      {
        type: "tf",
        q: "ถ้าโค้ดใช้ Serial.begin(115200) ต้องตั้ง Serial Monitor เป็น 115200 baud ด้วย จึงจะอ่านข้อความได้ถูกต้อง",
        answer: true,
        explain: "ความเร็วไม่ตรงกันจะเห็นเป็นตัวอักษรแปลก ๆ อ่านไม่ออก",
      },
    ],
  },
};
