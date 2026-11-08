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
];
