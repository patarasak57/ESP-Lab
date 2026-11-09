// บทที่ 24 — ต่อ Wi-Fi และดึงเวลาจากอินเทอร์เน็ต
export default {
  id: "24",
  category: "iot",
  title: "ต่อ Wi-Fi และดึงเวลา NTP",
  subtitle: "เชื่อมต่อเครือข่าย ตรวจสถานะ ต่อใหม่เมื่อหลุด และอ่านนาฬิกาจากอินเทอร์เน็ต",
  icon: "📶",
  duration: 50,
  objectives: [
    "เชื่อมต่อ ESP32 กับ Wi-Fi และอ่านค่า IP กับความแรงสัญญาณได้",
    "ตรวจสถานะการเชื่อมต่อ และเขียนโปรแกรมต่อใหม่เมื่อหลุดได้",
    "ดึงเวลาปัจจุบันจากเซิร์ฟเวอร์ NTP ตามเวลาประเทศไทยได้",
    "แยกรหัส Wi-Fi ออกจากโค้ดเพื่อไม่ให้รั่วไหลบน GitHub ได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "callout",
      variant: "tip",
      title: "บทนี้เป็นการจำลอง",
      html: "<p>เว็บนี้ไม่ได้เชื่อมต่อเครือข่ายจริง ฉาก 3 มิติจำลองเราเตอร์และการตอบสนองของบอร์ด เพื่อให้เห็นลำดับการทำงาน <strong>อย่าลืมลองกับบอร์ดจริงด้วย</strong> ซึ่งอาจเจอปัญหาที่การจำลองไม่มี เช่น สัญญาณอ่อนหรือเครือข่ายของสถาบันบล็อก</p>",
    },
    {
      type: "html",
      html: `
        <h2>ESP32 ต่อ Wi-Fi ได้เหมือนมือถือ</h2>
        <p>ในโหมด <strong>Station (STA)</strong> ESP32 เป็นอุปกรณ์ลูกข่ายต่อเข้าเราเตอร์ เราเตอร์จะแจก <strong>IP Address</strong> ให้
        (เช่น 192.168.1.50) ซึ่งเป็นเหมือนเลขที่บ้านในเครือข่าย ขั้นตอนใช้เวลาไม่กี่วินาที โปรแกรมจึงต้อง <em>รอ</em> จนสถานะเป็นเชื่อมต่อแล้ว</p>`,
    },
    {
      type: "figure",
      caption: "ลำดับการเชื่อมต่อ: ขอต่อเครือข่าย → ยืนยันรหัสผ่าน → รับ IP → พร้อมใช้งาน",
      svg: `
<svg viewBox="0 0 620 190" width="620" role="img" aria-label="ลำดับการเชื่อมต่อ Wi-Fi ระหว่าง ESP32 กับเราเตอร์">
  <defs><marker id="ar24" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--text-2)"/></marker></defs>
  <rect x="20" y="20" width="110" height="150" rx="10" style="fill:var(--accent-soft);stroke:var(--accent)" stroke-width="2"/>
  <text x="75" y="100" text-anchor="middle" style="font:700 15px var(--font-sans);fill:var(--text)">ESP32</text>
  <rect x="490" y="20" width="110" height="150" rx="10" style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="2"/>
  <text x="545" y="100" text-anchor="middle" style="font:700 15px var(--font-sans);fill:var(--text)">เราเตอร์</text>
  <g style="stroke:var(--text-2)" stroke-width="2" fill="none" marker-end="url(#ar24)">
    <path d="M132 50 L488 50"/><path d="M488 90 L132 90"/><path d="M132 120 L488 120"/><path d="M488 150 L132 150"/>
  </g>
  <g style="font:12px var(--font-sans);fill:var(--text)" text-anchor="middle">
    <text x="310" y="44">1. ขอเชื่อมต่อ "TRU-Lab" พร้อมรหัสผ่าน</text>
    <text x="310" y="84">2. รหัสถูกต้อง อนุญาต</text>
    <text x="310" y="114">3. ขอ IP (DHCP)</text>
    <text x="310" y="144">4. ได้ IP 192.168.1.50 → สถานะ WL_CONNECTED</text>
  </g>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>คำสั่งหลัก</h2>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>คำสั่ง</th><th>หน้าที่</th></tr></thead>
          <tbody>
            <tr><td class="pin">WiFi.mode(WIFI_STA)</td><td>ใช้โหมดลูกข่าย</td></tr>
            <tr><td class="pin">WiFi.begin(ชื่อ, รหัส)</td><td>เริ่มเชื่อมต่อ (ไม่รอ ทำงานเบื้องหลัง)</td></tr>
            <tr><td class="pin">WiFi.status()</td><td>สถานะปัจจุบัน เช่น <code>WL_CONNECTED</code></td></tr>
            <tr><td class="pin">WiFi.localIP()</td><td>IP ที่ได้รับ</td></tr>
            <tr><td class="pin">WiFi.RSSI()</td><td>ความแรงสัญญาณ (dBm): −50 ดีมาก, −70 พอใช้, −85 อ่อนมาก</td></tr>
          </tbody>
        </table></div>
        <h2>NTP: นาฬิกาจากอินเทอร์เน็ต</h2>
        <p>ESP32 ไม่มีถ่านเลี้ยงนาฬิกา ปิดไฟแล้วเวลาหาย จึงถามเวลาจากเซิร์ฟเวอร์ <strong>NTP</strong> (Network Time Protocol)
        ด้วย <code>configTime(ส่วนต่างเวลา, 0, "pool.ntp.org")</code> ประเทศไทยคือ UTC+7 จึงใส่ <code>7 * 3600</code> วินาที
        แล้วอ่านด้วย <code>getLocalTime(&amp;now)</code> ใช้ทำบันทึกข้อมูลตามเวลา หรือตั้งเวลารดน้ำ</p>
        <h2>งานจริงต้องรับมือกับ "สายหลุด"</h2>
        <p>Wi-Fi หลุดได้เสมอ เช่น เราเตอร์รีสตาร์ต ไฟดับ โปรแกรมที่ดีต้องตรวจ <code>WiFi.status()</code> ใน <code>loop()</code>
        แล้วเชื่อมต่อใหม่เมื่อหลุด ลองติ๊ก <strong>"ปิดเราเตอร์"</strong> ในฉากจำลองเพื่อดูการทำงาน</p>`,
    },
    {
      type: "callout",
      variant: "danger",
      title: "อย่าอัปโหลดรหัส Wi-Fi ขึ้น GitHub",
      html: `<p>แยกรหัสไว้ในไฟล์ <code>secrets.h</code> (โฟลเดอร์เดียวกับ .ino) แล้วใส่ชื่อไฟล์นี้ใน <code>.gitignore</code> ส่วนในโค้ดหลักเขียน <code>#include "secrets.h"</code> ตัวอย่างในบทเรียนเขียนรหัสตรง ๆ เพื่อให้อ่านง่ายเท่านั้น</p>`,
    },
    {
      type: "callout",
      variant: "warn",
      title: "ปัญหาที่พบบ่อยกับบอร์ดจริง",
      html: `<ul style="margin:0;padding-left:1.2em">
        <li><strong>ESP32 รองรับเฉพาะ 2.4 GHz</strong> ต่อ Wi-Fi 5 GHz ไม่ได้ ถ้าใช้ Hotspot จากมือถือ ให้ตั้งเป็น 2.4 GHz</li>
        <li><strong>Wi-Fi สถาบันที่ต้องล็อกอินผ่านหน้าเว็บ</strong> หรือใช้บัญชีผู้ใช้ มักใช้โค้ดนี้ไม่ได้ ให้ใช้ Hotspot หรือเราเตอร์แยก</li>
        <li><strong>ขา ADC2 ใช้ไม่ได้ขณะเปิด Wi-Fi</strong> (บทที่ 9) เซนเซอร์แอนะล็อกต้องอยู่ที่ GPIO 32–39</li>
      </ul>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "อยากรู้ลึกกว่านี้",
      html: "<p>อยากรู้ว่า IP, subnet mask, gateway และ DNS ทำงานอย่างไร ดูต่อได้ที่บทที่ 29</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "สาย micro-USB × 1", "Wi-Fi 2.4 GHz หรือ Hotspot จากมือถือ"],
    table: [
      { device: "สาย USB", pin: "micro-USB", to: "พอร์ตบนบอร์ด ↔ คอมพิวเตอร์" },
      { device: "LED บนบอร์ด", pin: "GPIO 2", to: "ใช้แสดงสถานะ ไม่ต้องต่อเพิ่ม" },
    ],
    warnings: [
      { variant: "tip", title: "บทนี้ไม่ต้องต่ออุปกรณ์เพิ่ม", html: "<p>ใช้แค่บอร์ดกับสาย USB แก้ค่า <code>WIFI_SSID</code> และ <code>WIFI_PASS</code> ให้ตรงกับเครือข่ายที่ใช้จริงก่อนอัปโหลด</p>" },
      { variant: "warn", title: "ไฟไม่พอ = เชื่อมต่อไม่ติด", html: "<p>ตอนส่งสัญญาณ Wi-Fi ESP32 กินกระแสสูงถึงราว 500 mA แบบกระชาก ถ้าบอร์ดรีเซ็ตเองตอนเชื่อมต่อ ลองเปลี่ยนสาย USB หรือเสียบพอร์ตอื่น</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "wifi_ntp.ino",
    source: `// บทที่ 24: ต่อ Wi-Fi และดึงเวลาจากอินเทอร์เน็ต
#include <WiFi.h>
#include <time.h>

const char* WIFI_SSID = "TRU-Lab";      // ชื่อ Wi-Fi (ของจริงควรแยกไว้ใน secrets.h)
const char* WIFI_PASS = "esp32lab";     // รหัสผ่าน
const int LED_PIN = 2;
unsigned long lastPrint = 0;

void connectWiFi() {
  Serial.print("กำลังเชื่อมต่อ");
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("IP: ");
  Serial.println(WiFi.localIP());
  digitalWrite(LED_PIN, HIGH);          // ต่อได้แล้ว
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  WiFi.mode(WIFI_STA);
  connectWiFi();
  configTime(7 * 3600, 0, "pool.ntp.org");   // เวลาไทย UTC+7
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {       // หลุด → ต่อใหม่
    digitalWrite(LED_PIN, LOW);
    Serial.println("Wi-Fi หลุด! กำลังต่อใหม่");
    connectWiFi();
  }
  if (millis() - lastPrint >= 5000) {
    lastPrint = millis();
    struct tm now;
    if (getLocalTime(&now)) {
      Serial.printf("%02d:%02d:%02d  สัญญาณ %d dBm\\n", now.tm_hour, now.tm_min, now.tm_sec, WiFi.RSSI());
    }
  }
}`,
    notes: {
      2: "ไลบรารี WiFi มากับแพ็กเกจ ESP32 อยู่แล้ว ไม่ต้องติดตั้งเพิ่ม",
      5: "<code>const char*</code> คือข้อความคงที่แบบภาษา C ชื่อ Wi-Fi ต้องตรงทุกตัวอักษร รวมตัวพิมพ์เล็ก–ใหญ่",
      10: "แยกการเชื่อมต่อเป็นฟังก์ชัน เรียกใช้ได้ทั้งตอนเริ่มและตอนต่อใหม่",
      12: "<code>WiFi.begin()</code> สั่งเริ่มเชื่อมต่อแล้วกลับมาทันที การเชื่อมต่อทำงานเบื้องหลัง",
      13: "วนรอจนกว่าจะเชื่อมต่อได้ — ลูปนี้รอไม่รู้จบถ้ารหัสผิด งานจริงควรมีเวลาจำกัด (ลองติ๊ก \"ใส่รหัสผ่านผิด\")",
      15: "พิมพ์จุดให้เห็นว่าโปรแกรมยังทำงานอยู่",
      19: "IP ที่เราเตอร์แจกให้ ใช้ในบทถัดไปเพื่อเปิดเว็บจากมือถือ",
      20: "ใช้ LED บนบอร์ดแสดงสถานะการเชื่อมต่อ มองเห็นได้โดยไม่ต้องเปิด Serial Monitor",
      26: "ใช้โหมดลูกข่าย (Station)",
      28: "<code>configTime(วินาทีต่างจาก UTC, ออมแสง, เซิร์ฟเวอร์)</code> ไทยไม่มีเวลาออมแสงจึงเป็น 0",
      32: "ตรวจการเชื่อมต่อทุกรอบ loop()",
      37: "พิมพ์ทุก 5 วินาทีด้วย millis() จากบทที่ 14",
      39: "<code>struct tm</code> โครงสร้างเก็บเวลา มีชั่วโมง นาที วินาที ฯลฯ",
      40: "<code>getLocalTime()</code> คืน false ถ้ายังไม่ได้เวลาจาก NTP จึงต้องตรวจก่อนใช้",
      41: "<code>%02d</code> เติม 0 ให้ครบ 2 หลัก เช่น 09:05:03",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [6, 130, 150], target: [0, 4, -24] },
    net: true,
    watch: [2],
    inputs: [
      { type: "toggle", label: "🔌 ปิดเราเตอร์ (จำลอง Wi-Fi หลุด)", toNet: (on) => ({ routerOn: !on }) },
      { type: "toggle", label: "🔑 ใส่รหัสผ่านผิด", toNet: (on) => ({ passOk: !on }) },
    ],
    circuit: {
      breadboard: { rows: 30 },
      board: { row: 5 },
      parts: [{ id: "router", type: "router", at: { row: 12, back: 50 } }],
    },
    labels: { pins: ["R11"], parts: { router: "เราเตอร์ TRU-Lab" } },
    script: {
      lineTime: 2,
      setup: [
        { line: 24, action: (s) => s.serialBegin(115200) },
        { line: 25, action: (s) => s.pinMode(2, s.OUTPUT) },
        { line: 26 },
        { line: 27 },
        { line: 11, action: (s) => s.serialPrint("กำลังเชื่อมต่อ") },
        { line: 12, action: (s) => s.wifiBegin("TRU-Lab") },
        { line: 13, label: "w1", action: (s) => (s.wifiConnected() ? "ok1" : null) },
        { line: 14, delay: 500 },
        { line: 15, action: (s) => { s.serialPrint("."); return "w1"; } },
        { line: 17, label: "ok1", action: (s) => s.serialPrintln() },
        { line: 18, action: (s) => s.serialPrint("IP: ") },
        { line: 19, action: (s) => s.serialPrintln(s.wifiIP()) },
        { line: 20, action: (s) => s.digitalWrite(2, s.HIGH) },
        { line: 28, action: (s) => s.ntpConfig() },
      ],
      loop: [
        { line: 32, action: (s) => (s.wifiConnected() ? "tick" : null) },
        { line: 33, action: (s) => s.digitalWrite(2, s.LOW) },
        { line: 34, action: (s) => s.serialPrintln("Wi-Fi หลุด! กำลังต่อใหม่") },
        { line: 35 },
        { line: 11, action: (s) => s.serialPrint("กำลังเชื่อมต่อ") },
        { line: 12, action: (s) => s.wifiBegin("TRU-Lab") },
        { line: 13, label: "w2", action: (s) => (s.wifiConnected() ? "ok2" : null) },
        { line: 14, delay: 500 },
        { line: 15, action: (s) => { s.serialPrint("."); return "w2"; } },
        { line: 17, label: "ok2", action: (s) => s.serialPrintln() },
        { line: 18, action: (s) => s.serialPrint("IP: ") },
        { line: 19, action: (s) => s.serialPrintln(s.wifiIP()) },
        { line: 20, action: (s) => s.digitalWrite(2, s.HIGH) },
        { line: 37, label: "tick", action: (s) => (s.millis() - (s.vars.last ?? 0) >= 5000 ? null : 0) },
        { line: 38, action: (s) => { s.vars.last = s.millis(); } },
        { line: 40, action: (s) => { s.vars.t = s.ntpTime(); return s.vars.t ? null : 0; } },
        { line: 41, action: (s) => s.serialPrintln(`${s.vars.t.text}  สัญญาณ ${s.wifiRSSI()} dBm`) },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "ESP32 ต่อกับ Wi-Fi ย่านความถี่ใดได้",
        choices: ["2.4 GHz เท่านั้น", "5 GHz เท่านั้น", "ทั้ง 2.4 และ 5 GHz", "60 GHz"],
        answer: 0,
        explain: "ESP32 รุ่นมาตรฐานรองรับเฉพาะ 2.4 GHz ถ้าใช้ Hotspot ต้องตั้งย่านนี้",
      },
      {
        type: "mcq",
        q: "หลัง WiFi.begin() ทำไมต้องวนตรวจ WiFi.status()",
        choices: ["เพราะการเชื่อมต่อใช้เวลา ต้องรอจนเป็น WL_CONNECTED ก่อนใช้งาน", "เพื่อเปลี่ยนรหัสผ่าน", "เพื่อเพิ่มความเร็ว", "ไม่จำเป็น"],
        answer: 0,
        explain: "WiFi.begin() กลับมาทันที การเชื่อมต่อทำเบื้องหลังหลายวินาที",
      },
      {
        type: "mcq",
        q: "configTime(7 * 3600, 0, \"pool.ntp.org\") เลข 7 * 3600 หมายถึงอะไร",
        choices: ["เวลาไทยเร็วกว่า UTC 7 ชั่วโมง คิดเป็นวินาที", "เชื่อมต่อทุก 7 ชั่วโมง", "พอร์ตของเซิร์ฟเวอร์", "ความแรงสัญญาณ"],
        answer: 0,
        explain: "ระบุส่วนต่างจาก UTC เป็นวินาที 7 × 3600 = 25,200",
      },
      {
        type: "tf",
        q: "ค่า RSSI −50 dBm แรงกว่า −85 dBm",
        answer: true,
        explain: "ค่าเป็นลบ ยิ่งใกล้ 0 ยิ่งแรง",
      },
      {
        type: "mcq",
        q: "ทำไมควรตรวจ WiFi.status() ใน loop()",
        choices: ["เพื่อให้เชื่อมต่อใหม่ได้เมื่อ Wi-Fi หลุด", "เพื่อให้ LED สว่างขึ้น", "เพราะ setup() ทำงานไม่ได้", "เพื่อเปลี่ยน IP ทุกรอบ"],
        answer: 0,
        explain: "งานที่ทำงานต่อเนื่องต้องรับมือกับเราเตอร์รีสตาร์ตหรือสัญญาณหลุดได้เอง",
      },
      {
        type: "tf",
        q: "การใส่รหัส Wi-Fi จริงไว้ในโค้ดแล้วอัปขึ้น GitHub แบบสาธารณะไม่เป็นปัญหา",
        answer: false,
        explain: "ใครก็อ่านได้ ควรแยกไว้ในไฟล์ secrets.h และใส่ใน .gitignore",
      },
    ],
  },
};
