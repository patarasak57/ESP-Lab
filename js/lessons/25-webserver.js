// บทที่ 25 — ESP32 เป็นเว็บเซิร์ฟเวอร์ คุม LED จากมือถือ
// หน้าเว็บนี้สร้างแบบเดียวกับฟังก์ชัน makePage() ในโค้ด Arduino
const makePage = (s) =>
  "<meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>" +
  "<style>body,.b{font-family:sans-serif;text-align:center;margin:0;padding:16px}" +
  "a{display:block;margin:12px 0;padding:16px;border-radius:12px;color:#fff;text-decoration:none;font-size:20px}</style>" +
  "<div class='b'><h2>ESP32 LED</h2><p>สถานะ: <b>" + (s.vars.ledOn ? "เปิด" : "ปิด") +
  "</b></p><p>บอร์ดทำงานมา " + Math.floor(s.millis() / 1000) + " วินาที</p>" +
  "<a href='/on' style='background:#1d7f43'>💡 เปิดไฟ</a>" +
  "<a href='/off' style='background:#b42318'>⚫ ปิดไฟ</a></div>";

export default {
  id: "25",
  category: "iot",
  title: "ESP32 เป็นเว็บเซิร์ฟเวอร์",
  subtitle: "เปิดเว็บจากมือถือที่ต่อ Wi-Fi เดียวกัน เพื่อสั่งเปิด–ปิดไฟและดูค่าจากบอร์ด",
  icon: "🌍",
  duration: 60,
  objectives: [
    "อธิบายการทำงานแบบ client–server และคำขอ HTTP ได้",
    "กำหนดว่าแต่ละ URL ทำอะไรด้วย server.on() ได้",
    "สร้างหน้าเว็บจากข้อความในโค้ด และแสดงสถานะจริงจากบอร์ดได้",
    "บอกข้อจำกัดด้านเครือข่ายและความปลอดภัยของวิธีนี้ได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>บอร์ดกลายเป็นเว็บไซต์เล็ก ๆ</h2>
        <p>เว็บทำงานแบบ <strong>client–server</strong>: เบราว์เซอร์ (client) ส่ง <strong>คำขอ</strong> ไปยังเซิร์ฟเวอร์
        แล้วเซิร์ฟเวอร์ส่ง <strong>คำตอบ</strong> เป็นหน้าเว็บกลับมา บทนี้ให้ ESP32 เป็นเซิร์ฟเวอร์ มือถือจึงเปิดเว็บจากบอร์ดได้
        <strong>โดยไม่ต้องติดตั้งแอป</strong> และ URL แต่ละแบบสั่งงานต่างกันได้ เช่น เปิด <code>/on</code> แล้วไฟติด</p>`,
    },
    {
      type: "figure",
      caption: "มือถือขอ /on → ESP32 เปิดไฟและส่งหน้าเว็บกลับ — ทั้งคู่ต้องอยู่บนเครือข่ายเดียวกัน",
      svg: `
<svg viewBox="0 0 620 210" width="620" role="img" aria-label="ลำดับคำขอ HTTP ระหว่างมือถือกับ ESP32">
  <defs><marker id="ar25" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--text-2)"/></marker></defs>
  <rect x="24" y="24" width="96" height="160" rx="16" style="fill:var(--surface-2);stroke:var(--text-2)" stroke-width="2"/>
  <text x="72" y="100" text-anchor="middle" style="font-size:30px">📱</text>
  <text x="72" y="130" text-anchor="middle" style="font:600 12px var(--font-sans);fill:var(--text)">Client</text>
  <rect x="490" y="24" width="110" height="160" rx="10" style="fill:var(--accent-soft);stroke:var(--accent)" stroke-width="2"/>
  <text x="545" y="96" text-anchor="middle" style="font:700 15px var(--font-sans);fill:var(--text)">ESP32</text>
  <text x="545" y="116" text-anchor="middle" style="font:12px var(--font-mono);fill:var(--text-2)">192.168.1.50</text>
  <text x="545" y="136" text-anchor="middle" style="font:600 12px var(--font-sans);fill:var(--text)">Server</text>
  <g style="stroke:var(--text-2)" stroke-width="2" fill="none" marker-end="url(#ar25)">
    <path d="M122 66 L488 66"/><path d="M488 146 L122 146"/>
  </g>
  <text x="305" y="58" text-anchor="middle" style="font:600 13px var(--font-mono);fill:var(--text)">GET /on  (ขอหน้า /on)</text>
  <text x="305" y="102" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--warn)">handleOn(): digitalWrite(LED, HIGH)</text>
  <text x="305" y="138" text-anchor="middle" style="font:600 13px var(--font-mono);fill:var(--text)">200 OK + หน้าเว็บ HTML</text>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>กำหนดเส้นทาง (Route)</h2>
        <p><code>server.on("/on", handleOn)</code> แปลว่า "ถ้ามีคนขอ <code>/on</code> ให้เรียกฟังก์ชัน <code>handleOn</code>"
        แล้วใน <code>loop()</code> ต้องเรียก <code>server.handleClient()</code> บ่อย ๆ เพื่อรับคำขอ
        จึงห้ามใช้ <code>delay()</code> ยาว ๆ ใน loop ไม่งั้นเว็บจะค้าง — เหตุผลเดียวกับที่เรียน <code>millis()</code> ในบทที่ 14</p>
        <h2>ส่งคำตอบ</h2>
        <p><code>server.send(รหัส, ชนิดข้อมูล, เนื้อหา)</code> รหัสที่พบบ่อย: <strong>200</strong> = สำเร็จ, <strong>404</strong> = ไม่พบหน้า
        เนื้อหาคือ HTML ที่เราต่อข้อความเอาเอง ค่าในหน้าเว็บ เช่น สถานะไฟ มาจากตัวแปรจริงบนบอร์ด</p>
        <h2>ลองในฉากจำลอง</h2>
        <ol>
          <li>กด ▶ รัน แล้วรอจน Serial Monitor แสดง IP</li>
          <li>ที่โทรศัพท์จำลอง กด ➜ เพื่อเปิดเว็บ แล้วกดปุ่มเปิด/ปิดไฟ ดูแพ็กเก็ตวิ่งและ LED ในฉาก</li>
          <li>ลองพิมพ์ <code>/abc</code> ต่อท้าย IP เพื่อดูคำตอบ 404</li>
          <li>ลองปิดเราเตอร์แล้วโหลดใหม่ จะเห็นว่าโทรศัพท์เชื่อมต่อไม่ได้</li>
        </ol>`,
    },
    {
      type: "callout",
      variant: "warn",
      title: "ทำไมเปิดเว็บจากมือถือไม่ได้ (บอร์ดจริง)",
      html: `<ul style="margin:0;padding-left:1.2em">
        <li><strong>อยู่คนละเครือข่าย:</strong> มือถือต้องต่อ Wi-Fi เดียวกับบอร์ด ถ้าใช้เน็ตมือถือจะเข้าไม่ถึง</li>
        <li><strong>Wi-Fi สถาบันมักกันอุปกรณ์คุยกันเอง</strong> (client isolation) แม้อยู่เครือข่ายเดียวกัน ให้เปิด Hotspot จากมือถือ (2.4 GHz) แล้วให้บอร์ดต่อ Hotspot แทน</li>
        <li><strong>พิมพ์ http:// ไม่ใช่ https://</strong> เว็บนี้ไม่ได้เข้ารหัส</li>
      </ul>`,
    },
    {
      type: "callout",
      variant: "danger",
      title: "เรื่องความปลอดภัย",
      html: "<p>ตัวอย่างนี้ไม่มีรหัสผ่าน ใครอยู่ใน Wi-Fi เดียวกันก็สั่งไฟได้ และข้อมูลไม่เข้ารหัส เหมาะกับการเรียนรู้ <strong>ห้ามเปิดพอร์ตนี้ออกอินเทอร์เน็ต</strong> (port forward) และไม่ควรใช้คุมอุปกรณ์สำคัญ ถ้าต้องสั่งงานจากนอกบ้าน ให้ใช้วิธีในบทที่ 26 (MQTT)</p>",
    },
    {
      type: "callout",
      variant: "tip",
      title: "อยากรู้ลึกกว่านี้",
      html: "<p>HTTP ทำงานอยู่บน TCP ถ้าอยากเห็นการจับมือและแพ็กเก็ตที่อยู่ข้างใต้ ดูต่อได้ที่บทที่ 30</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "LED สีแดง × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 3", "มือถือ + Wi-Fi 2.4 GHz"],
    table: [
      { device: "สายแดง", pin: "a16 (แถวของ D2)", to: "a25", wire: "#e5484d" },
      { device: "ตัวต้านทาน 220 Ω", pin: "2 ขา", to: "c25 และ c29" },
      { device: "LED", pin: "ขายาว (+) / ขาสั้น (−)", to: "d29 / d30" },
      { device: "สายดำ", pin: "a30 และ a18 (GND)", to: "ราง −", wire: "#222222" },
    ],
    warnings: [
      { variant: "tip", title: "วงจรเดียวกับบทที่ 5", html: "<p>ถ้าไม่ต่อ LED ภายนอก ก็ดูผลจาก LED สีน้ำเงินบนบอร์ดได้ เพราะใช้ GPIO 2 เหมือนกัน</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "web_led.ino",
    source: `// บทที่ 25: ESP32 เป็นเว็บเซิร์ฟเวอร์ คุม LED จากมือถือ
