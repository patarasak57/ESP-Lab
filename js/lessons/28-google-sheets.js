// บทที่ 28 — บันทึกข้อมูลลง Google Sheets
export default {
  id: "28",
  category: "iot",
  title: "บันทึกข้อมูลลง Google Sheets",
  subtitle: "ส่งค่าเซนเซอร์เข้าสเปรดชีตผ่าน Apps Script เพื่อเก็บสถิติและวาดกราฟ",
  icon: "📊",
  duration: 60,
  objectives: [
    "สร้าง Web App ด้วย Google Apps Script เพื่อรับข้อมูลจากบอร์ดได้",
    "สร้างข้อความ JSON และส่งด้วย HTTP POST จาก ESP32 ได้",
    "ตรวจผลการส่ง และข้ามรอบที่อ่านเซนเซอร์ไม่สำเร็จได้",
    "รักษาความลับของ URL และรหัส และเลือกช่วงเวลาบันทึกที่เหมาะสมได้",
  ],

  // ---------- แท็บ 1: หลักการ ----------
  principle: [
    {
      type: "html",
      html: `<h2>ทำไมต้องบันทึกลงคลาวด์</h2>
        <p>หน่วยความจำบนบอร์ดมีจำกัด และแดชบอร์ดในบทที่ 26 เน้นค่าปัจจุบัน ถ้าต้องการดูย้อนหลังหรือวาดกราฟ เราสามารถส่งข้อมูลเข้า <strong>Google Sheets</strong> โดยไม่ต้องมีเซิร์ฟเวอร์ของตัวเอง</p>
        <h2>เส้นทางของข้อมูล</h2>
        <p>ESP32 ไม่ได้เขียนลงสเปรดชีตโดยตรง แต่ส่งข้อมูลให้ <strong>Google Apps Script</strong> ซึ่งเป็นโค้ดสั้น ๆ ที่เรา Deploy เป็น Web App แล้วโค้ดนี้จึงเพิ่มแถวลงชีต</p>`,
    },
    {
      type: "figure",
      caption: "ESP32 ส่ง JSON ไปยัง Apps Script ทาง HTTPS แล้วสคริปต์เพิ่มแถวใหม่ลงในชีต",
      svg: `
<svg viewBox="0 0 620 150" width="620" role="img" aria-label="ข้อมูลจาก ESP32 ผ่าน Apps Script ไปยัง Google Sheets">
  <defs><marker id="m28" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--text-2)"/></marker></defs>
  <rect x="15" y="40" width="130" height="70" rx="10" style="fill:var(--accent-soft);stroke:var(--accent)" stroke-width="2"/>
  <rect x="245" y="40" width="130" height="70" rx="10" style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="2"/>
  <rect x="475" y="40" width="130" height="70" rx="10" style="fill:var(--accent-soft);stroke:var(--accent)" stroke-width="2"/>
  <g style="font:600 14px var(--font-sans);fill:var(--text)" text-anchor="middle">
    <text x="80" y="80">ESP32</text><text x="310" y="80">Apps Script</text><text x="540" y="80">Google Sheets</text>
  </g>
  <g style="stroke:var(--text-2)" stroke-width="2"><path d="M145 75H243" marker-end="url(#m28)"/><path d="M375 75H473" marker-end="url(#m28)"/></g>
  <g style="font:12px var(--font-mono);fill:var(--text-2)" text-anchor="middle">
    <text x="195" y="65">POST JSON</text><text x="425" y="65">appendRow</text>
  </g>
  <text x="310" y="135" text-anchor="middle" style="font:12px var(--font-mono);fill:var(--text)">{"key":"…","device":"esp32-a01","temp":28.5,"hum":65}</text>
</svg>`,
    },
    {
      type: "html",
      html: `<h2>เตรียมสเปรดชีตและ Apps Script</h2>
        <ol>
          <li>สร้าง Google Sheets ตั้งชื่อแผ่นงานว่า <code>log</code> แล้วพิมพ์หัวตารางในแถวแรก: เวลา, อุปกรณ์, อุณหภูมิ, ความชื้น</li>
          <li>เลือกเมนู ส่วนขยาย → Apps Script แล้ววางโค้ดด้านล่าง โดยเปลี่ยนค่า <code>KEY</code></li>
          <li>กดทำให้ใช้งานได้ → การทำให้ใช้งานได้รายการใหม่ → เลือกประเภทเว็บแอป</li>
          <li>ตั้งค่าให้ทำงานในฐานะตัวเรา และให้ทุกคนเข้าถึงได้ แล้วคัดลอก URL ที่ลงท้ายด้วย <code>/exec</code></li>
        </ol>
        <pre><code>const KEY = "เปลี่ยนเป็นรหัสลับของคุณ";

function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  if (data.key !== KEY) return ContentService.createTextOutput("denied");
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("log");
  sheet.appendRow([new Date(), data.device, data.temp, data.hum]);
  return ContentService.createTextOutput("ok");
}</code></pre>
        <p>เวลาถูกบันทึกด้วย <code>new Date()</code> บนฝั่ง Google บอร์ดจึงไม่ต้องดึงเวลา NTP หลังแก้สคริปต์ต้อง Deploy เวอร์ชันใหม่ทุกครั้ง มิฉะนั้น URL จะยังใช้โค้ดเดิม</p>
        <h2>รหัส 302 คืออะไร</h2>
        <p>เมื่อ Apps Script รับคำขอแล้ว มักตอบกลับด้วยรหัส <strong>302</strong> เพื่อส่งต่อไปยังหน้าผลลัพธ์ โค้ดบนบอร์ดจึงถือว่า 200 และ 302 เป็นการส่งสำเร็จ ไม่จำเป็นต้องตามไปอ่านหน้าปลายทาง</p>
        <h2>ลองในฉากจำลอง</h2>
        <ol>
          <li>กด ▶ รัน แล้วดูแถวใหม่ปรากฏในสเปรดชีตบนโทรศัพท์ทุก 10 วินาที</li>
          <li>เลื่อนแถบอุณหภูมิและความชื้น แล้วดูค่าในแถวถัดไป</li>
          <li>เปิดสวิตช์ถอดสาย DATA จะเห็นว่ารอบนั้นไม่มีการส่ง</li>
          <li>ปิดเราเตอร์ จะเห็นรหัส −1 ใน Serial และแถวไม่เพิ่ม</li>
        </ol>`,
    },
    {
      type: "callout",
      variant: "danger",
      title: "URL และรหัสลับต้องไม่รั่ว",
      html: "<p>Web App ที่ให้ทุกคนเข้าถึงได้รับคำขอจากใครก็ได้ที่รู้ URL จึงต้องตรวจ <code>KEY</code> ในสคริปต์ เก็บ URL และรหัสใน <code>secrets.h</code> และใส่ไฟล์นี้ใน <code>.gitignore</code> โค้ดในบทนี้เขียนค่าลงตรง ๆ เพื่อให้อ่านง่ายเท่านั้น</p>",
    },
    {
      type: "callout",
      variant: "tip",
      title: "เลือกช่วงเวลาบันทึกให้เหมาะสม",
      html: "<p>บทนี้ใช้ 10 วินาทีเพื่อให้เห็นผลเร็ว งานจริงควรใช้ช่วงตามความจำเป็น เช่น 5–15 นาที เพราะ Apps Script มีโควตาการใช้งาน และแถวจะเพิ่มเร็วมาก จากนั้นเลือกคอลัมน์แล้วใช้เมนู แทรก → แผนภูมิ เพื่อวาดกราฟได้</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "DHT22 × 1", "ตัวต้านทาน 10 kΩ × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 5", "บัญชี Google"],
    table: [
      { device: "สายแดง", pin: "a19 (3V3)", to: "ราง +", wire: "#e5484d" },
      { device: "สายดำ", pin: "a18 (GND)", to: "ราง −", wire: "#222222" },
      { device: "DHT22 ขา 1–4", pin: "VCC / DATA / NC / GND", to: "c24 / c25 / c26 / c27" },
      { device: "สายแดง / สายดำ", pin: "a24 / a27", to: "ราง + / ราง −" },
      { device: "ตัวต้านทาน 10 kΩ", pin: "b25", to: "ราง +" },
      { device: "สายเขียว", pin: "a15 (D4)", to: "e25", wire: "#2f9e44" },
    ],
    warnings: [
      { variant: "tip", title: "วงจรเดียวกับบทที่ 18", html: "<p>ใช้การต่อ DHT22 เดิม จุดใหม่ของบทนี้อยู่ที่การส่งข้อมูลขึ้นคลาวด์</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "sheets_logger.ino",
    source: `// บทที่ 28: บันทึกอุณหภูมิและความชื้นลง Google Sheets
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <DHT.h>

const char* WIFI_SSID = "TRU-Lab";
const char* WIFI_PASS = "esp32lab";
const char* SHEET_URL = "https://script.google.com/macros/s/รหัสของคุณ/exec";
const char* SHEET_KEY = "เปลี่ยนเป็นรหัสลับของคุณ";
const int DHT_PIN = 4;
const unsigned long LOG_INTERVAL = 10000;   // ทดลองทุก 10 วินาที

DHT dht(DHT_PIN, DHT22);
unsigned long lastLog = 0;

void sendRow(float t, float h) {
  String json = "{\\"key\\":\\"" + String(SHEET_KEY) + "\\",\\"device\\":\\"esp32-a01\\",";
  json += "\\"temp\\":" + String(t, 1) + ",\\"hum\\":" + String(h, 0) + "}";

  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient http;
  http.begin(client, SHEET_URL);
  http.addHeader("Content-Type", "application/json");
  int code = http.POST(json);
  http.end();

  Serial.println("รหัสตอบกลับ: " + String(code));
  if (code == 200 || code == 302) Serial.println("บันทึกสำเร็จ");
  else Serial.println("บันทึกไม่สำเร็จ");
}

void setup() {
  Serial.begin(115200);
  dht.begin();
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  Serial.println("Wi-Fi พร้อม");
}

void loop() {
  if (millis() - lastLog >= LOG_INTERVAL) {
    lastLog = millis();
    float t = dht.readTemperature();
    float h = dht.readHumidity();
    if (isnan(t) || isnan(h)) {
      Serial.println("อ่านเซนเซอร์ไม่สำเร็จ ข้ามรอบนี้");
    } else {
      sendRow(t, h);
    }
  }
}`,
    notes: {
      9: "URL ของ Web App ที่ลงท้ายด้วย /exec งานจริงให้เก็บใน secrets.h",
      10: "ต้องตรงกับค่า KEY ใน Apps Script",
      12: "งานจริงควรเพิ่มเป็นหลักนาที เพื่อไม่ให้ชนโควตา",
      18: "ใน C++ ต้องเขียน <code>\\\"</code> เพื่อใส่เครื่องหมายคำพูดในข้อความ",
      19: "ค่าตัวเลขใน JSON ไม่ต้องมีเครื่องหมายคำพูด",
      22: "ข้ามการตรวจใบรับรองเพื่อให้โค้ดสั้น งานจริงควรใช้ <code>setCACert()</code> เพราะมีการส่งรหัสลับ",
      25: "บอกปลายทางว่าเนื้อหาเป็น JSON",
      26: "ส่งคำขอ ถ้าเชื่อมต่อไม่ได้จะได้ค่าติดลบ",
      30: "Apps Script มักตอบ 302 หลังรับข้อมูลแล้ว จึงนับเป็นสำเร็จด้วย",
      44: "จดเวลาก่อนอ่านและส่ง เพื่อให้รอบถัดไปไม่ส่งซ้ำทันที",
      47: "<code>isnan()</code> ตรวจค่าที่อ่านไม่สำเร็จ ไม่ส่งข้อมูลเสียเข้าชีต",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [26, 172, 200], target: [20, 26, -20] },
    net: true,
    watch: [4],
    phone: {
      app: "sheet",
      title: "esp32-log",
      columns: ["เวลา", "อุปกรณ์", "°C", "%"],
      toRow: (req) => {
        const d = JSON.parse(req.body);
        const time = new Date().toLocaleTimeString("th-TH", { hour12: false });
        return [time, d.device, d.temp, d.hum];
      },
    },
    inputs: [
      { type: "slider", gpio: 4, label: "🌡️ อุณหภูมิ", min: 0, max: 50, step: 0.5, value: 28, unit: "°C", toInput: (v) => ({ temp: v }) },
      { type: "slider", gpio: 4, label: "💧 ความชื้น", min: 0, max: 100, step: 1, value: 65, unit: "%", toInput: (v) => ({ hum: v }) },
      { type: "toggle", gpio: 4, label: "🔌 ถอดสาย DATA", toInput: (on) => ({ dhtFail: on }) },
      { type: "toggle", label: "🔌 ปิดเราเตอร์", toNet: (on) => ({ routerOn: !on }) },
    ],
    circuit: {
      breadboard: { rows: 30 },
      board: { row: 5 },
      parts: [
        { id: "router", type: "router", cloud: true, at: { row: 12, back: 50 } },
        { id: "dht", type: "dht", pins: ["c24", "c25", "c26", "c27"] },
        { id: "rp", type: "resistor", ohms: 10000, from: "b25", to: "A+:25" },
      ],
      wires: [
        { id: "v3", from: "a19", to: "A+:19", color: "red" },
        { id: "gnd", from: "a18", to: "A-:18", color: "black" },
        { id: "dv", from: "a24", to: "A+:24", color: "red" },
        { id: "dg", from: "a27", to: "A-:28", color: "black" },
        { id: "dd", from: "a15", to: "e25", color: "green", height: 10 },
      ],
    },
    labels: { pins: ["R10", "R13", "R14"], parts: { router: "เราเตอร์", dht: "DHT22" } },
    script: {
      lineTime: 2,
      setup: [
        { line: 35, action: (s) => { s.serialBegin(115200); s.vars.lastLog = 0; } },
        { line: 36 },
        { line: 37, action: (s) => s.wifiBegin("TRU-Lab") },
        { line: 38, label: "w", delay: 500, action: (s) => (s.wifiConnected() ? null : "w") },
        { line: 39, action: (s) => s.serialPrintln("Wi-Fi พร้อม") },
      ],
      loop: [
        { line: 43, action: (s) => (s.millis() - s.vars.lastLog >= 10000 ? null : 0) },
        { line: 44, action: (s) => { s.vars.lastLog = s.millis(); } },
        { line: 45, action: (s) => { s.vars.t = s.dhtReadTemp(4); } },
        { line: 46, action: (s) => { s.vars.h = s.dhtReadHum(4); } },
        { line: 47, action: (s) => (Number.isNaN(s.vars.t) || Number.isNaN(s.vars.h) ? null : "send") },
        { line: 48, action: (s) => { s.serialPrintln("อ่านเซนเซอร์ไม่สำเร็จ ข้ามรอบนี้"); return 0; } },
        { line: 50, label: "send" },
        { line: 18, action: (s) => { s.vars.json = JSON.stringify({ key: "***", device: "esp32-a01", temp: s.vars.t, hum: Number(s.vars.h.toFixed(0)) }); } },
        { line: 24 },
        { line: 25 },
        { line: 26, action: (s) => { s.vars.code = s.httpPost("https://script.google.com/macros/s/ID/exec", s.vars.json, { "Content-Type": "application/json" }, 302); } },
        { line: 27 },
        { line: 29, action: (s) => s.serialPrintln(`รหัสตอบกลับ: ${s.vars.code}`) },
        { line: 30, action: (s) => { s.serialPrintln(s.vars.code === 200 || s.vars.code === 302 ? "บันทึกสำเร็จ" : "บันทึกไม่สำเร็จ"); return 0; } },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "ในบทนี้ ใครเป็นผู้เพิ่มแถวลงใน Google Sheets โดยตรง",
        choices: ["ESP32", "Apps Script ที่ Deploy เป็น Web App", "เราเตอร์", "เซนเซอร์ DHT22"],
        answer: 1,
        explain: "บอร์ดส่ง JSON ไปให้ Apps Script แล้วสคริปต์เรียก appendRow",
      },
      {
        type: "mcq",
        q: "ทำไมโค้ดบนบอร์ดจึงถือว่ารหัส 302 เป็นการส่งสำเร็จ",
        choices: ["เพราะ 302 หมายถึงไม่พบหน้า", "เพราะ Apps Script มักตอบ 302 หลังรับคำขอแล้ว", "เพราะ Wi-Fi หลุด", "เพราะเซนเซอร์เสีย"],
        answer: 1,
        explain: "302 คือการส่งต่อไปหน้าผลลัพธ์ ไม่ใช่ข้อผิดพลาดของการรับข้อมูล",
      },
      {
        type: "mcq",
        q: "ถ้า dht.readTemperature() คืน NaN ควรทำอย่างไร",
        choices: ["ส่งค่าเข้าชีตต่อไป", "ข้ามรอบนี้และแจ้งใน Serial", "ปิด Wi-Fi ถาวร", "ลบแถวทั้งหมด"],
        answer: 1,
        explain: "การข้ามรอบช่วยไม่ให้ข้อมูลเสียปนในชีต",
      },
      {
        type: "mcq",
        q: "แก้โค้ด Apps Script แล้วบอร์ดยังได้ผลแบบเดิม ควรตรวจอะไรก่อน",
        choices: ["เปลี่ยนสายแดงเป็นสายดำ", "Deploy เวอร์ชันใหม่ของ Web App แล้วหรือยัง", "เพิ่ม delay ในบอร์ด", "เปลี่ยนชื่อไฟล์ .ino"],
        answer: 1,
        explain: "การแก้สคริปต์จะมีผลกับ URL เดิมเมื่อ Deploy เวอร์ชันใหม่แล้ว",
      },
      {
        type: "tf",
        q: "URL ของ Web App และรหัสลับควรเก็บใน secrets.h และไม่นำขึ้น GitHub",
        answer: true,
        explain: "ผู้ที่รู้ทั้งสองค่าอาจส่งข้อมูลปลอมเข้าสเปรดชีตได้",
      },
      {
        type: "tf",
        q: "ตัวอย่างนี้ต้องดึงเวลา NTP บนบอร์ด เพราะ Google Sheets บันทึกเวลาเองไม่ได้",
        answer: false,
        explain: "สคริปต์ใช้ new Date() บันทึกเวลาบนฝั่ง Google ได้เลย",
      },
    ],
  },
};
