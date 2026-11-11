// ฉบับ UNO บทที่ 1 — รู้จักบอร์ด Arduino UNO R3 และ Arduino IDE (เขียนใหม่ ใช้แผนภาพขั้นตอนจากบท ESP32 ที่ 2)
import base from "../02-board-tools.js";
import { unoSim } from "./sim-convert.js";

const flow = base.principle.find((b) => b.type === "figure");

const PINOUT = `
<svg viewBox="0 0 640 330" width="640" role="img" aria-label="แผนผังบอร์ด Arduino UNO R3 และกลุ่มขา">
  <rect x="70" y="40" width="500" height="250" rx="14" style="fill:#0f6e8c;stroke:#0a4f66" stroke-width="2"/>
  <rect x="40" y="70" width="70" height="56" rx="4" style="fill:#b8bcc2;stroke:#888"/>
  <text x="75" y="103" text-anchor="middle" style="font:600 11px var(--font-sans);fill:#333">USB-B</text>
  <rect x="44" y="214" width="60" height="44" rx="4" style="fill:#2b2f36"/>
  <text x="74" y="240" text-anchor="middle" style="font:600 10px var(--font-sans);fill:#ddd">DC 7–12V</text>
  <rect x="300" y="150" width="190" height="56" rx="4" style="fill:#2b2f36"/>
  <text x="395" y="183" text-anchor="middle" style="font:600 12px var(--font-mono);fill:#ddd">ATmega328P</text>
  <circle cx="140" cy="70" r="11" style="fill:#d33a2f;stroke:#7a1f19"/>
  <text x="140" y="96" text-anchor="middle" style="font:600 10px var(--font-sans);fill:#fff">RESET</text>
  <g style="font:600 10px var(--font-mono);fill:#fff">
    <rect x="200" y="118" width="10" height="6" fill="#f2c21b"/><text x="214" y="125">L (13)</text>
    <rect x="200" y="132" width="10" height="6" fill="#f2c21b"/><text x="214" y="139">TX / RX</text>
    <rect x="200" y="146" width="10" height="6" fill="#4ade80"/><text x="214" y="153">ON</text>
  </g>
  <rect x="150" y="44" width="400" height="18" rx="2" style="fill:#16181b"/>
  ${["SCL", "SDA", "AREF", "GND", "13", "12", "~11", "~10", "~9", "8", "7", "~6", "~5", "4", "~3", "2", "TX1", "RX0"].map((t, i) =>
    `<circle cx="${160 + i * 21.8}" cy="53" r="3.2" fill="#d9a93a"/><text x="${160 + i * 21.8}" y="80" text-anchor="middle" style="font:600 9px var(--font-mono);fill:#fff">${t}</text>`).join("")}
  <rect x="200" y="268" width="170" height="18" rx="2" style="fill:#16181b"/>
  ${["IOREF", "RST", "3.3V", "5V", "GND", "GND", "VIN"].map((t, i) =>
    `<circle cx="${210 + i * 25}" cy="277" r="3.2" fill="#d9a93a"/><text x="${210 + i * 25}" y="262" text-anchor="middle" style="font:600 9px var(--font-mono);fill:#fff">${t}</text>`).join("")}
  <rect x="400" y="268" width="140" height="18" rx="2" style="fill:#16181b"/>
  ${["A0", "A1", "A2", "A3", "A4", "A5"].map((t, i) =>
    `<circle cx="${412 + i * 23}" cy="277" r="3.2" fill="#d9a93a"/><text x="${412 + i * 23}" y="262" text-anchor="middle" style="font:600 9px var(--font-mono);fill:#fff">${t}</text>`).join("")}
  <g style="font:12px var(--font-sans);fill:var(--text-2)">
    <text x="350" y="22" text-anchor="middle">ขาดิจิทัล 0–13 (~ = PWM) · SDA/SCL ต่อถึงกันกับ A4/A5</text>
    <text x="285" y="318" text-anchor="middle">ไฟเลี้ยงและกราวด์</text>
    <text x="470" y="318" text-anchor="middle">ขาแอนะล็อก A0–A5</text>
  </g>
</svg>`;