#include <WiFi.h>
#include <WebServer.h>

const char* WIFI_SSID = "TRU-Lab";
const char* WIFI_PASS = "esp32lab";
const int LED_PIN = 2;
bool ledOn = false;
WebServer server(80);           // เว็บเซิร์ฟเวอร์พอร์ต 80

String makePage() {
  String html = "<meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>";
  html += "<style>body{font-family:sans-serif;text-align:center;margin:0;padding:16px}";
  html += "a{display:block;margin:12px 0;padding:16px;border-radius:12px;color:#fff;text-decoration:none;font-size:20px}</style>";
  html += "<h2>ESP32 LED</h2><p>สถานะ: <b>";
  html += ledOn ? "เปิด" : "ปิด";
  html += "</b></p><p>บอร์ดทำงานมา " + String(millis() / 1000) + " วินาที</p>";
  html += "<a href='/on' style='background:#1d7f43'>💡 เปิดไฟ</a>";
  html += "<a href='/off' style='background:#b42318'>⚫ ปิดไฟ</a>";
  return html;
}

void handleRoot() {
  server.send(200, "text/html", makePage());
}

void handleOn() {
  ledOn = true;
  digitalWrite(LED_PIN, HIGH);
  Serial.println("มือถือสั่ง: เปิดไฟ");
  server.send(200, "text/html", makePage());
}

