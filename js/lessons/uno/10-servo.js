// ฉบับ UNO บทที่ 10 — Servo (จากบท ESP32 ที่ 12) ใช้ไลบรารี Servo ที่มากับ IDE, ขา 9, ไฟจากขา 5V
import base from "../12-servo.js";
import { adapt } from "./adapt.js";
import { unoSim } from "./sim-convert.js";

export default adapt(base, {
  id: "10",
  sim: unoSim(base.sim, { pinMap: { 13: 9 } }),
  replace: [
    ["ติดตั้งและใช้ไลบรารี ESP32Servo ได้", "ใช้ไลบรารี Servo ที่มากับ Arduino IDE ได้"],
    ["<p>ESP32 ส่งพัลส์ทุก 20 ms", "<p>บอร์ดส่งพัลส์ทุก 20 ms"],
    ["#include <ESP32Servo.h>", "#include <Servo.h>"],
    ["const int SERVO_PIN = 13;", "const int SERVO_PIN = 9;"],
    ["<code>#include</code> นำไลบรารีเข้ามาใช้ ต้องติดตั้ง ESP32Servo ใน Library Manager ก่อน",
      "<code>#include</code> นำไลบรารีเข้ามาใช้ ไลบรารี Servo มากับ Arduino IDE แล้ว ไม่ต้องติดตั้งเพิ่ม"],
    ["ใช้ขา D13 ส่งสัญญาณ", "ใช้ขา 9 ส่งสัญญาณ (ขาดิจิทัลใดก็ได้)"],
  ],
  edit(l) {
    const lib = l.principle.findIndex((b) => b.type === "html" && b.html.includes("ไลบรารี ESP32Servo"));
    l.principle[lib].html = `
        <h2>ไลบรารี Servo</h2>
        <p>Arduino IDE มีไลบรารี <strong>Servo</strong> ติดมาให้แล้ว ไม่ต้องติดตั้งเพิ่ม เพียงใส่
        <code>#include &lt;Servo.h&gt;</code> ที่บรรทัดแรก แล้วใช้งาน 3 คำสั่งหลัก:</p>
        <ul>
          <li><code>Servo myServo;</code> สร้างตัวแปรเซอร์โว</li>
          <li><code>myServo.attach(ขา, 500, 2400);</code> ผูกกับขาดิจิทัล และกำหนดความกว้างพัลส์ที่มุม 0° และ 180°</li>
          <li><code>myServo.write(มุม);</code> สั่งหมุนไปยังมุม 0–180</li>
        </ul>`;
    const power = l.principle.findIndex((b) => b.type === "callout" && b.title === "ไฟเลี้ยงเซอร์โว");
    l.principle[power].html = "<p>SG90 ต้องการไฟ 5 V และกินกระแสกระชากได้ถึง 500–700 mA ตอนเริ่มหมุน เซอร์โวขนาดเล็ก 1 ตัวต่อสายแดงที่ขา <strong>5V</strong> ของ UNO ได้ ห้ามต่อกับขาดิจิทัล ถ้าใช้หลายตัวพร้อมกันหรือแขนเซอร์โวรับน้ำหนัก ควรใช้แหล่งจ่าย 5 V แยก โดยต่อ GND ร่วมกับบอร์ด</p>";
    const flip = l.principle.findIndex((b) => b.type === "callout" && b.title === "ทำไมบทนี้กลับด้านบอร์ด");
    l.principle[flip] = { type: "callout", variant: "tip", title: "ไลบรารี Servo ยืม Timer1",
      html: "<p>บน UNO ไลบรารี Servo ใช้ตัวจับเวลา Timer1 เมื่อเรียก <code>attach()</code> แล้ว ขา 9 และ 10 จะใช้ <code>analogWrite()</code> หรี่ไฟไม่ได้ ถ้าโครงงานต้องหรี่ LED ด้วย ให้ใช้ขา PWM อื่น เช่น 5 หรือ 6</p>" };
    l.wiring.table = [
      { device: "สายแดง", pin: "ขา 5V ของ UNO", to: "ราง +", wire: "#e5484d" },
      { device: "สายดำ", pin: "ขา GND ของ UNO", to: "ราง −", wire: "#222222" },
      { device: "สายเซอร์โว น้ำตาล", pin: "GND", to: "c24 → ราง −", wire: "#6b3a1e" },
      { device: "สายเซอร์โว แดง", pin: "VCC 5 V", to: "c25 → ราง +", wire: "#d8322a" },
      { device: "สายเซอร์โว ส้ม", pin: "สัญญาณ", to: "c26 ← สายส้มจากขา 9 ของ UNO", wire: "#f08a24" },
    ];
    const q = l.quiz.questions.find((x) => x.q.includes("ควรต่อสายแดง"));
    Object.assign(q, {
      q: "ควรต่อสายแดง (ไฟเลี้ยง) ของ SG90 เข้ากับขาใดของ Arduino UNO",
      choices: ["3.3V", "5V", "ขา 9", "RESET"],
      answer: 1,
      explain: "SG90 ต้องการ 5 V ขา 5V ของ UNO จ่ายไฟจาก USB ได้พอสำหรับเซอร์โวเล็ก 1 ตัว (ขา 9 ใช้เป็นสายสัญญาณ ไม่ใช่ไฟเลี้ยง)",
    });
  },
});
