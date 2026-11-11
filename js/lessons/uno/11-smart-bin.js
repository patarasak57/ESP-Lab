// ฉบับ UNO บทที่ 11 — ถังขยะอัตโนมัติ (จากบท ESP32 ที่ 13)
// UNO ใช้ลอจิก 5 V เท่ากับ HC-SR04 จึงต่อ ECHO ตรงได้ ไม่ต้องใช้วงจรแบ่งแรงดัน • TRIG ขา 7, ECHO ขา 8, เซอร์โวขา 9
import base from "../13-smart-bin.js";
import { adapt } from "./adapt.js";
import { unoSim } from "./sim-convert.js";

const FIGURE = `
<svg viewBox="0 0 620 230" width="620" role="img" aria-label="แผนภาพการต่อ Arduino UNO กับ HC-SR04 และเซอร์โว">
  <rect x="20" y="30" width="120" height="180" rx="10" style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="1.5"/>
  <text x="80" y="56" text-anchor="middle" style="font:600 15px var(--font-sans);fill:var(--text)">UNO R3</text>
  <g style="font:12px var(--font-mono);fill:var(--text-2)" text-anchor="end">
    <text x="132" y="84">5V</text><text x="132" y="112">D7</text><text x="132" y="140">D8</text><text x="132" y="168">D9</text><text x="132" y="198">GND</text>
  </g>
  <rect x="300" y="60" width="130" height="104" rx="8" style="fill:var(--surface);stroke:var(--border-strong)" stroke-width="1.5"/>
  <text x="365" y="80" text-anchor="middle" style="font:600 13px var(--font-sans);fill:var(--text)">HC-SR04</text>
  <g style="font:11px var(--font-mono);fill:var(--text-2)"><text x="306" y="102">VCC</text><text x="306" y="120">TRIG</text><text x="306" y="138">ECHO</text><text x="306" y="156">GND</text></g>
  <rect x="470" y="150" width="130" height="58" rx="8" style="fill:var(--surface);stroke:var(--border-strong)" stroke-width="1.5"/>
  <text x="535" y="174" text-anchor="middle" style="font:600 13px var(--font-sans);fill:var(--text)">Servo SG90</text>
  <text x="535" y="194" text-anchor="middle" style="font:11px var(--font-mono);fill:var(--text-2)">GND · 5V · SIG</text>
  <g fill="none" stroke-width="2.5" stroke-linejoin="round">
    <polyline points="140,80 260,80 260,98 300,98" style="stroke:#e5484d"/>
    <polyline points="260,80 580,80 580,150" style="stroke:#e5484d"/>
    <polyline points="140,108 300,116" style="stroke:#2fa84f"/>
    <polyline points="140,136 300,134" style="stroke:#f2c21b"/>
    <polyline points="140,164 535,164 535,150" style="stroke:#f08a24"/>
    <polyline points="140,194 280,194 280,152 300,152" style="stroke:var(--text)"/>
    <polyline points="280,194 490,194 490,208" style="stroke:var(--text)"/>
  </g>
</svg>`;

