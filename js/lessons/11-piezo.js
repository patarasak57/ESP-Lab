// บทที่ 11 — Piezo สร้างเสียง
const NOTES = [262, 294, 330, 349, 392, 440, 494, 523];

export default {
  id: "11",
  category: "sound",
  title: "Piezo สร้างเสียง",
  subtitle: "สร้างโน้ตดนตรีด้วย tone() และความถี่",
  icon: "🔊",
  duration: 45,
  objectives: [
    "อธิบายความสัมพันธ์ระหว่างความถี่กับระดับเสียงได้",
    "แยกความแตกต่างของ buzzer แบบ active และ passive ได้",
    "ใช้ tone() และ noTone() สร้างเสียงตามความถี่ที่ต้องการได้",
    "ใช้อาร์เรย์ร่วมกับลูป for เล่นเสียงหลายโน้ตต่อกันได้",
  ],

  // ---------- แท็บ 1: เข้าใจหลักการ ----------
  principle: [
    {
      type: "html",
      html: `
        <h2>เสียงคือการสั่นสะเทือน</h2>
        <p>Piezo buzzer มีแผ่นเซรามิกเพียโซที่ <strong>โก่งตัวเมื่อได้รับแรงดัน</strong> ถ้าสลับแรงดันเปิด–ปิดเร็ว ๆ
        แผ่นจะสั่นและดันอากาศเป็นคลื่นเสียง จำนวนครั้งที่สั่นต่อวินาทีคือ <strong>ความถี่ (Hz)</strong>
        ยิ่งความถี่สูง เสียงยิ่งแหลม</p>`,
    },
    {
      type: "figure",
      caption: "ความถี่ต่ำ = เสียงทุ้ม (คลื่นห่าง) • ความถี่สูง = เสียงแหลม (คลื่นถี่) — หูคนได้ยินราว 20–20,000 Hz",
      svg: `
<svg viewBox="0 0 600 200" width="600" role="img" aria-label="เปรียบเทียบคลื่นความถี่ต่ำและสูง">
  <text x="20" y="40" style="font:600 13px var(--font-sans);fill:var(--text)">โด 262 Hz</text>
  <polyline fill="none" style="stroke:var(--accent)" stroke-width="3" points="${Array.from({ length: 9 }, (_, i) => `${120 + i * 56},${i % 2 ? 60 : 20} ${148 + i * 56},${i % 2 ? 60 : 20}`).join(" ")}"/>
  <text x="20" y="140" style="font:600 13px var(--font-sans);fill:var(--text)">โดสูง 523 Hz</text>
  <polyline fill="none" style="stroke:var(--warn)" stroke-width="3" points="${Array.from({ length: 17 }, (_, i) => `${120 + i * 28},${i % 2 ? 160 : 120} ${134 + i * 28},${i % 2 ? 160 : 120}`).join(" ")}"/>
  <text x="300" y="196" text-anchor="middle" style="font:12px var(--font-sans);fill:var(--text-2)">ความถี่เพิ่ม 2 เท่า = เสียงสูงขึ้น 1 ช่วงคู่แปด (octave)</text>
</svg>`,
    },
    {
      type: "html",
      html: `
        <h2>Active กับ Passive buzzer</h2>
        <div class="table-wrap"><table class="data">
          <thead><tr><th></th><th>Active buzzer</th><th>Passive buzzer (ใช้ในบทนี้)</th></tr></thead>
          <tbody>
            <tr><td>ภายใน</td><td>มีวงจรกำเนิดความถี่ในตัว</td><td>มีแค่แผ่นเพียโซ</td></tr>
            <tr><td>สั่งงาน</td><td><code>digitalWrite(HIGH)</code> ก็ดัง</td><td>ต้องส่งความถี่ด้วย <code>tone()</code></td></tr>
            <tr><td>เสียง</td><td>ความถี่เดียว (ปี๊บ)</td><td>เปลี่ยนโน้ตได้ เล่นเพลงได้</td></tr>
            <tr><td>สังเกต</td><td>ใต้ตัวมักปิดด้วยเรซินดำ</td><td>ใต้ตัวมักเห็นแผ่นวงจรเขียว</td></tr>
          </tbody>
        </table></div>
        <h2>tone() และ noTone()</h2>
        <p><code>tone(ขา, ความถี่)</code> สร้างคลื่นสี่เหลี่ยม (PWM ที่ duty 50%) ที่ความถี่นั้นบนขา GPIO และดังต่อเนื่องไปเรื่อย ๆ
        จนกว่าจะเรียก <code>noTone(ขา)</code> หรือระบุระยะเวลาเป็นค่าที่ 3 เช่น <code>tone(18, 440, 200)</code></p>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>โน้ต</th><th>โด</th><th>เร</th><th>มี</th><th>ฟา</th><th>ซอล</th><th>ลา</th><th>ที</th><th>โด (สูง)</th></tr></thead>
          <tbody><tr><td>Hz</td>${NOTES.map((n) => `<td class="pin">${n}</td>`).join("")}</tr></tbody>
        </table></div>`,
    },
    {
      type: "callout",
      variant: "tip",
      title: "ลองแต่งทำนองเอง",
      html: "<p>เปลี่ยนตัวเลขในอาร์เรย์ <code>NOTES</code> เป็นลำดับโน้ตของเพลงที่ชอบ และเพิ่มอาร์เรย์ <code>DURATIONS</code> เก็บความยาวของแต่ละโน้ต แล้วใช้ <code>delay(DURATIONS[i])</code> แทน 300</p>",
    },
    {
      type: "callout",
      variant: "warn",
      title: "เปิดเสียงในการจำลอง",
      html: "<p>แท็บจำลอง 3 มิติเล่นเสียงจริงผ่านลำโพงของอุปกรณ์ ถ้าเรียนในห้องเรียนให้ใช้หูฟัง หรือกดปุ่ม 🔊 ในฉากเพื่อปิดเสียง</p>",
    },
  ],

  // ---------- แท็บ 2: ต่อวงจร ----------
  wiring: {
    parts: ["ESP32 DevKit V1 × 1", "Passive piezo buzzer × 1", "เบรดบอร์ด × 1", "สายจัมเปอร์ × 3"],
    table: [
      { device: "Piezo", pin: "ขา + (ขายาว / มีเครื่องหมาย +)", to: "c25" },
      { device: "Piezo", pin: "ขา −", to: "c28" },
      { device: "สายเขียว", pin: "a11 (แถวของ D18)", to: "a25", wire: "#2fa84f" },
      { device: "สายดำ", pin: "a28", to: "ราง −", wire: "#222222" },
      { device: "สายดำ", pin: "a18 (GND ของบอร์ด)", to: "ราง −", wire: "#222222" },
    ],
    warnings: [
      { variant: "tip", title: "เสียงดังเกินไป?", html: "<p>ต่อตัวต้านทาน 100–220 Ω อนุกรมกับขา + เพื่อลดความดัง หรือแปะเทปปิดรูด้านบนของ buzzer</p>" },
      { variant: "warn", title: "ตรวจว่าเป็น passive", html: "<p>ถ้าใช้ active buzzer กับโค้ดนี้ ทุกโน้ตจะได้ยินเป็นเสียงเดียวกัน ให้ลองต่อ 3V3 ตรงสั้น ๆ: active จะดังปี๊บ ส่วน passive จะดังแค่ \"ติ๊ก\"</p>" },
    ],
  },

  // ---------- แท็บ 3: อ่านโค้ด ----------
  code: {
    filename: "piezo_scale.ino",
    source: `// บทที่ 11: Piezo เล่นโน้ตดนตรี
const int BUZZER_PIN = 18;
const int NOTES[] = {262, 294, 330, 349, 392, 440, 494, 523};  // โด เร มี ฟา ซอล ลา ที โด
const int N = 8;

void setup() {
  Serial.begin(115200);
}

void loop() {
  for (int i = 0; i < N; i++) {
    Serial.print("ความถี่ ");
    Serial.print(NOTES[i]);
    Serial.println(" Hz");
    tone(BUZZER_PIN, NOTES[i]);   // เริ่มส่งเสียง
    delay(300);
    noTone(BUZZER_PIN);           // หยุดเสียง
    delay(50);
  }
  delay(1000);
}`,
    notes: {
      2: "ขา D18 ส่งสัญญาณเสียง (ใช้ขา GPIO เอาต์พุตใดก็ได้)",
      3: "อาร์เรย์เก็บความถี่ของโน้ตโด–โดสูง ใช้ความรู้จากบทที่ 6",
      7: "tone() ไม่ต้องตั้ง pinMode ก่อน",
      11: "วนเล่นทีละโน้ต i = 0 ถึง 7",
      15: "<code>tone(ขา, ความถี่)</code> เริ่มสร้างคลื่นที่ความถี่ NOTES[i] — เสียงดังต่อเนื่อง",
      16: "ปล่อยให้โน้ตดัง 300 ms",
      17: "<code>noTone()</code> หยุดเสียง ถ้าไม่หยุด โน้ตจะต่อกันจนแยกไม่ออก",
      18: "เว้นช่วงเงียบ 50 ms ระหว่างโน้ต",
      20: "เล่นครบ 8 โน้ตแล้วพัก 1 วินาทีก่อนเริ่มใหม่",
    },
  },

  // ---------- แท็บ 4: จำลอง 3 มิติ ----------
  sim: {
    camera: { position: [8, 86, 90], target: [6, -2, 0] },
    watch: [18],
    sound: true,
    circuit: {
      breadboard: { rows: 30 },
      board: { row: 5 },
      parts: [{ id: "pz", type: "piezo", plus: "c25", minus: "c28", gpio: 18 }],
      wires: [
        { id: "w1", from: "a11", to: "a25", color: "green", height: 8 },
        { id: "w2", from: "a28", to: "A-:28", color: "black" },
        { id: "w3", from: "a18", to: "A-:18", color: "black" },
      ],
      flows: [{ gpio: 18, path: ["b11", "w1", "pz", "w2", "w3", "b18"] }],
    },
    labels: { pins: ["R6", "R13"], parts: { pz: "Piezo" } },
    script: {
      setup: [{ line: 7, action: (s) => s.serialBegin(115200) }],
      loop: [
        { line: 11, action: (s) => { s.vars.i = 0; } },
        { line: 12, label: "note", action: (s) => s.serialPrint("ความถี่ ") },
        { line: 13, action: (s) => s.serialPrint(NOTES[s.vars.i]) },
        { line: 14, action: (s) => s.serialPrintln(" Hz") },
        { line: 15, action: (s) => s.tone(18, NOTES[s.vars.i]) },
        { line: 16, delay: 300 },
        { line: 17, action: (s) => s.noTone(18) },
        { line: 18, delay: 50, action: (s) => { s.vars.i++; return s.vars.i < 8 ? "note" : null; } },
        { line: 20, delay: 1000 },
      ],
    },
  },

  // ---------- แท็บ 5: ทดสอบ ----------
  quiz: {
    questions: [
      {
        type: "mcq",
        q: "ถ้าเปลี่ยนความถี่ใน tone() จาก 440 Hz เป็น 880 Hz เสียงจะเป็นอย่างไร",
        choices: ["ทุ้มลง", "แหลมขึ้น 1 ช่วงคู่แปด", "ดังขึ้น 2 เท่า", "เงียบ"],
        answer: 1,
        explain: "ความถี่เพิ่ม 2 เท่า เสียงสูงขึ้น 1 octave (ความดังขึ้นกับแอมพลิจูด ไม่ใช่ความถี่)",
      },
      {
        type: "mcq",
        q: "ข้อใดถูกต้องเกี่ยวกับ passive buzzer",
        choices: [
          "ต้องส่งสัญญาณความถี่ เช่นด้วย tone() จึงจะเกิดเสียงตามโน้ต",
          "ดังเองเมื่อจ่าย HIGH ค้างไว้",
          "เปลี่ยนความถี่ไม่ได้",
          "ต้องใช้ไฟ 12 V",
        ],
        answer: 0,
        explain: "passive buzzer ไม่มีวงจรกำเนิดความถี่ในตัว ไมโครคอนโทรลเลอร์ต้องสร้างความถี่ให้",
      },
      {
        type: "tf",
        q: "เมื่อเรียก tone(18, 440) แล้ว เสียงจะหยุดเองหลัง delay() จบโดยไม่ต้องเรียก noTone()",
        answer: false,
        explain: "tone() แบบ 2 พารามิเตอร์ดังต่อเนื่อง ต้องเรียก noTone() หรือระบุระยะเวลาเป็นค่าที่ 3",
      },
      {
        type: "mcq",
        q: "โน้ต ลา (A4) ที่ใช้ตั้งเสียงเครื่องดนตรีมีความถี่เท่าใด",
        choices: ["262 Hz", "392 Hz", "440 Hz", "523 Hz"],
        answer: 2,
        explain: "A4 = 440 Hz เป็นมาตรฐานสากลในการตั้งเสียง",
      },
      {
        type: "mcq",
        q: "ในโค้ด ถ้าลบบรรทัด noTone(BUZZER_PIN); ออก จะได้ยินอย่างไร",
        choices: ["เงียบทั้งหมด", "โน้ตต่อกันเป็นเสียงยาวเปลี่ยนระดับไปเรื่อย ๆ ไม่มีช่วงเว้น", "ได้ยินแค่โน้ตแรก", "บอร์ดรีเซ็ต"],
        answer: 1,
        explain: "ไม่มีการหยุดเสียงระหว่างโน้ต จึงได้ยินต่อเนื่อง (และค้างเสียงระหว่างพัก 1 วินาทีด้วย)",
      },
      {
        type: "tf",
        q: "หูคนทั่วไปได้ยินเสียงในช่วงประมาณ 20 Hz ถึง 20,000 Hz",
        answer: true,
        explain: "ต่ำกว่านั้นคืออินฟราซาวด์ สูงกว่านั้นคืออัลตราซาวด์ (บทที่ 13 ใช้ 40 kHz)",
      },
    ],
  },
};
