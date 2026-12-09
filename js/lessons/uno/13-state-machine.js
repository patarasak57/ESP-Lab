// ฉบับ UNO บทที่ 13 — State machine (จากบท ESP32 ที่ 15)
// LED RGB ขา 9, 10, 11 แทน 25, 26, 27 • ปุ่มขา 4 • UNO ไม่ได้เสียบบนเบรดบอร์ด จึงใช้เบรดบอร์ดแผ่นเดียว
import base from "../15-state-machine.js";
import { adapt } from "./adapt.js";
import { unoSim } from "./sim-convert.js";

export default adapt(base, {
  id: "13",
  sim: unoSim(base.sim, { merge: { shift: 4 }, pinMap: { 25: 9, 26: 10, 27: 11 } }),
  replace: [
    ["const int PIN_R = 25, PIN_G = 26, PIN_B = 27;", "const int PIN_R = 9, PIN_G = 10, PIN_B = 11;"],
  ],
  edit(l) {
    l.principle = l.principle.filter((b) => !(b.type === "callout" && b.title === "ทำไมบทนี้ใช้เบรดบอร์ด 2 แผ่น"));
    l.wiring.parts = ["Arduino UNO R3 + สาย USB × 1", "LED RGB แคโทดร่วม × 1", "ตัวต้านทาน 220 Ω × 3", "ปุ่มกด 4 ขา × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 7"];
    l.wiring.table = [
      { device: "LED RGB", pin: "R / ขาร่วม (−) / G / B", to: "h22 / h23 / h24 / h25" },
      { device: "ตัวต้านทาน 220 Ω × 3", pin: "คร่อมร่องกลาง", to: "e12→f12, e13→f13, e14→f14" },
      { device: "สายแดง / เขียว / น้ำเงิน", pin: "j12 / j13 / j14", to: "j22 (R) / j24 (G) / j25 (B)", wire: "#e5484d" },
      { device: "สายดำ", pin: "j23 (ขาร่วม)", to: "ราง − ฝั่ง j", wire: "#222222" },
      { device: "สายส้ม × 3", pin: "ขา 9 / 10 / 11 ของ UNO", to: "a12 / a13 / a14", wire: "#f08a24" },
      { device: "ปุ่มกด", pin: "4 ขา", to: "คร่อมร่องกลาง ที่ e28, f28, e30, f30" },
      { device: "สายเหลือง", pin: "ขา 4 ของ UNO", to: "i28 (ขาปุ่ม)", wire: "#f2c21b" },
      { device: "สายดำ", pin: "a30 (ขาปุ่ม)", to: "ราง − ฝั่ง a", wire: "#222222" },
      { device: "สายดำ × 2", pin: "ขา GND ของ UNO (2 ขา)", to: "ราง − ฝั่ง j และ ราง − ฝั่ง a", wire: "#222222" },
    ];
    l.wiring.warnings = [
      { variant: "warn", title: "หาขายาวของ LED RGB ก่อน", html: "<p>ขายาวที่สุดคือขาร่วม (−) เรียงขาจากซ้าย: R, ขาร่วม, G, B ถ้าเป็นรุ่น <strong>แอโนดร่วม</strong> (ขาร่วมต่อ 5V) ตรรกะจะกลับด้าน: LOW = ติด</p>" },
      l.wiring.warnings.find((w) => w.title === "ตัวต้านทานแยกทุกสี"),
      { variant: "tip", title: "โมดูล LED RGB ก็ใช้ได้", html: "<p>ถ้าชุดอุปกรณ์เป็นโมดูล LED RGB ที่มีตัวต้านทานบนแผงแล้ว ต่อขา R, G, B เข้าขา 9, 10, 11 และขา − เข้า GND ได้เลย ไม่ต้องใส่ตัวต้านทานเพิ่ม</p>" },
    ].filter(Boolean);
  },
});
