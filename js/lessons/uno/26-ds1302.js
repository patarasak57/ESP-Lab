// ฉบับ UNO บทที่ 26 — นาฬิกาเวลาจริง DS1302 ตั้งเวลาเปิดอุปกรณ์ (บทใหม่สำหรับชุดเซนเซอร์)
// CLK → ขา 5, DAT → ขา 4, RST → ขา 2, LED แทนปั๊มขา 7
import { kitCircuit, lineFinder, KIT_CAMERA } from "./kit.js";

const SOURCE = `// บทที่ 26: นาฬิกา DS1302 ตั้งเวลารดน้ำ
#include <ThreeWire.h>
#include <RtcDS1302.h>

ThreeWire myWire(4, 5, 2);          // DAT, CLK, RST
RtcDS1302<ThreeWire> rtc(myWire);
const int PUMP_LED = 7;             // LED แทนปั๊มน้ำ
const int WATER_HOUR = 7;           // รดน้ำเวลา 07:00
const int WATER_SEC = 10;           // นาน 10 วินาที (สาธิต)

void setup() {
  Serial.begin(115200);
  pinMode(PUMP_LED, OUTPUT);
  rtc.Begin();
  if (rtc.GetIsWriteProtected()) rtc.SetIsWriteProtected(false);
  if (!rtc.GetIsRunning()) rtc.SetIsRunning(true);
  if (!rtc.IsDateTimeValid()) rtc.SetDateTime(RtcDateTime(__DATE__, __TIME__));
}

void loop() {
  RtcDateTime now = rtc.GetDateTime();
  char buf[9];
  sprintf(buf, "%02d:%02d:%02d", now.Hour(), now.Minute(), now.Second());
  Serial.println(buf);
  bool watering = now.Hour() == WATER_HOUR && now.Minute() == 0 && now.Second() < WATER_SEC;
  digitalWrite(PUMP_LED, watering);
  delay(1000);
}`;
const L = lineFinder(SOURCE);

const { circuit, wiringTable } = kitCircuit({
  modules: [{ id: "rtc", variant: "rtc", name: "โมดูล DS1302", row: 20,
    pinNames: ["VCC", "GND", "CLK", "DAT", "RST"], pins: ["5V", "GND2", "D5", "D4", "D2"] }],
  leds: [{ id: "led", pin: 7, row: 13, color: "blue" }],
});

// ในการจำลอง นาฬิกาเริ่มที่ 06:59:50 เพื่อให้เห็นการรดน้ำตอน 07:00:00 ภายใน 10 วินาที
const START = 6 * 3600 + 59 * 60 + 50;
const pad = (n) => String(n).padStart(2, "0");

