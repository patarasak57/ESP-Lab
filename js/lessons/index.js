// =============================================================
// ทะเบียนบทเรียน — เพิ่มบทใหม่: สร้างไฟล์ใน /js/lessons/ แล้วเพิ่ม 1 บรรทัดใน LESSONS
// ลำดับใน LESSONS = ลำดับการเรียน (ใช้กับปุ่ม "บทถัดไป →")
// title = ชื่อบท (ใช้ในเมนูบทเรียน ไม่ต้องโหลดไฟล์บท ต้องตรงกับ title ในไฟล์บท)
// after = บทที่แนะนำให้เรียนก่อน (เป็นคำแนะนำ ไม่ล็อก) ใส่เฉพาะบทที่ใช้ความรู้หรืออุปกรณ์โดยตรง
// =============================================================

export const CATEGORIES = [
  { id: "start",   title: "เริ่มต้น",                color: "var(--cat-start)" },
  { id: "basic",   title: "อิเล็กทรอนิกส์พื้นฐาน",   color: "var(--cat-basic)" },
  { id: "led",     title: "LED",                     color: "var(--cat-led)" },
  { id: "input",   title: "อินพุตและเซนเซอร์",       color: "var(--cat-input)" },
  { id: "sound",   title: "เสียงและมอเตอร์",         color: "var(--cat-sound)" },
  { id: "prog",    title: "เทคนิคโปรแกรม",           color: "var(--cat-prog)" },
  { id: "display", title: "จอแสดงผล",                color: "var(--cat-display)" },
  { id: "sensor",  title: "เซนเซอร์และอุปกรณ์",      color: "var(--cat-sensor)" },
  { id: "iot",     title: "Wi-Fi และ IoT",           color: "var(--cat-iot)" },
  { id: "project", title: "โครงงาน",                 color: "var(--cat-project)" },
];

