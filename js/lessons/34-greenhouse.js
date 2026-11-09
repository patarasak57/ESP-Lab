// บทที่ 34 — โครงงานใหญ่: โรงเรือนอัจฉริยะ
const RAW_DRY = 3000, RAW_WET = 1300;
const T = (name) => `tru/gh1/${name}`;

/** setPump() ในโค้ด: เริ่มนับเวลาเมื่อปั๊มเปลี่ยนจากปิดเป็นเปิด รีเลย์เป็น active LOW */
const setPump = (s, on) => {
  if (on && !s.vars.pumpOn) s.vars.pumpStart = s.millis();
  s.vars.pumpOn = on;
  s.digitalWrite(26, on ? s.LOW : s.HIGH);
};

export default {
  id: "34",
  category: "project",
  title: "โครงงานใหญ่: โรงเรือนอัจฉริยะ",
  subtitle: "วัดสภาพแวดล้อม รดน้ำอัตโนมัติ แสดงผลบนจอ และควบคุมจากมือถือผ่าน MQTT",
  icon: "🌱",
  duration: 120,
  objectives: [
    "รวมเซนเซอร์ จอแสดงผล รีเลย์ และ MQTT เป็นระบบเดียวได้",
    "เขียนการควบคุมแบบ hysteresis เพื่อไม่ให้ปั๊มเปิดปิดถี่ได้",
    "ออกแบบให้ระบบควบคุมหลักทำงานต่อได้แม้เครือข่ายล่ม",
    "เพิ่มกลไกความปลอดภัย และทดสอบกรณีผิดปกติของระบบได้",
  ],

  // ---------- แท็บ 1: หลักการ ----------
  principle: [
    {
      type: "html",
      html: `<h2>โจทย์ของโครงงาน</h2>
        <p>สร้างระบบดูแลโรงเรือนขนาดเล็ก: วัดอุณหภูมิ ความชื้นอากาศ ความชื้นดิน และแสง เปิดปั๊มเมื่อดินแห้ง แสดงผลบนจอ OLED และดูหรือสั่งงานจากแดชบอร์ดบนมือถือ แนวคิดมาจากโครงงานโรงเรือน IoT แต่ออกแบบวงจรและเขียนโค้ดใหม่ และใช้แดชบอร์ดบนมือถือแทน Node-RED</p>
        <p>บทนี้รวมความรู้จากบทที่ 10 (LDR), 14 (millis), 17 (OLED), 18 (DHT22), 19 (ดิน), 20 (รีเลย์) และ 26 (MQTT)</p>`,
    },
    {
      type: "figure",
      caption: "การตัดสินใจรดน้ำอยู่บนบอร์ด ส่วนเครือข่ายใช้รายงานผลและรับคำสั่ง ถ้าเครือข่ายล่ม โหมดอัตโนมัติจึงยังทำงานต่อ",
      svg: `
<svg viewBox="0 0 640 200" width="640" role="img" aria-label="เซนเซอร์ส่งข้อมูลให้ ESP32 ซึ่งสั่งรีเลย์และจอ และรับส่งข้อมูลกับมือถือผ่าน broker">
  <defs><marker id="m34" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--text-2)"/></marker></defs>
  <g style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="2">
    <rect x="10" y="30" width="125" height="130" rx="10"/><rect x="195" y="130" width="120" height="50" rx="10"/><rect x="370" y="30" width="110" height="50" rx="10"/><rect x="520" y="30" width="105" height="50" rx="10"/>
  </g>
  <rect x="195" y="30" width="120" height="70" rx="10" style="fill:var(--accent-soft);stroke:var(--accent)" stroke-width="2"/>
  <g style="font:13px var(--font-sans);fill:var(--text)" text-anchor="middle">
    <text x="72" y="62">DHT22</text><text x="72" y="88">เซนเซอร์ดิน</text><text x="72" y="114">LDR</text>
    <text x="255" y="60" style="font-weight:600">ESP32</text><text x="255" y="82">ตัดสินใจรดน้ำ</text>
    <text x="255" y="160">รีเลย์ + OLED</text><text x="425" y="60">Broker</text><text x="572" y="60">มือถือ</text>
  </g>
  <g style="stroke:var(--text-2)" stroke-width="2" fill="none">
    <path d="M135 65H193" marker-end="url(#m34)"/><path d="M255 100V128" marker-end="url(#m34)"/>
    <path d="M315 48H368" marker-end="url(#m34)"/><path d="M370 66H317" marker-end="url(#m34)"/>
    <path d="M480 48H518" marker-end="url(#m34)"/><path d="M520 66H482" marker-end="url(#m34)"/>
  </g>
</svg>`,
    },
    {
      type: "html",
      html: `<h2>Hysteresis: กันปั๊มเปิดปิดถี่</h2>
        <p>ถ้าใช้ค่าเดียว เช่น เปิดเมื่อต่ำกว่า 40% ปิดเมื่อสูงกว่า 40% ค่าที่แกว่งเล็กน้อยจะทำให้ปั๊มและรีเลย์สลับตลอดเวลา เราจึงใช้สองค่า: <strong>เปิดเมื่อต่ำกว่า 35%</strong> และ<strong>ปิดเมื่อสูงกว่า 60%</strong> ระหว่างนั้นปั๊มจะคงสถานะเดิม</p>
        <h2>กันปั๊มทำงานไม่หยุด</h2>
        <p>ถ้าถังน้ำหมดหรือท่อหลุด ความชื้นดินจะไม่เพิ่ม และระบบอาจเปิดปั๊มค้างไว้ เราจึงกำหนดให้ปั๊มทำงานได้ไม่เกิน 15 วินาทีต่อครั้ง ถ้าเกินจะหยุดและเข้าสถานะ FAULT เมื่อแก้ปัญหาแล้วจึงส่งคำสั่งจากแดชบอร์ดเพื่อล้างสถานะนี้</p>
        <h2>ลองในฉากจำลอง</h2>
        <ol>
          <li>กด ▶ รัน รอจนแดชบอร์ดแสดงค่า</li>
          <li>ลดความชื้นดินเหลือ 30% ปั๊มต้องทำงาน จากนั้นเพิ่มเป็น 50% ปั๊มต้องยังทำงาน และเพิ่มเป็น 65% ปั๊มจึงหยุด</li>
          <li>ลดเหลือ 30% แล้วปล่อยไว้ 15 วินาที จะเกิด FAULT ให้เพิ่มความชื้น แล้วกดสวิตช์โหมดอัตโนมัติปิดและเปิด เพื่อล้างสถานะ</li>
          <li>ปิดโหมดอัตโนมัติ แล้วสั่งปั๊มด้วยสวิตช์บนแดชบอร์ด</li>
          <li>เปิดโหมดอัตโนมัติ ปิดเราเตอร์ แล้วลดความชื้นดิน จะเห็นว่าปั๊มยังทำงาน แม้แดชบอร์ดไม่อัปเดต</li>
        </ol>
        <h2>ตารางทดสอบ</h2>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>การทดสอบ</th><th>ผลที่ต้องได้</th></tr></thead>
          <tbody>
            <tr><td>ดินต่ำกว่า 35% ในโหมดอัตโนมัติ</td><td>ปั๊มเปิด</td></tr>
            <tr><td>ดิน 35–60% ขณะปั๊มเปิด</td><td>ปั๊มยังเปิด</td></tr>
            <tr><td>ดินสูงกว่า 60%</td><td>ปั๊มปิด</td></tr>
            <tr><td>ปั๊มเปิดครบ 15 วินาที</td><td>ปั๊มปิด และสถานะ FAULT</td></tr>
            <tr><td>สั่งปั๊มในโหมดอัตโนมัติ</td><td>คำสั่งไม่มีผล</td></tr>
            <tr><td>เครือข่ายล่มในโหมดอัตโนมัติ</td><td>การรดน้ำยังทำงาน</td></tr>
          </tbody>
        </table></div>`,
    },
    {
      type: "callout",
      variant: "danger",
      title: "ความปลอดภัยเมื่อสร้างจริง",
      html: `<ul style="margin:0;padding-left:1.2em">
        <li>ห้ามต่อไฟบ้าน 220 V ในการทดลอง ให้ใช้ปั๊มแรงดันต่ำ เช่น 5–12 V ซึ่งมีแหล่งจ่ายแยกและตรงกับสเปกของปั๊ม</li>
        <li>แยกอุปกรณ์อิเล็กทรอนิกส์ออกจากน้ำ และป้องกันละอองน้ำ</li>
        <li>Broker สาธารณะไม่เป็นส่วนตัว ผู้อื่นอาจส่งคำสั่งเข้า topic ได้ งานจริงต้องใช้ broker ส่วนตัวที่มีรหัสผ่านและ TLS</li>
        <li>ถ้าใช้ดูแลพืชจริง ให้ตรวจสอบเป็นระยะ เพราะเซนเซอร์หรือปั๊มอาจเสียได้</li>
      </ul>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "งานต่อยอด",
      html: "<ul style=\"margin:0;padding-left:1.2em\"><li>บันทึกค่าลง Google Sheets ตามบทที่ 28 เพื่อดูแนวโน้ม</li><li>ส่งแจ้งเตือนเมื่อเกิด FAULT ตามบทที่ 27</li><li>เก็บค่าเกณฑ์ไว้ในหน่วยความจำของบอร์ด และปรับจากแดชบอร์ดได้</li><li>ใช้ข้อความแบบ retained เพื่อให้แดชบอร์ดเห็นสถานะล่าสุดทันทีที่เปิด</li></ul>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "DHT22 + ตัวต้านทาน 10 kΩ", "เซนเซอร์ความชื้นดินแบบ capacitive × 1", "LDR + ตัวต้านทาน 10 kΩ", "จอ OLED 128×64 I²C × 1", "โมดูลรีเลย์ 1 ช่อง + ปั๊มแรงดันต่ำ", "เบรดบอร์ด × 2", "สายจัมเปอร์ × 22"],
    table: [
      { device: "สายแดง", pin: "1:h19 (3V3)", to: "ราง 1:A+", wire: "#e5484d" },
      { device: "สายดำ", pin: "1:f18 (GND)", to: "ราง 1:A−", wire: "#222222" },
      { device: "สายดำ", pin: "2:e18 (GND)", to: "ราง 2:J−", wire: "#222222" },
      { device: "DHT22 ขา 1–4", pin: "VCC / DATA / NC / GND", to: "1:c28 / 1:c29 / 1:c30 / 1:c31" },
      { device: "DHT22 ไฟเลี้ยง", pin: "1:a28 / 1:a31", to: "ราง 1:A+ / ราง 1:A−" },
      { device: "ตัวต้านทาน 10 kΩ และสายเขียว", pin: "1:b29 และ D4 (1:i15)", to: "ราง 1:A+ และ 1:e29", wire: "#2f9e44" },
      { device: "จอ OLED GND / VCC", pin: "1:c35 / 1:c36", to: "ราง 1:A− / ราง 1:A+" },
      { device: "จอ OLED SCL / SDA", pin: "1:c37 / 1:c38", to: "D22 (1:i6) / D21 (1:i9)" },
      { device: "เซนเซอร์ดิน GND / VCC / SIG", pin: "2:h28 / 2:h29 / 2:h30", to: "ราง 2:J− / 3V3 (1:f19) / D34 (2:e8)" },
      { device: "LDR", pin: "2 ขา", to: "2:c34 และ 2:c37" },
      { device: "สายแดง", pin: "3V3 (1:g19)", to: "2:a34", wire: "#e5484d" },
      { device: "ตัวต้านทาน 10 kΩ", pin: "2 ขา", to: "2:d37 และ 2:d40" },
      { device: "สายเหลือง / สายดำ", pin: "D35 (2:e9) / 2:e40", to: "2:b37 / ราง 2:J−" },
      { device: "รีเลย์ IN / VCC / GND", pin: "2:h22 / 2:h23 / 2:h24", to: "D26 (2:e13) / VIN (2:e19) / ราง 2:J−" },
    ],
    warnings: [
      { variant: "warn", title: "อ่านแอนะล็อกที่ ADC1 เท่านั้น", html: "<p>ขณะใช้ Wi-Fi ขา ADC2 อ่านค่าไม่ได้ จึงต้องต่อเซนเซอร์ดินและ LDR ที่ D34 และ D35 ซึ่งเป็น ADC1</p>" },
      { variant: "warn", title: "ต้องปรับเทียบเซนเซอร์ดิน", html: "<p>ค่า <code>RAW_DRY</code> และ <code>RAW_WET</code> ต่างกันไปตามเซนเซอร์และดิน ให้วัดจริงตามบทที่ 19 ก่อนใช้งาน</p>" },
      { variant: "danger", title: "ปั๊มต้องใช้แหล่งจ่ายแยก", html: "<p>ห้ามจ่ายไฟปั๊มจากขาของ ESP32 ให้ต่อผ่านหน้าสัมผัสรีเลย์ และใช้แหล่งจ่ายที่เหมาะกับปั๊ม ในฉากใช้หลอดไฟของโมดูลรีเลย์แทนปั๊ม</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "smart_greenhouse.ino",
    source: `// บทที่ 34: โรงเรือนอัจฉริยะ
#include <WiFi.h>
#include <PubSubClient.h>
#include <DHT.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const char* WIFI_SSID = "TRU-Lab";
const char* WIFI_PASS = "esp32lab";
const char* BROKER = "broker.hivemq.com";
const int DHT_PIN = 4;
const int SOIL_PIN = 34;
const int LDR_PIN = 35;
const int RELAY_PIN = 26;
const int RELAY_ON = LOW;       // รีเลย์ส่วนใหญ่เป็น active LOW
const int RELAY_OFF = HIGH;
const int RAW_DRY = 3000;       // ปรับเทียบตามบทที่ 19
const int RAW_WET = 1300;
const int SOIL_LOW = 35;        // ต่ำกว่านี้เริ่มรดน้ำ
const int SOIL_HIGH = 60;       // สูงกว่านี้หยุดรดน้ำ
const unsigned long PUMP_MAX_MS = 15000;

WiFiClient net;
PubSubClient mqtt(net);
DHT dht(DHT_PIN, DHT22);
Adafruit_SSD1306 oled(128, 64, &Wire, -1);
bool autoMode = true;
bool pumpOn = false;
bool pumpFault = false;
unsigned long pumpStart = 0, lastRead = 0, lastTry = 0;
int tick = 0;

void setPump(bool on) {
  if (on && !pumpOn) pumpStart = millis();
  pumpOn = on;
  digitalWrite(RELAY_PIN, on ? RELAY_ON : RELAY_OFF);
}

void onMessage(char* topic, byte* payload, unsigned int length) {
  String msg, t = String(topic);
  for (unsigned int i = 0; i < length; i++) msg += (char)payload[i];
  Serial.println(t + " = " + msg);
  pumpFault = false;
  if (t == "tru/gh1/auto") { autoMode = (msg == "ON"); setPump(false); }
  if (t == "tru/gh1/pump" && !autoMode) setPump(msg == "ON");
}

void connectMqtt() {
  lastTry = millis();
  if (mqtt.connect("tru-gh1-a7k2")) {
    mqtt.subscribe("tru/gh1/auto");
    mqtt.subscribe("tru/gh1/pump");
    Serial.println("MQTT พร้อม");
  }
}

void controlPump(int soil) {
  if (pumpOn && millis() - pumpStart >= PUMP_MAX_MS) {
    setPump(false);
    pumpFault = true;
    Serial.println("ปั๊มทำงานนานเกิน ตรวจระบบน้ำ");
    return;
  }
  if (!autoMode || pumpFault) return;
  if (soil < SOIL_LOW && !pumpOn) setPump(true);
  if (soil > SOIL_HIGH && pumpOn) setPump(false);
}

void drawScreen(float t, float h, int soil, int light) {
  oled.clearDisplay();
  oled.setCursor(0, 0);
  oled.print("T " + String(t, 1) + "C  H " + String(h, 0) + "%");
  oled.setCursor(0, 16);
  oled.print("Soil " + String(soil) + "%  Light " + String(light) + "%");
  oled.setCursor(0, 32);
  oled.print(autoMode ? "Mode AUTO" : "Mode MANUAL");
  oled.setCursor(0, 48);
  oled.print(pumpFault ? "Pump FAULT" : (pumpOn ? "Pump ON" : "Pump OFF"));
  oled.display();
}

void publishAll(float t, float h, int soil, int light) {
  if (!isnan(t)) mqtt.publish("tru/gh1/temp", String(t, 1).c_str());
  if (!isnan(h)) mqtt.publish("tru/gh1/hum", String(h, 0).c_str());
  mqtt.publish("tru/gh1/soil", String(soil).c_str());
  mqtt.publish("tru/gh1/light", String(light).c_str());
  mqtt.publish("tru/gh1/state", pumpFault ? "FAULT" : (pumpOn ? "ON" : "OFF"));
}

void setup() {
  Serial.begin(115200);
  digitalWrite(RELAY_PIN, RELAY_OFF);
  pinMode(RELAY_PIN, OUTPUT);
  dht.begin();
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  oled.setTextColor(SSD1306_WHITE);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  mqtt.setServer(BROKER, 1883);
  mqtt.setCallback(onMessage);
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    if (!mqtt.connected() && millis() - lastTry >= 5000) connectMqtt();
    mqtt.loop();
  }
  if (millis() - lastRead >= 1000) {
    lastRead = millis();
    float t = dht.readTemperature();
    float h = dht.readHumidity();
    int soil = constrain(map(analogRead(SOIL_PIN), RAW_DRY, RAW_WET, 0, 100), 0, 100);
    int light = map(analogRead(LDR_PIN), 0, 4095, 0, 100);
    controlPump(soil);
    drawScreen(t, h, soil, light);
    if (++tick >= 5 && mqtt.connected()) { tick = 0; publishAll(t, h, soil, light); }
  }
}`,
    notes: {
      20: "เกณฑ์ 2 ค่าทำให้เกิด hysteresis ปั๊มจึงไม่สลับถี่",
      22: "จำกัดเวลาเปิดปั๊มแต่ละครั้ง ปรับตามขนาดปั๊มและกระถาง",
      35: "จดเวลาเฉพาะตอนปิดเป็นเปิด เพื่อนับเวลารวมของการเปิดครั้งนั้น",
      44: "คำสั่งจากผู้ใช้ถือเป็นการรับทราบ จึงล้างสถานะ FAULT",
      45: "เปลี่ยนโหมดแล้วปิดปั๊มก่อนเสมอ เพื่อเริ่มจากสถานะปลอดภัย",
      46: "คำสั่งเปิดปิดปั๊มมีผลเฉพาะโหมด manual",
      52: "ต้อง subscribe ใหม่ทุกครั้งที่ต่อ MQTT สำเร็จ",
      59: "ตรวจความปลอดภัยก่อนเงื่อนไขอื่น และใช้กับทุกโหมด",
      65: "โหมด manual หรือ FAULT จะไม่สั่งปั๊มอัตโนมัติ",
      66: "เริ่มรดน้ำเมื่อดินแห้ง",
      67: "หยุดเมื่อดินชื้นพอ ระหว่าง 35–60% ปั๊มคงสถานะเดิม",
      93: "สั่งปิดรีเลย์ก่อนตั้งเป็น OUTPUT เพื่อไม่ให้ปั๊มกระตุกตอนเปิดเครื่อง",
      98: "ไม่รอ Wi-Fi ในบรรทัดนี้ เพื่อให้การรดน้ำทำงานได้แม้ไม่มีเครือข่าย",
      104: "ส่วนเครือข่ายอยู่ในเงื่อนไขนี้ จึงแยกจากการควบคุมปั๊ม",
      112: "<code>map</code> แปลงค่าดิบเป็นเปอร์เซ็นต์ และ <code>constrain</code> กันค่าเกิน 0–100",
      116: "อ่านค่าทุก 1 วินาที แต่ส่งขึ้น MQTT ทุก 5 รอบ เพื่อลดปริมาณข้อมูล",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [26, 275, 325], target: [26, 10, 32] },
    net: true,
    sound: true,
    watch: [26, 34, 35, 4],
    phone: {
      app: "dashboard",
      title: "🌱 โรงเรือน 1",
      compact: true,
      widgets: [
        { type: "status", topic: T("state"), label: "สถานะปั๊ม" },
        { type: "gauge", topic: T("soil"), label: "ความชื้นดิน", unit: "%", min: 0, max: 100 },
        { type: "gauge", topic: T("temp"), label: "อุณหภูมิ", unit: "°C", min: 0, max: 50 },
        { type: "gauge", topic: T("hum"), label: "ความชื้นอากาศ", unit: "%", min: 0, max: 100 },
        { type: "gauge", topic: T("light"), label: "แสง", unit: "%", min: 0, max: 100 },
        { type: "switch", topic: T("auto"), label: "โหมดอัตโนมัติ", checked: true },
        { type: "switch", topic: T("pump"), label: "สั่งปั๊ม (manual)" },
      ],
    },
    inputs: [
      {
        type: "slider", part: "soil", gpio: 34, label: "💧 ความชื้นดิน", min: 0, max: 100, value: 50, unit: "%",
        toAnalog: (v) => RAW_DRY - (v / 100) * (RAW_DRY - RAW_WET), toPart: (v) => v / 100,
      },
      { type: "slider", gpio: 35, label: "☀️ แสง", min: 0, max: 100, value: 70, unit: "%", toAnalog: (v) => (v / 100) * 4095, ambient: (v) => 0.3 + v / 143 },
      { type: "slider", gpio: 4, label: "🌡️ อุณหภูมิ", min: 0, max: 50, step: 0.5, value: 28, unit: "°C", toInput: (v) => ({ temp: v }) },
      { type: "slider", gpio: 4, label: "🌫️ ความชื้นอากาศ", min: 0, max: 100, value: 65, unit: "%", toInput: (v) => ({ hum: v }) },
      { type: "toggle", label: "🔌 ปิดเราเตอร์", toNet: (on) => ({ routerOn: !on }) },
    ],
    circuit: {
      breadboard: { rows: 44, count: 2 },
      board: { row: 5 },
      parts: [
        { id: "router", type: "router", cloud: true, at: { row: 12, back: 50 } },
        { id: "dht", type: "dht", pins: ["1:c28", "1:c29", "1:c30", "1:c31"] },
        { id: "rp", type: "resistor", ohms: 10000, from: "1:b29", to: "1:A+:29" },
        { id: "oled", type: "oled", pins: ["1:c35", "1:c36", "1:c37", "1:c38"] },
        { id: "soil", type: "soil", pins: ["2:h28", "2:h29", "2:h30"], at: { row: 34, front: 42 } },
        { id: "ldr", type: "ldr", from: "2:c34", to: "2:c37" },
        { id: "rl", type: "resistor", ohms: 10000, from: "2:d37", to: "2:d40" },
        { id: "relay", type: "relay", pins: ["2:h22", "2:h23", "2:h24"], gpio: 26, at: { row: 12, front: 42 } },
      ],
      wires: [
        { id: "v3", from: "1:h19", to: "1:A+:19", color: "red", height: 10 },
        { id: "g1", from: "1:f18", to: "1:A-:18", color: "black", height: 10 },
        { id: "g2", from: "2:e18", to: "2:J-:18", color: "black", height: 8 },
        { id: "dv", from: "1:a28", to: "1:A+:28", color: "red" },
        { id: "dg", from: "1:a31", to: "1:A-:31", color: "black" },
        { id: "dd", from: "1:i15", to: "1:e29", color: "green", height: 12 },
        { id: "og", from: "1:a35", to: "1:A-:35", color: "black" },
        { id: "ov", from: "1:a36", to: "1:A+:36", color: "red" },
        { id: "scl", from: "1:i6", to: "1:a37", color: "yellow", height: 16 },
        { id: "sda", from: "1:i9", to: "1:a38", color: "blue", height: 20 },
        { id: "sg", from: "2:j28", to: "2:J-:28", color: "black" },
        { id: "sv", from: "1:f19", to: "2:j29", color: "red", height: 22 },
        { id: "ss", from: "2:e8", to: "2:j30", color: "yellow", height: 12 },
        { id: "lv", from: "1:g19", to: "2:a34", color: "red", height: 14 },
        { id: "ls", from: "2:e9", to: "2:b37", color: "orange", height: 9 },
        { id: "lg", from: "2:e40", to: "2:J-:40", color: "black" },
        { id: "ri", from: "2:e13", to: "2:j22", color: "orange", height: 10 },
        { id: "rv", from: "2:e19", to: "2:j23", color: "red", height: 6 },
        { id: "rg", from: "2:j24", to: "2:J-:24", color: "black" },
      ],
    },
    labels: { pins: ["L3", "L4", "L8", "R10"], parts: { relay: "ปั๊ม", soil: "กระถาง", oled: "OLED", router: "เราเตอร์" } },
    script: {
      lineTime: 2,
      setup: [
        { line: 92, action: (s) => { s.serialBegin(115200); Object.assign(s.vars, { autoMode: true, pumpOn: false, pumpFault: false, pumpStart: 0, lastRead: 0, lastTry: 0, tick: 0 }); } },
        { line: 93, action: (s) => s.digitalWrite(26, s.HIGH) },
        { line: 94, action: (s) => s.pinMode(26, s.OUTPUT) },
        { line: 95 },
        { line: 96, action: (s) => { s.oledBegin(); s.oledTextSize(1); s.oledDisplay(); } },
        { line: 97 },
        { line: 98, action: (s) => s.wifiBegin("TRU-Lab") },
        { line: 99 },
        { line: 100 },
      ],
      loop: [
        { line: 104, action: (s) => (s.wifiConnected() ? null : "chk") },
        { line: 105, action: (s) => (!s.mqttConnected() && s.millis() - s.vars.lastTry >= 5000 ? null : "ml") },
        { line: 50, action: (s) => { s.vars.lastTry = s.millis(); } },
        { line: 51, action: (s) => (s.mqttConnect() ? null : "ml") },
        { line: 52, action: (s) => s.mqttSubscribe(T("auto")) },
        { line: 53, action: (s) => s.mqttSubscribe(T("pump")) },
        { line: 54, action: (s) => s.serialPrintln("MQTT พร้อม") },
        { line: 106, label: "ml", action: (s) => { s.vars.m = s.mqttNext(); return s.vars.m ? null : "chk"; } },

        // onMessage()
        { line: 42 },
        { line: 43, action: (s) => s.serialPrintln(`${s.vars.m.topic} = ${s.vars.m.payload}`) },
        { line: 44, action: (s) => { s.vars.pumpFault = false; } },
        { line: 45, action: (s) => { if (s.vars.m.topic === T("auto")) { s.vars.autoMode = s.vars.m.payload === "ON"; setPump(s, false); } } },
        { line: 46, action: (s) => { if (s.vars.m.topic === T("pump") && !s.vars.autoMode) setPump(s, s.vars.m.payload === "ON"); } },

        // อ่านเซนเซอร์ทุก 1 วินาที
        { line: 108, label: "chk", action: (s) => (s.millis() - s.vars.lastRead >= 1000 ? null : 0) },
        { line: 109, action: (s) => { s.vars.lastRead = s.millis(); } },
        { line: 110, action: (s) => { s.vars.t = s.dhtReadTemp(4); } },
        { line: 111, action: (s) => { s.vars.h = s.dhtReadHum(4); } },
        { line: 112, action: (s) => { s.vars.soil = s.constrain(s.map(s.analogRead(34), RAW_DRY, RAW_WET, 0, 100), 0, 100); } },
        { line: 113, action: (s) => { s.vars.light = s.map(s.analogRead(35), 0, 4095, 0, 100); } },

        // controlPump()
        { line: 59, action: (s) => (s.vars.pumpOn && s.millis() - s.vars.pumpStart >= 15000 ? null : "c2") },
        { line: 60, action: (s) => setPump(s, false) },
        { line: 61, action: (s) => { s.vars.pumpFault = true; } },
        { line: 62, action: (s) => s.serialPrintln("ปั๊มทำงานนานเกิน ตรวจระบบน้ำ") },
        { line: 63, action: () => "draw" },
        { line: 65, label: "c2", action: (s) => (!s.vars.autoMode || s.vars.pumpFault ? "draw" : null) },
        { line: 66, action: (s) => { if (s.vars.soil < 35 && !s.vars.pumpOn) setPump(s, true); } },
        { line: 67, action: (s) => { if (s.vars.soil > 60 && s.vars.pumpOn) setPump(s, false); } },

        // drawScreen()
        { line: 71, label: "draw", action: (s) => s.oledClear() },
        { line: 73, action: (s) => { s.oledCursor(0, 0); s.oledPrint(`T ${s.vars.t.toFixed(1)}C  H ${s.vars.h.toFixed(0)}%`); } },
        { line: 75, action: (s) => { s.oledCursor(0, 16); s.oledPrint(`Soil ${s.vars.soil}%  Light ${s.vars.light}%`); } },
        { line: 77, action: (s) => { s.oledCursor(0, 32); s.oledPrint(s.vars.autoMode ? "Mode AUTO" : "Mode MANUAL"); } },
        { line: 79, action: (s) => { s.oledCursor(0, 48); s.oledPrint(s.vars.pumpFault ? "Pump FAULT" : s.vars.pumpOn ? "Pump ON" : "Pump OFF"); } },
        { line: 80, action: (s) => s.oledDisplay() },

        // publishAll()
        { line: 116, action: (s) => { s.vars.tick++; if (s.vars.tick >= 5 && s.mqttConnected()) { s.vars.tick = 0; return null; } return 0; } },
        { line: 84, action: (s) => s.mqttPublish(T("temp"), s.vars.t.toFixed(1)) },
        { line: 85, action: (s) => s.mqttPublish(T("hum"), s.vars.h.toFixed(0)) },
        { line: 86, action: (s) => s.mqttPublish(T("soil"), s.vars.soil) },
        { line: 87, action: (s) => s.mqttPublish(T("light"), s.vars.light) },
        { line: 88, action: (s) => { s.mqttPublish(T("state"), s.vars.pumpFault ? "FAULT" : s.vars.pumpOn ? "ON" : "OFF"); return 0; } },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "เหตุใดจึงใช้เกณฑ์ 2 ค่า คือ 35% และ 60% ในการสั่งปั๊ม",
        choices: ["เพื่อกันปั๊มและรีเลย์สลับถี่เมื่อค่าแกว่ง", "เพื่อเพิ่มความเร็ว Wi-Fi", "เพื่อให้ปั๊มเปิดตลอดเวลา", "เพื่อประหยัดพื้นที่จอ"],
        answer: 0,
        explain: "ช่วงกลางระหว่างสองค่าทำให้ระบบคงสถานะเดิม เรียกว่า hysteresis",
      },
      {
        type: "mcq",
        q: "ถ้าปั๊มทำงานครบ 15 วินาที ในโปรแกรมนี้จะเกิดอะไรขึ้น",
        choices: ["ทำงานต่อไปจนดินชื้น", "ปิดปั๊มและเข้าสถานะ FAULT", "รีเซ็ตบอร์ด", "ลบข้อมูล MQTT"],
        answer: 1,
        explain: "กลไกนี้ป้องกันกรณีถังน้ำหมดหรือท่อหลุด",
      },
      {
        type: "mcq",
        q: "ถ้าเครือข่ายล่มระหว่างโหมดอัตโนมัติ ผลที่ถูกต้องคือข้อใด",
        choices: ["การรดน้ำหยุดถาวร", "ปั๊มเปิดค้างเสมอ", "การรดน้ำยังทำงาน แต่แดชบอร์ดไม่ได้รับค่าใหม่", "บอร์ดลบโปรแกรมตัวเอง"],
        answer: 2,
        explain: "การตัดสินใจอยู่บนบอร์ด และส่วนเครือข่ายแยกออกจากการควบคุมปั๊ม",
      },
      {
        type: "mcq",
        q: "เหตุใดเซนเซอร์ดินและ LDR จึงต้องใช้ขา D34 และ D35",
        choices: ["เป็น ADC1 ซึ่งอ่านค่าได้ขณะใช้ Wi-Fi", "เป็นขาจ่าย 5 V", "เป็นขา I²C", "เป็นขา PWM เท่านั้น"],
        answer: 0,
        explain: "ADC2 ใช้ร่วมกับ Wi-Fi ไม่ได้ จึงต้องเลือกขาของ ADC1",
      },
      {
        type: "tf",
        q: "ควรเขียน digitalWrite(RELAY_PIN, RELAY_OFF) ก่อน pinMode(RELAY_PIN, OUTPUT)",
        answer: true,
        explain: "ทำให้ขาเริ่มที่ระดับปิด จึงลดโอกาสที่รีเลย์ active LOW จะกระตุกตอนเปิดเครื่อง",
      },
      {
        type: "tf",
        q: "ควรจ่ายไฟปั๊มน้ำจากขา GPIO ของ ESP32 โดยตรงเพื่อให้วงจรง่าย",
        answer: false,
        explain: "GPIO จ่ายกระแสได้น้อยมาก ต้องใช้แหล่งจ่ายแยกและสั่งงานผ่านรีเลย์",
      },
    ],
  },
};