export default {
  id: "26",
  board: "uno",
  category: "sensor",
  title: "นาฬิกาเวลาจริง DS1302",
  subtitle: "อ่านวันเวลาจากโมดูลที่มีถ่านสำรอง แล้วสั่งเปิดอุปกรณ์ตามเวลาที่ตั้งไว้",
  icon: "⏰",
  duration: 50,
  objectives: [
    "อธิบายความแตกต่างระหว่าง millis() กับนาฬิกาเวลาจริง (RTC) ได้",
    "ติดตั้งไลบรารีและต่อโมดูล DS1302 แบบ 3 สายได้",
    "ตั้งเวลาเริ่มต้นจากเวลาคอมไพล์ และอ่านชั่วโมง นาที วินาทีได้",
    "จัดรูปแบบเวลาด้วย sprintf() และสั่งงานตามช่วงเวลาได้",
  ],

  principle: [
    {
      type: "html",
      html: `
        <h2>ทำไม millis() ไม่พอ</h2>
        <p><code>millis()</code> นับเวลาตั้งแต่บอร์ดเริ่มทำงาน ไม่รู้ว่าตอนนี้กี่โมง และ <strong>เริ่มนับใหม่ที่ 0 ทุกครั้งที่ไฟดับหรือกด RESET</strong>
        งานที่ต้องทำตามเวลาจริง เช่น รดน้ำ 07:00 ทุกวัน บันทึกข้อมูลพร้อมวันเวลา หรือเปิดไฟหน้าร้านตามเวลา
        จึงต้องใช้ <strong>RTC (Real-Time Clock)</strong></p>
        <h2>โมดูล DS1302</h2>
        <ul>
          <li>ชิป <strong>DS1302</strong> นับวินาที นาที ชั่วโมง วัน เดือน ปี (รู้จักปีอธิกสุรทินเอง) ด้วย <strong>คริสตัล 32.768 kHz</strong></li>
          <li>มี <strong>ถ่าน CR2032</strong> สำรอง ถอดสาย USB แล้วนาฬิกายังเดินต่อได้หลายปี</li>
          <li>สื่อสารด้วยสาย 3 เส้น: <strong>CLK</strong> (จังหวะ), <strong>DAT</strong> (ข้อมูล รับส่งสองทาง), <strong>RST</strong> (เปิดการสื่อสาร บางรุ่นเขียน CE)</li>
          <li>คลาดเคลื่อนได้ประมาณ 1–2 นาทีต่อเดือนตามคุณภาพคริสตัลและอุณหภูมิ ถ้าต้องการแม่นกว่านี้ใช้ DS3231</li>
        </ul>
        <h2>ตั้งเวลาครั้งแรก</h2>
        <p><code>__DATE__</code> และ <code>__TIME__</code> คือวันเวลาที่ <strong>คอมพิวเตอร์คอมไพล์โปรแกรม</strong>
        โปรแกรมตั้งเวลาจากค่านี้เฉพาะเมื่อชิปยังไม่มีเวลาที่ถูกต้อง (ใส่ถ่านใหม่หรือเพิ่งซื้อ) ครั้งต่อไปจะอ่านเวลาที่เดินต่อเนื่องจากชิปเอง
        เวลาจะช้ากว่าจริงไม่กี่วินาที เท่ากับเวลาที่ใช้อัปโหลด</p>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "ติดตั้งไลบรารี",
      html: "<p>Arduino IDE → <strong>Library Manager</strong> → ค้นหา <code>Rtc by Makuna</code> แล้วกด Install ไลบรารีนี้มีทั้ง <code>ThreeWire.h</code> และ <code>RtcDS1302.h</code></p>",
    },
  ],

  wiring: {
    parts: ["Arduino UNO R3 + สาย USB × 1", "โมดูล DS1302 พร้อมถ่าน CR2032 × 1", "LED น้ำเงิน (แทนปั๊มน้ำ) × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์"],
    table: wiringTable,
    warnings: [
      { variant: "warn", title: "ลำดับขาในโค้ดคือ DAT, CLK, RST", html: "<p><code>ThreeWire myWire(4, 5, 2)</code> ใส่ขา <strong>DAT ก่อน CLK</strong> ถ้าสลับกันจะอ่านได้เวลาผิดหรือ 00:00:00 ตลอด ตรวจให้ตรงกับสายที่ต่อจริง</p>" },
      { variant: "tip", title: "เวลาเพี้ยนหลังถอดสาย", html: "<p>ตรวจว่าใส่ถ่าน CR2032 และขั้ว + หันขึ้น ถ้าถ่านหมด ทุกครั้งที่จ่ายไฟใหม่ชิปจะเริ่มจากเวลาผิด และ IsDateTimeValid() จะเป็น false</p>" },
    ],
  },

  code: {
    filename: "rtc_watering.ino",
    source: SOURCE,
    notes: {
      [L("#include <ThreeWire.h>")]: "ไลบรารีสื่อสารแบบ 3 สาย (มากับไลบรารี Rtc by Makuna)",
      [L("ThreeWire myWire")]: "บอกว่าสาย DAT, CLK, RST ต่อขา 4, 5, 2 ตามลำดับ",
      [L("RtcDS1302<ThreeWire> rtc")]: "สร้างตัวแปร rtc สำหรับคุยกับชิป DS1302 ผ่านสาย 3 เส้นข้างบน",
      [L("rtc.Begin()")]: "เริ่มต้นการสื่อสาร",
      [L("GetIsWriteProtected")]: "ชิปบางตัวมาแบบห้ามเขียน ต้องปลดก่อนจึงตั้งเวลาได้",
      [L("GetIsRunning")]: "ถ้านาฬิกาหยุดเดิน (เช่น ถ่านเพิ่งใส่) สั่งให้เดิน",
      [L("IsDateTimeValid")]: "ตั้งเวลาจากเวลาคอมไพล์เฉพาะเมื่อเวลาในชิปยังใช้ไม่ได้ จึงไม่ทับเวลาที่เดินถูกอยู่แล้ว",
      [L("RtcDateTime now")]: "อ่านวันเวลาปัจจุบันจากชิปทั้งชุด",
      [L("char buf[9]")]: "ที่เก็บข้อความ \"07:00:05\" ยาว 8 ตัวอักษร + ตัวปิดท้าย 1 = 9",
      [L("sprintf")]: "<code>%02d</code> = เลขจำนวนเต็มกว้าง 2 หลัก เติม 0 ข้างหน้า 7 จึงกลายเป็น 07",
      [L("bool watering")]: "รดน้ำเมื่อเป็นชั่วโมง 7 นาทีที่ 0 และวินาทีน้อยกว่า 10 เงื่อนไขเป็นเท็จเองเมื่อพ้นช่วง ไม่ต้องจำสถานะ",
      [L("delay(1000)")]: "แสดงเวลาวินาทีละครั้ง",
    },
  },

  sim: {
    camera: KIT_CAMERA,
    watch: [7],
    circuit,
    labels: { pins: ["D2", "D4", "D5", "D7", "5V"], parts: { rtc: "DS1302", led: "ปั๊ม (LED)" } },
    script: {
      setup: [
        { line: L("Serial.begin"), action: (s) => s.serialBegin(115200) },
        { line: L("pinMode(PUMP_LED"), action: (s) => s.pinMode(7, s.OUTPUT) },
        { line: L("rtc.Begin()") },
        { line: L("GetIsWriteProtected") },
        { line: L("GetIsRunning") },
        { line: L("IsDateTimeValid") },
      ],
      loop: [
        { line: L("RtcDateTime now"), action: (s) => { s.vars.t = (START + Math.floor(s.millis() / 1000)) % 86400; } },
        { line: L("char buf[9]") },
        { line: L("sprintf"), action: (s) => {
          const t = s.vars.t;
          s.vars.h = Math.floor(t / 3600); s.vars.m = Math.floor(t / 60) % 60; s.vars.sec = t % 60;
          s.vars.buf = `${pad(s.vars.h)}:${pad(s.vars.m)}:${pad(s.vars.sec)}`;
        } },
        { line: L("Serial.println(buf)"), action: (s) => s.serialPrintln(s.vars.buf) },
        { line: L("bool watering"), action: (s) => { s.vars.w = s.vars.h === 7 && s.vars.m === 0 && s.vars.sec < 10; } },
        { line: L("digitalWrite(PUMP_LED"), action: (s) => s.digitalWrite(7, s.vars.w ? s.HIGH : s.LOW) },
        { line: L("delay(1000)"), delay: 1000 },
      ],
    },
  },

  quiz: {
    questions: [
      { type: "mcq", q: "เหตุใดงานรดน้ำตอน 07:00 ทุกวันจึงใช้ millis() อย่างเดียวไม่ได้",
        choices: ["millis() ไม่รู้เวลาจริงและเริ่มนับใหม่เมื่อไฟดับ", "millis() นับได้แค่ 1 นาที", "millis() ใช้กับ LED ไม่ได้", "millis() ทำให้บอร์ดร้อน"], answer: 0,
        explain: "millis() นับจากตอนบอร์ดเริ่มทำงาน ไม่ใช่เวลาตามนาฬิกา" },
      { type: "mcq", q: "ถ่าน CR2032 บนโมดูล DS1302 มีไว้ทำอะไร",
        choices: ["ให้นาฬิกาเดินต่อเมื่อถอดไฟเลี้ยง", "จ่ายไฟให้ UNO", "เพิ่มความเร็วการสื่อสาร", "ขับ LED"], answer: 0,
        explain: "ถ่านสำรองเลี้ยงชิปนาฬิกา เวลาจึงไม่หายเมื่อถอดสาย USB" },
      { type: "tf", q: "ThreeWire myWire(4, 5, 2); หมายถึง DAT = ขา 4, CLK = ขา 5, RST = ขา 2", answer: true,
        explain: "ลำดับพารามิเตอร์ของ ThreeWire คือ DAT (IO), CLK, RST (CE)" },
      { type: "mcq", q: "sprintf(buf, \"%02d\", 7); จะได้ข้อความใด",
        choices: ["7", "07", "70", "007"], answer: 1,
        explain: "%02d คือเลขกว้าง 2 หลัก เติม 0 ด้านหน้าให้ครบ" },
      { type: "mcq", q: "__DATE__ และ __TIME__ คือเวลาอะไร",
        choices: ["เวลาที่คอมไพล์โปรแกรมบนคอมพิวเตอร์", "เวลาปัจจุบันจากอินเทอร์เน็ต", "เวลาที่กดปุ่ม RESET", "เวลาที่ถ่านหมด"], answer: 0,
        explain: "คอมไพเลอร์แทนค่าเป็นวันเวลาตอนคอมไพล์ จึงใช้ตั้งเวลาเริ่มต้นได้" },
      { type: "tf", q: "ควรเรียก rtc.SetDateTime() ทุกครั้งใน setup() เพื่อให้เวลาถูกเสมอ", answer: false,
        explain: "ถ้าตั้งทุกครั้ง เมื่อบอร์ดรีเซ็ตเวลาจะย้อนกลับไปเป็นเวลาคอมไพล์ ควรตั้งเฉพาะเมื่อเวลาในชิปใช้ไม่ได้" },
    ],
  },
};
