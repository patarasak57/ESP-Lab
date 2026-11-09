// บทที่ 30 — TCP Socket
export default {
  id: "30",
  category: "iot",
  title: "TCP Socket คุยกับบอร์ดโดยตรง",
  subtitle: "เปิดพอร์ตรับการเชื่อมต่อ ออกแบบคำสั่งเอง และดูการจับมือกับการส่งซ้ำของ TCP",
  icon: "🤝",
  duration: 60,
  objectives: [
    "อธิบาย 3-way handshake, ACK และการส่งซ้ำของ TCP ได้",
    "สร้าง TCP server ด้วย WiFiServer และรับการเชื่อมต่อจาก client ได้",
    "ออกแบบคำสั่งแบบข้อความเพื่อคุม LED ได้",
    "ทดสอบการเชื่อมต่อด้วยเทอร์มินัล และวิเคราะห์สาเหตุเมื่อเชื่อมต่อไม่ได้",
  ],

  // ---------- แท็บ 1: หลักการ ----------
  principle: [
    {
      type: "html",
      html: `<h2>Socket คืออะไร</h2>
        <p><strong>Socket</strong> คือปลายทางของการสื่อสาร ระบุด้วย IP และพอร์ต เช่น <code>192.168.1.50:3333</code> HTTP ในบทที่ 25 และ MQTT ในบทที่ 26 ต่างเขียนกฎของตัวเองอยู่บน TCP ในบทนี้เราจะใช้ TCP โดยตรง แล้วออกแบบรูปแบบคำสั่งเอง</p>
        <h2>TCP เริ่มต้นด้วยการจับมือ 3 ทาง</h2>
        <p>ก่อนส่งข้อมูล ทั้งสองฝั่งต้องตกลงเลขลำดับเริ่มต้นกันก่อน</p>`,
    },
    {
      type: "figure",
      caption: "SYN → SYN-ACK → ACK แล้วจึงส่งข้อมูล ทุกก้อนข้อมูลต้องได้รับ ACK ถ้าไม่ได้รับภายในเวลาที่กำหนด ผู้ส่งจะส่งซ้ำ",
      svg: `
<svg viewBox="0 0 560 300" width="560" role="img" aria-label="ลำดับการจับมือ 3 ทางและการส่งข้อมูลของ TCP">
  <defs><marker id="m30" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--text-2)"/></marker></defs>
  <g style="font:600 14px var(--font-sans);fill:var(--text)" text-anchor="middle"><text x="110" y="24">มือถือ (client)</text><text x="450" y="24">ESP32 (server)</text></g>
  <g style="stroke:var(--border-strong)" stroke-width="2"><path d="M110 34V290"/><path d="M450 34V290"/></g>
  <g style="stroke:var(--text-2)" stroke-width="2">
    <path d="M110 60L448 84" marker-end="url(#m30)"/><path d="M450 104L112 128" marker-end="url(#m30)"/><path d="M110 148L448 172" marker-end="url(#m30)"/>
    <path d="M110 208L448 232" marker-end="url(#m30)"/><path d="M450 250L112 274" marker-end="url(#m30)"/>
  </g>
  <g style="font:12px var(--font-mono);fill:var(--text)" text-anchor="middle">
    <text x="280" y="62">SYN seq=1000</text><text x="280" y="106">SYN-ACK seq=5000 ack=1001</text><text x="280" y="150">ACK ack=5001</text>
    <text x="280" y="210">ข้อมูล seq=1001 len=7 "LED ON"</text><text x="280" y="252">ACK ack=1008</text>
  </g>
</svg>`,
    },
    {
      type: "html",
      html: `<h2>TCP รับประกันอะไร</h2>
        <ul>
          <li><strong>ข้อมูลครบ:</strong> ถ้าไม่ได้รับ ACK จะส่งซ้ำ</li>
          <li><strong>เรียงลำดับ:</strong> เลข seq ช่วยจัดเรียงและตัดข้อมูลซ้ำ</li>
          <li><strong>เป็นสายข้อมูลต่อเนื่อง:</strong> TCP ไม่รู้ว่าข้อความจบตรงไหน เราจึงต้องกำหนดเอง ในบทนี้ใช้ขึ้นบรรทัดใหม่ <code>\\n</code> เป็นตัวปิดคำสั่ง</li>
        </ul>
        <h2>ลองในฉากจำลอง</h2>
        <ol>
          <li>กด ▶ รัน รอ Serial แจ้ง IP</li>
          <li>กด <strong>เชื่อมต่อ</strong> บนโทรศัพท์ แล้วดู SYN, SYN-ACK และ ACK ในแผงแพ็กเก็ต</li>
          <li>กดคำสั่ง <code>LED ON</code>, <code>LED OFF</code> และ <code>STATUS</code> แล้วดู seq กับ ack เพิ่มตามจำนวนไบต์</li>
          <li>ปรับแพ็กเก็ตหายเป็น 30% แล้วส่งใหม่ จะเห็นแพ็กเก็ตสีแดงและการส่งซ้ำ แต่คำสั่งยังครบและตามลำดับ</li>
          <li>กด <strong>ตัด</strong> เปลี่ยนพอร์ตเป็น 4000 แล้วเชื่อมต่อใหม่ จะเห็น RST เพราะไม่มีโปรแกรมรอที่พอร์ตนั้น</li>
        </ol>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "ลองกับบอร์ดจริง",
      html: `<p style="margin:0">ให้คอมพิวเตอร์หรือมือถืออยู่ Wi-Fi เดียวกับบอร์ด แล้วใช้แอป TCP terminal หรือคำสั่ง <code>nc 192.168.1.50 3333</code> โดยเปลี่ยนเป็น IP จาก Serial Monitor เมื่อเชื่อมต่อแล้วพิมพ์ <code>LED ON</code> แล้วกด Enter ถ้าเครือข่ายสถาบันกันอุปกรณ์คุยกันเอง ให้ใช้ Hotspot แบบ 2.4 GHz</p>`,
    },
    {
      type: "callout",
      variant: "danger",
      title: "ตัวอย่างนี้ไม่มีการยืนยันตัวตน",
      html: "<p>TCP ไม่ได้เข้ารหัสข้อมูล และใครอยู่ในเครือข่ายเดียวกันก็เชื่อมต่อพอร์ตนี้ได้ จึงเหมาะกับการเรียนรู้เท่านั้น ห้ามเปิดพอร์ตนี้ออกอินเทอร์เน็ต และไม่ควรใช้คุมอุปกรณ์สำคัญ</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "LED สีแดง × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 3", "มือถือหรือคอมพิวเตอร์ใน Wi-Fi เดียวกัน"],
    table: [
      { device: "สายแดง", pin: "a16 (แถวของ D2)", to: "a25", wire: "#e5484d" },
      { device: "ตัวต้านทาน 220 Ω", pin: "2 ขา", to: "c25 และ c29" },
      { device: "LED", pin: "ขายาว (+) / ขาสั้น (−)", to: "d29 / d30" },
      { device: "สายดำ", pin: "a30 และ a18 (GND)", to: "ราง −", wire: "#222222" },
    ],
    warnings: [
      { variant: "tip", title: "วงจรเดียวกับบทที่ 25", html: "<p>ถ้าไม่ต่อ LED ภายนอก ก็ดูผลจาก LED บนบอร์ดได้ เพราะใช้ GPIO 2 เหมือนกัน</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "tcp_led_server.ino",
    source: `// บทที่ 30: TCP server รับคำสั่งคุม LED
#include <WiFi.h>

const char* WIFI_SSID = "TRU-Lab";
const char* WIFI_PASS = "esp32lab";
const int LED_PIN = 2;
WiFiServer server(3333);        // รอการเชื่อมต่อที่พอร์ต 3333
WiFiClient client;
bool ledOn = false;

void handleCommand(String cmd) {
  cmd.trim();
  Serial.println("รับคำสั่ง: " + cmd);
  if (cmd == "LED ON") {
    ledOn = true;
    digitalWrite(LED_PIN, HIGH);
    client.println("OK LED=ON");
  } else if (cmd == "LED OFF") {
    ledOn = false;
    digitalWrite(LED_PIN, LOW);
    client.println("OK LED=OFF");
  } else if (cmd == "STATUS") {
    client.println(ledOn ? "LED=ON" : "LED=OFF");
  } else {
    client.println("ERR unknown command");
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  Serial.println("รอที่ " + WiFi.localIP().toString() + ":3333");
  server.begin();
}

void loop() {
  if (!client.connected()) {
    WiFiClient incoming = server.accept();
    if (incoming) {
      client = incoming;
      Serial.println("มี client เชื่อมต่อ");
      client.println("HELLO ESP32");
    }
    return;
  }
  if (client.available()) {
    String cmd = client.readStringUntil('\\n');
    handleCommand(cmd);
  }
}`,
    notes: {
      7: "พอร์ตตั้งเองได้ แต่ client ต้องใช้เลขเดียวกัน พอร์ตที่เลขสูงมักไม่ชนกับบริการมาตรฐาน",
      8: "ตัวแทนการเชื่อมต่อกับ client ตัวอย่างนี้ดูแลครั้งละ 1 เครื่อง",
      12: "ตัดช่องว่างและ \\r ที่บางโปรแกรมส่งมาท้ายบรรทัด",
      17: "ตอบผลลัพธ์กลับ ผู้ส่งจึงรู้ว่าคำสั่งสำเร็จ ไม่ใช่แค่ส่งถึง",
      25: "คำสั่งที่ไม่รู้จักต้องมีคำตอบเสมอ เพื่อให้ผู้ส่งแก้ไขได้",
      35: "เริ่มเปิดพอร์ตรอการเชื่อมต่อ",
      39: "ตรวจการเชื่อมต่อทุกครั้ง เพราะ client อาจออกไปเมื่อใดก็ได้",
      40: "<code>accept()</code> คืนการเชื่อมต่อใหม่ถ้ามี ใช้กับแพ็กเกจ ESP32 รุ่น 3 ขึ้นไป ถ้ารุ่นเก่าให้ใช้ <code>available()</code>",
      46: "ยังไม่มี client ก็จบรอบนี้ก่อน",
      48: "มีข้อมูลรออ่านหรือไม่",
      49: "อ่านจนเจอ \\n ซึ่งเป็นตัวปิดคำสั่งที่เรากำหนด",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [6, 120, 140], target: [2, 2, -18] },
    net: true,
    packets: true,
    watch: [2],
    phone: { app: "terminal", title: "TCP Terminal", port: 3333, quick: ["LED ON", "LED OFF", "STATUS", "HELP"] },
    inputs: [
      { type: "slider", label: "📉 แพ็กเก็ตหาย", min: 0, max: 50, step: 5, value: 0, unit: "%", toNet: (v) => ({ loss: v / 100 }) },
      { type: "toggle", label: "🔌 ปิดเราเตอร์", toNet: (on) => ({ routerOn: !on }) },
    ],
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
        { line: 30, action: (s) => { s.serialBegin(115200); s.vars.ledOn = false; } },
        { line: 31, action: (s) => s.pinMode(2, s.OUTPUT) },
        { line: 32, action: (s) => s.wifiBegin("TRU-Lab") },
        { line: 33, label: "w", delay: 500, action: (s) => (s.wifiConnected() ? null : "w") },
        { line: 34, action: (s) => s.serialPrintln(`รอที่ ${s.wifiIP()}:3333`) },
        { line: 35, action: (s) => s.tcpListen(3333) },
      ],
      loop: [
        { line: 39, action: (s) => { s.wifiStatus(); return s.tcpConnected() ? "have" : null; } },
        { line: 40, action: (s) => { s.vars.incoming = s.tcpAccept(); } },
        { line: 41, action: (s) => (s.vars.incoming ? null : 0) },
        { line: 42 },
        { line: 43, action: (s) => s.serialPrintln("มี client เชื่อมต่อ") },
        { line: 44, action: (s) => { s.tcpWrite("HELLO ESP32\n"); return 0; } },
        { line: 48, label: "have", action: (s) => (s.tcpAvailable() ? null : 0) },
        { line: 49, action: (s) => { s.vars.cmd = s.tcpRead(); } },
        { line: 50 },
        { line: 12 },
        { line: 13, action: (s) => s.serialPrintln(`รับคำสั่ง: ${s.vars.cmd}`) },
        { line: 14, action: (s) => (s.vars.cmd === "LED ON" ? null : "c2") },
        { line: 15, action: (s) => { s.vars.ledOn = true; } },
        { line: 16, action: (s) => s.digitalWrite(2, s.HIGH) },
        { line: 17, action: (s) => { s.tcpWrite("OK LED=ON\n"); return 0; } },
        { line: 18, label: "c2", action: (s) => (s.vars.cmd === "LED OFF" ? null : "c3") },
        { line: 19, action: (s) => { s.vars.ledOn = false; } },
        { line: 20, action: (s) => s.digitalWrite(2, s.LOW) },
        { line: 21, action: (s) => { s.tcpWrite("OK LED=OFF\n"); return 0; } },
        { line: 22, label: "c3", action: (s) => (s.vars.cmd === "STATUS" ? null : "c4") },
        { line: 23, action: (s) => { s.tcpWrite(s.vars.ledOn ? "LED=ON\n" : "LED=OFF\n"); return 0; } },
        { line: 25, label: "c4", action: (s) => { s.tcpWrite("ERR unknown command\n"); return 0; } },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "ลำดับการจับมือ 3 ทางของ TCP คือข้อใด",
        choices: ["ACK → SYN → FIN", "SYN → SYN-ACK → ACK", "SYN → FIN → ACK", "DATA → ACK → SYN"],
        answer: 1,
        explain: "client ส่ง SYN, server ตอบ SYN-ACK แล้ว client ยืนยันด้วย ACK",
      },
      {
        type: "mcq",
        q: "ถ้าผู้ส่งไม่ได้รับ ACK ภายในเวลาที่กำหนด TCP จะทำอะไร",
        choices: ["เปลี่ยนข้อความใหม่", "ส่งข้อมูลก้อนเดิมซ้ำ", "เปลี่ยน IP ของบอร์ด", "ถือว่าส่งสำเร็จ"],
        answer: 1,
        explain: "การส่งซ้ำทำให้ข้อมูลครบ แม้บางแพ็กเก็ตหายระหว่างทาง",
      },
      {
        type: "mcq",
        q: "เหตุใดโค้ดนี้จึงอ่านด้วย readStringUntil('\\n')",
        choices: ["เพราะ TCP แบ่งข้อความให้เองไม่ได้ จึงต้องมีตัวปิดคำสั่ง", "เพื่อเพิ่มความแรง Wi-Fi", "เพื่อเปลี่ยนพอร์ต", "เพราะ LED ต้องการ \\n"],
        answer: 0,
        explain: "TCP เป็นสายข้อมูลต่อเนื่อง โปรแกรมต้องกำหนดเองว่าข้อความจบตรงไหน",
      },
      {
        type: "mcq",
        q: "ถ้า client เชื่อมต่อพอร์ตที่ไม่มีโปรแกรมรออยู่ มักจะเกิดอะไรขึ้น",
        choices: ["ได้รับ RST และเชื่อมต่อไม่สำเร็จ", "LED ติด", "ได้ IP ใหม่", "บอร์ดรีเซ็ตทันที"],
        answer: 0,
        explain: "เครื่องปลายทางมีอยู่จริงแต่ไม่มีโปรแกรมรับที่พอร์ตนั้น จึงปฏิเสธการเชื่อมต่อ",
      },
      {
        type: "tf",
        q: "TCP เข้ารหัสข้อมูลให้โดยอัตโนมัติ จึงส่งรหัสผ่านผ่าน socket นี้ได้อย่างปลอดภัย",
        answer: false,
        explain: "TCP รับประกันความครบถ้วน ไม่ได้เข้ารหัส ถ้าต้องการความลับต้องใช้ TLS",
      },
      {
        type: "tf",
        q: "HTTP และ MQTT ที่เรียนมาแล้วทำงานอยู่บน TCP",
        answer: true,
        explain: "ทั้งสองกำหนดรูปแบบข้อความของตัวเอง และใช้ TCP ส่งข้อมูล",
      },
    ],
  },
};
