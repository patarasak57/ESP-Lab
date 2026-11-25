// =============================================================
// ทะเบียนบทเรียน — เพิ่มบทใหม่: สร้างไฟล์ใน /js/lessons/ แล้วเพิ่ม 1 บรรทัดใน LESSONS
// ลำดับใน LESSONS = ลำดับการเรียน (ใช้กับปุ่ม "บทถัดไป →")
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
  { id: "01", file: "./01-esp32-iot.js" },
  { id: "02", file: "./02-board-tools.js", after: ["01"] },
  { id: "03", file: "./03-ohms-law.js" },
  { id: "04", file: "./04-resistor-breadboard.js", after: ["03"] },
  { id: "05", file: "./05-blink.js", after: ["02", "04"] },
  { id: "06", file: "./06-led-array.js", after: ["05"] },
  { id: "07", file: "./07-switch.js", after: ["05"] },
  { id: "08", file: "./08-touch.js", after: ["05"] },
  { id: "09", file: "./09-vr-adc-pwm.js", after: ["05"] },
  { id: "10", file: "./10-ldr.js", after: ["09"] },
  { id: "11", file: "./11-piezo.js", after: ["06"] },
  { id: "12", file: "./12-servo.js", after: ["09"] },
  { id: "13", file: "./13-smart-bin.js", after: ["07", "11", "12"] },
  { id: "14", file: "./14-millis.js", after: ["05"] },
  { id: "15", file: "./15-state-machine.js", after: ["07", "14"] },
  { id: "16", file: "./16-lcd-i2c.js", after: ["05"] },
  { id: "17", file: "./17-oled.js", after: ["16"] },
  { id: "18", file: "./18-dht22.js", after: ["14", "17"] },
  { id: "19", file: "./19-soil.js", after: ["09"] },
  { id: "20", file: "./20-relay.js", after: ["07"] },
  { id: "21", file: "./21-pir.js", after: ["14"] },
  { id: "22", file: "./22-keypad.js", after: ["07"] },
  { id: "23", file: "./23-rfid.js", after: ["16"] },
  { id: "24", file: "./24-wifi.js", after: ["14"] },
  { id: "25", file: "./25-webserver.js", after: ["05", "24"] },
  { id: "26", file: "./26-mqtt.js", after: ["18", "25"] },
  { id: "27", file: "./27-notify.js", after: ["07", "24"] },
  { id: "28", file: "./28-google-sheets.js", after: ["18", "24"] },
  { id: "29", file: "./29-tcpip-basics.js", after: ["24"] },
  { id: "30", file: "./30-tcp-socket.js", after: ["25", "29"] },
  { id: "31", file: "./31-udp-vs-tcp.js", after: ["30"] },
  { id: "32", file: "./32-security.js", after: ["15", "21", "22", "28"] },
  { id: "33", file: "./33-attendance.js", after: ["16", "23", "28"] },
  { id: "34", file: "./34-greenhouse.js", after: ["10", "19", "20", "26"] },
];
