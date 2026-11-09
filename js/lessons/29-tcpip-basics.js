// บทที่ 29 — พื้นฐาน TCP/IP: IP, DNS และพอร์ต
export default {
  id: "29",
  category: "iot",
  title: "พื้นฐาน TCP/IP: IP, DNS และพอร์ต",
  subtitle: "เข้าใจเส้นทางของข้อมูล ตั้งแต่โปรแกรมบนบอร์ดจนถึงเครื่องปลายทาง",
  icon: "🧭",
  duration: 50,
  objectives: [
    "อธิบายหน้าที่ของแต่ละชั้นใน TCP/IP ได้",
    "อ่านค่า IP, subnet mask, gateway, DNS และ MAC ของบอร์ดได้",
    "ตรวจได้ว่าอุปกรณ์สองเครื่องอยู่เครือข่ายเดียวกันหรือไม่",
    "อธิบายการทำงานของ DNS และพอร์ต และแปลงชื่อโดเมนเป็น IP ด้วย ESP32 ได้",
  ],

  // ---------- แท็บ 1: หลักการ ----------
  principle: [
    {
      type: "html",
      html: `<h2>TCP/IP คืออะไร</h2>
        <p>บท 24–28 เราใช้ Wi-Fi, HTTP และ MQTT มาแล้ว ทุกอย่างทำงานอยู่บนชุดกฎเดียวกันชื่อ <strong>TCP/IP</strong> ซึ่งแบ่งงานออกเป็นชั้น แต่ละชั้นทำหน้าที่ของตัวเอง แล้วส่งต่อให้ชั้นถัดไป</p>
        <ul>
          <li><strong>แอปพลิเคชัน:</strong> เนื้อหาของโปรแกรม เช่น HTTP, MQTT, DNS</li>
          <li><strong>ขนส่ง:</strong> TCP หรือ UDP ใช้พอร์ตแยกว่าข้อมูลเป็นของโปรแกรมใด</li>
          <li><strong>อินเทอร์เน็ต:</strong> IP ระบุเครื่องต้นทางและปลายทาง</li>
          <li><strong>เชื่อมต่อเครือข่าย:</strong> Wi-Fi หรือสาย LAN ส่งข้อมูลจริงผ่านสื่อกลาง</li>
        </ul>`,
    },
    { type: "tool", tool: "layers", note: "เปลี่ยนจากชั้นแอปไปจนถึง Wi-Fi แล้วดูขนาดรวม จากนั้นสลับ TCP กับ UDP ว่าส่วนหัวต่างกันเท่าใด" },
    {
      type: "html",
      html: `<h2>ค่าเครือข่ายที่บอร์ดได้รับ</h2>
        <ul>
          <li><strong>IP address:</strong> ที่อยู่ของบอร์ดในเครือข่าย เช่น <code>192.168.1.50</code></li>
          <li><strong>Subnet mask:</strong> บอกว่าส่วนใดของ IP คือเลขเครือข่าย</li>
          <li><strong>Gateway:</strong> เราเตอร์ที่เป็นทางออกไปนอกเครือข่าย</li>
          <li><strong>DNS:</strong> เซิร์ฟเวอร์ที่แปลงชื่อโดเมนเป็น IP</li>
          <li><strong>MAC address:</strong> หมายเลขของอุปกรณ์เครือข่าย ใช้ส่งข้อมูลภายในเครือข่ายเดียวกัน</li>
        </ul>
        <p>ตามปกติเราเตอร์แจกค่าเหล่านี้ด้วย <strong>DHCP</strong> IP จึงอาจเปลี่ยนได้ ถ้าต้องการ IP คงที่ให้จองจากเราเตอร์ หรือเรียก <code>WiFi.config(ip, gateway, subnet, dns)</code> ก่อน <code>WiFi.begin()</code> และต้องเลือก IP ที่ไม่ซ้ำกับเครื่องอื่น</p>`,
    },
    { type: "tool", tool: "subnet", note: "กดปุ่มตัวอย่างทั้ง 3 แบบ แล้วอธิบายว่าทำไมผลจึงต่างกัน" },
    {
      type: "html",
      html: `<h2>DNS และพอร์ต</h2>
        <p><strong>DNS</strong> เปรียบเหมือนสมุดโทรศัพท์ เราจำชื่อ เช่น <code>ntfy.sh</code> ส่วนเครือข่ายใช้ IP ถ้าโดเมนไม่มีอยู่จริงหรือเครือข่ายล่ม การค้นหาจะไม่สำเร็จ</p>
        <p><strong>พอร์ต</strong> เปรียบเหมือนเลขห้องในอาคาร IP พาไปถึงเครื่อง ส่วนพอร์ตพาไปถึงโปรแกรม พอร์ตที่พบบ่อย ได้แก่ 80 (HTTP), 443 (HTTPS), 1883 (MQTT) และ 53 (DNS)</p>
        <h2>ลองในฉากจำลอง</h2>
        <ol>
          <li>กด ▶ รัน แล้วอ่านค่าเครือข่ายใน Serial Monitor</li>
          <li>ดูแผงแพ็กเก็ตทุก 5 วินาที บอร์ดจะถาม DNS ทีละชื่อ และชื่อที่สามจะไม่พบ</li>
          <li>ปิดเราเตอร์ แพ็กเก็ตจะเป็นสีแดงและการค้นหาจะไม่สำเร็จ</li>
        </ol>`,
    },
    {
      type: "callout",
      variant: "warn",
      title: "ค่า IP ในการจำลองเป็นเพียงตัวอย่าง",
      html: "<p>IP ปลายทางในบทนี้ใช้ช่วง <code>203.0.113.x</code> ซึ่งสงวนไว้สำหรับเอกสาร เมื่อใช้บอร์ดจริงจะได้ค่าจากเครือข่ายจริง และค่าอาจเปลี่ยนตามเวลา จึงควรเรียกผ่านชื่อโดเมนแทนการจำ IP</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "สาย USB × 1", "Wi-Fi 2.4 GHz"],
    table: [
      { device: "ESP32", pin: "พอร์ต USB", to: "คอมพิวเตอร์" },
    ],
    warnings: [
      { variant: "tip", title: "บทนี้ไม่ต้องต่อวงจรเพิ่ม", html: "<p>ใช้เพียงบอร์ดกับ Wi-Fi ดูผลทาง Serial Monitor</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "network_info.ino",
    source: `// บทที่ 29: ดูค่าเครือข่ายของบอร์ด และถาม DNS
#include <WiFi.h>

const char* WIFI_SSID = "TRU-Lab";
const char* WIFI_PASS = "esp32lab";
const char* HOSTS[] = { "ntfy.sh", "broker.hivemq.com", "no-such-host.invalid" };
const int HOST_COUNT = 3;
int hostIndex = 0;
unsigned long lastLookup = 0;

void setup() {
  Serial.begin(115200);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  Serial.println("IP: " + WiFi.localIP().toString());
  Serial.println("Subnet: " + WiFi.subnetMask().toString());
  Serial.println("Gateway: " + WiFi.gatewayIP().toString());
  Serial.println("DNS: " + WiFi.dnsIP().toString());
  Serial.println("MAC: " + WiFi.macAddress());
}

void loop() {
  if (millis() - lastLookup >= 5000) {
    lastLookup = millis();
    IPAddress ip;
    const char* host = HOSTS[hostIndex];
    if (WiFi.hostByName(host, ip)) {
      Serial.println(String(host) + " = " + ip.toString());
    } else {
      Serial.println(String(host) + " = ค้นหาไม่สำเร็จ");
    }
    hostIndex = (hostIndex + 1) % HOST_COUNT;
  }
}`,
    notes: {
      6: "<code>.invalid</code> สงวนไว้สำหรับชื่อที่ไม่มีอยู่จริง จึงใช้ทดสอบกรณีค้นหาไม่พบได้",
      15: "IP ที่ได้จาก DHCP ใช้ <code>toString()</code> แปลงเป็นข้อความ",
      16: "ใช้ร่วมกับ IP เพื่อหาเลขเครือข่าย",
      17: "ทางออกไปนอกเครือข่าย ปกติคือเราเตอร์",
      18: "เซิร์ฟเวอร์ที่บอร์ดใช้ถามชื่อโดเมน",
      19: "หมายเลขของอุปกรณ์ Wi-Fi บนบอร์ด",
      27: "ส่งคำถามไปยัง DNS ถ้าพบจะเก็บผลในตัวแปร <code>ip</code> และคืนค่าสำเร็จ",
      32: "<code>%</code> ทำให้เลขวนกลับเป็น 0 เมื่อครบรายการ",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [26, 172, 200], target: [20, 26, -20] },
    net: true,
    packets: true,
    inputs: [{ type: "toggle", label: "🔌 ปิดเราเตอร์", toNet: (on) => ({ routerOn: !on }) }],
    circuit: {
      breadboard: { rows: 30 },
      board: { row: 5 },
      parts: [{ id: "router", type: "router", cloud: true, at: { row: 12, back: 50 } }],
      wires: [],
    },
    labels: { pins: [], parts: { router: "เราเตอร์" } },
    script: {
      lineTime: 2,
      setup: [
        { line: 12, action: (s) => { s.serialBegin(115200); Object.assign(s.vars, { hostIndex: 0, lastLookup: 0 }); } },
        { line: 13, action: (s) => s.wifiBegin("TRU-Lab") },
        { line: 14, label: "w", delay: 500, action: (s) => (s.wifiConnected() ? null : "w") },
        { line: 15, action: (s) => s.serialPrintln(`IP: ${s.wifiIP()}`) },
        { line: 16, action: (s) => s.serialPrintln(`Subnet: ${s.wifiSubnet()}`) },
        { line: 17, action: (s) => s.serialPrintln(`Gateway: ${s.wifiGateway()}`) },
        { line: 18, action: (s) => s.serialPrintln(`DNS: ${s.wifiDNS()}`) },
        { line: 19, action: (s) => s.serialPrintln(`MAC: ${s.wifiMAC()}`) },
      ],
      loop: [
        { line: 23, action: (s) => (s.millis() - s.vars.lastLookup >= 5000 ? null : 0) },
        { line: 24, action: (s) => { s.vars.lastLookup = s.millis(); } },
        { line: 26, action: (s) => { s.vars.host = ["ntfy.sh", "broker.hivemq.com", "no-such-host.invalid"][s.vars.hostIndex]; } },
        { line: 27, action: (s) => { s.wifiStatus(); s.vars.ip = s.dnsResolve(s.vars.host); return s.vars.ip ? null : "bad"; } },
        { line: 28, action: (s) => { s.serialPrintln(`${s.vars.host} = ${s.vars.ip}`); return "next"; } },
        { line: 30, label: "bad", action: (s) => s.serialPrintln(`${s.vars.host} = ค้นหาไม่สำเร็จ`) },
        { line: 32, label: "next", action: (s) => { s.vars.hostIndex = (s.vars.hostIndex + 1) % 3; return 0; } },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "หมายเลขพอร์ตทำหน้าที่อะไร",
        choices: ["ระบุว่าข้อมูลเป็นของโปรแกรมใดในเครื่อง", "ระบุความแรงสัญญาณ Wi-Fi", "แปลงชื่อโดเมนเป็น IP", "จ่ายไฟให้บอร์ด"],
        answer: 0,
        explain: "IP พาไปถึงเครื่อง ส่วนพอร์ตพาไปถึงโปรแกรม",
      },
      {
        type: "mcq",
        q: "DNS ทำหน้าที่อะไร",
        choices: ["เข้ารหัสข้อมูล", "แจก IP ให้อุปกรณ์", "แปลงชื่อโดเมนเป็น IP", "ขยายสัญญาณ Wi-Fi"],
        answer: 2,
        explain: "การแจก IP เป็นหน้าที่ของ DHCP ส่วน DNS แปลงชื่อเป็น IP",
      },
      {
        type: "mcq",
        q: "ที่ mask 255.255.255.0 คู่ใดอยู่เครือข่ายเดียวกัน",
        choices: ["192.168.1.50 กับ 192.168.1.77", "192.168.1.50 กับ 192.168.2.50", "192.168.1.50 กับ 10.0.0.50", "10.0.1.5 กับ 10.0.2.5"],
        answer: 0,
        explain: "mask นี้ใช้ 3 ส่วนแรกเป็นเลขเครือข่าย จึงต้องตรงกันทั้ง 3 ส่วน",
      },
      {
        type: "mcq",
        q: "ถ้าบอร์ดต้องส่งข้อมูลไปยังเครื่องนอกเครือข่าย ข้อมูลจะออกผ่านอะไร",
        choices: ["Subnet mask", "Gateway", "MAC address", "Serial Monitor"],
        answer: 1,
        explain: "Gateway คือทางออกจากเครือข่าย ปกติคือเราเตอร์",
      },
      {
        type: "tf",
        q: "ข้อมูลที่ส่งจริงมีขนาดใหญ่กว่าข้อความของโปรแกรม เพราะแต่ละชั้นเติมส่วนหัวของตัวเอง",
        answer: true,
        explain: "TCP หรือ UDP, IP และ Wi-Fi ต่างเติมข้อมูลควบคุมลงไป",
      },
      {
        type: "tf",
        q: "IP ที่ได้จาก DHCP จะเหมือนเดิมตลอดไปเสมอ",
        answer: false,
        explain: "IP อาจเปลี่ยนได้ ถ้าต้องการค่าคงที่ควรจองจากเราเตอร์หรือตั้ง Static IP",
      },
    ],
  },
};