export default {
  id: "01",
  board: "uno",
  category: "start",
  title: "รู้จักบอร์ด Arduino UNO และ IDE",
  subtitle: "ส่วนประกอบและกลุ่มขาของ UNO R3, ติดตั้ง Arduino IDE และอัปโหลดโปรแกรมแรก",
  icon: "🧰",
  duration: 45,
  objectives: [
    "ระบุส่วนประกอบสำคัญบนบอร์ด Arduino UNO R3 และหน้าที่ของแต่ละส่วนได้",
    "แยกกลุ่มขาไฟเลี้ยง กราวด์ ขาดิจิทัล ขา PWM และขาแอนะล็อกได้",
    "ติดตั้ง Arduino IDE เลือกบอร์ดและพอร์ตได้ถูกต้อง",
    "อัปโหลดโปรแกรมแรกและแก้ปัญหาอัปโหลดไม่ผ่านเบื้องต้นได้",
  ],

  principle: [
    {
      type: "html",
      html: `
        <h2>ไมโครคอนโทรลเลอร์คืออะไร</h2>
        <p>ไมโครคอนโทรลเลอร์คือคอมพิวเตอร์ขนาดเล็กในชิปเดียว มีหน่วยประมวลผล หน่วยความจำ และขาเชื่อมต่อกับอุปกรณ์ภายนอก
        ทำงานตามโปรแกรมที่เราเขียนวนซ้ำไปเรื่อย ๆ เช่น อ่านปุ่ม อ่านเซนเซอร์ แล้วสั่ง LED มอเตอร์ หรือจอ
        <strong>Arduino UNO R3</strong> ใช้ชิป <strong>ATmega328P</strong> ความเร็ว 16 MHz หน่วยความจำโปรแกรม 32 KB
        และ RAM 2 KB ทำงานที่ระดับแรงดัน <strong>5 V</strong></p>
        <h2>ส่วนประกอบบนบอร์ด UNO R3</h2>
        <ul>
          <li><strong>ชิป ATmega328P</strong> — สมองของบอร์ด เก็บและรันโปรแกรมของเรา</li>
          <li><strong>พอร์ต USB-B</strong> — จ่ายไฟ 5 V และอัปโหลดโปรแกรม</li>
          <li><strong>ชิปแปลง USB เป็น Serial</strong> — บอร์ดแท้ใช้ ATmega16U2 บอร์ดเลียนแบบมักใช้ <strong>CH340</strong> ซึ่งอาจต้องลงไดรเวอร์เพิ่ม</li>
          <li><strong>แจ็ก DC</strong> — รับไฟ 7–12 V จากอะแดปเตอร์เมื่อไม่ได้ต่อคอมพิวเตอร์ (เรกูเลเตอร์บนบอร์ดลดเหลือ 5 V)</li>
          <li><strong>ปุ่ม RESET</strong> — เริ่มโปรแกรมใหม่ตั้งแต่ setup()</li>
          <li><strong>LED ON</strong> = มีไฟเลี้ยง, <strong>LED TX/RX</strong> = กะพริบตอนรับส่งข้อมูลกับคอมพิวเตอร์,
            <strong>LED L</strong> = ต่อกับขา 13 สั่งเปิด/ปิดได้ด้วยโปรแกรม</li>
        </ul>`,
    },
    { type: "figure", caption: "แผนผังบอร์ด Arduino UNO R3: ขาดิจิทัลอยู่ด้านบน ไฟเลี้ยงและขาแอนะล็อกอยู่ด้านล่าง", svg: PINOUT },
    {
      type: "html",
      html: `
        <h2>กลุ่มขาที่ต้องรู้จัก</h2>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>กลุ่ม</th><th>ขา</th><th>ใช้ทำอะไร</th></tr></thead>
          <tbody>
            <tr><td>ไฟเลี้ยง</td><td class="pin">5V, 3.3V, VIN</td><td>5V และ 3.3V จ่ายไฟให้เซนเซอร์ (3.3V จ่ายกระแสได้น้อย) / VIN ต่อกับไฟจากแจ็ก DC</td></tr>
            <tr><td>กราวด์</td><td class="pin">GND (3 ขา)</td><td>จุด 0 V ทุกวงจรต้องต่อ GND ร่วมกับบอร์ด</td></tr>
            <tr><td>ดิจิทัล</td><td class="pin">D2–D13</td><td>อินพุต/เอาต์พุต HIGH (5 V) หรือ LOW (0 V) จ่ายได้ราว 20 mA ต่อขา (สูงสุด 40 mA)</td></tr>
            <tr><td>PWM (~)</td><td class="pin">3, 5, 6, 9, 10, 11</td><td>หรี่ไฟหรือคุมความเร็วด้วย <code>analogWrite()</code></td></tr>
            <tr><td>แอนะล็อก</td><td class="pin">A0–A5</td><td>อ่านแรงดัน 0–5 V เป็นตัวเลข 0–1023 ด้วย <code>analogRead()</code> (ใช้เป็นขาดิจิทัลได้ด้วย)</td></tr>
            <tr><td>I²C</td><td class="pin">A4 (SDA), A5 (SCL)</td><td>ต่อจอ LCD และเซนเซอร์แบบ I²C</td></tr>
            <tr><td>ควรหลีกเลี่ยง</td><td class="pin">0 (RX), 1 (TX)</td><td>ใช้สื่อสารกับคอมพิวเตอร์ ถ้าต่ออุปกรณ์อาจอัปโหลดไม่ได้</td></tr>
          </tbody>
        </table></div>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "ชื่อบนบอร์ด vs เลขในโค้ด",
      html: "<p>ขาดิจิทัลใช้ตัวเลขตรง ๆ เช่น ขา 13 เขียน <code>pinMode(13, OUTPUT)</code> ขาแอนะล็อกใช้ชื่อ <code>A0</code>–<code>A5</code> เช่น <code>analogRead(A0)</code> ส่วน LED บนบอร์ดใช้ชื่อ <code>LED_BUILTIN</code> แทนเลข 13 ได้</p>",
    },
    { type: "html", html: `<h2>ขั้นตอนการทำงาน: จากโค้ดสู่บอร์ด</h2>` },
    flow,
    {
      type: "html",
      html: `
        <h2>ติดตั้งเครื่องมือ (ทำครั้งเดียว)</h2>
        <ol>
          <li>ดาวน์โหลดและติดตั้ง <strong>Arduino IDE 2</strong> จากเว็บไซต์ arduino.cc (มีทั้ง Windows, macOS, Linux)
            แพ็กเกจบอร์ด <strong>Arduino AVR Boards</strong> ที่รองรับ UNO ติดมาให้แล้ว</li>
          <li>เสียบสาย USB แล้วเลือก <strong>Tools → Board → Arduino AVR Boards → Arduino Uno</strong></li>
          <li>เลือก <strong>Tools → Port</strong>: Windows จะเป็น <code>COM3</code>, <code>COM4</code>…
            ส่วน macOS จะเป็น <code>/dev/cu.usbmodem…</code> (บอร์ดแท้) หรือ <code>/dev/cu.usbserial-…</code> (ชิป CH340)</li>
          <li>กดปุ่ม <strong>Upload (→)</strong> รอจนขึ้น "Done uploading"</li>
          <li>เปิด <strong>Serial Monitor</strong> (ไอคอนแว่นขยายมุมขวาบน) ตั้งความเร็วให้ตรงกับ <code>Serial.begin()</code> ในโค้ด (บทเรียนนี้ใช้ <strong>115200 baud</strong>)</li>
        </ol>`,
    },
    {
      type: "callout",
      variant: "warn",
      title: "อัปโหลดไม่ผ่าน? ตรวจตามนี้",
      html: `<ul style="margin:0;padding-left:1.2em">
        <li><strong>ไม่เห็นพอร์ต</strong> — เปลี่ยนสาย USB (อาจเป็นสายชาร์จอย่างเดียว) หรือติดตั้งไดรเวอร์ CH340 ถ้าเป็นบอร์ดเลียนแบบ</li>
        <li><strong>ขึ้น programmer is not responding</strong> — ตรวจว่าเลือก Board = Arduino Uno และ Port ถูกตัว และไม่มีสายต่ออยู่ที่ขา 0 และ 1</li>
        <li><strong>Serial Monitor เป็นตัวอักษรแปลก ๆ</strong> — ตั้ง baud ไม่ตรงกับ Serial.begin()</li>
        <li><strong>อยากเริ่มโปรแกรมใหม่</strong> — กดปุ่ม <code>RESET</code> หนึ่งครั้ง</li>
      </ul>`,
    },
  ],

  wiring: {
    parts: ["Arduino UNO R3 × 1", "สาย USB-B (สายเครื่องพิมพ์) × 1", "คอมพิวเตอร์ที่ติดตั้ง Arduino IDE"],
    table: [
      { device: "สาย USB", pin: "หัว USB-B (สี่เหลี่ยม)", to: "พอร์ต USB บนบอร์ด UNO" },
      { device: "สาย USB", pin: "หัว USB-A / USB-C", to: "พอร์ต USB ของคอมพิวเตอร์" },
    ],
    figure: { caption: "ตำแหน่งขาบน UNO R3 ใช้เทียบเวลาต่อสายในบทถัด ๆ ไป", svg: PINOUT },
    warnings: [
      { variant: "tip", title: "บทนี้ยังไม่ต้องต่ออุปกรณ์ภายนอก", html: "<p>เราใช้ LED L บนบอร์ด (ขา 13) ทดสอบว่าอัปโหลดสำเร็จ</p>" },
      { variant: "danger", title: "อย่าวางบอร์ดบนโลหะ", html: "<p>ใต้บอร์ดมีจุดบัดกรีโลหะเปลือย ถ้าวางบนโต๊ะเหล็กหรือแผ่นอะลูมิเนียมขณะเสียบไฟ จะลัดวงจรได้ ใช้ฐานรองพลาสติกหรือวางบนพื้นผิวที่ไม่นำไฟฟ้า</p>" },
      { variant: "warn", title: "ห้ามต่อขา 5V กับ GND", html: "<p>เป็นการลัดวงจรไฟเลี้ยง พอร์ต USB อาจตัดไฟหรือบอร์ดเสีย ตรวจสายทุกครั้งก่อนเสียบ USB</p>" },
    ],
  },

  code: {
    filename: "first_upload.ino",
    source: `// บทที่ 1: โปรแกรมแรก — ทดสอบการอัปโหลด (Arduino UNO)
const int ONBOARD_LED = 13;  // LED L บนบอร์ด (เท่ากับ LED_BUILTIN)
int count = 0;               // ตัวแปรนับรอบ

void setup() {
  Serial.begin(115200);
  pinMode(ONBOARD_LED, OUTPUT);
  Serial.println("อัปโหลดสำเร็จ! บอร์ดพร้อมใช้งาน");
}

void loop() {
  count = count + 1;
  Serial.print("รอบที่ ");
  Serial.println(count);
  digitalWrite(ONBOARD_LED, HIGH);
  delay(200);
  digitalWrite(ONBOARD_LED, LOW);
  delay(800);
}`,
    notes: {
      2: "<code>const int</code> ประกาศค่าคงที่ชนิดจำนวนเต็ม LED L บนบอร์ดต่อกับขา 13 ตั้งชื่อให้สื่อความหมาย อ่านโค้ดง่ายกว่าเขียนเลข 13 ลอย ๆ",
      3: "<code>int count = 0</code> สร้าง <strong>ตัวแปร</strong> ชื่อ count เริ่มต้นที่ 0 ค่าในตัวแปรเปลี่ยนได้ระหว่างโปรแกรมทำงาน",
      6: "เปิด Serial ที่ 115200 baud ต้องตั้ง Serial Monitor ให้ตรงกัน",
      7: "ตั้งขา LED บนบอร์ดเป็นเอาต์พุต",
      8: "ข้อความนี้ขึ้นครั้งเดียว ถ้าเห็นใน Serial Monitor แปลว่าอัปโหลดสำเร็จ (ถ้าไม่เห็น กดปุ่ม RESET)",
      12: "เพิ่มค่าตัวแปร count ทีละ 1 ทุกรอบ (เขียนสั้น ๆ ได้ว่า <code>count++</code>)",
      14: "พิมพ์ค่าในตัวแปร — สังเกตว่าไม่มีเครื่องหมาย \" \" เพราะต้องการค่า ไม่ใช่คำว่า count",
      15: "LED L บนบอร์ดติด",
      16: "ติดสั้น ๆ 200 ms",
      17: "LED ดับ",
      18: "ดับนาน 800 ms — รวม 1 รอบ = 1 วินาที เห็นเป็นไฟกะพริบสั้น ๆ คล้ายไฟสถานะ",
    },
  },

  // LED L บนบอร์ด (ขา 13) แทน LED สีน้ำเงินของ ESP32 (GPIO 2)
  sim: unoSim(base.sim, { pinMap: { 2: 13 }, camera: { position: [-16, 108, 70], target: [-12, -6, -36] } }),

  quiz: {
    questions: [
      { type: "mcq", q: "ถ้าต้องการให้โปรแกรมเริ่มทำงานใหม่ตั้งแต่ setup() ควรทำอย่างไร",
        choices: ["กดปุ่ม RESET บนบอร์ด", "กดปุ่ม Verify ใน Arduino IDE", "ถอดสาย GND ออกจากเบรดบอร์ด", "ทำไม่ได้ ต้องอัปโหลดใหม่เท่านั้น"], answer: 0,
        explain: "ปุ่ม RESET ทำให้ชิปเริ่มทำงานใหม่ โปรแกรมจะเริ่มที่ setup() อีกครั้ง" },
      { type: "mcq", q: "Arduino UNO R3 ทำงานที่ระดับแรงดันลอจิกเท่าใด",
        choices: ["1.8 V", "3.3 V", "5 V", "12 V"], answer: 2,
        explain: "ชิป ATmega328P บน UNO ใช้ไฟ 5 V สถานะ HIGH ของขาดิจิทัลจึงประมาณ 5 V" },
      { type: "mcq", q: "ขาใดของ UNO ใช้ analogWrite() หรี่ไฟได้",
        choices: ["ขา 2", "ขา 4", "ขา 9", "ขา 12"], answer: 2,
        explain: "ขาที่มีเครื่องหมาย ~ คือ 3, 5, 6, 9, 10, 11 ทำ PWM ได้" },
      { type: "mcq", q: "อัปโหลดไม่ผ่าน ขึ้นข้อความ programmer is not responding สิ่งแรกที่ควรตรวจคือ",
        choices: ["เลือก Board และ Port ในเมนู Tools ถูกต้องหรือไม่", "เปลี่ยน baud ใน Serial Monitor", "ลบบรรทัด Serial.begin ออก", "ต่อขา 5V เข้ากับ GND"], answer: 0,
        explain: "สาเหตุที่พบบ่อยที่สุดคือเลือกบอร์ดหรือพอร์ตผิด (ส่วนต่อ 5V กับ GND คือการลัดวงจร ห้ามทำ)" },
      { type: "tf", q: "ไม่ควรต่ออุปกรณ์ภายนอกเข้ากับขา 0 (RX) และ 1 (TX) เพราะขาทั้งสองใช้สื่อสารกับคอมพิวเตอร์ตอนอัปโหลดและใช้ Serial Monitor", answer: true,
        explain: "ขา 0 และ 1 ต่ออยู่กับชิปแปลง USB เป็น Serial" },
      { type: "mcq", q: "ในโค้ด Serial.println(count); จะแสดงผลอะไร",
        choices: ["คำว่า count", "ค่าตัวเลขที่เก็บอยู่ในตัวแปร count", "ไม่แสดงอะไรเลย", "แสดง error"], answer: 1,
        explain: "ไม่มีเครื่องหมายคำพูด จึงเป็นการพิมพ์ค่าของตัวแปร ถ้าเขียน \"count\" จะได้คำว่า count" },
      { type: "tf", q: "LED ที่มีตัวอักษร L บนบอร์ด UNO ต่ออยู่กับขา 13 จึงทดลองโปรแกรมไฟกะพริบได้ทันทีโดยไม่ต้องต่ออุปกรณ์เพิ่ม", answer: true,
        explain: "ใช้ digitalWrite(13, HIGH/LOW) หรือ LED_BUILTIN สั่ง LED บนบอร์ดได้เลย" },
    ],
  },
};
