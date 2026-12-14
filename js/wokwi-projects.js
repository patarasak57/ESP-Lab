// wokwi-projects.js — รายการโปรเจกต์ Wokwi ของฉบับ UNO (ไฟล์อยู่ใน wokwi/<dir>/)
// ใช้ในหน้า wokwi.html และปุ่ม "Wokwi" บนหน้าบทเรียน
/** รายการโปรเจกต์: dir = โฟลเดอร์ใน wokwi/, id = เลขบท UNO (ไม่มี = ตัวอย่างเซนเซอร์ที่ไม่มีบทในเว็บ), libs = ไลบรารีที่ต้องเพิ่มใน Library Manager */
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
    title: "เซนเซอร์ใน Wokwi",
    note: "ครบทุกตัวในหมวด Sensor ของ Wokwi • การ์ดที่มีเลขบทใช้โค้ดจากบทเรียน การ์ด 🔬 เป็นตัวอย่างสั้น ๆ สำหรับเซนเซอร์ที่ไม่มีบทในเว็บ",
    items: [
      { dir: "28-hc-sr04", id: "28", title: "HC-SR04 วัดระยะ", parts: "HC-SR04 (TRIG 7, ECHO 8), LED เขียว 4 / เหลือง 5 / แดง 6",
        tip: "คลิกที่ HC-SR04 ระหว่างจำลอง แล้วเลื่อนแถบระยะ" },
      { dir: "21-mq2", id: "21", title: "MQ-2 ตรวจแก๊สและควัน", parts: "MQ-2 ขา AOUT → A0, LED เขียว 5 / เหลือง 6 / แดง 7",
        tip: "MQ-2 ใน Wokwi ให้ค่าสูงกว่าของจริงมาก (400 ppm ≈ 907) ไฟล์นี้จึงปรับเกณฑ์เป็น 930 / 970 ตอนต่อจริงใช้ 300 / 500 ตามบทเรียน • คลิกเซนเซอร์แล้วเลื่อนแถบ ppm" },
      { dir: "15-dht", id: "15", title: "DHT22 วัดอุณหภูมิและความชื้น", parts: "DHT22 ขา 4, LCD 16×2 I²C ที่ A4/A5",
        libs: ["DHT sensor library", "Adafruit Unified Sensor", "LiquidCrystal I2C"],
        tip: "Wokwi มีแค่ DHT22 โค้ดจึงเป็น DHT22 ตอนต่อ DHT11 จริงให้แก้เป็น DHT11" },
      { dir: "sensor-ds18b20", title: "DS18B20 วัดอุณหภูมิ (1-Wire)", parts: "DS18B20 ขา DQ → 2, LED ขา 6 ติดเมื่อเกิน 30 °C",
        libs: ["OneWire", "DallasTemperature"],
        tip: "ของจริงต้องต่อตัวต้านทาน 4.7 kΩ จากขา DQ ไป 5V (Wokwi ไม่ต้อง) • คลิกเซนเซอร์แล้วเลื่อนแถบอุณหภูมิ" },
      { dir: "18-pir", id: "18", title: "PIR ตรวจจับการเคลื่อนไหว", parts: "PIR ขา OUT → 2, LED ขา 6",
        tip: "คลิกที่ PIR แล้วกด Simulate motion ไฟจะติด และดับหลังไม่มีการเคลื่อนไหว 5 วินาที" },
      { dir: "sensor-ntc", title: "เทอร์มิสเตอร์ NTC วัดอุณหภูมิ", parts: "NTC ขา OUT → A0, LED ขา 6 ติดเมื่อเกิน 30 °C",
        tip: "แปลงค่า ADC เป็นองศาด้วยสมการ Beta • คลิกเซนเซอร์แล้วเลื่อนแถบอุณหภูมิ" },
      { dir: "08-ldr", id: "08", title: "LDR ไฟกลางคืนอัตโนมัติ", parts: "โมดูล LDR ขา AO → A0, LED ขา 2",
        tip: "โมดูล LDR ใน Wokwi ให้ค่ามากเมื่อมืด (กลับด้านกับวงจรในบท) ไฟล์นี้จึงใช้ light > 700 แทน light < 300 • คลิกเซนเซอร์แล้วเลื่อนแถบ lux" },
      { dir: "sensor-mpu6050", title: "MPU6050 วัดความเร่งและการหมุน", parts: "MPU6050 I²C (SDA A4, SCL A5), LED ขา 6 ติดเมื่อเอียง",
        libs: ["Adafruit MPU6050", "Adafruit Unified Sensor"],
        tip: "วางนิ่ง az ≈ 9.8 m/s² (แรงโน้มถ่วง) • คลิกเซนเซอร์แล้วเลื่อนแถบความเร่ง x หรือ y ให้เกิน 0.5 g ไฟจะติด" },
      { dir: "sensor-bmp180", title: "BMP180 วัดความกดอากาศ", parts: "BMP180 I²C (SDA A4, SCL A5)",
        libs: ["Adafruit BMP085 Library"],
        tip: "ไลบรารีของ BMP085 ใช้กับ BMP180 ได้ • ความกดลดลงประมาณ 12 hPa ทุกความสูง 100 m" },
      { dir: "sensor-mfrc522", title: "MFRC522 อ่านบัตร RFID", parts: "MFRC522 SPI (SDA 10, SCK 13, MOSI 11, MISO 12, RST 9) ไฟ 3.3V, LED เขียว 5 / แดง 6",
        libs: ["MFRC522"],
        tip: "คลิกเครื่องอ่าน เลือกบัตรแล้วกด TAP บัตรสีน้ำเงิน (01 02 03 04) = ผ่าน บัตรอื่น = ไม่ผ่าน ถ้าแตะแล้วไม่ขึ้นให้รอ 2 วินาทีแล้วแตะใหม่ • ของจริงต้องต่อไฟ 3.3V ห้ามต่อ 5V" },
      { dir: "sensor-ds1307", title: "DS1307 นาฬิกาเวลาจริง", parts: "DS1307 I²C (SDA A4, SCL A5)",
        libs: ["RTClib"],
        tip: "Wokwi เริ่มที่เวลาปัจจุบันให้เอง • ชุดคิตใช้ DS1302 (บทที่ 26) ซึ่งต่อสายคนละแบบ แต่หลักการอ่านเวลาเหมือนกัน" },
    ],
  },
  {
    title: "บทเสริม",
    note: "ไม่อยู่ในแผนอบรม ใช้ทบทวนหรือให้นักศึกษาลองเพิ่ม",
    items: [
      { dir: "07-vr-adc-pwm", id: "07", title: "VR, ADC และ PWM", parts: "Potentiometer ที่ A0, LED ขา 9" },
      { dir: "17-relay", id: "17", title: "รีเลย์", parts: "โมดูลรีเลย์ขา 7 (สั่งด้วย LOW), ปุ่มกดขา 4, LED แทนหลอดไฟ",
        tip: "ตั้งรีเลย์เป็น transistor: pnp ไว้แล้ว จึงสั่งด้วย LOW เหมือนโมดูลจริง" },
    ],
  },
];

/** เลขบท UNO → โฟลเดอร์ใน wokwi/ */
export const WOKWI_BY_LESSON = Object.fromEntries(WOKWI_GROUPS.flatMap((g) => g.items.filter((p) => p.id).map((p) => [p.id, p.dir])));
