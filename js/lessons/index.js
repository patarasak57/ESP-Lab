// =============================================================
// ทะเบียนบทเรียน — เพิ่มบทใหม่: สร้างไฟล์ใน /js/lessons/ แล้วเพิ่ม 1 บรรทัดใน LESSONS
// ลำดับใน LESSONS = ลำดับการเรียน (ใช้กับปุ่ม "บทถัดไป →")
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
  { id: "02", file: "./02-board-tools.js" },
  { id: "03", file: "./03-ohms-law.js" },
  { id: "04", file: "./04-resistor-breadboard.js" },
  { id: "05", file: "./05-blink.js" },
  { id: "06", file: "./06-led-array.js" },
  { id: "07", file: "./07-switch.js" },
  { id: "08", file: "./08-touch.js" },
  { id: "09", file: "./09-vr-adc-pwm.js" },
  { id: "10", file: "./10-ldr.js" },
  { id: "11", file: "./11-piezo.js" },
  { id: "12", file: "./12-servo.js" },
  { id: "13", file: "./13-smart-bin.js" },
  { id: "14", file: "./14-millis.js" },
  { id: "15", file: "./15-state-machine.js" },
  { id: "16", file: "./16-lcd-i2c.js" },
  { id: "17", file: "./17-oled.js" },
  { id: "18", file: "./18-dht22.js" },
  { id: "19", file: "./19-soil.js" },
  { id: "20", file: "./20-relay.js" },
  { id: "21", file: "./21-pir.js" },
  { id: "22", file: "./22-keypad.js" },
  { id: "23", file: "./23-rfid.js" },
  { id: "24", file: "./24-wifi.js" },
  { id: "25", file: "./25-webserver.js" },
  { id: "26", file: "./26-mqtt.js" },
  { id: "27", file: "./27-notify.js" },
  { id: "28", file: "./28-google-sheets.js" },
  { id: "29", file: "./29-tcpip-basics.js" },
  { id: "30", file: "./30-tcp-socket.js" },
  { id: "31", file: "./31-udp-vs-tcp.js" },
  { id: "32", file: "./32-security.js" },
  { id: "33", file: "./33-attendance.js" },
  { id: "34", file: "./34-greenhouse.js" },
];
