// บทที่ 27 — แจ้งเตือนเข้ามือถือ
export default {
  id: "27",
  category: "iot",
  title: "แจ้งเตือนเข้ามือถือ",
  subtitle: "ส่งข้อความเข้ามือถือด้วย ntfy พร้อมกันแจ้งเตือนรัว และต่อยอดไปยัง LINE",
  icon: "🔔",
  duration: 50,
  objectives: [
    "ส่งการแจ้งเตือนด้วยคำขอ HTTP POST จาก ESP32 ได้",
    "ตรวจรหัสตอบกลับและจัดการกรณีส่งไม่สำเร็จได้",
    "ใช้การตรวจขอบสัญญาณและช่วงพักเพื่อกันการแจ้งเตือนรัวได้",
    "อธิบายวิธีต่อยอดไปยัง LINE Messaging API และการเก็บ token อย่างปลอดภัยได้",
  ],

  // ---------- แท็บ 1: หลักการ ----------
  principle: [
    {
      type: "html",
      html: `<h2>ส่งข้อความเข้ามือถือทำงานอย่างไร</h2>
        <p>บอร์ดไม่ได้ส่งข้อความถึงมือถือโดยตรง แต่ส่งคำขอ <strong>HTTP POST</strong> ไปยังบริการบนอินเทอร์เน็ต แล้วบริการนั้นส่งต่อเป็นการแจ้งเตือนไปยังแอปในมือถือ ต่างจากบทที่ 25 ตรงที่ครั้งนี้ ESP32 เป็น <strong>client</strong></p>
        <h2>ทำไมใช้ ntfy</h2>
        <p><strong>ntfy</strong> ใช้ง่ายสำหรับการเรียนรู้ เพียงติดตั้งแอป ตั้งชื่อ topic แล้วส่ง POST ไปที่ <code>https://ntfy.sh/ชื่อ-topic</code> เนื้อหาของคำขอจะกลายเป็นข้อความแจ้งเตือน ไม่ต้องสมัครบัญชี</p>
        <h2>กันการแจ้งเตือนรัว</h2>
        <p>ถ้าส่งทุกครั้งที่อ่านว่าปุ่มถูกกด การกดค้างครั้งเดียวอาจส่งหลายข้อความ เราจึงใช้ 2 วิธีร่วมกัน:</p>
        <ul>
          <li><strong>ตรวจขอบสัญญาณ:</strong> ส่งเฉพาะจังหวะที่ค่าเปลี่ยนจาก HIGH เป็น LOW</li>
          <li><strong>ช่วงพัก (cooldown):</strong> หลังส่งแล้ว ไม่ส่งซ้ำจนกว่าจะครบ 10 วินาที</li>
        </ul>
        <h2>ลองในฉากจำลอง</h2>
        <ol>
          <li>กด ▶ รัน รอ Serial แจ้งว่า Wi-Fi พร้อม</li>
          <li>กดปุ่มกริ่ง แล้วดูแพ็กเก็ตวิ่งไปยังก้อนเมฆ และการแจ้งเตือนเด้งบนโทรศัพท์</li>
          <li>กดซ้ำทันที จะเห็นว่าระบบยังไม่ส่ง เพราะอยู่ในช่วงพัก</li>
          <li>ปิดเราเตอร์แล้วกดปุ่มหลังพ้นช่วงพัก จะเห็นข้อความส่งไม่สำเร็จใน Serial</li>
        </ol>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "ลองกับมือถือจริง",
      html: `<ol style="margin:0;padding-left:1.2em">
        <li>ติดตั้งแอป ntfy แล้วกด Subscribe topic ที่ตั้งชื่อเอง</li>
        <li>แก้ <code>NTFY_URL</code> ในโค้ดให้ตรงกับ topic นั้น แล้วอัปโหลด</li>
        <li>กดปุ่มบนบอร์ด ถ้าการแจ้งเตือนไม่เด้ง ให้อนุญาตการแจ้งเตือนของแอปในมือถือ</li>
      </ol>`,
    },
    {
      type: "callout",
      variant: "danger",
      title: "ชื่อ topic คือรหัสผ่านโดยปริยาย",
      html: "<p>บน <code>ntfy.sh</code> ใครรู้ชื่อ topic ก็อ่านและส่งข้อความได้ จึงต้องตั้งชื่อให้เดายาก อย่าใส่ข้อมูลส่วนตัวในข้อความ และบริการฟรีมีโควตาจำกัด จึงไม่ควรส่งถี่เกินจำเป็น</p>",
    },
    {
      type: "html",
      html: `<h2>งานต่อยอด: ส่งเข้า LINE</h2>
        <p>บริการ LINE Notify ปิดไปแล้วตั้งแต่ 31 มีนาคม 2568 ปัจจุบันต้องใช้ <strong>LINE Messaging API</strong> ซึ่งต้องสร้าง LINE Official Account เปิดใช้ Messaging API แล้วออก Channel access token จากนั้นจึงส่ง POST แบบนี้:</p>
        <pre><code>POST https://api.line.me/v2/bot/message/push
Content-Type: application/json
Authorization: Bearer &lt;CHANNEL_ACCESS_TOKEN&gt;

{"to":"&lt;USER_ID&gt;","messages":[{"type":"text","text":"มีคนกดกริ่ง"}]}</code></pre>
        <p>รูปแบบการส่งจาก ESP32 คล้ายบทนี้ เพียงเพิ่ม header และส่ง JSON แพ็กเกจฟรีมีโควตาข้อความต่อเดือน ตรวจเงื่อนไขล่าสุดจากหน้าบริการของ LINE ก่อนใช้งาน</p>`,
    },
    {
      type: "callout",
      variant: "warn",
      title: "ห้ามนำ token ขึ้น GitHub",
      html: "<p>Token ของ LINE ใช้ส่งข้อความในนามบัญชีของเราได้ ต้องเก็บใน <code>secrets.h</code> และใส่ชื่อไฟล์นี้ใน <code>.gitignore</code> เหมือนรหัส Wi-Fi ในบทที่ 24 ถ้าเผลอเผยแพร่ ให้ออก token ใหม่ทันที</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "ปุ่มกด × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 2", "มือถือ + แอป ntfy"],
    table: [
      { device: "สายเหลือง", pin: "a15 (D4)", to: "a21", wire: "#f2c94c" },
      { device: "ปุ่มกด", pin: "2 ด้าน", to: "e21 และ f23 (คร่อมร่องกลาง)" },
      { device: "สายดำ", pin: "a23", to: "ราง −", wire: "#222222" },
      { device: "สายดำ", pin: "a18 (GND)", to: "ราง −", wire: "#222222" },
    ],
    warnings: [
      { variant: "tip", title: "ไม่ต้องใช้ตัวต้านทานภายนอก", html: "<p><code>INPUT_PULLUP</code> เปิดตัวต้านทานดึงขึ้นในชิป ปุ่มจึงอ่านได้ LOW เมื่อกด เหมือนบทที่ 7</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "doorbell_ntfy.ino",
    source: `// บทที่ 27: กดกริ่งแล้วแจ้งเตือนเข้ามือถือผ่าน ntfy
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>

const char* WIFI_SSID = "TRU-Lab";
const char* WIFI_PASS = "esp32lab";
const char* NTFY_URL = "https://ntfy.sh/tru-esp32-x7k29q";   // ตั้งชื่อให้เดายาก
const int BTN_PIN = 4;
const unsigned long COOLDOWN = 10000;   // พัก 10 วินาที
bool lastBtn = HIGH;
bool sentOnce = false;
unsigned long lastSent = 0;

bool sendNotify(String msg) {
  if (WiFi.status() != WL_CONNECTED) return false;
  WiFiClientSecure client;
  client.setInsecure();                 // ไม่ตรวจใบรับรอง (ใช้สำหรับการเรียนรู้)
  HTTPClient http;
  http.begin(client, NTFY_URL);
  http.addHeader("Title", "ESP32 Doorbell");
  int code = http.POST(msg);
  http.end();
  return code == 200;
}

void setup() {
  Serial.begin(115200);
  pinMode(BTN_PIN, INPUT_PULLUP);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  Serial.println("Wi-Fi พร้อม");
}

void loop() {
  bool btn = digitalRead(BTN_PIN);
  if (lastBtn == HIGH && btn == LOW) {
    if (sentOnce && millis() - lastSent < COOLDOWN) {
      Serial.println("ยังอยู่ในช่วงพัก ไม่ส่งซ้ำ");
    } else if (sendNotify("มีคนกดกริ่งหน้าห้อง")) {
      sentOnce = true;
      lastSent = millis();
      Serial.println("แจ้งเตือนสำเร็จ");
    } else {
      Serial.println("ส่งไม่สำเร็จ ตรวจ Wi-Fi");
    }
  }
  lastBtn = btn;
  delay(20);
}`,
    notes: {
      3: "ใช้เชื่อมต่อแบบ HTTPS",
      8: "ชื่อ topic ต้องตรงกับที่ Subscribe ในแอป และไม่ควรเดาได้",
      16: "ตรวจ Wi-Fi ก่อน เพื่อคืน false ทันทีเมื่อเครือข่ายหลุด",
      18: "<code>setInsecure()</code> ข้ามการตรวจใบรับรอง จึงอาจถูกดักข้อมูลได้ ห้ามใช้ส่งรหัสหรือข้อมูลสำคัญ",
      21: "ค่าใน header ควรเป็นภาษาอังกฤษ ส่วนข้อความไทยให้ใส่ในเนื้อหา POST",
      22: "ส่งคำขอและรับรหัสตอบกลับ ค่าติดลบหมายถึงเชื่อมต่อไม่สำเร็จ",
      23: "คืนหน่วยความจำและปิดการเชื่อมต่อ ต้องเรียกทุกครั้ง",
      37: "จริงเฉพาะจังหวะกดลง กดค้างจึงไม่ส่งซ้ำ",
      38: "<code>sentOnce</code> ทำให้ครั้งแรกส่งได้ทันที ไม่ต้องรอช่วงพัก",
      42: "เริ่มนับช่วงพักเฉพาะเมื่อส่งสำเร็จ ถ้าส่งไม่สำเร็จกดใหม่ได้ทันที",
      49: "หน่วงสั้น ๆ ช่วยลดผลจากหน้าสัมผัสเด้ง",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [26, 172, 200], target: [20, 26, -20] },
    net: true,
    watch: [4],
    phone: { app: "notify", title: "ntfy: tru-esp32-x7k29q" },
    inputs: [
      { type: "button", part: "btn1", gpio: 4, icon: "🔔", label: "กดกริ่ง" },
      { type: "toggle", label: "🔌 ปิดเราเตอร์", toNet: (on) => ({ routerOn: !on }) },
    ],
    circuit: {
      breadboard: { rows: 30 },
      board: { row: 5 },
      parts: [
        { id: "router", type: "router", cloud: true, at: { row: 12, back: 50 } },
        { id: "btn1", type: "button", from: "e21", to: "f23" },
      ],
      wires: [
        { id: "wb", from: "a15", to: "a21", color: "yellow", height: 6 },
        { id: "wbg", from: "a23", to: "A-:23", color: "black" },
        { id: "w3", from: "a18", to: "A-:18", color: "black" },
      ],
    },
    labels: { pins: ["R10", "R13"], parts: { router: "เราเตอร์", btn1: "กริ่ง" } },
    script: {
      lineTime: 2,
      setup: [
        { line: 28, action: (s) => { s.serialBegin(115200); Object.assign(s.vars, { lastBtn: s.HIGH, sentOnce: false, lastSent: 0 }); } },
        { line: 29, action: (s) => s.pinMode(4, s.INPUT_PULLUP) },
        { line: 30, action: (s) => s.wifiBegin("TRU-Lab") },
        { line: 31, label: "w", delay: 500, action: (s) => (s.wifiConnected() ? null : "w") },
        { line: 32, action: (s) => s.serialPrintln("Wi-Fi พร้อม") },
      ],
      loop: [
        { line: 36, action: (s) => { s.vars.btn = s.digitalRead(4); } },
        { line: 37, action: (s) => (s.vars.lastBtn === s.HIGH && s.vars.btn === s.LOW ? null : "end") },
        { line: 38, action: (s) => (s.vars.sentOnce && s.millis() - s.vars.lastSent < 10000 ? null : "send") },
        { line: 39, action: (s) => { s.serialPrintln("ยังอยู่ในช่วงพัก ไม่ส่งซ้ำ"); return "end"; } },
        { line: 40, label: "send" },
        { line: 16, action: (s) => (s.wifiConnected() ? null : "failed") },
        { line: 20 },
        { line: 21 },
        { line: 22, action: (s) => { s.vars.code = s.httpPost("https://ntfy.sh/tru-esp32-x7k29q", "มีคนกดกริ่งหน้าห้อง", { Title: "ESP32 Doorbell" }); } },
        { line: 23 },
        { line: 24, action: (s) => (s.vars.code === 200 ? null : "failed") },
        { line: 41, action: (s) => { s.vars.sentOnce = true; } },
        { line: 42, action: (s) => { s.vars.lastSent = s.millis(); } },
        { line: 43, action: (s) => { s.serialPrintln("แจ้งเตือนสำเร็จ"); return "end"; } },
        { line: 45, label: "failed", action: (s) => s.serialPrintln("ส่งไม่สำเร็จ ตรวจ Wi-Fi") },
        { line: 48, label: "end", action: (s) => { s.vars.lastBtn = s.vars.btn; } },
        { line: 49, delay: 20, action: () => 0 },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "การส่งแจ้งเตือนผ่าน ntfy ในบทนี้ ESP32 ทำหน้าที่อะไร",
        choices: ["เซิร์ฟเวอร์รอรับคำขอ", "Client ที่ส่งคำขอ HTTP POST", "เราเตอร์", "Broker"],
        answer: 1,
        explain: "บอร์ดเป็นฝ่ายส่งคำขอออกไปยังบริการ แล้วบริการส่งต่อเข้ามือถือ",
      },
      {
        type: "mcq",
        q: "ทำไมต้องตรวจเงื่อนไข lastBtn == HIGH && btn == LOW",
        choices: ["เพื่อให้กดค้างแล้วส่งข้อความรัว", "เพื่อส่งเฉพาะจังหวะกดลงครั้งเดียว", "เพื่อเพิ่มกำลังส่ง Wi-Fi", "เพื่อวัดอุณหภูมิ"],
        answer: 1,
        explain: "นี่คือการตรวจขอบสัญญาณ กดค้างจึงนับเป็นเหตุการณ์เดียว",
      },
      {
        type: "mcq",
        q: "ถ้า http.POST() คืนค่าติดลบ หมายความว่าอย่างไร",
        choices: ["ส่งสำเร็จ", "เชื่อมต่อหรือส่งคำขอไม่สำเร็จ", "มือถืออ่านข้อความแล้ว", "ปุ่มเสีย"],
        answer: 1,
        explain: "ค่าติดลบคือข้อผิดพลาดฝั่ง client ส่วน 200 คือสำเร็จ",
      },
      {
        type: "mcq",
        q: "ควรเก็บ Channel access token ของ LINE อย่างไร",
        choices: ["เขียนในโค้ดหลักแล้วขึ้น GitHub", "เก็บใน secrets.h และใส่ใน .gitignore", "ส่งในกลุ่มเพื่อน", "พิมพ์ออก Serial ทุกครั้ง"],
        answer: 1,
        explain: "Token เป็นความลับ ถ้าเผลอเผยแพร่ต้องออกใหม่ทันที",
      },
      {
        type: "tf",
        q: "ปัจจุบันยังสมัครใช้ LINE Notify ใหม่ได้ตามปกติ",
        answer: false,
        explain: "LINE Notify ปิดบริการไปแล้วตั้งแต่ 31 มีนาคม 2568 ต้องใช้ Messaging API แทน",
      },
      {
        type: "tf",
        q: "บน ntfy.sh ใครรู้ชื่อ topic ก็อาจอ่านข้อความได้ จึงไม่ควรใส่ข้อมูลส่วนตัว",
        answer: true,
        explain: "ควรตั้งชื่อ topic ให้เดายาก และส่งเฉพาะข้อความที่เปิดเผยได้",
      },
    ],
  },
};
