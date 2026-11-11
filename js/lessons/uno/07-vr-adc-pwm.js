// ฉบับ UNO บทที่ 7 — VR, ADC และ PWM (จากบท ESP32 ที่ 9)
// UNO: ADC 10 บิต (0–1023) ที่ขา A0–A5, PWM ด้วย analogWrite() เฉพาะขาที่มี ~ (3, 5, 6, 9, 10, 11)
import base from "../09-vr-adc-pwm.js";
import { adapt } from "./adapt.js";
import { unoSim } from "./sim-convert.js";

export default adapt(base, {
  id: "07",
  sim: unoSim(base.sim, {
    pinMap: { 4: "A0", 2: 9 },
    // โค้ดฉบับ UNO เขียนใหม่ (analogWrite, ADC 10 บิต) จึงเขียนสคริปต์จำลองใหม่ตามเลขบรรทัด
    script: {
      setup: [
        { line: 6, action: (s) => s.serialBegin(115200) },
        { line: 7, action: (s) => s.pinMode(9, s.OUTPUT) },
      ],
      loop: [
        { line: 11, action: (s) => { s.vars.raw = s.analogRead(14); } },
        { line: 12, action: (s) => { s.vars.volt = (s.vars.raw * 5.0) / 1023; } },
        { line: 13, action: (s) => { s.vars.duty = s.map(s.vars.raw, 0, 1023, 0, 255); } },
        { line: 14, action: (s) => s.analogWrite(9, s.vars.duty) },
        { line: 15, action: (s) => s.serialPrint("ADC=") },
        { line: 16, action: (s) => s.serialPrint(s.vars.raw) },
        { line: 17, action: (s) => s.serialPrint("  V=") },
        { line: 18, action: (s) => s.serialPrint(s.vars.volt.toFixed(2)) },
        { line: 19, action: (s) => s.serialPrint("  duty=") },
        { line: 20, action: (s) => s.serialPrintln(s.vars.duty) },
        { line: 21, delay: 200 },
      ],
    },
  }),
  replace: [
    ["ใช้ map() และ ledcWrite() ปรับความสว่าง", "ใช้ map() และ analogWrite() ปรับความสว่าง"],
    ["ESP32 มีวงจร <strong>ADC (Analog-to-Digital Converter)</strong> แปลงแรงดัน 0–3.3 V เป็นตัวเลข",
      "UNO มีวงจร <strong>ADC (Analog-to-Digital Converter)</strong> แปลงแรงดัน 0–5 V ที่ขา A0–A5 เป็นตัวเลข"],
    ["ขาริมต่อ 3.3 V และ GND", "ขาริมต่อ 5 V และ GND"],
    ["ตั้งแต่ 0 V ถึง 3.3 V", "ตั้งแต่ 0 V ถึง 5 V"],
    ["แรงดันขากลางเปลี่ยน 0–3.3 V → ADC แปลงเป็น 0–4095", "แรงดันขากลางเปลี่ยน 0–5 V → ADC แปลงเป็น 0–1023"],
    [">3.3 V</text>", ">5 V</text>"],
    [">12 บิต</text>", ">10 บิต</text>"],
    ["0.83 V  →  1024", "1.25 V  →   256"],
    ["1.65 V  →  2048", "2.50 V  →   512"],
    ["3.30 V  →  4095", "5.00 V  →  1023"],
  ],
  code: {
    filename: "pot_dimmer.ino",
    source: `// บทที่ 7: ใช้ VR ปรับความสว่าง LED (Arduino UNO)
const int POT_PIN = A0;   // ขากลางของ VR → A0
const int LED_PIN = 9;    // ขาที่มีเครื่องหมาย ~ (PWM)

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  int raw = analogRead(POT_PIN);          // 0–1023
  float volt = raw * 5.0 / 1023.0;        // แปลงเป็นโวลต์
  int duty = map(raw, 0, 1023, 0, 255);   // ย่อสเกลเป็น 0–255
  analogWrite(LED_PIN, duty);             // PWM 8 บิต
  Serial.print("ADC=");
  Serial.print(raw);
  Serial.print("  V=");
  Serial.print(volt);
  Serial.print("  duty=");
  Serial.println(duty);
  delay(200);
}`,
    notes: {
      2: "ขากลางของ VR ต่อเข้าขา <code>A0</code> ซึ่งเป็นขาแอนะล็อก (UNO มี A0–A5 รวม 6 ขา)",
      3: "ขา 9 มีเครื่องหมาย <strong>~</strong> บนบอร์ด แปลว่าทำ PWM ได้ (UNO มี 6 ขา: 3, 5, 6, 9, 10, 11)",
      7: "ตั้งขา LED เป็นเอาต์พุต (analogWrite ตั้งให้เองได้ แต่เขียนไว้ให้ชัดเจน)",
      11: "<code>analogRead()</code> อ่านแรงดัน 0–5 V ที่ขาเป็นตัวเลข 0–1023 (ADC 10 บิต) ไม่ต้องเรียก pinMode ก่อน",
      12: "แปลงเป็นโวลต์ด้วยบัญญัติไตรยางศ์ ต้องเขียน 5.0 และ 1023.0 ให้เป็นทศนิยม",
      13: "<code>map()</code> แปลงช่วง 0–1023 เป็น 0–255 ให้ตรงกับความละเอียดของ PWM",
      14: "<code>analogWrite(ขา, duty)</code> สร้าง PWM ราว 490 Hz (ขา 5 และ 6 ราว 980 Hz): 0 = ดับ, 128 ≈ 50%, 255 = สว่างสุด",
      15: "UNO ไม่มี <code>Serial.printf()</code> จึงพิมพ์ทีละส่วนด้วย <code>Serial.print()</code>",
      18: "<code>Serial.print()</code> กับค่า float แสดงทศนิยม 2 ตำแหน่ง เช่น 2.50",
      20: "<code>println()</code> ตัวสุดท้ายพิมพ์ค่าแล้วขึ้นบรรทัดใหม่",
      21: "อ่านทุก 200 ms หมุน VR แล้วเห็นผลแทบทันที",
    },
  },
  edit(l) {
    l.principle[2].html = `
        <h2>แปลงค่า ADC เป็นแรงดัน</h2>
        <p>ADC 10 บิตของ UNO แบ่งช่วง 0–5 V ออกเป็น 1024 ระดับ (2<sup>10</sup>) ดังนั้น
        <code>แรงดัน = ค่า ADC × 5.0 ÷ 1023</code> เช่น ADC = 512 → 512 × 5.0 ÷ 1023 ≈ 2.50 V</p>
        <h2>map(): ย่อหรือขยายช่วงตัวเลข</h2>
        <p>ADC ได้ 0–1023 แต่ PWM รับ 0–255 ใช้ <code>map(ค่า, 0, 1023, 0, 255)</code>
        เทียบบัญญัติไตรยางศ์ให้อัตโนมัติ (ผลเป็นจำนวนเต็ม)</p>
        <h2>PWM: หรี่ไฟด้วยการเปิด–ปิดเร็ว ๆ</h2>
        <p>ขาดิจิทัลส่งแรงดันแอนะล็อกจริงไม่ได้ จึงใช้ <strong>PWM</strong> เปิด–ปิดหลายร้อยครั้งต่อวินาที
        สัดส่วนเวลาที่เปิด (duty cycle) ยิ่งมาก LED ยิ่งสว่าง UNO ใช้ <code>analogWrite(ขา, 0–255)</code>
        ได้เฉพาะขาที่มีเครื่องหมาย <strong>~</strong> คือ 3, 5, 6, 9, 10, 11</p>`;
    const tool = l.principle.find((b) => b.tool === "pwm");
    tool.note = "ลองปรับ duty cycle แล้วดูแรงดันเฉลี่ยและค่า analogWrite ที่ได้";
    const i = l.principle.findIndex((b) => b.type === "callout" && b.variant === "warn");
    l.principle[i] = { type: "callout", variant: "warn", title: "PWM ได้เฉพาะขาที่มี ~",
      html: "<p>ถ้าใช้ <code>analogWrite()</code> กับขาที่ไม่มี ~ เช่นขา 2 หรือ 4 LED จะติดเต็มหรือดับเท่านั้น (ค่าต่ำกว่า 128 = ดับ, ตั้งแต่ 128 = ติด) บทนี้จึงย้าย LED จากขา 2 ไปขา 9</p>" };
    l.principle[i + 1] = { type: "callout", variant: "tip", title: "ADC เทียบกับไฟ 5V ของบอร์ด",
      html: "<p>ค่าที่อ่านได้เทียบกับแรงดันที่ขา 5V ของบอร์ด ถ้าไฟจากพอร์ต USB ตก เช่นเหลือ 4.8 V ค่าโวลต์ที่คำนวณจะคลาดเล็กน้อย งานที่ต้องการความแม่นยำสูงจึงใช้แรงดันอ้างอิงภายนอกที่ขา AREF</p>" };

    l.wiring.parts = ["Arduino UNO R3 + สาย USB × 1", "VR 10 kΩ × 1", "LED สีแดง × 1", "ตัวต้านทาน 220 Ω × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 6"];
    l.wiring.table = [
      { device: "VR", pin: "3 ขา", to: "d21, d23, d25" },
      { device: "สายแดง", pin: "ขา 5V ของ UNO", to: "a21 (ขาริม VR)", wire: "#e5484d" },
      { device: "สายเหลือง", pin: "ขา A0 ของ UNO", to: "a23 (ขากลาง VR)", wire: "#f2c21b" },
      { device: "สายดำ", pin: "a25 (ขาริม VR)", to: "ราง −", wire: "#222222" },
      { device: "สายส้ม", pin: "ขา 9 ของ UNO", to: "a27", wire: "#f08a24" },
      { device: "ตัวต้านทาน 220 Ω", pin: "2 ขา", to: "c27 และ c30" },
      { device: "LED", pin: "ขายาว (+) / ขาสั้น (−)", to: "d30 / d31" },
      { device: "สายดำ", pin: "a31 และขา GND ของ UNO", to: "ราง −", wire: "#222222" },
    ];
    l.wiring.warnings = [
      { variant: "danger", title: "ห้ามต่อขาริม VR กับ VIN", html: "<p>ขาแอนะล็อกของ UNO รับได้ 0–5 V ใช้ไฟจากขา 5V ของบอร์ดเท่านั้น ห้ามต่อจากขา VIN หรือแหล่งจ่ายภายนอกที่สูงกว่า 5 V</p>" },
      { variant: "warn", title: "ห้ามต่อขากลางกับไฟเลี้ยงโดยตรง", html: "<p>ถ้าหมุน VR สุดด้านหนึ่งขณะขากลางต่อ 5V หรือ GND อยู่ จะลัดวงจรผ่าน VR ขากลางต้องต่อเข้าขา A0 เท่านั้น</p>" },
      { variant: "tip", title: "หมุนแล้วค่ากลับทิศ?", html: "<p>สลับสายขาริมทั้งสองข้าง (5V กับ GND) ค่าจะเพิ่มในทิศที่หมุนตามเข็มนาฬิกา</p>" },
    ];

    l.quiz.questions = [
      { type: "mcq", q: "ADC ของ Arduino UNO มีความละเอียด 10 บิต ให้ค่าในช่วงใด", choices: ["0–255", "0–1023", "0–4095", "0–5"], answer: 1,
        explain: "2^10 = 1024 ระดับ จึงได้ 0 ถึง 1023" },
      { type: "mcq", q: "analogRead(A0) อ่านได้ 512 แรงดันที่ขาประมาณเท่าใด", choices: ["1.25 V", "2.50 V", "3.30 V", "5.00 V"], answer: 1,
        explain: "512 × 5.0 ÷ 1023 ≈ 2.50 V (ประมาณครึ่งหนึ่งของ 5 V)" },
      { type: "mcq", q: "map(256, 0, 1023, 0, 255) ได้ผลประมาณเท่าใด", choices: ["63", "127", "191", "256"], answer: 0,
        explain: "256 เป็นประมาณ 1/4 ของ 1023 → 1/4 ของ 255 ≈ 63" },
      { type: "tf", q: "ขากลาง (wiper) ของ VR คือขาที่ให้แรงดันเปลี่ยนตามการหมุน จึงต้องต่อเข้าขาแอนะล็อก", answer: true,
        explain: "ขาริมทั้งสองต่อ 5V และ GND ส่วนขากลางให้แรงดันระหว่างนั้น" },
      { type: "mcq", q: "ต้องการหรี่ LED ด้วย analogWrite() บน UNO ควรต่อ LED เข้าขาใด", choices: ["ขา 2", "ขา 4", "ขา 9", "ขา 13"], answer: 2,
        explain: "PWM ใช้ได้เฉพาะขาที่มี ~ คือ 3, 5, 6, 9, 10, 11 ในตัวเลือกจึงมีแค่ขา 9" },
      { type: "mcq", q: "analogWrite(9, 255) แล้ว LED ที่ขา 9 จะเป็นอย่างไร", choices: ["ดับ", "สว่างครึ่งหนึ่ง", "สว่างเต็มที่", "กะพริบช้า ๆ ที่มองเห็นได้"], answer: 2,
        explain: "PWM 8 บิต ค่าสูงสุดคือ 255 = duty 100% ขาเป็น HIGH ตลอดเวลา" },
      { type: "tf", q: "ควรต่อขาริมของ VR เข้ากับขา VIN เพื่อให้อ่านค่าได้ละเอียดกว่า", answer: false,
        explain: "ขาแอนะล็อกของ UNO รับได้ไม่เกิน 5 V และความละเอียดยังเป็น 10 บิตเท่าเดิม ต้องใช้ขา 5V เท่านั้น" },
    ];
  },
});
