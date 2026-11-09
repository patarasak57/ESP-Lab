// บทที่ 33 — โครงงานเช็กชื่อด้วย RFID
const STUDENTS = { "A1 B2 C3 D4": "S001", "5E 07 9C 12": "S002", "C4 11 8A 3F": "S003" };

const show = (s, top, bottom) => {
  s.lcdClear();
  s.lcdSetCursor(0, 0);
  s.lcdPrint(top);
  s.lcdSetCursor(0, 1);
  s.lcdPrint(bottom);
};

export default {
  id: "33",
  category: "project",
  title: "โครงงาน: เช็กชื่อด้วยบัตร RFID",
  subtitle: "แตะบัตร แสดงผลบนจอ LCD และบันทึกเวลาเข้าเรียนลง Google Sheets",
  icon: "🪪",
  duration: 90,
  objectives: [
    "รวม RFID, จอ LCD และการส่งข้อมูลขึ้น Google Sheets ในโปรแกรมเดียวได้",
    "ค้นหาบัตรจากรายการ และป้องกันการบันทึกซ้ำได้",
    "จัดการกรณีบัตรไม่รู้จักและการส่งข้อมูลไม่สำเร็จได้",
    "อธิบายข้อจำกัดของบัตร RFID และการดูแลข้อมูลส่วนบุคคลได้",
  ],

  // ---------- แท็บ 1: หลักการ ----------
  principle: [
    {
      type: "html",
      html: `<h2>โจทย์ของโครงงาน</h2>
        <p>สร้างเครื่องเช็กชื่อสำหรับห้องเรียน: นักศึกษาแตะบัตร จอแสดงผลทันที และข้อมูลถูกส่งเข้า Google Sheets แนวคิดนี้มาจากระบบเช็กชื่อด้วย ESP32 และ RFID แต่ออกแบบวงจรและเขียนโค้ดใหม่สำหรับบทเรียนนี้</p>
        <h2>ขั้นตอนเมื่อแตะบัตร</h2>
        <ol>
          <li>อ่าน UID จากบัตร (บทที่ 23)</li>
          <li>ค้นหา UID ในรายการนักศึกษา</li>
          <li>ถ้าไม่พบ แสดง <code>Unknown card</code></li>
          <li>ถ้าเพิ่งเช็กชื่อไปแล้ว แสดง <code>Already checked</code> โดยไม่ส่งซ้ำ</li>
          <li>ถ้าเป็นการแตะครั้งใหม่ ส่งรหัสนักศึกษาเข้า Google Sheets (บทที่ 28)</li>
          <li>ส่งสำเร็จจึงจำเวลาไว้ ถ้าไม่สำเร็จแสดง <code>Send failed</code> เพื่อให้แตะใหม่ได้</li>
        </ol>
        <h2>เตรียม Apps Script</h2>
        <p>สร้างชีตชื่อ <code>attendance</code> แล้วใช้สคริปต์นี้ โดยขั้นตอนการ Deploy เหมือนบทที่ 28</p>
        <pre><code>const KEY = "เปลี่ยนเป็นรหัสลับของคุณ";

function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  if (data.key !== KEY) return ContentService.createTextOutput("denied");
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("attendance");
  sheet.appendRow([new Date(), data.student]);
  return ContentService.createTextOutput("ok");
}</code></pre>
        <p>ชีตเก็บเฉพาะรหัสนักศึกษา ส่วนชื่อจริงให้แยกไว้ในชีตที่ผู้สอนดูแล แล้วใช้สูตรค้นหาเมื่อจำเป็น</p>
        <h2>ลองในฉากจำลอง</h2>
        <ol>
          <li>กด ▶ รัน รอจนจอแสดง <code>Tap your card</code></li>
          <li>แตะบัตร S001 จะเห็นแถวใหม่บนสเปรดชีต</li>
          <li>แตะบัตรเดิมซ้ำ จอแสดง <code>Already checked</code> และแถวไม่เพิ่ม</li>
          <li>แตะบัตรแปลกปลอม จอแสดง UID ของบัตรนั้น</li>
          <li>ปิดเราเตอร์แล้วแตะบัตร S002 จะแสดง <code>Send failed</code> จากนั้นเปิดเราเตอร์แล้วแตะใหม่ได้</li>
        </ol>`,
    },
    {
      type: "callout",
      variant: "warn",
      title: "ข้อจำกัดของบัตร RFID",
      html: "<p>UID ของบัตรทั่วไปคัดลอกได้ และการแตะบัตรพิสูจน์เพียงว่ามีบัตรอยู่ตรงนั้น ไม่ได้พิสูจน์ว่าเป็นเจ้าของบัตร จึงเหมาะกับการเรียนรู้หรือการช่วยจดบันทึกเท่านั้น ไม่ควรใช้เป็นหลักฐานเดียวในการตัดสินผลการเรียน หรือใช้กับระบบที่ต้องยืนยันตัวตนจริง</p>",
    },
    {
      type: "callout",
      variant: "danger",
      title: "ดูแลข้อมูลส่วนบุคคล",
      html: "<p>เวลาเข้าเรียนและรหัสนักศึกษาเป็นข้อมูลส่วนบุคคล ก่อนใช้กับผู้เรียนจริงให้แจ้งวัตถุประสงค์และทำตามนโยบายของสถาบัน จำกัดสิทธิ์การเข้าถึงชีต ไม่เผยแพร่ลิงก์ และเก็บ URL กับรหัสลับใน <code>secrets.h</code> ที่อยู่ใน <code>.gitignore</code></p>",
    },
    {
      type: "callout",
      variant: "tip",
      title: "งานต่อยอด",
      html: "<ul style=\"margin:0;padding-left:1.2em\"><li>เก็บข้อมูลค้างส่งไว้ใน LittleFS แล้วส่งเมื่อเน็ตกลับมา</li><li>เพิ่มเสียงยืนยันด้วย Piezo</li><li>ใช้ NTP จากบทที่ 24 เพื่อตัดสินว่ามาสายหรือไม่</li></ul>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "RC522 + บัตร × 3", "จอ LCD 16×2 I²C × 1", "เบรดบอร์ด × 2", "สายจัมเปอร์ × 14", "บัญชี Google"],
    table: [
      { device: "RC522", pin: "SDA SCK MOSI MISO IRQ GND RST 3.3V", to: "2:h24 ถึง 2:h31 ตามลำดับ" },
      { device: "สายเหลือง", pin: "1:i12 (D5 = SS)", to: "2:j24 (SDA)", wire: "#f2c21b" },
      { device: "สายน้ำเงิน", pin: "1:i11 (D18 = SCK)", to: "2:j25 (SCK)", wire: "#2f6fd6" },
      { device: "สายเขียว", pin: "1:i5 (D23 = MOSI)", to: "2:j26 (MOSI)", wire: "#2fa84f" },
      { device: "สายม่วง", pin: "1:i10 (D19 = MISO)", to: "2:j27 (MISO)", wire: "#8e4ec6" },
      { device: "สายส้ม", pin: "1:i15 (D4)", to: "2:j30 (RST)", wire: "#f08a24" },
      { device: "สายแดง", pin: "1:i19 (3V3)", to: "2:j31 (3.3V)", wire: "#e5484d" },
      { device: "สายดำ", pin: "2:j29 (GND RC522) และ 2:e18 (GND)", to: "ราง 2:J−", wire: "#222222" },
      { device: "จอ LCD GND / VCC", pin: "1:c22 / 1:c23", to: "ราง 1:A− / 2:e19 (VIN 5 V)" },
      { device: "จอ LCD SDA / SCL", pin: "1:c24 / 1:c25", to: "D21 (1:i9) / D22 (1:i6)" },
      { device: "สายดำ", pin: "1:f18 (GND)", to: "ราง 1:A−", wire: "#222222" },
    ],
    warnings: [
      { variant: "danger", title: "RC522 ใช้ไฟ 3.3 V เท่านั้น", html: "<p>ห้ามต่อขา 3.3V ของโมดูลเข้ากับ VIN ส่วนจอ LCD ใช้ 5 V จึงต้องต่อคนละจุด ตรวจก่อนจ่ายไฟทุกครั้ง</p>" },
      { variant: "tip", title: "ใช้บัส 2 ชนิดพร้อมกันได้", html: "<p>RC522 ใช้ SPI ส่วนจอ LCD ใช้ I²C คนละขา จึงทำงานร่วมกันได้</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "rfid_attendance.ino",
    source: `// บทที่ 33: เช็กชื่อด้วย RFID และบันทึกลง Google Sheets
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

const char* WIFI_SSID = "TRU-Lab";
const char* WIFI_PASS = "esp32lab";
const char* SHEET_URL = "https://script.google.com/macros/s/รหัสของคุณ/exec";
const char* SHEET_KEY = "เปลี่ยนเป็นรหัสลับของคุณ";
const int SS_PIN = 5;
const int RST_PIN = 4;
const int LED_PIN = 2;
const unsigned long REPEAT_MS = 60000;   // กันแตะซ้ำภายใน 1 นาที

struct Student { String uid; String id; bool seen; unsigned long lastSeen; };
Student students[] = {
  {"A1 B2 C3 D4", "S001", false, 0},
  {"5E 07 9C 12", "S002", false, 0},
  {"C4 11 8A 3F", "S003", false, 0}
};
const int STUDENT_COUNT = 3;
MFRC522 rfid(SS_PIN, RST_PIN);
LiquidCrystal_I2C lcd(0x27, 16, 2);

void show(String top, String bottom) {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(top);
  lcd.setCursor(0, 1);
  lcd.print(bottom);
}

String readUid() {
  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) uid += "0";
    uid += String(rfid.uid.uidByte[i], HEX);
    if (i < rfid.uid.size - 1) uid += " ";
  }
  uid.toUpperCase();
  return uid;
}

int findStudent(String uid) {
  for (int i = 0; i < STUDENT_COUNT; i++) {
    if (students[i].uid == uid) return i;
  }
  return -1;
}

bool sendAttendance(String id) {
  if (WiFi.status() != WL_CONNECTED) return false;
  String json = "{\\"key\\":\\"" + String(SHEET_KEY) + "\\",\\"student\\":\\"" + id + "\\"}";
  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient http;
  http.begin(client, SHEET_URL);
  http.addHeader("Content-Type", "application/json");
  int code = http.POST(json);
  http.end();
  return code == 200 || code == 302;
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  SPI.begin();
  rfid.PCD_Init();
  lcd.init();
  lcd.backlight();
  show("Wi-Fi...", "");
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  show("Tap your card", "");
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;
  String uid = readUid();
  rfid.PICC_HaltA();
  Serial.println("UID: " + uid);
  int i = findStudent(uid);
  if (i < 0) {
    show("Unknown card", uid);
  } else if (students[i].seen && millis() - students[i].lastSeen < REPEAT_MS) {
    show(students[i].id, "Already checked");
  } else if (sendAttendance(students[i].id)) {
    students[i].seen = true;
    students[i].lastSeen = millis();
    show(students[i].id, "Checked in");
    digitalWrite(LED_PIN, HIGH);
    delay(300);
    digitalWrite(LED_PIN, LOW);
  } else {
    show(students[i].id, "Send failed");
  }
  delay(1500);
  show("Tap your card", "");
}`,
    notes: {
      17: "ค่าทดลอง งานจริงอาจกำหนดตามคาบเรียน",
      19: "<code>struct</code> รวมข้อมูลของนักศึกษา 1 คนไว้ด้วยกัน",
      21: "ใช้รหัสแทนชื่อจริง เพื่อลดข้อมูลส่วนบุคคลบนบอร์ด",
      49: "วนค้นหา UID ในรายการ คืนตำแหน่งที่พบ หรือ −1 ถ้าไม่พบ",
      57: "สร้าง JSON ตามที่ Apps Script คาดไว้",
      65: "Apps Script มักตอบ 302 หลังรับข้อมูล (บทที่ 28)",
      82: "ถ้าไม่มีบัตรใหม่ก็จบรอบทันที",
      84: "สั่งให้บัตรหยุดสื่อสาร เพื่อไม่ให้อ่านซ้ำระหว่างบัตรยังวางอยู่",
      89: "<code>seen</code> แยกกรณียังไม่เคยแตะ ออกจากกรณีเพิ่งแตะไปแล้ว",
      93: "จดเวลาเฉพาะเมื่อส่งสำเร็จ ถ้าส่งไม่ได้จึงแตะใหม่ได้ทันที",
      101: "หน่วงให้อ่านข้อความทัน ระหว่างนี้โปรแกรมจะไม่อ่านบัตร",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [14, 240, 285], target: [14, 16, 16] },
    net: true,
    watch: [2],
    phone: {
      app: "sheet",
      title: "attendance",
      columns: ["เวลา", "รหัส"],
      toRow: (req) => [new Date().toLocaleTimeString("th-TH", { hour12: false }), JSON.parse(req.body).student],
    },
    inputs: [
      {
        type: "cards", part: "rc", cards: [
          { label: "บัตร S001", uid: "A1 B2 C3 D4", color: "#2f6fd6" },
          { label: "บัตร S002", uid: "5E 07 9C 12", color: "#2fa84f" },
          { label: "บัตร S003", uid: "C4 11 8A 3F", color: "#8e4ec6" },
          { label: "บัตรแปลกปลอม", uid: "FF 00 AB 77", color: "#d8322a" },
        ],
      },
      { type: "toggle", label: "🔌 ปิดเราเตอร์", toNet: (on) => ({ routerOn: !on }) },
    ],
    circuit: {
      breadboard: { rows: 34, count: 2 },
      board: { row: 5 },
      parts: [
        { id: "router", type: "router", cloud: true, at: { row: 12, back: 50 } },
        { id: "lcd", type: "lcd", pins: ["1:c22", "1:c23", "1:c24", "1:c25"] },
        { id: "rc", type: "rc522", pins: ["2:h24", "2:h25", "2:h26", "2:h27", "2:h28", "2:h29", "2:h30", "2:h31"], at: { row: 27, front: 44 } },
      ],
      wires: [
        { id: "ss", from: "1:i12", to: "2:j24", color: "yellow", height: 8 },
        { id: "sck", from: "1:i11", to: "2:j25", color: "blue", height: 11 },
        { id: "mosi", from: "1:i5", to: "2:j26", color: "green", height: 16 },
        { id: "miso", from: "1:i10", to: "2:j27", color: "purple", height: 13 },
        { id: "rst", from: "1:i15", to: "2:j30", color: "orange", height: 9 },
        { id: "v3", from: "1:i19", to: "2:j31", color: "red", height: 7 },
        { id: "g3", from: "2:j29", to: "2:J-:29", color: "black" },
        { id: "g2", from: "2:e18", to: "2:J-:18", color: "black", height: 6 },
        { id: "g1", from: "1:f18", to: "1:A-:18", color: "black", height: 10 },
        { id: "lg", from: "1:a22", to: "1:A-:22", color: "black" },
        { id: "lv", from: "2:e19", to: "1:a23", color: "red", height: 18 },
        { id: "sda", from: "1:i9", to: "1:a24", color: "blue", height: 8 },
        { id: "scl", from: "1:i6", to: "1:a25", color: "yellow", height: 12 },
      ],
    },
    labels: { pins: ["R4", "R1", "R7", "R10"], parts: { rc: "RC522", lcd: "LCD" } },
    script: {
      lineTime: 2,
      setup: [
        { line: 69, action: (s) => { s.serialBegin(115200); s.vars.seen = {}; } },
        { line: 70, action: (s) => s.pinMode(2, s.OUTPUT) },
        { line: 71 },
        { line: 72 },
        { line: 73, action: (s) => s.lcdInit() },
        { line: 74, action: (s) => s.lcdBacklight(true) },
        { line: 75, action: (s) => show(s, "Wi-Fi...", "") },
        { line: 76, action: (s) => s.wifiBegin("TRU-Lab") },
        { line: 77, label: "w", delay: 500, action: (s) => (s.wifiConnected() ? null : "w") },
        { line: 78, action: (s) => show(s, "Tap your card", "") },
      ],
      loop: [
        { line: 82, action: (s) => { s.wifiStatus(); return s.rfidNewCard() ? null : 0; } },
        { line: 83, action: (s) => { s.vars.uid = s.rfidReadUid(); } },
        { line: 84 },
        { line: 85, action: (s) => s.serialPrintln(`UID: ${s.vars.uid}`) },
        { line: 86, action: (s) => { s.vars.id = STUDENTS[s.vars.uid] ?? null; } },
        { line: 87, action: (s) => (s.vars.id ? "known" : null) },
        { line: 88, action: (s) => { show(s, "Unknown card", s.vars.uid); return "hold"; } },
        {
          line: 89,
          label: "known",
          action: (s) => {
            const last = s.vars.seen[s.vars.id];
            return last !== undefined && s.millis() - last < 60000 ? null : "send";
          },
        },
        { line: 90, action: (s) => { show(s, s.vars.id, "Already checked"); return "hold"; } },
        { line: 91, label: "send", action: (s) => (s.wifiConnected() ? null : "failed") },
        { line: 57 },
        { line: 61 },
        { line: 62 },
        { line: 63, action: (s) => { s.vars.code = s.httpPost("https://script.google.com/macros/s/ID/exec", JSON.stringify({ key: "***", student: s.vars.id }), { "Content-Type": "application/json" }, 302); } },
        { line: 64 },
        { line: 65, action: (s) => (s.vars.code === 200 || s.vars.code === 302 ? null : "failed") },
        { line: 92 },
        { line: 93, action: (s) => { s.vars.seen[s.vars.id] = s.millis(); } },
        { line: 94, action: (s) => show(s, s.vars.id, "Checked in") },
        { line: 95, action: (s) => s.digitalWrite(2, s.HIGH) },
        { line: 96, delay: 300 },
        { line: 97, action: (s) => { s.digitalWrite(2, s.LOW); return "hold"; } },
        { line: 99, label: "failed", action: (s) => show(s, s.vars.id, "Send failed") },
        { line: 101, label: "hold", delay: 1500 },
        { line: 102, action: (s) => { show(s, "Tap your card", ""); return 0; } },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "findStudent() คืนค่า −1 ควรตีความอย่างไร",
        choices: ["บัตรนี้ไม่อยู่ในรายการ", "เช็กชื่อสำเร็จแล้ว", "Wi-Fi หลุด", "จอ LCD เสีย"],
        answer: 0,
        explain: "ค่า −1 ใช้แทนการไม่พบ เพราะตำแหน่งในอาร์เรย์เริ่มที่ 0",
      },
      {
        type: "mcq",
        q: "เหตุใดจึงจดเวลาการเช็กชื่อเฉพาะเมื่อส่งข้อมูลสำเร็จ",
        choices: ["เพื่อให้แตะใหม่ได้เมื่อการส่งล้มเหลว", "เพื่อให้จอสว่างขึ้น", "เพื่อเปลี่ยน UID ของบัตร", "เพื่อประหยัดไฟ RC522"],
        answer: 0,
        explain: "ถ้าจดเวลาแม้ส่งไม่ได้ ผู้เรียนจะถูกกันไม่ให้แตะใหม่ทั้งที่ยังไม่มีข้อมูลในชีต",
      },
      {
        type: "mcq",
        q: "RC522 และจอ LCD I²C ในวงจรนี้ใช้ไฟอย่างไร",
        choices: ["ทั้งคู่ 5 V", "ทั้งคู่ 3.3 V", "RC522 3.3 V ส่วนจอ LCD 5 V", "RC522 5 V ส่วนจอ LCD 3.3 V"],
        answer: 2,
        explain: "RC522 เสียหายได้ถ้าจ่าย 5 V ส่วนจอ LCD ต้องใช้ 5 V จึงจะแสดงผลชัด",
      },
      {
        type: "mcq",
        q: "ข้อใดเป็นการดูแลข้อมูลการเข้าเรียนที่เหมาะสม",
        choices: ["แชร์ลิงก์ชีตแบบสาธารณะ", "จำกัดสิทธิ์การเข้าถึง และแจ้งวัตถุประสงค์การเก็บข้อมูล", "ใส่รหัสลับใน README บน GitHub", "โพสต์รายชื่อผู้ขาดเรียนในกลุ่มสาธารณะ"],
        answer: 1,
        explain: "ข้อมูลนี้เป็นข้อมูลส่วนบุคคล ควรเก็บเท่าที่จำเป็นและจำกัดผู้เข้าถึง",
      },
      {
        type: "tf",
        q: "การแตะบัตรพิสูจน์ได้แน่นอนว่าเจ้าของบัตรอยู่ในห้องจริง",
        answer: false,
        explain: "ผู้อื่นอาจแตะแทน และ UID ของบัตรทั่วไปคัดลอกได้",
      },
      {
        type: "tf",
        q: "ถ้าแตะบัตรเดิมซ้ำภายในเวลาที่กำหนด โปรแกรมนี้จะไม่เพิ่มแถวใหม่ในชีต",
        answer: true,
        explain: "ตรวจเวลาล่าสุดก่อนส่ง และแสดง Already checked แทน",
      },
    ],
  },
};