export default adapt(base, {
  id: "11",
  sim: unoSim(base.sim, {
    pinMap: { 26: 7, 27: 8, 13: 9 },
    // UNO ใช้ 5 V เท่ากับ HC-SR04: เอาวงจรแบ่งแรงดันออก ต่อ ECHO ตรงเข้าขา 8
    edit(sim) {
      const c = sim.circuit;
      c.parts = c.parts.filter((p) => p.id !== "r1" && p.id !== "r2");
      c.wires = c.wires.filter((w) => w.id !== "r2g");
      c.wires.find((w) => w.id === "use").to = "a35";
    },
  }),
  replace: [
    ["ต่อวงจรแบ่งแรงดันลดสัญญาณ ECHO 5 V ให้ปลอดภัยต่อ ESP32 ได้", "ต่อ HC-SR04 และเซอร์โวเข้ากับ Arduino UNO ได้ถูกต้อง"],
    ["<li>ESP32 ส่งพัลส์", "<li>บอร์ดส่งพัลส์"],
    ["<li>ESP32 วัดความยาวพัลส์", "<li>บอร์ดวัดความยาวพัลส์"],
    ["สังเกตในการจำลอง: เมื่อถึงบรรทัด 29\n        การไฮไลต์จะกระโดดเข้าไปในฟังก์ชัน (บรรทัด 11–17) ก่อน แล้วค่อยกลับมา",
      "เมื่อโปรแกรมถึงบรรทัด 29\n        จะกระโดดเข้าไปทำบรรทัด 11–17 ในฟังก์ชันก่อน แล้วค่อยกลับมา"],
    // โค้ด
    ["#include <ESP32Servo.h>", "#include <Servo.h>"],
    ["const int TRIG_PIN = 26;", "const int TRIG_PIN = 7;"],
    ["const int ECHO_PIN = 27;", "const int ECHO_PIN = 8;"],
    ["const int SERVO_PIN = 13;", "const int SERVO_PIN = 9;"],
    ["ผูกเซอร์โวกับ D13 เหมือนบทที่ 12", "ผูกเซอร์โวกับขา 9 เหมือนบทที่ #10"],
    // แบบทดสอบ
    ["ส่งข้อมูลผ่าน Wi-Fi อัตโนมัติ", "อ่านปุ่มกดได้ตามปกติ"],
  ],
  edit(l) {
    const danger = l.principle.findIndex((b) => b.type === "callout" && b.variant === "danger");
    l.principle[danger] = { type: "callout", variant: "tip", title: "UNO ต่อขา ECHO ได้โดยตรง",
      html: "<p>HC-SR04 รุ่นมาตรฐานใช้ไฟ 5 V และขา ECHO ส่ง HIGH = 5 V ซึ่งตรงกับระดับลอจิกของ UNO จึงต่อเข้าขาดิจิทัลได้โดยตรง ไม่ต้องใช้วงจรแบ่งแรงดัน (ต่างจาก ESP32 ที่ขาทนได้แค่ 3.3 V)</p>" };
    const idea = l.principle.find((b) => b.type === "callout" && b.title === "แนวคิดต่อยอดโครงงาน");
    idea.html = `<ul style="margin:0;padding-left:1.2em">
        <li>ติดเซนเซอร์ตัวที่สองในถัง วัดว่าขยะใกล้เต็มหรือยัง แล้วเปิด LED แดงเตือน</li>
        <li>นับจำนวนครั้งที่เปิดฝา แล้วแสดงบนจอ LCD (บทที่ 14)</li>
        <li>เพิ่ม Piezo ส่งเสียง "ติ๊ด" ตอนเปิดฝา (บทที่ 9)</li>
      </ul>`;

    l.wiring.parts = ["Arduino UNO R3 + สาย USB × 1", "HC-SR04 × 1", "เซอร์โว SG90 × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 10"];
    l.wiring.table = [
      { device: "สายแดง / ดำ", pin: "ขา 5V / GND ของ UNO", to: "ราง + / ราง − ฝั่ง a (แถว 5, 6)", wire: "#e5484d" },
      { device: "สายเชื่อมราง", pin: "ราง + / − ฝั่ง a แถว 40", to: "ราง + / − ฝั่ง j แถว 40", wire: "#e5484d" },
      { device: "HC-SR04", pin: "VCC, TRIG, ECHO, GND", to: "c33, c34, c35, c36" },
      { device: "สายแดง", pin: "a33 (VCC)", to: "ราง + ฝั่ง a", wire: "#e5484d" },
      { device: "สายเขียว", pin: "ขา 7 ของ UNO", to: "a34 (TRIG)", wire: "#2fa84f" },
      { device: "สายเหลือง", pin: "ขา 8 ของ UNO", to: "a35 (ECHO) ต่อตรงได้", wire: "#f2c21b" },
      { device: "สายดำ", pin: "a36 (GND)", to: "ราง − ฝั่ง a", wire: "#222222" },
      { device: "เซอร์โว", pin: "น้ำตาล / แดง / ส้ม", to: "h24 / h25 / h26" },
      { device: "สายดำ / แดง", pin: "j24 / j25", to: "ราง − / ราง + ฝั่ง j", wire: "#222222" },
      { device: "สายส้ม", pin: "ขา 9 ของ UNO", to: "j26 (สัญญาณเซอร์โว)", wire: "#f08a24" },
    ];
    l.wiring.figure = { caption: "ภาพรวมการต่อ: HC-SR04 และเซอร์โวใช้ไฟ 5 V จากบอร์ด • TRIG → D7, ECHO → D8 (ต่อตรงได้) • สัญญาณเซอร์โว → D9", svg: FIGURE };
    l.wiring.warnings = [
      { variant: "tip", title: "เซนเซอร์รุ่น HC-SR04P ก็ใช้ได้", html: "<p>รุ่น P รองรับไฟ 3.3–5 V ต่อกับ UNO ด้วยไฟ 5 V ได้เหมือนรุ่นมาตรฐาน ระยะที่วัดได้ใกล้เคียงกัน</p>" },
      { variant: "warn", title: "บอร์ดรีเซ็ตตอนฝาเปิด", html: "<p>เซอร์โวดึงกระแสกระชากตอนเริ่มหมุน ถ้าบอร์ดรีเซ็ตเองหรือระยะที่วัดได้กระโดด ลองเปลี่ยนสายหรือพอร์ต USB หรือใช้แหล่งจ่าย 5 V แยกให้เซอร์โว โดยต่อ GND ร่วมกับบอร์ด</p>" },
      l.wiring.warnings.find((w) => w.title === "ทดสอบทีละส่วน"),
    ].filter(Boolean);

    const q = l.quiz.questions;
    const div = q.findIndex((x) => x.q.includes("1 kΩ และ 2.2 kΩ"));
    q[div] = {
      type: "mcq",
      q: "ทำไมบน Arduino UNO จึงต่อขา ECHO ของ HC-SR04 เข้าขาดิจิทัลได้โดยตรง",
      choices: ["เพราะ UNO ทำงานที่ระดับลอจิก 5 V เท่ากับเซนเซอร์", "เพราะ ECHO ส่งแรงดันแค่ 1 V", "เพราะสายจัมเปอร์มีตัวต้านทานในตัว", "ต่อตรงไม่ได้ ต้องแบ่งแรงดันเสมอ"],
      answer: 0,
      explain: "ECHO ส่ง HIGH = 5 V ซึ่งขาของ UNO รับได้ ส่วน ESP32 ทนได้แค่ 3.3 V จึงต้องแบ่งแรงดัน",
    };
    const trig = q.find((x) => x.q.startsWith("ขา TRIG"));
    Object.assign(trig, { q: "ขา TRIG ของ HC-SR04 ต่อเข้ากับขาดิจิทัลของ UNO ได้โดยตรง",
      explain: "TRIG รับสัญญาณ 5 V จาก UNO ได้ ทั้ง TRIG และ ECHO ใช้ระดับแรงดันเดียวกับบอร์ด" });
    const fn = q.find((x) => x.explain.includes("แท็บจำลอง"));
    fn.explain = "นี่คือการเรียกฟังก์ชัน: โปรแกรมกระโดดไปทำบรรทัด 11–17 แล้วนำค่าที่ return กลับมาเก็บใน cm";
  },
});
