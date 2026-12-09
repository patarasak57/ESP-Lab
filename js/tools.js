// รายการเครื่องมือโต้ตอบ (หน้าแรก + block type "tool" ในบทเรียน)
// ready: false = ยังไม่สร้าง → แสดงป้าย "เร็ว ๆ นี้"
// module = ชื่อไฟล์ใน /js/tools/ (มี = ฝังในบทเรียนได้, ไม่มี = แสดงเป็นลิงก์ เช่น board3d ที่หนัก)
import { BOARD } from "./board.js";

const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

export const TOOLS = [
  {
    id: "board3d", only: "esp32", title: "บอร์ด ESP32 3 มิติ", desc: "หมุนดูบอร์ด แตะขาเพื่อดูชื่อและหน้าที่",
    href: "tools/board3d.html", ready: true,
    icon: I('<path d="M12 2 3 7v10l9 5 9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>'),
  },
  {
    id: "ohm", title: "กฎของโอห์ม", desc: "ปรับ V, I, R แล้วดูผลลัพธ์ทันที",
    href: "tools/ohm.html", ready: true, module: "ohm",
    icon: I('<path d="M5 19h4v-2a7 7 0 1 1 6 0v2h4"/>'),
  },
  {
    id: "resistor", title: "อ่านแถบสีตัวต้านทาน", desc: "เลือกสีแถบ หรือสุ่มโจทย์ฝึกอ่านค่า",
    href: "tools/resistor.html", ready: true, module: "resistor",
    icon: I('<path d="M2 12h4M18 12h4"/><rect x="6" y="8" width="12" height="8" rx="3"/><path d="M9 8v8M12 8v8M15 8v8"/>'),
  },
  {
    id: "breadboard", title: "เบรดบอร์ด", desc: "ชี้รูแล้วดูว่ารูไหนต่อถึงกัน",
    href: "tools/breadboard.html", ready: true, module: "breadboard",
    icon: I('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 15h18"/><circle cx="7" cy="12" r=".6"/><circle cx="10" cy="12" r=".6"/><circle cx="13" cy="12" r=".6"/><circle cx="16" cy="12" r=".6"/>'),
  },
  {
    id: "led-r", title: "คำนวณ R ของ LED", desc: "หาค่าตัวต้านทานที่เหมาะสมที่ 3.3 V",
    href: "tools/led-resistor.html", ready: true, module: "led-r",
    icon: I('<path d="M9 3h6v8a3 3 0 0 1-6 0z"/><path d="M10 14v7M14 14v5"/><path d="M17 4l2-2M19 8h2"/>'),
  },
  {
    id: "pwm", title: "PWM และ Duty Cycle", desc: "ปรับ duty cycle แล้วดูรูปคลื่น",
    href: "tools/pwm.html", ready: true, module: "pwm",
    icon: I('<path d="M2 17h3V7h5v10h3V7h3v10h6"/>'),
  },
  {
    id: "layers", only: "esp32", title: "ชั้นข้อมูล TCP/IP", desc: "ดูข้อความถูกห่อทีละชั้นก่อนส่งออกทาง Wi-Fi",
    href: "tools/layers.html", ready: true, module: "layers",
    icon: I('<path d="M12 3 3 8l9 5 9-5z"/><path d="M3 13l9 5 9-5"/>'),
  },
  {
    id: "subnet", only: "esp32", title: "ตรวจเครือข่าย IP", desc: "ดูว่าสองอุปกรณ์อยู่เครือข่ายเดียวกันหรือไม่",
    href: "tools/subnet.html", ready: true, module: "subnet",
    icon: I('<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>'),
  },
];

/** เครื่องมือที่ใช้กับบอร์ดที่เลือก (บางตัวเป็นเรื่องของ ESP32 เท่านั้น เช่น บอร์ด 3 มิติ และเครือข่าย) */
export const boardTools = () => TOOLS.filter((t) => !t.only || t.only === BOARD);

export const getTool = (id) => TOOLS.find((t) => t.id === id);
