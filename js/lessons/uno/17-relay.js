// ฉบับ UNO บทที่ 17 — รีเลย์ (จากบท ESP32 ที่ 20) รีเลย์ขา 7, ปุ่มขา 4, ไฟเลี้ยงโมดูลจากขา 5V
import base from "../20-relay.js";
import { adapt } from "./adapt.js";
import { unoSim } from "./sim-convert.js";

export default adapt(base, {
  id: "17",
  sim: unoSim(base.sim, { merge: { shift: 3 }, pinMap: { 26: 7 } }),
  replace: [
    ["ใช้ขา GPIO สั่งเปิด–ปิด", "ใช้ขาดิจิทัลสั่งเปิด–ปิด"],
    ["ขา GPIO จ่ายได้เพียงราว 3.3 V และ 20 mA แค่พอขับ LED", "ขาดิจิทัลของ UNO จ่ายได้เพียง 5 V และราว 20 mA (สูงสุด 40 mA) แค่พอขับ LED"],
    ["ฝั่งซ้าย: ESP32 สั่งคอยล์", "ฝั่งซ้าย: Arduino สั่งคอยล์"],
    [">IN (GPIO)</text>", ">IN (D7)</text>"],
    ["ไม่ไหลเข้า ESP32</text>", "ไม่ไหลเข้า Arduino</text>"],
    ["const int RELAY_PIN = 26;", "const int RELAY_PIN = 7; "],
    ["เพราะขา GPIO จ่ายได้แค่ราว 3.3 V 20 mA ปั๊มต้องการมากกว่านั้นมาก", "เพราะขาดิจิทัลจ่ายได้แค่ 5 V ราว 20 mA ปั๊มต้องการมากกว่านั้นมาก"],
    ["เพราะปั๊มใช้ Wi-Fi", "เพราะปั๊มต้องใช้สัญญาณ PWM"],
  ],
  edit(l) {
    const i = l.principle.findIndex((b) => b.type === "callout" && b.title === "โมดูล 5 V กับสัญญาณ 3.3 V");
    if (i >= 0) l.principle[i] = { type: "callout", variant: "tip", title: "โมดูลรีเลย์ 5 V เข้ากับ UNO พอดี",
      html: "<p>UNO ส่งสัญญาณ HIGH = 5 V ตรงกับที่โมดูลรีเลย์ 5 V ต้องการ จึงสั่งเปิด–ปิดได้แน่นอน (บน ESP32 ที่ให้ HIGH แค่ 3.3 V โมดูลบางรุ่นปิดไม่สนิท) ถ้าโมดูลมีจัมเปอร์ JD-VCC ให้คงจัมเปอร์ไว้เมื่อเลี้ยงด้วยขา 5V ของบอร์ด</p>" };
    // ชุดคิตของห้องแล็บมีทั้งโมดูล 1 ช่องและ 2 ช่อง → ต่อยอดคุมโหลด 2 ตัว
    l.principle.push({
      type: "html",
      html: `
        <h2>ต่อยอด: โมดูลรีเลย์ 2 ช่อง</h2>
        <p>โมดูล 2 ช่องคือรีเลย์ 2 ตัวบนแผ่นเดียว ใช้ไฟเลี้ยงร่วมกัน แต่แต่ละช่องมีขาสั่งและขั้ว COM/NO/NC ของตัวเอง
        จึงคุมโหลดได้ 2 ตัวแยกกัน เช่น ปั๊มน้ำกับพัดลมในโรงเรือน</p>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>ขาบนโมดูล</th><th>ต่อกับ UNO</th><th>หน้าที่</th></tr></thead>
          <tbody>
            <tr><td>VCC</td><td>5V</td><td>ไฟเลี้ยงคอยล์ทั้งสองช่อง</td></tr>
            <tr><td>GND</td><td>GND</td><td>กราวด์</td></tr>
            <tr><td>IN1</td><td>ขา 7</td><td>สั่งช่องที่ 1 (เช่น ปั๊ม)</td></tr>
            <tr><td>IN2</td><td>ขา 8</td><td>สั่งช่องที่ 2 (เช่น พัดลม)</td></tr>
          </tbody>
        </table></div>
        <p style="margin-top:14px">ใช้หลักการเดิมทุกอย่าง: active LOW, ตั้งค่า HIGH ก่อน <code>pinMode()</code> และแยกวงจรโหลดของแต่ละช่อง ตัวอย่างการตั้งค่า:</p>
        <pre><code>const int RELAY1 = 7;   // ช่อง 1: ปั๊ม
const int RELAY2 = 8;   // ช่อง 2: พัดลม

void setup() {
  digitalWrite(RELAY1, HIGH);   // ปิดทั้งสองช่องก่อน (active LOW)
  digitalWrite(RELAY2, HIGH);
  pinMode(RELAY1, OUTPUT);
  pinMode(RELAY2, OUTPUT);
}

void loop() {
  digitalWrite(RELAY1, LOW);    // เปิดปั๊ม
  delay(3000);
  digitalWrite(RELAY1, HIGH);   // ปิดปั๊ม
  digitalWrite(RELAY2, LOW);    // เปิดพัดลม
  delay(3000);
  digitalWrite(RELAY2, HIGH);
}</code></pre>
        <p>เมื่อทั้งสองช่องทำงานพร้อมกัน คอยล์กินกระแสรวมราว 140–160 mA ยังเลี้ยงจากขา 5V ของ UNO ผ่านสาย USB ได้
        ถ้ารีเลย์ติดแล้วบอร์ดรีเซ็ตเอง ให้เลี้ยงโมดูลด้วยแหล่งจ่าย 5 V แยก (ถอดจัมเปอร์ JD-VCC) และต่อกราวด์ร่วมกับ UNO</p>`,
    });
    l.quiz.questions.push({
      type: "mcq",
      q: "ใช้โมดูลรีเลย์ 2 ช่องแบบ active LOW ต่อ IN1 ขา 7 และ IN2 ขา 8 ข้อใดเปิดเฉพาะช่องที่ 2",
      choices: ["digitalWrite(7, LOW); digitalWrite(8, HIGH);", "digitalWrite(7, HIGH); digitalWrite(8, LOW);", "digitalWrite(7, LOW); digitalWrite(8, LOW);", "digitalWrite(7, HIGH); digitalWrite(8, HIGH);"],
      answer: 1,
      explain: "active LOW: ขาที่เป็น LOW ทำให้ช่องนั้นทำงาน จึงให้ขา 8 (IN2) เป็น LOW และขา 7 (IN1) เป็น HIGH",
    });

    l.wiring.parts = ["Arduino UNO R3 + สาย USB × 1", "โมดูลรีเลย์ 1 ช่อง 5 V × 1 (หรือโมดูล 2 ช่อง ใช้ช่อง IN1)", "ปุ่มกด 4 ขา × 1", "หลอดไฟ 5 V (หรือ LED แรงสูง) + รางถ่าน × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 8"];
    const load = l.wiring.table.filter((r) => r.device === "ฝั่งโหลด");
    l.wiring.table = [
      { device: "รีเลย์", pin: "IN / VCC / GND (โมดูล 2 ช่องใช้ IN1)", to: "h22 / h23 / h24" },
      { device: "สายส้ม", pin: "ขา 7 ของ UNO", to: "j22 (IN)", wire: "#f08a24" },
      { device: "สายแดง", pin: "ขา 5V ของ UNO", to: "j23 (VCC)", wire: "#e5484d" },
      { device: "สายดำ", pin: "j24 (GND) และขา GND ของ UNO", to: "ราง − ฝั่ง j", wire: "#222222" },
      { device: "ปุ่มกด", pin: "4 ขา", to: "คร่อมร่องกลาง ที่ e27, f27, e29, f29" },
      { device: "สายเหลือง", pin: "ขา 4 ของ UNO", to: "i27 (ขาปุ่ม)", wire: "#f2c21b" },
      { device: "สายดำ", pin: "a29 (ขาปุ่ม) และขา GND อีกขาของ UNO", to: "ราง − ฝั่ง a", wire: "#222222" },
      ...load,
    ];
  },
});