export const LESSONS = [
  { id: "01", file: "./01-esp32-iot.js", title: "ESP32 และ IoT" },
  { id: "02", file: "./02-board-tools.js", title: "รู้จักบอร์ดและเครื่องมือ", after: ["01"] },
  { id: "03", file: "./03-ohms-law.js", title: "กฎของโอห์ม" },
  { id: "04", file: "./04-resistor-breadboard.js", title: "ตัวต้านทานและเบรดบอร์ด", after: ["03"] },
  { id: "05", file: "./05-blink.js", title: "ไฟกะพริบ", after: ["02", "04"] },
  { id: "06", file: "./06-led-array.js", title: "ไฟวิ่งด้วยอาร์เรย์", after: ["05"] },
  { id: "07", file: "./07-switch.js", title: "สวิตช์", after: ["05"] },
  { id: "08", file: "./08-touch.js", title: "Touch Sensor", after: ["05"] },
  { id: "09", file: "./09-vr-adc-pwm.js", title: "VR, ADC และ PWM", after: ["05"] },
  { id: "10", file: "./10-ldr.js", title: "LDR วัดแสง", after: ["09"] },
  { id: "11", file: "./11-piezo.js", title: "Piezo สร้างเสียง", after: ["06"] },
  { id: "12", file: "./12-servo.js", title: "Servo มอเตอร์", after: ["09"] },
  { id: "13", file: "./13-smart-bin.js", title: "ถังขยะอัตโนมัติ", after: ["07", "11", "12"] },
  { id: "14", file: "./14-millis.js", title: "ทำหลายงานพร้อมกันด้วย millis()", after: ["05"] },
  { id: "15", file: "./15-state-machine.js", title: "สถานะของระบบ (State machine)", after: ["07", "14"] },
  { id: "16", file: "./16-lcd-i2c.js", title: "จอ LCD 16×2 แบบ I²C", after: ["05"] },
  { id: "17", file: "./17-oled.js", title: "จอ OLED 128×64", after: ["16"] },
  { id: "18", file: "./18-dht22.js", title: "DHT22 วัดอุณหภูมิและความชื้น", after: ["14", "17"] },
  { id: "19", file: "./19-soil.js", title: "เซนเซอร์ความชื้นในดิน", after: ["09"] },
  { id: "20", file: "./20-relay.js", title: "รีเลย์ คุมอุปกรณ์กำลังสูง", after: ["07"] },
  { id: "21", file: "./21-pir.js", title: "PIR ตรวจจับการเคลื่อนไหว", after: ["14"] },
  { id: "22", file: "./22-keypad.js", title: "Keypad ใส่รหัส", after: ["07"] },
  { id: "23", file: "./23-rfid.js", title: "บัตร RFID (RC522)", after: ["16"] },
  { id: "24", file: "./24-wifi.js", title: "ต่อ Wi-Fi และดึงเวลา NTP", after: ["14"] },
  { id: "25", file: "./25-webserver.js", title: "ESP32 เป็นเว็บเซิร์ฟเวอร์", after: ["05", "24"] },
  { id: "26", file: "./26-mqtt.js", title: "MQTT และแดชบอร์ดบนมือถือ", after: ["18", "25"] },
  { id: "27", file: "./27-notify.js", title: "แจ้งเตือนเข้ามือถือ", after: ["07", "24"] },
  { id: "28", file: "./28-google-sheets.js", title: "บันทึกข้อมูลลง Google Sheets", after: ["18", "24"] },
  { id: "29", file: "./29-tcpip-basics.js", title: "พื้นฐาน TCP/IP: IP, DNS และพอร์ต", after: ["24"] },
  { id: "30", file: "./30-tcp-socket.js", title: "TCP Socket คุยกับบอร์ดโดยตรง", after: ["25", "29"] },
  { id: "31", file: "./31-udp-vs-tcp.js", title: "UDP เทียบกับ TCP", after: ["30"] },
  { id: "32", file: "./32-security.js", title: "โครงงาน: ระบบรักษาความปลอดภัย", after: ["15", "21", "22", "28"] },
  { id: "33", file: "./33-attendance.js", title: "โครงงาน: เช็กชื่อด้วยบัตร RFID", after: ["16", "23", "28"] },
  { id: "34", file: "./34-greenhouse.js", title: "โครงงานใหญ่: โรงเรือนอัจฉริยะ", after: ["10", "19", "20", "26"] },
];

