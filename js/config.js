// ตั้งค่ากลางของเว็บ — เปลี่ยนชื่อเว็บ/สถาบันได้ที่นี่ที่เดียว
export const SITE = {
  name: "TRU ESP32 Lab",
  tagline: "เรียน ESP32 แบบลงมือทำ ผ่านโมเดล 3 มิติและการจำลองวงจร",
  institution: "",           // เช่น "มหาวิทยาลัยราชภัฏ..."
  storagePrefix: "esp32lab", // prefix ของ key ใน localStorage
  passPercent: 70,           // เกณฑ์ผ่านแบบทดสอบ (%)
  lockLessons: false,         // true = ต้องผ่านแบบทดสอบบทก่อนหน้าจึงเปิดบทถัดไปได้
  printAnswerKey: false,      // true = หน้าเอกสาร PDF มีตัวเลือก "แนบเฉลย" (เช่น ทำเอกสารสำหรับงานอบรม)
};

// ลำดับและชื่อแท็บในหน้าบทเรียน (ทุกบทเรียงเหมือนกัน)
export const LESSON_TABS = [
  { id: "principle", emoji: "💡", label: "เข้าใจหลักการ", short: "หลักการ" },
  { id: "wiring",    emoji: "🔌", label: "ต่อวงจร",       short: "ต่อวงจร" },
  { id: "code",      emoji: "⌨️", label: "อ่านโค้ด",       short: "โค้ด" },
  { id: "sim",       emoji: "🧊", label: "จำลอง 3 มิติ",   short: "3 มิติ" },
  { id: "quiz",      emoji: "📝", label: "ทดสอบ",         short: "ทดสอบ" },
];
