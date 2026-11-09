// บทที่ 26 — MQTT และแดชบอร์ดบนมือถือ
export default {
  id: "26",
  category: "iot",
  title: "MQTT และแดชบอร์ดบนมือถือ",
  subtitle: "ส่งค่าเซนเซอร์ขึ้นอินเทอร์เน็ต และสั่งไฟจากมือถือได้แม้อยู่คนละเครือข่าย",
  icon: "📡",
  duration: 60,
  objectives: [
    "อธิบายบทบาทของ broker, publisher, subscriber และ topic ได้",
    "ส่งค่าอุณหภูมิและความชื้นขึ้น MQTT broker ด้วย PubSubClient ได้",
    "รับคำสั่งจากมือถือผ่าน callback เพื่อเปิด–ปิด LED ได้",
    "เขียนโปรแกรมต่อ MQTT ใหม่เมื่อการเชื่อมต่อหลุดได้",
  ],

  // ---------- แท็บ 1: หลักการ ----------
  principle: [
    {
      type: "html",
      html: `<h2>ข้อจำกัดของบทที่แล้ว</h2>
        <p>เว็บเซิร์ฟเวอร์บนบอร์ดในบทที่ 25 ใช้ได้เฉพาะเมื่อมือถืออยู่ Wi-Fi เดียวกับบอร์ด ถ้าอยากดูค่าจากนอกบ้าน ต้องมีตัวกลางบนอินเทอร์เน็ต ซึ่งทั้งบอร์ดและมือถือติดต่อออกไปหาได้ <strong>MQTT</strong> คือโปรโตคอลยอดนิยมสำหรับงานนี้ เพราะเบาและเหมาะกับอุปกรณ์เล็ก ๆ</p>
        <h2>คำศัพท์ 4 คำ</h2>
        <ul>
          <li><strong>Broker:</strong> ตัวกลางรับและกระจายข้อความ เหมือนที่ทำการไปรษณีย์</li>
          <li><strong>Topic:</strong> ชื่อช่องข้อความ เขียนเป็นลำดับชั้นคล้ายที่อยู่ เช่น <code>tru/a7k2/temp</code></li>
          <li><strong>Publish:</strong> ส่งข้อความเข้า topic</li>
          <li><strong>Subscribe:</strong> ขอรับทุกข้อความจาก topic นั้น</li>
        </ul>
        <p>ผู้ส่งกับผู้รับไม่ต้องรู้จัก IP ของกันและกัน รู้แค่ชื่อ topic ก็พอ</p>`,
    },
    {
      type: "figure",
      caption: "ESP32 ส่งค่าอุณหภูมิเข้า topic ที่มือถือ subscribe ไว้ และรับคำสั่งจาก topic ที่มือถือ publish — ทุกข้อความผ่าน broker",
      svg: `
<svg viewBox="0 0 620 210" width="620" role="img" aria-label="ESP32 และมือถือรับส่งข้อความผ่าน MQTT broker">
  <defs><marker id="m26" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--text-2)"/></marker></defs>
  <rect x="15" y="60" width="130" height="90" rx="10" style="fill:var(--accent-soft);stroke:var(--accent)" stroke-width="2"/>
  <text x="80" y="110" text-anchor="middle" style="font:600 15px var(--font-sans);fill:var(--text)">ESP32</text>
  <rect x="245" y="60" width="130" height="90" rx="10" style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="2"/>
  <text x="310" y="110" text-anchor="middle" style="font:600 15px var(--font-sans);fill:var(--text)">Broker</text>
  <rect x="475" y="60" width="130" height="90" rx="10" style="fill:var(--accent-soft);stroke:var(--accent)" stroke-width="2"/>
  <text x="540" y="110" text-anchor="middle" style="font:600 15px var(--font-sans);fill:var(--text)">มือถือ</text>
  <g style="stroke:var(--text-2)" stroke-width="2" fill="none">
    <path d="M145 85H243" marker-end="url(#m26)"/><path d="M375 85H473" marker-end="url(#m26)"/>
    <path d="M473 128H377" marker-end="url(#m26)"/><path d="M243 128H147" marker-end="url(#m26)"/>
  </g>
  <g style="font:12px var(--font-mono);fill:var(--text-2)" text-anchor="middle">
    <text x="195" y="76">publish</text><text x="425" y="76">subscribe</text>
    <text x="425" y="146">publish</text><text x="195" y="146">subscribe</text>
  </g>
  <text x="310" y="38" text-anchor="middle" style="font:13px var(--font-mono);fill:var(--text)">tru/a7k2/temp = 28.5 →</text>
  <text x="310" y="182" text-anchor="middle" style="font:13px var(--font-mono);fill:var(--text)">← tru/a7k2/led = ON</text>
</svg>`,
    },
    {
      type: "html",
      html: `<h2>ลำดับการทำงานในโปรแกรม</h2>
        <ol>
          <li>ต่อ Wi-Fi แล้วต่อ broker ด้วย <code>mqtt.connect()</code></li>
          <li>Subscribe topic ที่ต้องการรับคำสั่ง</li>
          <li>เรียก <code>mqtt.loop()</code> ใน <code>loop()</code> บ่อย ๆ เพื่อรักษาการเชื่อมต่อและรับข้อความ</li>
          <li>เมื่อมีข้อความเข้า ไลบรารีจะเรียก <strong>callback</strong> ที่เราลงทะเบียนไว้</li>
          <li>ทุก 5 วินาที อ่านเซนเซอร์แล้ว publish โดยใช้ <code>millis()</code> แทน <code>delay()</code></li>
        </ol>
        <h2>ลองในฉากจำลอง</h2>
        <ol>
          <li>กด ▶ รัน รอ Serial แจ้งว่า MQTT พร้อม แล้วดูแพ็กเก็ตวิ่งผ่านเราเตอร์ไปยังก้อนเมฆ</li>
          <li>เลื่อนแถบอุณหภูมิ แล้วดูค่าบนแดชบอร์ดเปลี่ยนในรอบส่งถัดไป</li>
          <li>แตะสวิตช์ LED บนแดชบอร์ด แล้วดู callback ทำงานในโค้ด</li>
          <li>ปิดเราเตอร์สักครู่แล้วเปิดใหม่ ดูโปรแกรมต่อ MQTT และ subscribe อีกครั้ง</li>
        </ol>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "ใช้กับบอร์ดและมือถือจริง",
      html: `<ul style="margin:0;padding-left:1.2em">
        <li>ติดตั้งไลบรารี <strong>PubSubClient</strong> (Nick O'Leary) และไลบรารี DHT จากบทที่ 18</li>
        <li>ในมือถือ ติดตั้งแอปแดชบอร์ด MQTT เช่น IoT MQTT Panel แล้วตั้งค่า broker และ topic ให้ตรงกับโค้ด</li>
        <li>มือถือใช้เน็ตมือถือได้ ไม่ต้องอยู่ Wi-Fi เดียวกับบอร์ด</li>
        <li>ถ้าเครือข่ายสถาบันบล็อกพอร์ต 1883 ให้บอร์ดต่อ Hotspot แบบ 2.4 GHz แทน</li>
      </ul>`,
    },
    {
      type: "callout",
      variant: "danger",
      title: "Broker สาธารณะไม่เป็นส่วนตัว",
      html: "<p>Broker ฟรีในตัวอย่างใช้ร่วมกันทั้งโลกและไม่เข้ารหัส ใครรู้ชื่อ topic ก็อ่านและส่งข้อความได้ จึงต้องตั้งชื่อ topic ให้ไม่ซ้ำกับคนอื่น ห้ามส่งข้อมูลส่วนตัว และห้ามใช้คุมอุปกรณ์สำคัญ งานจริงควรใช้ broker ส่วนตัวที่มีรหัสผ่านและ TLS (พอร์ต 8883)</p>",
    },
    {
      type: "callout",
      variant: "tip",
      title: "อยากรู้ลึกกว่านี้",
      html: "<p>MQTT ทำงานอยู่บน TCP ถ้าอยากเข้าใจ TCP และความต่างกับ UDP ดูต่อได้ที่บทที่ 30 และ 31</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "DHT22 × 1", "ตัวต้านทาน 10 kΩ × 1", "LED สีแดง × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 6", "มือถือ + อินเทอร์เน็ต"],
    table: [
      { device: "สายแดง", pin: "a19 (3V3)", to: "ราง +", wire: "#e5484d" },
      { device: "สายดำ", pin: "a18 (GND)", to: "ราง −", wire: "#222222" },
      { device: "DHT22 ขา 1–4", pin: "VCC / DATA / NC / GND", to: "c24 / c25 / c26 / c27" },
      { device: "สายแดง / สายดำ", pin: "a24 / a27", to: "ราง + / ราง −" },
      { device: "ตัวต้านทาน 10 kΩ", pin: "b25", to: "ราง +" },
      { device: "สายเขียว", pin: "a15 (D4)", to: "e25", wire: "#2f9e44" },
      { device: "สายแดง", pin: "a16 (D2)", to: "a31", wire: "#e5484d" },
      { device: "ตัวต้านทาน 220 Ω", pin: "2 ขา", to: "c31 และ c35" },
      { device: "LED", pin: "ขายาว (+) / ขาสั้น (−)", to: "d35 / d36" },
      { device: "สายดำ", pin: "a36", to: "ราง −", wire: "#222222" },
    ],
    warnings: [
      { variant: "tip", title: "วงจรต่อยอดจากบทที่ 18", html: "<p>การต่อ DHT22 เหมือนบทที่ 18 ส่วน LED ใช้ขา D2 เหมือนบทที่ 5 ถ้าไม่ต่อ LED ภายนอก ก็ดูผลจาก LED บนบอร์ดได้</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "mqtt_dashboard.ino",
    source: `// บทที่ 26: ส่งค่าเซนเซอร์และรับคำสั่งผ่าน MQTT
#include <WiFi.h>
#include <PubSubClient.h>
#include <DHT.h>

const char* WIFI_SSID = "TRU-Lab";
const char* WIFI_PASS = "esp32lab";
const char* BROKER = "broker.hivemq.com";
const char* TOPIC_TEMP = "tru/a7k2/temp";   // เปลี่ยน a7k2 เป็นรหัสของกลุ่ม
const char* TOPIC_HUM = "tru/a7k2/hum";
const char* TOPIC_LED = "tru/a7k2/led";
const int LED_PIN = 2;
const int DHT_PIN = 4;

WiFiClient net;
PubSubClient mqtt(net);
DHT dht(DHT_PIN, DHT22);
unsigned long lastSend = 0;

void onMessage(char* topic, byte* payload, unsigned int length) {
  String msg;
  for (unsigned int i = 0; i < length; i++) msg += (char)payload[i];
  Serial.println(String(topic) + " = " + msg);
  if (msg == "ON") digitalWrite(LED_PIN, HIGH);
  if (msg == "OFF") digitalWrite(LED_PIN, LOW);
}

void connectMqtt() {
  Serial.println("กำลังต่อ MQTT...");
  if (mqtt.connect("tru-esp32-a7k2")) {
    mqtt.subscribe(TOPIC_LED);
    Serial.println("MQTT พร้อม");
  } else {
    delay(2000);                    // รอแล้วค่อยลองใหม่
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  dht.begin();
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  Serial.println("Wi-Fi พร้อม");
  mqtt.setServer(BROKER, 1883);
  mqtt.setCallback(onMessage);
}

void loop() {
  if (!mqtt.connected()) connectMqtt();
  mqtt.loop();
  if (mqtt.connected() && millis() - lastSend >= 5000) {
    lastSend = millis();
    float t = dht.readTemperature();
    float h = dht.readHumidity();
    if (!isnan(t) && !isnan(h)) {
      mqtt.publish(TOPIC_TEMP, String(t, 1).c_str());
      mqtt.publish(TOPIC_HUM, String(h, 0).c_str());
      Serial.println("ส่งแล้ว: " + String(t, 1) + " °C");
    }
  }
}`,
    notes: {
      3: "ไลบรารี MQTT สำหรับ Arduino ต้องติดตั้งเพิ่มจาก Library Manager",
      8: "Broker สาธารณะสำหรับทดลอง ไม่ควรใช้กับงานจริง",
      9: "ชื่อ topic ต้องไม่ซ้ำกับคนอื่น เพราะ broker นี้ใช้ร่วมกัน",
      15: "ท่อ TCP ที่ MQTT ใช้ส่งข้อมูล",
      20: "callback: ไลบรารีเรียกฟังก์ชันนี้เองเมื่อมีข้อความเข้า",
      22: "payload ไม่ได้ปิดท้ายด้วย \\0 จึงต้องวนต่อข้อความตามความยาว <code>length</code>",
      30: "clientId ต้องไม่ซ้ำ ถ้าซ้ำ broker จะตัดการเชื่อมต่อของอีกเครื่อง",
      31: "ต้อง subscribe ใหม่ทุกครั้งที่ต่อสำเร็จ จึงอยู่ในฟังก์ชันนี้",
      45: "1883 คือพอร์ตมาตรฐานของ MQTT แบบไม่เข้ารหัส",
      46: "บอกไลบรารีว่าเมื่อมีข้อความเข้าให้เรียก onMessage",
      50: "ถ้าหลุดให้ต่อใหม่ โปรแกรมจึงกลับมาทำงานได้เองเมื่อเน็ตกลับมา",
      51: "ต้องเรียกบ่อย ๆ เพื่อรับข้อความและรักษาการเชื่อมต่อ",
      52: "ส่งเฉพาะเมื่อต่อ broker อยู่ และตั้งเวลาด้วย millis() เพื่อไม่ให้ mqtt.loop() ถูกบล็อก (บทที่ 14)",
      57: "publish รับข้อความแบบ C string จึงแปลงด้วย <code>.c_str()</code>",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [26, 178, 208], target: [20, 26, -20] },
    net: true,
    watch: [2, 4],
    phone: {
      app: "dashboard",
      title: "แดชบอร์ด ESP32",
      widgets: [
        { type: "gauge", topic: "tru/a7k2/temp", label: "อุณหภูมิ", unit: "°C", min: 0, max: 50 },
        { type: "gauge", topic: "tru/a7k2/hum", label: "ความชื้น", unit: "%", min: 0, max: 100 },
        { type: "switch", topic: "tru/a7k2/led", label: "💡 ไฟ LED" },
      ],
    },
    inputs: [
      { type: "slider", gpio: 4, label: "🌡️ อุณหภูมิ", min: 0, max: 50, step: 0.5, value: 28, unit: "°C", toInput: (v) => ({ temp: v }) },
      { type: "slider", gpio: 4, label: "💧 ความชื้น", min: 0, max: 100, step: 1, value: 65, unit: "%", toInput: (v) => ({ hum: v }) },
      { type: "toggle", label: "🔌 ปิดเราเตอร์", toNet: (on) => ({ routerOn: !on }) },
    ],
    circuit: {
      breadboard: { rows: 40 },
      board: { row: 5 },
      parts: [
        { id: "router", type: "router", cloud: true, at: { row: 12, back: 50 } },
        { id: "dht", type: "dht", pins: ["c24", "c25", "c26", "c27"] },
        { id: "rp", type: "resistor", ohms: 10000, from: "b25", to: "A+:25" },
        { id: "r1", type: "resistor", ohms: 220, from: "c31", to: "c35" },
        { id: "led1", type: "led", color: "red", anode: "d35", cathode: "d36", gpio: 2 },
      ],
      wires: [
        { id: "v3", from: "a19", to: "A+:19", color: "red" },
        { id: "gnd", from: "a18", to: "A-:18", color: "black" },
        { id: "dv", from: "a24", to: "A+:24", color: "red" },
        { id: "dg", from: "a27", to: "A-:28", color: "black" },
        { id: "dd", from: "a15", to: "e25", color: "green", height: 10 },
        { id: "w1", from: "a16", to: "a31", color: "red", height: 14 },
        { id: "w2", from: "a36", to: "A-:36", color: "black" },
      ],
      flows: [{ gpio: 2, path: ["b16", "w1", "r1", "led1", "w2", "gnd", "b18"] }],
    },
    labels: { pins: ["R10", "R11"], parts: { router: "เราเตอร์", dht: "DHT22", led1: "LED" } },
    script: {
      lineTime: 2,
      setup: [
        { line: 39, action: (s) => { s.serialBegin(115200); s.vars.lastSend = 0; } },
        { line: 40, action: (s) => s.pinMode(2, s.OUTPUT) },
        { line: 41 },
        { line: 42, action: (s) => s.wifiBegin("TRU-Lab") },
        { line: 43, label: "w", delay: 500, action: (s) => (s.wifiConnected() ? null : "w") },
        { line: 44, action: (s) => s.serialPrintln("Wi-Fi พร้อม") },
        { line: 45 },
        { line: 46 },
      ],
      loop: [
        { line: 50, action: (s) => (s.mqttConnected() ? "lp" : null) },
        { line: 29, action: (s) => s.serialPrintln("กำลังต่อ MQTT...") },
        { line: 30, action: (s) => (s.mqttConnect() ? null : "fail") },
        { line: 31, action: (s) => s.mqttSubscribe("tru/a7k2/led") },
        { line: 32, action: (s) => { s.serialPrintln("MQTT พร้อม"); return "lp"; } },
        { line: 34, label: "fail", delay: 2000, action: () => "lp" },
        {
          line: 51,
          label: "lp",
          action: (s) => {
            s.vars.m = s.mqttNext();
            return s.vars.m ? "cb" : "chk";
          },
        },
        { line: 22, label: "cb" },
        { line: 23, action: (s) => s.serialPrintln(`${s.vars.m.topic} = ${s.vars.m.payload}`) },
        { line: 24, action: (s) => { if (s.vars.m.payload === "ON") s.digitalWrite(2, s.HIGH); } },
        { line: 25, action: (s) => { if (s.vars.m.payload === "OFF") s.digitalWrite(2, s.LOW); } },
        { line: 52, label: "chk", action: (s) => (s.mqttConnected() && s.millis() - s.vars.lastSend >= 5000 ? null : 0) },
        { line: 53, action: (s) => { s.vars.lastSend = s.millis(); } },
        { line: 54, action: (s) => { s.vars.t = s.dhtReadTemp(4); } },
        { line: 55, action: (s) => { s.vars.h = s.dhtReadHum(4); } },
        { line: 56, action: (s) => (Number.isNaN(s.vars.t) || Number.isNaN(s.vars.h) ? 0 : null) },
        { line: 57, action: (s) => s.mqttPublish("tru/a7k2/temp", s.vars.t.toFixed(1)) },
        { line: 58, action: (s) => s.mqttPublish("tru/a7k2/hum", s.vars.h.toFixed(0)) },
        { line: 59, action: (s) => { s.serialPrintln(`ส่งแล้ว: ${s.vars.t.toFixed(1)} °C`); return 0; } },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "Broker ทำหน้าที่อะไรใน MQTT",
        choices: ["อ่านค่าเซนเซอร์", "รับข้อความและกระจายให้ผู้ที่ subscribe topic นั้น", "จ่ายไฟให้บอร์ด", "แปลงสัญญาณแอนะล็อกเป็นดิจิทัล"],
        answer: 1,
        explain: "Broker เป็นตัวกลาง ผู้ส่งและผู้รับไม่ต้องติดต่อกันโดยตรง",
      },
      {
        type: "mcq",
        q: "ถ้าต้องการให้บอร์ดรับคำสั่งจาก topic tru/a7k2/led ต้องเรียกคำสั่งใด",
        choices: ["mqtt.publish(TOPIC_LED, \"ON\")", "mqtt.subscribe(TOPIC_LED)", "mqtt.setServer(TOPIC_LED, 1883)", "digitalRead(TOPIC_LED)"],
        answer: 1,
        explain: "Subscribe คือการขอรับข้อความจาก topic ส่วน publish คือการส่ง",
      },
      {
        type: "mcq",
        q: "ทำไมต้องเรียก mqtt.loop() ใน loop() บ่อย ๆ",
        choices: ["เพื่อเพิ่มความเร็ว Wi-Fi", "เพื่อรับข้อความและรักษาการเชื่อมต่อกับ broker", "เพื่ออ่าน DHT22", "เพื่อเปลี่ยนชื่อ topic"],
        answer: 1,
        explain: "ถ้าไม่เรียกเลย callback จะไม่ทำงาน และ broker อาจตัดการเชื่อมต่อ",
      },
      {
        type: "mcq",
        q: "ข้อใดเป็นข้อดีของ MQTT เมื่อเทียบกับเว็บเซิร์ฟเวอร์บนบอร์ดในบทที่ 25",
        choices: ["ไม่ต้องใช้ Wi-Fi", "มือถือไม่ต้องอยู่เครือข่ายเดียวกับบอร์ด เพราะคุยผ่าน broker", "ไม่ต้องเขียนโปรแกรม", "ส่งไฟฟ้าผ่านอินเทอร์เน็ตได้"],
        answer: 1,
        explain: "ทั้งบอร์ดและมือถือติดต่อออกไปหา broker จึงอยู่คนละเครือข่ายได้",
      },
      {
        type: "tf",
        q: "บน broker สาธารณะ ใครรู้ชื่อ topic ก็อาจอ่านหรือส่งข้อความเข้าไปได้",
        answer: true,
        explain: "จึงห้ามส่งข้อมูลส่วนตัวและห้ามใช้คุมอุปกรณ์สำคัญ",
      },
      {
        type: "tf",
        q: "เมื่อต่อ broker ใหม่หลังหลุด ไม่ต้อง subscribe อีก เพราะบอร์ดจำไว้เสมอ",
        answer: false,
        explain: "ตัวอย่างนี้ต้อง subscribe ใหม่ทุกครั้งที่เชื่อมต่อสำเร็จ จึงเขียนไว้ใน connectMqtt()",
      },
    ],
  },
};
