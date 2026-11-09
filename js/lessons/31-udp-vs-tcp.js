// บทที่ 31 — UDP เทียบกับ TCP
export default {
  id: "31",
  category: "iot",
  title: "UDP เทียบกับ TCP",
  subtitle: "ส่งข้อมูลชุดเดียวกันด้วยสองโปรโตคอล แล้วดูผลเมื่อเครือข่ายมีแพ็กเก็ตหาย",
  icon: "⚖️",
  duration: 50,
  objectives: [
    "อธิบายความแตกต่างระหว่าง TCP และ UDP ได้",
    "ส่งข้อมูลแบบ broadcast ด้วย WiFiUDP ได้",
    "เปรียบเทียบผลของแพ็กเก็ตหายที่มีต่อทั้งสองโปรโตคอลได้",
    "เลือกโปรโตคอลให้เหมาะกับลักษณะงานได้",
  ],

  // ---------- แท็บ 1: หลักการ ----------
  principle: [
    {
      type: "html",
      html: `<h2>UDP ส่งแล้วไปต่อ</h2>
        <p><strong>UDP</strong> ไม่มีการจับมือ ไม่มี ACK และไม่ส่งซ้ำ แต่ละแพ็กเก็ตเดินทางแยกกัน จึงอาจหาย ซ้ำ หรือสลับลำดับได้ แลกกับส่วนหัวที่เล็กและหน่วงเวลาน้อยกว่า</p>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>หัวข้อ</th><th>TCP</th><th>UDP</th></tr></thead>
          <tbody>
            <tr><td>เริ่มส่ง</td><td>จับมือก่อน</td><td>ส่งได้ทันที</td></tr>
            <tr><td>ข้อมูลหาย</td><td>ส่งซ้ำจนครบ</td><td>หายแล้วหายเลย</td></tr>
            <tr><td>ลำดับ</td><td>เรียงให้</td><td>ไม่รับประกัน</td></tr>
            <tr><td>ส่วนหัว</td><td>อย่างน้อย 20 ไบต์</td><td>8 ไบต์</td></tr>
            <tr><td>ผู้รับ</td><td>ทีละการเชื่อมต่อ</td><td>ส่งแบบ broadcast ได้</td></tr>
          </tbody>
        </table></div>
        <h2>เลือกใช้อย่างไร</h2>
        <ul>
          <li><strong>TCP:</strong> ข้อมูลต้องครบ เช่น คำสั่งเปิดปิดอุปกรณ์ หน้าเว็บ หรือการบันทึกข้อมูล</li>
          <li><strong>UDP:</strong> ค่าล่าสุดสำคัญกว่าค่าเก่า เช่น ค่าเซนเซอร์ที่ส่งถี่ ๆ เสียง หรือการค้นหาอุปกรณ์ในเครือข่าย DNS ก็ใช้ UDP เป็นหลัก</li>
        </ul>
        <h2>ลองในฉากจำลอง</h2>
        <ol>
          <li>กด ▶ รัน แล้วกด <strong>เชื่อมต่อ</strong> บนโทรศัพท์ สังเกตว่า UDP เข้ามาตั้งแต่ก่อนเชื่อมต่อ</li>
          <li>ปรับแพ็กเก็ตหายเป็น 30% แล้วรอประมาณ 1 นาที</li>
          <li>ดูตัวเลขบนโทรศัพท์: UDP มีเลขที่หายไป ส่วน TCP ได้ครบแต่มาช้ากว่า</li>
          <li>ดูแผงแพ็กเก็ตว่า TCP มี ↻ ส่งซ้ำ แต่ UDP ไม่มี</li>
        </ol>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "ลองกับบอร์ดจริง",
      html: "<p>ให้คอมพิวเตอร์อยู่ Wi-Fi เดียวกับบอร์ด แล้วรับ UDP ด้วย <code>nc -ul 4210</code> และรับ TCP ด้วย <code>nc 192.168.1.50 3333</code> โดยเปลี่ยนเป็น IP ของบอร์ด รูปแบบคำสั่ง <code>nc</code> อาจต่างกันเล็กน้อยตามระบบ และเครือข่ายสถาบันอาจกันแพ็กเก็ต broadcast จึงควรทดลองผ่าน Hotspot</p>",
    },
    {
      type: "callout",
      variant: "warn",
      title: "UDP ไม่ใช่ TCP ที่เร็วกว่าเสมอไป",
      html: "<p>ถ้างานของเราต้องรู้ว่าข้อมูลถึงจริง แต่เลือก UDP ก็ต้องเขียนกลไกยืนยันและส่งซ้ำเอง นอกจากนี้ UDP ไม่มีการยืนยันตัวตนหรือเข้ารหัส ใครในเครือข่ายก็อ่าน broadcast ได้ จึงห้ามส่งข้อมูลลับ</p>",
    },
    {
      type: "callout",
      variant: "tip",
      title: "การจำลองทำให้เห็นกลไกชัดขึ้น",
      html: "<p>TCP ในฉากส่งทีละก้อนแล้วรอ ACK และหน่วงเวลาให้มองเห็นได้ TCP จริงส่งได้หลายก้อนพร้อมกัน ส่วน Wi-Fi จริงมีการส่งซ้ำในระดับวิทยุด้วย จึงมักเห็นแพ็กเก็ตหายน้อยกว่าที่ตั้งในฉาก</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "สาย USB × 1", "มือถือหรือคอมพิวเตอร์ใน Wi-Fi เดียวกัน"],
    table: [
      { device: "ESP32", pin: "พอร์ต USB", to: "คอมพิวเตอร์" },
    ],
    warnings: [
      { variant: "tip", title: "บทนี้ไม่ต้องต่อวงจรเพิ่ม", html: "<p>ข้อมูลที่ส่งเป็นตัวนับ เพื่อให้เห็นว่าเลขใดหายไป</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "udp_vs_tcp.ino",
    source: `// บทที่ 31: ส่งตัวนับเดียวกันด้วย UDP และ TCP
#include <WiFi.h>
#include <WiFiUdp.h>

const char* WIFI_SSID = "TRU-Lab";
const char* WIFI_PASS = "esp32lab";
const int UDP_PORT = 4210;
WiFiUDP udp;
WiFiServer server(3333);
WiFiClient client;
int counter = 0;
unsigned long lastSend = 0;

void setup() {
  Serial.begin(115200);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  Serial.println("IP: " + WiFi.localIP().toString());
  server.begin();
}

void loop() {
  if (!client.connected()) {
    WiFiClient incoming = server.accept();
    if (incoming) client = incoming;
  }
  if (millis() - lastSend >= 1000) {
    lastSend = millis();
    counter++;
    String udpMsg = "UDP #" + String(counter);
    udp.beginPacket(WiFi.broadcastIP(), UDP_PORT);
    udp.print(udpMsg);
    udp.endPacket();
    if (client.connected()) client.println("TCP #" + String(counter));
    Serial.println("ส่งรอบที่ " + String(counter));
  }
}`,
    notes: {
      3: "ไลบรารี UDP มากับแพ็กเกจ ESP32",
      8: "UDP ไม่มี client หรือ server แบบ TCP แค่สร้างตัวส่งข้อมูล",
      25: "รับการเชื่อมต่อ TCP ใหม่ถ้ามี โดยไม่หยุดการส่ง UDP",
      31: "<code>broadcastIP()</code> คือที่อยู่สำหรับส่งถึงทุกเครื่องในเครือข่ายเดียวกัน",
      33: "<code>endPacket()</code> ส่งข้อมูลออกไป โดยไม่รู้ว่าปลายทางได้รับหรือไม่",
      34: "ข้อมูลเดียวกัน แต่ TCP ดูแลการส่งซ้ำและการเรียงลำดับให้",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [6, 120, 140], target: [2, 2, -18] },
    net: true,
    packets: true,
    phone: { app: "terminal", title: "TCP/UDP Monitor", port: 3333, udpPort: 4210, stats: true, send: false },
    inputs: [
      { type: "slider", label: "📉 แพ็กเก็ตหาย", min: 0, max: 50, step: 5, value: 0, unit: "%", toNet: (v) => ({ loss: v / 100 }) },
      { type: "toggle", label: "🔌 ปิดเราเตอร์", toNet: (on) => ({ routerOn: !on }) },
    ],
    circuit: {
      breadboard: { rows: 30 },
      board: { row: 5 },
      parts: [{ id: "router", type: "router", at: { row: 12, back: 50 } }],
      wires: [],
    },
    labels: { pins: [], parts: { router: "เราเตอร์" } },
    script: {
      lineTime: 2,
      setup: [
        { line: 15, action: (s) => { s.serialBegin(115200); Object.assign(s.vars, { counter: 0, lastSend: 0 }); } },
        { line: 16, action: (s) => s.wifiBegin("TRU-Lab") },
        { line: 17, label: "w", delay: 500, action: (s) => (s.wifiConnected() ? null : "w") },
        { line: 18, action: (s) => s.serialPrintln(`IP: ${s.wifiIP()}`) },
        { line: 19, action: (s) => s.tcpListen(3333) },
      ],
      loop: [
        { line: 23, action: (s) => { s.wifiStatus(); return s.tcpConnected() ? "time" : null; } },
        { line: 24, action: (s) => { s.tcpAccept(); } },
        { line: 25 },
        { line: 27, label: "time", action: (s) => (s.millis() - s.vars.lastSend >= 1000 ? null : 0) },
        { line: 28, action: (s) => { s.vars.lastSend = s.millis(); } },
        { line: 29, action: (s) => { s.vars.counter++; } },
        { line: 30 },
        { line: 31 },
        { line: 32 },
        { line: 33, action: (s) => s.udpSend(4210, `UDP #${s.vars.counter}`) },
        { line: 34, action: (s) => { if (s.tcpConnected()) s.tcpWrite(`TCP #${s.vars.counter}\n`); } },
        { line: 35, action: (s) => { s.serialPrintln(`ส่งรอบที่ ${s.vars.counter}`); return 0; } },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "เมื่อแพ็กเก็ต UDP หายระหว่างทาง โปรโตคอล UDP จะทำอย่างไร",
        choices: ["ส่งซ้ำอัตโนมัติ", "ไม่ทำอะไร ข้อมูลนั้นหายไป", "ตัดการเชื่อมต่อ", "ส่ง SYN ใหม่"],
        answer: 1,
        explain: "UDP ไม่มี ACK จึงไม่รู้และไม่ส่งซ้ำ",
      },
      {
        type: "mcq",
        q: "งานใดเหมาะกับ TCP มากที่สุด",
        choices: ["คำสั่งเปิดประตูที่ต้องไปถึงแน่นอน", "ค่าอุณหภูมิที่ส่งทุก 100 ms", "เสียงสนทนาแบบเวลาจริง", "การประกาศหาอุปกรณ์ในเครือข่าย"],
        answer: 0,
        explain: "คำสั่งสำคัญต้องไม่หาย จึงควรใช้โปรโตคอลที่ส่งซ้ำให้",
      },
      {
        type: "mcq",
        q: "การส่งแบบ broadcast ทำให้ข้อมูลไปถึงใคร",
        choices: ["ทุกเครื่องในเครือข่ายเดียวกัน", "ทุกเครื่องบนอินเทอร์เน็ต", "เฉพาะเราเตอร์", "เฉพาะเครื่องที่จับมือแล้ว"],
        answer: 0,
        explain: "broadcast จำกัดอยู่ในเครือข่ายเดียวกัน และเราเตอร์ปกติไม่ส่งต่อออกไป",
      },
      {
        type: "mcq",
        q: "เมื่อแพ็กเก็ตหาย 30% ผลใดตรงกับการทดลองมากที่สุด",
        choices: ["TCP หายเลขมากกว่า UDP", "UDP มีเลขหาย ส่วน TCP ครบแต่มาช้ากว่า", "ทั้งคู่ไม่มีผล", "ทั้งคู่ตัดการเชื่อมต่อทันที"],
        answer: 1,
        explain: "TCP ใช้เวลารอ ACK และส่งซ้ำเพื่อแลกกับความครบถ้วน",
      },
      {
        type: "tf",
        q: "UDP ต้องจับมือ 3 ทางก่อนจึงจะส่งข้อมูลได้",
        answer: false,
        explain: "UDP ส่งได้ทันที การจับมือเป็นกลไกของ TCP",
      },
      {
        type: "tf",
        q: "ส่วนหัวของ UDP เล็กกว่าส่วนหัวของ TCP",
        answer: true,
        explain: "UDP ใช้ 8 ไบต์ ส่วน TCP ใช้อย่างน้อย 20 ไบต์",
      },
    ],
  },
};
