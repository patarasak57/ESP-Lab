// wokwi-projects.js — รายการโปรเจกต์ Wokwi ของฉบับ UNO (ไฟล์อยู่ใน wokwi/<dir>/)
// ใช้ในหน้า wokwi.html และปุ่ม "Wokwi" บนหน้าบทเรียน
/** รายการโปรเจกต์: dir = โฟลเดอร์ใน wokwi/, id = เลขบท UNO, libs = ไลบรารีที่ต้องเพิ่มใน Library Manager */
export const WOKWI_GROUPS = [
  {
    title: "วันที่ 1 · จำลองใน Wokwi",
    note: "5 บท ปูพื้นฐานไปสู่โครงงานที่จอดรถอัจฉริยะ",
    items: [
      { dir: "04-blink", id: "04", title: "ไฟกะพริบ", parts: "LED + ตัวต้านทาน 220 Ω ที่ขา 2" },
      { dir: "06-switch", id: "06", title: "สวิตช์", parts: "ปุ่มกดขา 4 (INPUT_PULLUP), LED ขา 2",
        tip: "ปุ่มใน Wokwi จำลองหน้าสัมผัสเด้ง กดครั้งเดียวอาจเห็นข้อความซ้ำ 2 รอบ ใช้สอนเรื่องสัญญาณเด้งได้เลย" },
      { dir: "10-servo", id: "10", title: "Servo", parts: "เซอร์โวขา 9", libs: ["Servo"] },
      { dir: "11-smart-bin", id: "11", title: "ถังขยะอัตโนมัติ", parts: "HC-SR04 (TRIG 7, ECHO 8), เซอร์โวขา 9", libs: ["Servo"],
        tip: "คลิกที่ HC-SR04 ระหว่างจำลอง แล้วเลื่อนแถบระยะ" },
      { dir: "13-state-machine", id: "13", title: "State machine", parts: "LED RGB แคโทดร่วมขา 9/10/11, ปุ่มกดขา 4" },
    ],
  },
  {
    title: "วันที่ 2 · โครงงาน",
    note: "ลองใน Wokwi ก่อนต่อวงจรจริง",
    items: [
      { dir: "29-smart-parking", id: "29", title: "โครงงาน: ที่จอดรถอัจฉริยะ", libs: ["Servo"],
        parts: "HC-SR04 (7, 8), เซอร์โวไม้กั้นขา 9, ปุ่มแทน IR ทางออกขา 2, LED เขียว 5 / แดง 6",
        tip: "Wokwi ไม่มีโมดูล IR จึงใช้ปุ่มสีดำแทน กดปุ่ม = มีรถออก โค้ดใช้กับโมดูล IR จริงได้โดยไม่ต้องแก้ • เลื่อนแถบระยะของ HC-SR04 ให้ต่ำกว่า 10 cm = มีรถมา" },
    ],
  },
  {
    title: "บทเสริม",
    note: "ไม่อยู่ในแผนอบรม ใช้ทบทวนหรือให้นักศึกษาลองเพิ่ม",
    items: [
      { dir: "28-hc-sr04", id: "28", title: "HC-SR04 วัดระยะ", parts: "HC-SR04 (TRIG 7, ECHO 8), LED เขียว 4 / เหลือง 5 / แดง 6" },
      { dir: "07-vr-adc-pwm", id: "07", title: "VR, ADC และ PWM", parts: "Potentiometer ที่ A0, LED ขา 9" },
      { dir: "15-dht", id: "15", title: "DHT วัดอุณหภูมิและความชื้น", parts: "DHT22 ขา 4, LCD 16×2 I²C ที่ A4/A5",
        libs: ["DHT sensor library", "Adafruit Unified Sensor", "LiquidCrystal I2C"],
        tip: "Wokwi มีแค่ DHT22 โค้ดจึงเป็น DHT22 ตอนต่อ DHT11 จริงให้แก้เป็น DHT11" },
      { dir: "17-relay", id: "17", title: "รีเลย์", parts: "โมดูลรีเลย์ขา 7 (สั่งด้วย LOW), ปุ่มกดขา 4, LED แทนหลอดไฟ",
        tip: "ตั้งรีเลย์เป็น transistor: pnp ไว้แล้ว จึงสั่งด้วย LOW เหมือนโมดูลจริง" },
    ],
  },
];

/** เลขบท UNO → โฟลเดอร์ใน wokwi/ */
export const WOKWI_BY_LESSON = Object.fromEntries(WOKWI_GROUPS.flatMap((g) => g.items.map((p) => [p.id, p.dir])));