// =============================================================
// ฉบับ Arduino UNO R3 (เลือกบอร์ดได้ที่แถบเมนู หรือเปิดด้วย ?board=uno)
// บทส่วนใหญ่สร้างจากบท ESP32 ด้วย js/lessons/uno/adapt.js เขียนเฉพาะจุดที่ต่าง (ขา, 5 V, ADC 10 บิต, ไลบรารี)
// ไม่มีบท Wi-Fi/IoT เพราะ UNO ไม่มี Wi-Fi
// outsideKit = อุปกรณ์หลักของบทที่ไม่มีในชุดคิตของห้องแล็บ (แสดงป้าย "อุปกรณ์นอกชุดคิต" บนการ์ดและหัวบท)
//   ชุดคิต: HC-SR04, ความชื้นดิน, น้ำฝน, ระดับน้ำ, เสียง, DHT11, LDR, SW-420, เอียง, เปลวไฟ, IR, PIR,
//   LCD 1602 I²C, Servo SG90, รีเลย์ 1 และ 2 ช่อง (+ LED ตัวต้านทาน ปุ่ม VR เบรดบอร์ด สายจัมเปอร์)
// =============================================================
export const LESSONS_UNO = [
  { id: "01", file: "./uno/01-uno-board.js", title: "รู้จักบอร์ด Arduino UNO และ IDE" },
  { id: "02", file: "./uno/02-ohms-law.js", title: "กฎของโอห์ม" },
  { id: "03", file: "./uno/03-resistor-breadboard.js", title: "ตัวต้านทานและเบรดบอร์ด", after: ["02"] },
  { id: "04", file: "./uno/04-blink.js", title: "ไฟกะพริบ", after: ["01", "03"] },
  { id: "05", file: "./uno/05-led-array.js", title: "ไฟวิ่งด้วยอาร์เรย์", after: ["04"] },
  { id: "06", file: "./uno/06-switch.js", title: "สวิตช์", after: ["04"] },
  { id: "07", file: "./uno/07-vr-adc-pwm.js", title: "VR, ADC และ PWM", after: ["04"] },
  { id: "08", file: "./uno/08-ldr.js", title: "LDR วัดแสง", after: ["07"] },
  { id: "09", file: "./uno/09-piezo.js", title: "Piezo สร้างเสียง", after: ["05"], outsideKit: "Passive buzzer" },
  { id: "10", file: "./uno/10-servo.js", title: "Servo มอเตอร์", after: ["07"] },
  { id: "11", file: "./uno/11-smart-bin.js", title: "ถังขยะอัตโนมัติ", after: ["06", "09", "10"] },
  { id: "12", file: "./uno/12-millis.js", title: "ทำหลายงานพร้อมกันด้วย millis()", after: ["04"] },
  { id: "13", file: "./uno/13-state-machine.js", title: "สถานะของระบบ (State machine)", after: ["06", "12"] },
  { id: "14", file: "./uno/14-lcd-i2c.js", title: "จอ LCD 16×2 แบบ I²C", after: ["04"] },
  { id: "15", file: "./uno/15-dht11.js", title: "DHT11 วัดอุณหภูมิและความชื้น", after: ["12", "14"] },
  { id: "16", file: "./uno/16-soil.js", title: "เซนเซอร์ความชื้นในดิน", after: ["07"] },
  { id: "17", file: "./uno/17-relay.js", title: "รีเลย์ คุมอุปกรณ์กำลังสูง", after: ["06"] },
  { id: "18", file: "./uno/18-pir.js", title: "PIR ตรวจจับการเคลื่อนไหว", after: ["12"] },
  { id: "19", file: "./uno/19-keypad.js", title: "Keypad ใส่รหัส", after: ["06"], outsideKit: "Keypad 4×4" },
  // บท 20–27: เซนเซอร์จากชุดคิต (เขียนเฉพาะฉบับ UNO ใช้ตัวช่วยใน uno/kit.js)
  { id: "20", file: "./uno/20-rain.js", title: "เซนเซอร์น้ำฝน", after: ["06", "08"] },
  { id: "21", file: "./uno/21-mq2.js", title: "MQ-2 ตรวจแก๊สและควัน", after: ["08"], outsideKit: "MQ-2" },
  { id: "22", file: "./uno/22-flame.js", title: "เซนเซอร์ตรวจจับเปลวไฟ", after: ["20"] },
  { id: "23", file: "./uno/23-sound.js", title: "เซนเซอร์เสียง ตบมือเปิดไฟ", after: ["06", "12"] },
  { id: "24", file: "./uno/24-vibration-tilt.js", title: "เซนเซอร์สั่นสะเทือนและเซนเซอร์เอียง", after: ["06", "12"] },
  { id: "25", file: "./uno/25-ir-obstacle.js", title: "อินฟราเรดหลบสิ่งกีดขวาง นับวัตถุ", after: ["06"] },
  { id: "26", file: "./uno/26-ds1302.js", title: "นาฬิกาเวลาจริง DS1302", after: ["04"], outsideKit: "DS1302" },
  { id: "27", file: "./uno/27-water-level.js", title: "เซนเซอร์วัดระดับน้ำ", after: ["16"] },
  { id: "28", file: "./uno/28-hc-sr04.js", title: "HC-SR04 วัดระยะด้วยคลื่นอัลตราโซนิก", after: ["04"] },
  { id: "29", file: "./uno/29-smart-parking.js", title: "โครงงาน: ที่จอดรถอัจฉริยะ", after: ["11", "13", "25", "28"] },
];
