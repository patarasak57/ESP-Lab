// บทที่ 32 — โครงงานระบบรักษาความปลอดภัย
const CODE = "1234";

/** เปลี่ยนสถานะ: เก็บค่าที่ส่งเข้าฟังก์ชัน แล้วกระโดดไปยังขั้นของ changeState() */
const go = (s, next, text, ret) => { Object.assign(s.vars, { next, text, ret }); return "cs"; };

const show = (s, text) => { s.lcdClear(); s.lcdSetCursor(0, 0); s.lcdPrint(text); };

export default {
  id: "32",
  category: "project",
  title: "โครงงาน: ระบบรักษาความปลอดภัย",
  subtitle: "รวม Keypad, PIR, เซอร์โว, LCD และการแจ้งเตือนเข้ามือถือด้วย state machine",
  icon: "🛡️",
  duration: 90,
  objectives: [
    "ออกแบบระบบที่มีหลายสถานะด้วยแผนภาพและ state machine ได้",
    "รวมอุปกรณ์หลายชนิดไว้ในโปรแกรมเดียวโดยไม่ใช้ delay() ยาวได้",
    "ส่งการแจ้งเตือนเข้ามือถือเพียงครั้งเดียวเมื่อเกิดเหตุได้",
    "ทดสอบระบบครบทุกเส้นทาง และอธิบายข้อจำกัดด้านความปลอดภัยได้",
  ],

  // ---------- แท็บ 1: หลักการ ----------
  principle: [
    {
      type: "html",
      html: `<h2>โจทย์ของโครงงาน</h2>
        <p>สร้างระบบจำลองสำหรับห้องหนึ่งห้อง: ใส่รหัสเพื่อเปิดระบบ เซอร์โวจะล็อกประตู เมื่อ PIR พบการเคลื่อนไหว ผู้ใช้ต้องใส่รหัสภายในเวลาที่กำหนด มิฉะนั้นระบบจะแจ้งเตือนเข้ามือถือ แนวคิดของโครงงานนี้มาจากระบบรักษาความปลอดภัยที่ใช้ Keypad และเซนเซอร์ แต่ออกแบบวงจรและเขียนโค้ดใหม่สำหรับบทเรียนนี้</p>
        <h2>ออกแบบสถานะก่อนเขียนโค้ด</h2>
        <p>แทนที่จะเขียน <code>if</code> ซ้อนกันหลายชั้น เราใช้ state machine จากบทที่ 15 โดยในแต่ละช่วงเวลา ระบบจะอยู่เพียงหนึ่งสถานะ</p>`,
    },
    {
      type: "figure",
      caption: "ใส่รหัสถูกในทุกสถานะที่เปิดระบบแล้ว จะกลับไป DISARMED และการใส่รหัสผิด 3 ครั้งจะเข้าสู่ ALARM ทันที",
      svg: `
<svg viewBox="0 0 640 230" width="640" role="img" aria-label="แผนภาพสถานะ DISARMED ARMING ARMED ENTRY และ ALARM">
  <defs><marker id="m32" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--text-2)"/></marker></defs>
  <g style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="2">
    <rect x="10" y="60" width="100" height="50" rx="10"/><rect x="140" y="60" width="90" height="50" rx="10"/><rect x="265" y="60" width="90" height="50" rx="10"/><rect x="390" y="60" width="90" height="50" rx="10"/>
  </g>
  <rect x="520" y="60" width="105" height="50" rx="10" style="fill:var(--accent-soft);stroke:var(--danger)" stroke-width="2"/>
  <g style="font:600 12px var(--font-mono);fill:var(--text)" text-anchor="middle">
    <text x="60" y="89">DISARMED</text><text x="185" y="89">ARMING</text><text x="310" y="89">ARMED</text><text x="435" y="89">ENTRY</text><text x="572" y="89">ALARM</text>
  </g>
  <g style="stroke:var(--text-2)" stroke-width="2" fill="none">
    <path d="M110 85H138" marker-end="url(#m32)"/><path d="M230 85H263" marker-end="url(#m32)"/><path d="M355 85H388" marker-end="url(#m32)"/><path d="M480 85H518" marker-end="url(#m32)"/>
    <path d="M572 110V170H60V112" marker-end="url(#m32)"/>
  </g>
  <g style="font:12px var(--font-sans);fill:var(--text-2)" text-anchor="middle">
    <text x="124" y="48">รหัสถูก</text><text x="247" y="48">ครบ 5 วิ</text><text x="371" y="48">PIR พบ</text><text x="498" y="48">ครบ 8 วิ</text>
    <text x="316" y="190">ใส่รหัสถูก: กลับไปปิดระบบ</text>
  </g>
</svg>`,
    },
    {
      type: "html",
      html: `<h2>ลำดับการทำงาน</h2>
        <ul>
          <li><strong>DISARMED:</strong> ปิดระบบ ประตูปลดล็อก (เซอร์โว 90°)</li>
          <li><strong>ARMING:</strong> หน่วงเวลาให้ผู้ใช้ออกจากห้อง เซอร์โวล็อก (0°)</li>
          <li><strong>ARMED:</strong> เฝ้าระวังการเคลื่อนไหว</li>
          <li><strong>ENTRY:</strong> พบการเคลื่อนไหว ให้เวลาใส่รหัส</li>
          <li><strong>ALARM:</strong> เปิดไฟเตือนและส่งแจ้งเตือนเข้ามือถือ 1 ครั้ง จนกว่าจะใส่รหัสถูก</li>
        </ul>
        <h2>ลองในฉากจำลอง</h2>
        <ol>
          <li>กด ▶ รัน รอจนจอแสดง <code>Disarmed</code></li>
          <li>กด <code>1 2 3 4 #</code> แล้วรอ 5 วินาทีจนจอเป็น <code>Armed</code></li>
          <li>กดปุ่ม 🚶 มีคนเคลื่อนไหว แล้วใส่รหัสภายใน 8 วินาที ระบบจะกลับไปปิด</li>
          <li>ทำซ้ำแต่ไม่ใส่รหัส จนเกิด ALARM และมีแจ้งเตือนบนโทรศัพท์</li>
          <li>ทดลองใส่รหัสผิด 3 ครั้ง และปิดเราเตอร์ก่อนเกิดเหตุ แล้วสังเกตผล</li>
        </ol>
        <h2>ตารางทดสอบ</h2>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>การทดสอบ</th><th>ผลที่ต้องได้</th></tr></thead>
          <tbody>
            <tr><td>รหัสถูกตอน DISARMED</td><td>เข้าสู่ ARMING และเซอร์โวล็อก</td></tr>
            <tr><td>PIR ทำงานตอน DISARMED</td><td>ไม่เกิดอะไรขึ้น</td></tr>
            <tr><td>PIR ทำงานตอน ARMED แล้วใส่รหัสทัน</td><td>กลับ DISARMED ไม่มีแจ้งเตือน</td></tr>
            <tr><td>PIR ทำงานตอน ARMED แล้วไม่ใส่รหัส</td><td>ALARM และแจ้งเตือน 1 ครั้ง</td></tr>
            <tr><td>ใส่รหัสผิด 3 ครั้ง</td><td>ALARM และแจ้งเตือน 1 ครั้ง</td></tr>
          </tbody>
        </table></div>`,
    },
    {
      type: "callout",
      variant: "danger",
      title: "โครงงานนี้ไม่ใช่ระบบรักษาความปลอดภัยจริง",
      html: "<p>โปรเจกต์นี้ใช้เพื่อการเรียนรู้เท่านั้น ถ้าถอดสายไฟหรือ Wi-Fi ล่ม แจ้งเตือนจะไม่ถึง รหัสอยู่ในโค้ด และ ntfy ที่ใช้ไม่เป็นส่วนตัว ห้ามใช้ปกป้องบ้าน ทรัพย์สิน หรือความปลอดภัยของบุคคล เซอร์โวขนาดเล็กก็ไม่ใช่กลอนประตูจริง</p>",
    },
    {
      type: "callout",
      variant: "tip",
      title: "งานต่อยอด",
      html: "<ul style=\"margin:0;padding-left:1.2em\"><li>เพิ่ม Piezo จากบทที่ 11 เป็นเสียงเตือน</li><li>ส่งแจ้งเตือนซ้ำเมื่อเน็ตกลับมา ถ้าครั้งแรกไม่สำเร็จ</li><li>บันทึกเหตุการณ์ลง Google Sheets ตามบทที่ 28</li></ul>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "Keypad 4×3 หรือ 4×4 × 1", "PIR HC-SR501 × 1", "เซอร์โว SG90 × 1", "จอ LCD 16×2 I²C × 1", "เบรดบอร์ด × 2", "สายจัมเปอร์ × 20", "มือถือ + แอป ntfy"],
    table: [
      { device: "สายแดง", pin: "2:e19 (VIN 5 V)", to: "ราง 2:J+", wire: "#e5484d" },
      { device: "สายดำ", pin: "2:e18 (GND)", to: "ราง 2:J−", wire: "#222222" },
      { device: "สายดำ", pin: "1:f18 (GND)", to: "ราง 1:A−", wire: "#222222" },
      { device: "Keypad R1–R4", pin: "D13, D14, D27, D26", to: "2:h20–2:h23" },
      { device: "Keypad C1–C3", pin: "D25, D33, D32", to: "2:h24–2:h26" },
      { device: "จอ LCD GND / VCC", pin: "1:c22 / 1:c23", to: "ราง 1:A− / 2:d19 (VIN)" },
      { device: "จอ LCD SDA / SCL", pin: "1:c24 / 1:c25", to: "D21 (1:i9) / D22 (1:i6)" },
      { device: "PIR VCC / OUT / GND", pin: "2:h30 / 2:h31 / 2:h32", to: "ราง 2:J+ / D35 (2:e9) / ราง 2:J−" },
      { device: "เซอร์โว GND / 5 V / สัญญาณ", pin: "2:h36 / 2:h37 / 2:h38", to: "ราง 2:J− / ราง 2:J+ / D18 (1:i11)" },
    ],
    warnings: [
      { variant: "warn", title: "ใช้เบรดบอร์ด 2 แผ่น", html: "<p>บอร์ด DevKit คร่อม 2 แผ่นเพื่อเข้าถึงขาทั้งสองแถว ต้องต่อ GND ของแต่ละแผ่นเข้ากับขา GND ของบอร์ด</p>" },
      { variant: "warn", title: "เซอร์โวดึงกระแสสูง", html: "<p>ถ้าบอร์ดรีเซ็ตเองขณะเซอร์โวหมุน ให้ใช้แหล่งจ่าย 5 V แยก และต่อ GND ร่วมกับบอร์ด</p>" },
      { variant: "tip", title: "ขา D35 เป็นขาอินพุตอย่างเดียว", html: "<p>เหมาะกับสัญญาณ OUT ของ PIR ซึ่งสูงประมาณ 3.3 V ตรวจระดับแรงดันของโมดูลที่ใช้ก่อนต่อจริง</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "security_system.ino",
    source: `// บทที่ 32: ระบบรักษาความปลอดภัยด้วย state machine
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Keypad.h>
#include <ESP32Servo.h>

const char* WIFI_SSID = "TRU-Lab";
const char* WIFI_PASS = "esp32lab";
const char* NTFY_URL = "https://ntfy.sh/tru-esp32-x7k29q";
const String PIN_CODE = "1234";
const int PIR_PIN = 35;
const int SERVO_PIN = 18;
const int ALARM_LED = 2;
const unsigned long EXIT_DELAY = 5000;
const unsigned long ENTRY_DELAY = 8000;

const byte ROWS = 4, COLS = 3;
char keys[ROWS][COLS] = {{'1','2','3'},{'4','5','6'},{'7','8','9'},{'*','0','#'}};
byte rowPins[ROWS] = {13, 14, 27, 26};
byte colPins[COLS] = {25, 33, 32};
Keypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);
LiquidCrystal_I2C lcd(0x27, 16, 2);
Servo lock;

enum State { DISARMED, ARMING, ARMED, ENTRY, ALARM };
State state = DISARMED;
unsigned long stateStart = 0;
String input = "";
int wrong = 0;

void showStatus(const char* text) {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(text);
}

void changeState(State next, const char* text) {
  state = next;
  stateStart = millis();
  input = "";
  showStatus(text);
  Serial.println(text);
  lock.write(next == DISARMED ? 90 : 0);
  if (next != ALARM) digitalWrite(ALARM_LED, LOW);
}

void sendAlert(String msg) {
  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient http;
  http.begin(client, NTFY_URL);
  http.addHeader("Title", "ESP32 Security");
  int code = http.POST(msg);
  http.end();
  Serial.println("แจ้งเตือน: " + String(code));
}

void triggerAlarm(String reason) {
  changeState(ALARM, "** ALARM **");
  digitalWrite(ALARM_LED, HIGH);
  sendAlert(reason);
}

void checkCode() {
  if (input == PIN_CODE) {
    wrong = 0;
    if (state == DISARMED) changeState(ARMING, "Arming...");
    else changeState(DISARMED, "Disarmed");
  } else {
    input = "";
    wrong++;
    showStatus("Wrong code");
    if (wrong >= 3 && state != ALARM) { wrong = 0; triggerAlarm("ใส่รหัสผิด 3 ครั้ง"); }
  }
}

void readKeypad() {
  char key = keypad.getKey();
  if (!key) return;
  if (key == '#') { checkCode(); return; }
  if (key == '*') { input = ""; showStatus("Cleared"); return; }
  if (input.length() < 8) input += key;
  lcd.setCursor(input.length() - 1, 1);
  lcd.print('*');
}

void setup() {
  Serial.begin(115200);
  pinMode(PIR_PIN, INPUT);
  pinMode(ALARM_LED, OUTPUT);
  lcd.init();
  lcd.backlight();
  lock.attach(SERVO_PIN, 500, 2400);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  changeState(DISARMED, "Disarmed");
}

void loop() {
  readKeypad();
  unsigned long elapsed = millis() - stateStart;
  if (state == ARMING && elapsed >= EXIT_DELAY) changeState(ARMED, "Armed");
  else if (state == ARMED && digitalRead(PIR_PIN) == HIGH) changeState(ENTRY, "Enter code!");
  else if (state == ENTRY && elapsed >= ENTRY_DELAY) triggerAlarm("พบการเคลื่อนไหว ไม่มีการใส่รหัส");
}`,
    notes: {
      13: "รหัสตัวอย่าง งานจริงไม่ควรเก็บในโค้ดที่เผยแพร่",
      17: "เวลาให้ผู้ใช้ออกจากห้องหลังเปิดระบบ",
      18: "เวลาให้ผู้ใช้ใส่รหัสหลังพบการเคลื่อนไหว",
      28: "<code>enum</code> ตั้งชื่อสถานะให้อ่านง่าย แทนการใช้เลข 0–4",
      40: "ทุกการเปลี่ยนสถานะผ่านฟังก์ชันนี้ จึงจัดการเวลา จอ และเซอร์โวในที่เดียว",
      42: "จดเวลาเริ่มสถานะ เพื่อนับเวลาโดยไม่ต้องใช้ delay()",
      46: "ปลดล็อกเฉพาะตอนปิดระบบ สถานะอื่นล็อกทั้งหมด",
      56: "ส่งแจ้งเตือน ถ้าไม่มีเน็ตจะได้รหัสติดลบ",
      61: "ฟังก์ชันนี้ถูกเรียกครั้งเดียวตอนเข้าสู่ ALARM แจ้งเตือนจึงไม่ส่งรัว",
      76: "จำกัดจำนวนครั้งที่ใส่รหัสผิด เพื่อลดการเดารหัส",
      81: "ไม่บล็อกโปรแกรม ถ้าไม่มีการกดจะคืนค่า 0 ทันที",
      85: "ป้องกันการพิมพ์ยาวเกินจอ",
      104: "เวลาที่อยู่ในสถานะปัจจุบัน",
      105: "แต่ละบรรทัดคือเส้นลูกศร 1 เส้นในแผนภาพสถานะ",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [30, 290, 335], target: [30, 12, 32] },
    net: true,
    watch: [35, 2],
    phone: { app: "notify", title: "ntfy: tru-esp32-x7k29q" },
    inputs: [
      { type: "keypad", part: "kp", label: "Keypad" },
      { type: "button", part: "pir", gpio: 35, activeLow: false, icon: "🚶", label: "มีคนเคลื่อนไหว" },
      { type: "toggle", label: "🔌 ปิดเราเตอร์", toNet: (on) => ({ routerOn: !on }) },
    ],
    circuit: {
      breadboard: { rows: 46, count: 2 },
      board: { row: 5 },
      parts: [
        { id: "router", type: "router", cloud: true, at: { row: 12, back: 50 } },
        { id: "kp", type: "keypad", pins: ["2:h20", "2:h21", "2:h22", "2:h23", "2:h24", "2:h25", "2:h26", "2:h27"], at: { row: 16, front: 62 } },
        { id: "lcd", type: "lcd", pins: ["1:c22", "1:c23", "1:c24", "1:c25"] },
        { id: "pir", type: "pir", pins: ["2:h30", "2:h31", "2:h32"] },
        { id: "lock", type: "servo", pins: ["2:h36", "2:h37", "2:h38"], gpio: 18, at: { row: 40, front: 42 } },
      ],
      wires: [
        { id: "r1", from: "2:e17", to: "2:j20", color: "red", height: 6 },
        { id: "r2", from: "2:e15", to: "2:j21", color: "orange", height: 8 },
        { id: "r3", from: "2:e14", to: "2:j22", color: "yellow", height: 10 },
        { id: "r4", from: "2:e13", to: "2:j23", color: "green", height: 12 },
        { id: "c1", from: "2:e12", to: "2:j24", color: "blue", height: 14 },
        { id: "c2", from: "2:e11", to: "2:j25", color: "purple", height: 16 },
        { id: "c3", from: "2:e10", to: "2:j26", color: "white", height: 18 },
        { id: "vin", from: "2:e19", to: "2:J+:19", color: "red", height: 6 },
        { id: "g2", from: "2:e18", to: "2:J-:18", color: "black", height: 6 },
        { id: "g1", from: "1:f18", to: "1:A-:18", color: "black", height: 10 },
        { id: "lg", from: "1:a22", to: "1:A-:22", color: "black" },
        { id: "lv", from: "2:d19", to: "1:a23", color: "red", height: 16 },
        { id: "sda", from: "1:i9", to: "1:a24", color: "blue", height: 8 },
        { id: "scl", from: "1:i6", to: "1:a25", color: "yellow", height: 12 },
        { id: "pv", from: "2:j30", to: "2:J+:30", color: "red" },
        { id: "ps", from: "2:e9", to: "2:j31", color: "yellow", height: 22 },
        { id: "pg", from: "2:j32", to: "2:J-:32", color: "black" },
        { id: "sg", from: "2:j36", to: "2:J-:36", color: "black" },
        { id: "sv", from: "2:j37", to: "2:J+:37", color: "red" },
        { id: "ss", from: "1:i11", to: "2:j38", color: "orange", height: 24 },
      ],
    },
    labels: { pins: ["L4", "R6", "R4", "R1"], parts: { kp: "กดปุ่มได้เลย", lcd: "LCD", pir: "PIR", lock: "กลอน" } },
    script: {
      lineTime: 2,
      setup: [
        { line: 91, action: (s) => { s.serialBegin(115200); Object.assign(s.vars, { state: "DISARMED", stateStart: 0, input: "", wrong: 0 }); } },
        { line: 92, action: (s) => s.pinMode(35, s.INPUT) },
        { line: 93, action: (s) => s.pinMode(2, s.OUTPUT) },
        { line: 94, action: (s) => s.lcdInit() },
        { line: 95, action: (s) => s.lcdBacklight(true) },
        { line: 96, action: (s) => s.servoAttach(18) },
        { line: 97, action: (s) => s.wifiBegin("TRU-Lab") },
        { line: 98, label: "w", delay: 500, action: (s) => (s.wifiConnected() ? null : "w") },
        { line: 99 },
        { line: 42, action: (s) => { s.vars.stateStart = s.millis(); } },
        { line: 44, action: (s) => show(s, "Disarmed") },
        { line: 45, action: (s) => s.serialPrintln("Disarmed") },
        { line: 46, action: (s) => s.servoWrite(18, 90) },
      ],
      loop: [
        { line: 81, action: (s) => { s.wifiStatus(); s.vars.key = s.keypadGetKey(); } },
        { line: 82, action: (s) => (s.vars.key ? null : "after") },
        { line: 83, action: (s) => (s.vars.key === "#" ? "check" : null) },
        { line: 84, action: (s) => { if (s.vars.key === "*") { s.vars.input = ""; show(s, "Cleared"); return "after"; } return null; } },
        { line: 85, action: (s) => { if (s.vars.input.length < 8) s.vars.input += s.vars.key; } },
        { line: 86, action: (s) => s.lcdSetCursor(s.vars.input.length - 1, 1) },
        { line: 87, action: (s) => { s.lcdPrint("*"); return "after"; } },

        // checkCode()
        { line: 68, label: "check", action: (s) => (s.vars.input === CODE ? null : "bad") },
        { line: 69, action: (s) => { s.vars.wrong = 0; } },
        { line: 70, action: (s) => (s.vars.state === "DISARMED" ? go(s, "ARMING", "Arming...", "after") : null) },
        { line: 71, action: (s) => go(s, "DISARMED", "Disarmed", "after") },
        { line: 73, label: "bad", action: (s) => { s.vars.input = ""; } },
        { line: 74, action: (s) => { s.vars.wrong++; } },
        { line: 75, action: (s) => show(s, "Wrong code") },
        {
          line: 76,
          action: (s) => {
            if (s.vars.wrong >= 3 && s.vars.state !== "ALARM") {
              s.vars.wrong = 0;
              Object.assign(s.vars, { reason: "ใส่รหัสผิด 3 ครั้ง", after: "after" });
              return "trigger";
            }
            return "after";
          },
        },

        // loop()
        { line: 104, label: "after", action: (s) => { s.vars.elapsed = s.millis() - s.vars.stateStart; } },
        { line: 105, action: (s) => (s.vars.state === "ARMING" && s.vars.elapsed >= 5000 ? go(s, "ARMED", "Armed", 0) : null) },
        { line: 106, action: (s) => (s.vars.state === "ARMED" && s.digitalRead(35) === s.HIGH ? go(s, "ENTRY", "Enter code!", 0) : null) },
        {
          line: 107,
          action: (s) => {
            if (s.vars.state === "ENTRY" && s.vars.elapsed >= 8000) {
              Object.assign(s.vars, { reason: "พบการเคลื่อนไหว ไม่มีการใส่รหัส", after: 0 });
              return "trigger";
            }
            return 0;
          },
        },

        // triggerAlarm() + sendAlert()
        { line: 62, label: "trigger", action: (s) => go(s, "ALARM", "** ALARM **", "alarmOn") },
        { line: 63, label: "alarmOn", action: (s) => s.digitalWrite(2, s.HIGH) },
        { line: 64 },
        { line: 54 },
        { line: 55 },
        { line: 56, action: (s) => { s.vars.code = s.httpPost("https://ntfy.sh/tru-esp32-x7k29q", s.vars.reason, { Title: "ESP32 Security" }); } },
        { line: 57 },
        { line: 58, action: (s) => { s.serialPrintln(`แจ้งเตือน: ${s.vars.code}`); return s.vars.after; } },

        // changeState()
        { line: 41, label: "cs", action: (s) => { s.vars.state = s.vars.next; } },
        { line: 42, action: (s) => { s.vars.stateStart = s.millis(); } },
        { line: 43, action: (s) => { s.vars.input = ""; } },
        { line: 44, action: (s) => show(s, s.vars.text) },
        { line: 45, action: (s) => s.serialPrintln(s.vars.text) },
        { line: 46, action: (s) => s.servoWrite(18, s.vars.next === "DISARMED" ? 90 : 0) },
        { line: 47, action: (s) => { if (s.vars.next !== "ALARM") s.digitalWrite(2, s.LOW); return s.vars.ret; } },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "ข้อดีหลักของการใช้ state machine ในโครงงานนี้คืออะไร",
        choices: ["ทำให้ Wi-Fi เร็วขึ้น", "แยกพฤติกรรมตามสถานะ ทำให้ตรวจและแก้ไขเงื่อนไขได้ง่าย", "ไม่ต้องใช้ไฟเลี้ยง", "ทำให้รหัสปลอดภัยโดยอัตโนมัติ"],
        answer: 1,
        explain: "แต่ละลูกศรในแผนภาพตรงกับเงื่อนไขในโค้ด จึงติดตามการทำงานได้ง่าย",
      },
      {
        type: "mcq",
        q: "PIR ตรวจพบการเคลื่อนไหวตอนอยู่สถานะ ARMED ระบบจะไปสถานะใดก่อน",
        choices: ["DISARMED", "ARMING", "ENTRY", "ALARM"],
        answer: 2,
        explain: "ENTRY ให้เวลาผู้ใช้ใส่รหัส ก่อนเข้าสู่ ALARM",
      },
      {
        type: "mcq",
        q: "เหตุใดจึงจดค่า millis() ลงใน stateStart ตอนเปลี่ยนสถานะ",
        choices: ["เพื่อใช้นับเวลาในสถานะโดยไม่บล็อกการอ่าน Keypad", "เพื่อวัดแรงดันไฟ", "เพื่อเปลี่ยนรหัส", "เพื่อเปิด Wi-Fi"],
        answer: 0,
        explain: "ถ้าใช้ delay() ยาว ๆ โปรแกรมจะอ่านปุ่มไม่ได้ระหว่างรอ",
      },
      {
        type: "mcq",
        q: "ทำไมการแจ้งเตือนในโปรแกรมนี้ไม่ส่งรัว",
        choices: ["เพราะ ntfy ไม่อนุญาตให้ส่งเกิน 1 ครั้ง", "เพราะส่งในจังหวะเปลี่ยนเข้าสู่ ALARM เพียงครั้งเดียว", "เพราะ PIR ทำงานได้ครั้งเดียว", "เพราะปิด Wi-Fi หลังส่ง"],
        answer: 1,
        explain: "การทำงานตอนเปลี่ยนสถานะช่วยให้เหตุการณ์หนึ่งทำงานเพียงครั้งเดียว",
      },
      {
        type: "tf",
        q: "ถ้า Wi-Fi ล่มในจังหวะเกิด ALARM โค้ดตัวอย่างนี้จะส่งแจ้งเตือนซ้ำให้เองเมื่อเน็ตกลับมา",
        answer: false,
        explain: "โค้ดนี้ส่งครั้งเดียว การส่งซ้ำเป็นงานต่อยอด และเป็นหนึ่งในเหตุผลที่ไม่ควรใช้เป็นระบบจริง",
      },
      {
        type: "tf",
        q: "ควรทดสอบให้ครบทุกเส้นทางในแผนภาพสถานะ รวมถึงกรณีที่ไม่ควรเกิดอะไรขึ้น",
        answer: true,
        explain: "เช่น PIR ทำงานตอนปิดระบบ ต้องไม่เกิดการแจ้งเตือน",
      },
    ],
  },
};