void handleOff() {
  ledOn = false;
  digitalWrite(LED_PIN, LOW);
  Serial.println("มือถือสั่ง: ปิดไฟ");
  server.send(200, "text/html", makePage());
}

void handleNotFound() {
  server.send(404, "text/plain", "404 Not found");
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  Serial.print("เปิดเว็บ: http://");
  Serial.println(WiFi.localIP());
  server.on("/", handleRoot);
  server.on("/on", handleOn);
  server.on("/off", handleOff);
  server.onNotFound(handleNotFound);
  server.begin();
}

void loop() {
  server.handleClient();
}`,
    notes: {
      3: "ไลบรารี WebServer มากับแพ็กเกจ ESP32",
      9: "พอร์ต 80 คือพอร์ตมาตรฐานของ HTTP พิมพ์แค่ IP ในเบราว์เซอร์ก็เข้าได้",
      11: "ฟังก์ชันสร้างหน้าเว็บเป็นข้อความ String คืนค่าให้ผู้เรียก",
      12: "<code>charset='utf-8'</code> จำเป็นเพื่อให้ภาษาไทยแสดงถูกต้อง, <code>viewport</code> ทำให้พอดีจอมือถือ",
      16: "ค่าจากตัวแปรจริงบนบอร์ด หน้าเว็บจึงแสดงสถานะล่าสุดเสมอ",
      18: "<code>&lt;a href='/on'&gt;</code> กดแล้วเบราว์เซอร์ขอหน้า /on ทำให้ handleOn() ทำงาน",
      24: "<code>send(200, ชนิด, เนื้อหา)</code> ส่งหน้าเว็บกลับพร้อมรหัสสำเร็จ",
      28: "จำสถานะไว้ให้ makePage() ใช้",
      29: "สั่งฮาร์ดแวร์จริงตามคำขอจากมือถือ",
      42: "URL ที่ไม่รู้จัก ตอบรหัส 404",
      49: "รอจนต่อ Wi-Fi ได้ (ต่อจากบทที่ 24)",
      51: "IP นี้คือที่อยู่ที่ต้องพิมพ์ในมือถือ",
      52: "<code>server.on(เส้นทาง, ฟังก์ชัน)</code> ผูก URL เข้ากับฟังก์ชันที่จะทำงาน",
      55: "กำหนดฟังก์ชันสำหรับ URL ที่ไม่ตรงกับเส้นทางใด",
      56: "เริ่มรับคำขอ",
      60: "<code>handleClient()</code> ตรวจว่ามีคำขอเข้ามาหรือไม่ ต้องเรียกบ่อย ๆ ห้ามมี delay ยาวใน loop",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [6, 120, 140], target: [2, 2, -18] },
    net: true,
    phone: true,
    watch: [2],
    inputs: [{ type: "toggle", label: "🔌 ปิดเราเตอร์", toNet: (on) => ({ routerOn: !on }) }],
    circuit: {
      breadboard: { rows: 30 },
      board: { row: 5 },
      parts: [
        { id: "router", type: "router", at: { row: 12, back: 50 } },
        { id: "r1", type: "resistor", ohms: 220, from: "c25", to: "c29" },
        { id: "led1", type: "led", color: "red", anode: "d29", cathode: "d30", gpio: 2 },
      ],
      wires: [
        { id: "w1", from: "a16", to: "a25", color: "red", height: 12 },
        { id: "w2", from: "a30", to: "A-:30", color: "black" },
        { id: "w3", from: "a18", to: "A-:18", color: "black" },
      ],
      flows: [{ gpio: 2, path: ["b16", "w1", "r1", "led1", "w2", "w3", "b18"] }],
    },
    labels: { pins: ["R11", "R13"], parts: { router: "เราเตอร์", led1: "LED" } },
    script: {
      lineTime: 2,
      setup: [
        { line: 46, action: (s) => s.serialBegin(115200) },
        { line: 47, action: (s) => s.pinMode(2, s.OUTPUT) },
        { line: 48, action: (s) => s.wifiBegin("TRU-Lab") },
        { line: 49, label: "w", delay: 500, action: (s) => (s.wifiConnected() ? null : "w") },
        { line: 50, action: (s) => s.serialPrint("เปิดเว็บ: http://") },
        { line: 51, action: (s) => s.serialPrintln(s.wifiIP()) },
        { line: 52 }, { line: 53 }, { line: 54 }, { line: 55 },
        { line: 56, action: (s) => s.serverBegin() },
      ],
      loop: [
        {
          line: 60,
          action: (s) => {
            const p = s.serverNextRequest();
            if (p === null) return 0;
            return { "/": "root", "/on": "on", "/off": "off" }[p] ?? "nf";
          },
        },
        { line: 24, label: "root", action: (s) => { s.serverSend(200, "text/html", makePage(s)); return 0; } },
        { line: 28, label: "on", action: (s) => { s.vars.ledOn = true; } },
        { line: 29, action: (s) => s.digitalWrite(2, s.HIGH) },
        { line: 30, action: (s) => s.serialPrintln("มือถือสั่ง: เปิดไฟ") },
        { line: 31, action: (s) => { s.serverSend(200, "text/html", makePage(s)); return 0; } },
        { line: 35, label: "off", action: (s) => { s.vars.ledOn = false; } },
        { line: 36, action: (s) => s.digitalWrite(2, s.LOW) },
        { line: 37, action: (s) => s.serialPrintln("มือถือสั่ง: ปิดไฟ") },
        { line: 38, action: (s) => { s.serverSend(200, "text/html", makePage(s)); return 0; } },
        { line: 42, label: "nf", action: (s) => { s.serverSend(404, "text/plain", "404 Not found"); return 0; } },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "ในบทนี้ อุปกรณ์ใดเป็น server",
        choices: ["มือถือ", "ESP32", "เราเตอร์", "คอมพิวเตอร์ที่ใช้อัปโหลด"],
        answer: 1,
        explain: "ESP32 รอรับคำขอและส่งหน้าเว็บกลับ ส่วนเบราว์เซอร์บนมือถือเป็น client",
      },
      {
        type: "mcq",
        q: "server.on(\"/on\", handleOn) มีความหมายอย่างไร",
        choices: ["เปิดไฟทันทีตอนเริ่มโปรแกรม", "เมื่อมีคำขอ URL /on ให้เรียกฟังก์ชัน handleOn", "เปลี่ยน IP เป็น /on", "ส่งข้อความไปยังมือถือทุกวินาที"],
        answer: 1,
        explain: "เป็นการผูกเส้นทาง URL เข้ากับฟังก์ชัน",
      },
      {
        type: "mcq",
        q: "ถ้าใส่ delay(5000) ใน loop() จะเกิดอะไรกับเว็บ",
        choices: ["เว็บตอบเร็วขึ้น", "เว็บตอบช้าหรือค้าง เพราะ handleClient() ถูกเรียกห่างกันมาก", "ไม่มีผล", "ไฟดับถาวร"],
        answer: 1,
        explain: "บอร์ดรับคำขอได้เฉพาะตอนเรียก handleClient() จึงห้ามหยุดรอนาน",
      },
      {
        type: "mcq",
        q: "รหัส HTTP 404 หมายถึงอะไร",
        choices: ["สำเร็จ", "ไม่พบหน้าที่ขอ", "เซิร์ฟเวอร์ปิด", "ต้องใช้รหัสผ่าน"],
        answer: 1,
        explain: "200 = สำเร็จ, 404 = ไม่พบ",
      },
      {
        type: "tf",
        q: "มือถือที่ใช้เน็ตมือถืออยู่ เปิดเว็บจาก IP 192.168.1.50 ของบอร์ดที่บ้านได้ทันที",
        answer: false,
        explain: "IP แบบนี้ใช้ได้เฉพาะในเครือข่ายเดียวกัน มือถือต้องต่อ Wi-Fi เดียวกับบอร์ด",
      },
      {
        type: "tf",
        q: "หน้าเว็บในตัวอย่างนี้ไม่มีการยืนยันตัวตน ใครอยู่ใน Wi-Fi เดียวกันก็สั่งไฟได้",
        answer: true,
        explain: "จึงไม่ควรใช้คุมอุปกรณ์สำคัญ และห้ามเปิดออกอินเทอร์เน็ตโดยตรง",
      },
    ],
  },
};
