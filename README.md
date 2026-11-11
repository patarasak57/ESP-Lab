# TRU Maker Lab

เว็บบทเรียน ESP32 ภาษาไทย แบบลงมือทำ พร้อมโมเดล 3 มิติและการจำลองวงจร

- **34 บทเรียน 10 หมวด** — แต่ละบทมี 5 แท็บเหมือนกัน: 💡 หลักการ · 🔌 ต่อวงจร · ⌨️ อ่านโค้ด · 🧊 จำลอง 3 มิติ · 📝 ทดสอบ
- **ฉากจำลอง 3 มิติ** — กดรันแล้วไฮไลต์บรรทัดโค้ดคู่กับผลบนโมเดล (LED สว่าง, ลำโพงมีเสียงจริง, เซอร์โวหมุน, Serial Monitor)
- **เครื่องมือโต้ตอบ 8 ตัว** — บอร์ด ESP32 3 มิติ, กฎของโอห์ม, แถบสีตัวต้านทาน, เบรดบอร์ด, คำนวณ R ของ LED, PWM
- **ความก้าวหน้า** เก็บในเบราว์เซอร์ ส่งออกเป็นไฟล์ Excel (หรือ JSON) ส่งอาจารย์ได้
- **Static site ล้วน** — HTML + CSS + JavaScript (ES Modules) ไม่มี backend ไม่ต้อง build ไม่ต้อง `npm install` ใช้งานออฟไลน์ได้ (Three.js และฟอนต์อยู่ในโปรเจกต์)
- รองรับมือถือ (mobile-first) และโหมดมืด

---

## สารบัญ

1. [รันในเครื่อง (Windows / macOS)](#1-รันในเครื่อง)
2. [เผยแพร่บน GitHub Pages](#2-เผยแพร่บน-github-pages)
3. [โครงสร้างโปรเจกต์](#3-โครงสร้างโปรเจกต์)
4. [ตั้งค่าเว็บ](#4-ตั้งค่าเว็บ)
5. [เพิ่มบทเรียนใหม่ทีละขั้น](#5-เพิ่มบทเรียนใหม่ทีละขั้น)
6. [เพิ่มชิ้นส่วน 3 มิติใหม่ใน parts.js](#6-เพิ่มชิ้นส่วน-3-มิติใหม่)
7. [ความก้าวหน้าและไฟล์ Excel / JSON สำหรับอาจารย์](#7-ความก้าวหน้าและไฟล์-excel--json)
8. [เบราว์เซอร์ที่รองรับและประสิทธิภาพ](#8-เบราว์เซอร์ที่รองรับและประสิทธิภาพ)
9. [แก้ปัญหาที่พบบ่อย](#9-แก้ปัญหาที่พบบ่อย)
10. [สัญญาอนุญาต](#10-สัญญาอนุญาต)

---

## 1. รันในเครื่อง

เว็บใช้ ES Modules จึง **ต้องเปิดผ่านเว็บเซิร์ฟเวอร์** (ดับเบิลคลิก `index.html` ตรง ๆ จะไม่ทำงาน) วิธีที่ง่ายที่สุดคือใช้ Python ซึ่งมีเว็บเซิร์ฟเวอร์ในตัว

### ขั้นที่ 1: ดาวน์โหลดโปรเจกต์

ถ้ามี Git:

```bash
git clone https://github.com/<ชื่อผู้ใช้>/<ชื่อ-repo>.git
cd <ชื่อ-repo>
```

ถ้าไม่มี Git: ในหน้า GitHub กดปุ่ม **Code → Download ZIP** แล้วแตกไฟล์

### ขั้นที่ 2: เปิดเว็บเซิร์ฟเวอร์

**Windows** — เปิด *Command Prompt* หรือ *PowerShell* ในโฟลเดอร์โปรเจกต์ (ใน File Explorer พิมพ์ `cmd` ที่ช่องที่อยู่แล้วกด Enter) แล้วพิมพ์

```bash
py -m http.server 8000
```

(ถ้าไม่มีคำสั่ง `py` ให้ลอง `python -m http.server 8000` หรือติดตั้ง Python จาก python.org โดยติ๊ก *Add Python to PATH*)

**macOS** — เปิด *Terminal* แล้ว `cd` เข้าโฟลเดอร์โปรเจกต์ แล้วพิมพ์

```bash
python3 -m http.server 8000
```

> **ระหว่างแก้เนื้อหา แนะนำให้ใช้ `python3 serve.py` (Windows: `py serve.py`) แทน** เซิร์ฟเวอร์นี้สั่งเบราว์เซอร์ไม่ให้จำไฟล์ไว้ จึงเห็นการแก้ไขทันที ถ้าใช้ `http.server` ธรรมดา เบราว์เซอร์อาจใช้ไฟล์ JavaScript เก่า เช่น ฉากจำลองยังเป็นบอร์ด ESP32 ทั้งที่เลือก UNO แล้ว

### ขั้นที่ 3: เปิดเบราว์เซอร์

ไปที่ <http://localhost:8000> — กด `Ctrl + C` ใน Terminal เมื่อต้องการปิดเซิร์ฟเวอร์

### ทดลองบนมือถือ

ให้มือถือและคอมพิวเตอร์ต่อ Wi-Fi เดียวกัน แล้วหา IP ของคอมพิวเตอร์

- Windows: `ipconfig` → ดู *IPv4 Address*
- macOS: `ipconfig getifaddr en0`

จากนั้นเปิดบนมือถือ เช่น `http://192.168.1.25:8000` (ถ้าเปิดไม่ได้ ให้อนุญาต Python ใน Firewall)

> ใช้เครื่องมืออื่นแทน Python ได้ เช่น ส่วนขยาย **Live Server** ของ VS Code หรือ `npx serve`

---

## 2. เผยแพร่บน GitHub Pages

1. สร้าง repository ใหม่บน GitHub (เช่น `esp32-lab`) แบบ **Public**
2. อัปโหลดไฟล์ทั้งหมดในโปรเจกต์ (รวมไฟล์ `.nojekyll`) — ใช้ Git:
   ```bash
   git init
   git add .
   git commit -m "TRU Maker Lab"
   git branch -M main
   git remote add origin https://github.com/<ชื่อผู้ใช้>/esp32-lab.git
   git push -u origin main
   ```
   หรือในหน้า repo กด **Add file → Upload files** แล้วลากทั้งโฟลเดอร์มาวาง
3. ไปที่ **Settings → Pages**
4. หัวข้อ *Build and deployment* เลือก **Source: Deploy from a branch**, **Branch: `main`**, โฟลเดอร์ **`/ (root)`** แล้วกด **Save**
5. รอ 1–2 นาที เว็บจะอยู่ที่ `https://<ชื่อผู้ใช้>.github.io/esp32-lab/`

**อัปเดตเนื้อหา:** แก้ไฟล์แล้ว push (หรืออัปโหลดทับ) GitHub Pages จะอัปเดตเองภายในไม่กี่นาที ถ้ายังเห็นของเก่า ให้กด `Ctrl + Shift + R` (หรือ `Cmd + Shift + R`)

> **ไฟล์ `.nojekyll` ห้ามลบ** — ถ้าไม่มี GitHub Pages จะไม่เผยแพร่ไฟล์ที่ขึ้นต้นด้วย `_` เช่น `_template.js`
> ทุกลิงก์ในเว็บเป็น path แบบสัมพัทธ์ จึงทำงานได้ทั้งที่ `/` และ `/ชื่อ-repo/` โดยไม่ต้องแก้

---

## 3. โครงสร้างโปรเจกต์

```
/index.html              หน้าแรก: แนะนำคอร์ส เลือกบอร์ด (ESP32 / UNO R3) เปรียบเทียบบอร์ด และเครื่องมือโต้ตอบ
/lessons.html?board=uno  รายการบทเรียนของบอร์ดนั้น แยกหมวด พร้อมปุ่มเรียนต่อ
/progress.html?board=uno ความก้าวหน้าของนักเรียน: ชื่อ/รหัส สรุป สถานะรายบท ส่งออก Excel/JSON รีเซ็ต
/lesson.html?id=05       หน้าบทเรียน (5 แท็บ) โหลดเนื้อหาจาก /js/lessons ตาม id
/print.html?id=05        เอกสาร A4 ของบท (หลักการ วงจร ภาพ 3 มิติ โค้ด แบบทดสอบ) สำหรับบันทึกเป็น PDF
/handbook.html            คู่มือรวมเล่ม: เลือกหลายบท → PDF เล่มเดียว (ปก, สารบัญ, ชื่อบทท้ายกระดาษ)
/teacher.html             รวมไฟล์ผลการเรียนของนักศึกษาหลายคน → Excel ทั้งห้อง
/tools/*.html            เครื่องมือโต้ตอบแบบเต็มหน้า (8 หน้า)
/404.html                หน้าไม่พบ (สำหรับ GitHub Pages)
/css/main.css            ธีม สี โหมดมืด และสไตล์ทั้งหมด
/css/fonts.css           ฟอนต์ IBM Plex (ไฟล์อยู่ใน /assets/fonts)
/js/config.js            ★ ชื่อเว็บ เกณฑ์ผ่าน การล็อกบท
/js/ui.js                ส่วนหัว ปุ่มธีม toast กล่องยืนยัน
/js/tools.js             รายชื่อเครื่องมือโต้ตอบ
/js/tools/*.js           โค้ดเครื่องมือ 2 มิติ (ฝังในบทเรียนได้)
/js/pages/*.js           สคริปต์ของแต่ละหน้า (home, lesson, board3d)
/js/lessons/index.js     ★ ทะเบียนบทเรียนและหมวด
/js/lessons/xx-*.js      ★ เนื้อหาบทเรียน บทละ 1 ไฟล์
/js/lessons/_template.js ★ แม่แบบสำหรับเขียนบทใหม่
/js/engine/
  scene3d.js             ฉาก 3 มิติ: กล้อง OrbitControls, เรนเดอร์เมื่อเปลี่ยน, การแตะ, ป้ายชื่อ
  parts.js               ★ ชิ้นส่วน 3 มิติแบบ procedural ทั้งหมด
  esp32-pins.js          ข้อมูลขา 30 ขาของ DevKit V1
  sim-scene.js           ★ สร้างวงจรจากข้อมูลบทเรียน + เชื่อมกับ simulator
  sim-panel.js           แท็บ "จำลอง 3 มิติ": ปุ่มรัน โค้ด Serial Monitor อินพุต
  simulator.js           ตัวจำลองคำสั่ง Arduino และตัวรันสคริปต์
  quiz.js                แบบทดสอบ
  progress.js            เก็บความก้าวหน้าใน localStorage + ส่งออก JSON
  report.js              สร้างรายงาน Excel 3 ชีต (สรุป, รายบท, ประวัติสอบ)
  xlsx.js                ตัวเขียนไฟล์ .xlsx ขนาดเล็ก (zip + XML) ไม่ต้องใช้ไลบรารี
  xlsx-read.js           ตัวอ่านไฟล์ .xlsx (รองรับไฟล์ที่ถูกบันทึกซ้ำใน Excel)
  class-report.js        รวมไฟล์นักศึกษา ตรวจความสอดคล้อง และสร้าง Excel ทั้งห้อง
  lesson-doc.js          แปลงบทเรียนเป็น HTML เอกสาร A4 (ใช้ทั้ง print และ handbook)
  circuit-snapshot.js    ถ่ายภาพวงจร 3 มิติเป็นรูปนิ่งสำหรับเอกสาร
  access.js              กฎการปลดล็อกบท
  lessons.js             โหลดบทเรียนจากทะเบียน
  highlight.js           syntax highlight โค้ด Arduino
  resistor-colors.js     รหัสสีตัวต้านทาน
/vendor/three/           Three.js r187 (+ OrbitControls, CSS2DRenderer, RoomEnvironment)
/assets/                 ฟอนต์ และไอคอน
```

ไฟล์ที่มี ★ คือไฟล์ที่ผู้สอนมักแก้ ส่วนที่เหลือเป็น engine ไม่จำเป็นต้องแตะเมื่อเพิ่มบทเรียน

---

## 4. ตั้งค่าเว็บ

แก้ที่ `js/config.js` ที่เดียว

```js
export const SITE = {
  name: "TRU Maker Lab",        // ชื่อเว็บ (แสดงทุกหน้า)
  tagline: "...",               // คำอธิบายใต้หัวข้อหน้าแรก
  storagePrefix: "esp32lab",    // prefix ของ localStorage — เปลี่ยนถ้าใช้หลายเว็บในโดเมนเดียวกัน
  passPercent: 70,              // เกณฑ์ผ่านแบบทดสอบ (%)
  lockLessons: true,            // true = ต้องผ่านแบบทดสอบบทก่อนหน้าจึงเปิดบทถัดไป
  printAnswerKey: false,        // true = หน้าเอกสาร PDF มีตัวเลือก "แนบเฉลย" (ทำเอกสารอบรม)
  board: "esp32",               // บอร์ดเริ่มต้น: "esp32" หรือ "uno" (ผู้เรียนสลับได้ที่แถบเมนู)
};
```

> ชื่อในแท็บ `<title>` ของไฟล์ HTML เขียนไว้ตรง ๆ ด้วย ถ้าเปลี่ยนชื่อเว็บให้ค้นหาคำว่า `TRU Maker Lab` แล้วแทนที่ทั้งโปรเจกต์
> ถ้าเปลี่ยน `storagePrefix` ต้องแก้คำว่า `esp32lab.theme` ใน `js/theme-init.js` ให้ตรงกันด้วย

**ปุ่ม "เรียนต่อ" บนหน้าแรก:** ไปบทที่เปิดล่าสุดแต่ยังไม่ผ่าน ถ้ายังไม่เคยเปิดบทไหน จะไปบทแรกที่ยังไม่ผ่านตามลำดับ

**กฎการล็อกบท:** บทหนึ่งเปิดได้เมื่อผ่านแบบทดสอบของ *ทุกบทก่อนหน้าที่มีแบบทดสอบ* (บทที่ยังไม่มีแบบทดสอบไม่ขวาง) ตั้ง `lockLessons: false` เพื่อเปิดทุกบท เช่น ตอนอาจารย์ตรวจเนื้อหา

---

### ฉบับ Arduino UNO R3

เว็บมี 2 ฉบับ เลือกได้ที่ช่อง **ESP32 / UNO R3** บนแถบเมนู หรือส่งลิงก์ `index.html?board=uno` ให้ผู้เรียน (เบราว์เซอร์จะจำบอร์ดที่เลือกไว้) ถ้าทั้งเว็บใช้สำหรับงานอบรม UNO อย่างเดียว ตั้ง `board: "uno"` ใน `config.js`

| | ESP32 | Arduino UNO R3 |
|---|---|---|
| บทเรียน | 34 บท (`LESSONS`) | 19 บท (`LESSONS_UNO`) ไม่มีบท Wi-Fi/IoT |
| แท็บที่ 4 | ฉากจำลอง 3 มิติ (ESP32 คร่อมเบรดบอร์ด) | ฉากจำลอง 3 มิติ (UNO วางหลังเบรดบอร์ด ต่อสายจากหัวต่อ) |
| ความก้าวหน้า | `esp32lab.progress.v1` | `esp32lab.uno.progress.v1` แยกจากกัน |
| เครื่องมือ | ทั้งหมด | ไม่แสดงบอร์ด ESP32 3 มิติ และเครื่องมือเครือข่าย |

บทฉบับ UNO อยู่ที่ `js/lessons/uno/` ส่วนใหญ่สร้างจากบท ESP32 ด้วย `adapt()` โดยเขียนเฉพาะจุดที่ต่าง:

```js
import base from "../05-blink.js";
import { adapt } from "./adapt.js";
export default adapt(base, {
  id: "04",
  replace: [["ขามีแรงดันประมาณ <strong>3.3 V</strong>", "ขามีแรงดันประมาณ <strong>5 V</strong>"]],
  edit(l) { /* แก้ตาราง แบบทดสอบ ฯลฯ */ },
});
```

- ข้อความใน `replace` ต้องเจออย่างน้อย 1 ครั้ง ถ้าบท ESP32 ถูกแก้จนหาไม่เจอ หน้าเว็บจะแจ้งข้อผิดพลาดทันที
- "บทที่ N" ในข้อความเดิมแปลงเป็นเลขฉบับ UNO อัตโนมัติ ข้อความที่เขียนใหม่ให้ใช้ `บทที่ #4` (เลขฉบับ UNO แล้ว)
- โค้ดที่แก้ด้วย `replace` ต้องรักษาจำนวนบรรทัดเดิม ไม่งั้นคำอธิบายรายบรรทัดจะเลื่อน ถ้าต้องเปลี่ยนมากให้เขียน `code` ใหม่ทั้งก้อน

**ฉากจำลอง 3 มิติของฉบับ UNO** สร้างจากฉากของบท ESP32 ด้วย `unoSim()` ใน `js/lessons/uno/sim-convert.js`: หาว่าสายเส้นไหนเคยต่อกับขา ESP32 ขาใด แล้วย้ายไปเสียบหัวต่อ UNO ขาที่ตรงกัน (อ้างถึงขา UNO ด้วย `"U:D9"`, `"U:A0"`, `"U:5V"`, `"U:GND2"`) แปลงเลขขาในสคริปต์ตาม `pinMap` และรวมเบรดบอร์ด 2 แผ่นเป็นแผ่นเดียวด้วย `merge` ตัวจำลองของ UNO ใช้ ADC 10 บิต (0–1023) และ LED บนบอร์ดที่ขา 13 โมเดลบอร์ดอยู่ที่ `createUnoR3()` ใน `parts.js` และข้อมูลขาที่ `js/engine/uno-pins.js` ตารางต่อสายของแต่ละบทต้องใช้รูเดียวกับฉาก 3 มิติ

**สิ่งที่ฉบับ UNO เปลี่ยนจาก ESP32:** ไฟ 5 V แทน 3.3 V, ADC 10 บิต (0–1023) ที่ขา A0–A5, PWM ด้วย `analogWrite()` เฉพาะขา 3, 5, 6, 9, 10, 11, ไลบรารี `Servo.h`, I²C ที่ A4/A5, ไม่มี `Serial.printf()`, ต่อ HC-SR04 ตรงได้ไม่ต้องแบ่งแรงดัน, บท DHT22 แสดงผลบนจอ LCD แทน OLED และบทที่ 1 เขียนใหม่เป็นเรื่องบอร์ด UNO และการติดตั้ง Arduino IDE

## 5. เพิ่มบทเรียนใหม่ทีละขั้น

เพิ่มบทได้โดย **ไม่ต้องแก้ engine** — สร้างไฟล์ 1 ไฟล์ และลงทะเบียน 1 บรรทัด

### ขั้นที่ 1: คัดลอกแม่แบบ

คัดลอก `js/lessons/_template.js` เป็นไฟล์ใหม่ เช่น `js/lessons/14-lcd.js` (ดูตัวอย่างเต็มที่ `05-blink.js`)

### ขั้นที่ 2: ลงทะเบียนใน `js/lessons/index.js`

```js
export const LESSONS = [
  // ...บทเดิม
  { id: "14", file: "./14-lcd.js" },
];
```

ลำดับใน `LESSONS` = ลำดับการเรียน (ใช้กับปุ่ม "บทถัดไป →" และการล็อก)

ใส่ `after: ["05", "09"]` ในบรรทัดของบทเพื่อบอกบทที่แนะนำให้เรียนก่อน เป็นคำแนะนำเท่านั้น ไม่ล็อกบท: หน้าบทเรียนจะแสดงกล่อง "แนะนำให้เรียนบทเหล่านี้ก่อน" และการ์ดบนหน้าแรกจะแสดงคำแนะนำเฉพาะบทที่ยังไม่เริ่ม (ซ่อนเมื่อผ่านบทที่แนะนำครบแล้ว) ถ้าต้องการหมวดใหม่ ให้เพิ่มใน `CATEGORIES`

### ขั้นที่ 3: กรอกข้อมูลบท

```js
export default {
  id: "14",                      // ต้องตรงกับทะเบียน
  category: "project",           // start | basic | led | input | sound | prog | display | sensor | iot | project
  title: "จอ LCD",
  subtitle: "คำอธิบาย 1 บรรทัดบนการ์ด",
  icon: "📟",
  duration: 45,                  // นาที
  objectives: ["...", "..."],
  principle: [...],              // แท็บ 1
  wiring: {...},                 // แท็บ 2
  code: {...},                   // แท็บ 3
  sim: {...},                    // แท็บ 4 (ใส่ null ได้ถ้ายังไม่มี)
  quiz: {...},                   // แท็บ 5
};
```

ใส่ `status: "draft"` ระหว่างเขียน จะขึ้นป้าย "กำลังจัดทำ" บนการ์ด ส่วนไหนยังไม่มีให้ใส่ `null` หน้าเว็บจะแสดงข้อความแทน

#### แท็บ 1 — `principle` (array ของ block เรียงบนลงล่าง)

| type | ข้อมูล | ผลลัพธ์ |
|---|---|---|
| `html` | `html: "<h2>…</h2><p>…</p>"` | เนื้อหา HTML |
| `callout` | `variant: "tip" \| "warn" \| "danger" \| "ok"`, `title`, `html` | กล่องเน้น |
| `figure` | `svg: "<svg …>"`, `caption` | ภาพ SVG |
| `tool` | `tool: "ohm" \| "resistor" \| "breadboard" \| "led-r" \| "pwm" \| "layers" \| "subnet" \| "board3d"`, `note`, `options` | ฝังเครื่องมือโต้ตอบ (board3d เป็นลิงก์) |

> ใน SVG ใช้ `style="fill:var(--text)"` / `stroke:var(--border-strong)` แทนสีตายตัว เพื่อให้แสดงผลดีทั้งโหมดสว่างและมืด

#### แท็บ 2 — `wiring`

```js
wiring: {
  parts: ["ESP32 DevKit V1 × 1", "LED × 1"],
  table: [{ device: "LED", pin: "ขายาว (+)", to: "GPIO 2 ผ่าน 220 Ω", wire: "#e5484d" }],
  figure: { svg: "<svg …>", caption: "…" },
  warnings: [{ variant: "danger", title: "…", html: "<p>…</p>" }],
}
```

#### แท็บ 3 — `code`

```js
code: {
  filename: "sketch.ino",
  source: `void setup() {\n  pinMode(2, OUTPUT);\n}\n...`,   // ใช้ backtick
  notes: { 2: "คำอธิบายบรรทัดที่ 2 (เขียน HTML ได้)" },        // เลขบรรทัด → คำอธิบาย
}
```

#### แท็บ 4 — `sim` (ฉากจำลอง 3 มิติ)

```js
sim: {
  camera: { position: [6, 88, 92], target: [4, -2, 0] },   // หน่วยมิลลิเมตร
  watch: [2],                                              // ขาที่แสดงสถานะใต้ฉาก
  sound: false,                                            // true = แสดงปุ่มปิดเสียง (บทที่ใช้ tone)
  circuit: {
    breadboard: { rows: 30 },                // 30 (ครึ่งแผ่น) หรือมากกว่าถ้าชิ้นส่วนเยอะ
    board: { row: 5, flip: false },          // ESP32 เสียบคร่อมเบรดบอร์ด (ดูตารางขาด้านล่าง)
    parts: [
      { id: "r1", type: "resistor", ohms: 220, from: "c25", to: "c29" },
      { id: "led1", type: "led", color: "red", anode: "d29", cathode: "d30", gpio: 2 },
    ],
    wires: [{ id: "w1", from: "a16", to: "a25", color: "red", height: 8 }],
    flows: [{ gpio: 2, path: ["b16", "w1", "r1", "led1", "w2", "w3", "b18"] }],
  },
  labels: { pins: ["R11", "R13"], parts: { r1: "220 Ω", led1: "LED" } },
  inputs: [],                                // ปุ่มกด / slider (ดูด้านล่าง)
  script: { setup: [...], loop: [...] },     // สคริปต์จำลอง
}
```

**ชื่อรูบนเบรดบอร์ด:** `a1`–`j30` (แถว 1–30, คอลัมน์ a–j) และรางไฟ `A+:5`, `A-:5` (ฝั่งคอลัมน์ a), `J+:5`, `J-:5` (ฝั่งคอลัมน์ j) — รางไฟเว้นรูทุก 6 แถว (แถว 3, 9, 15, 21, 27, 33, 39 ไม่มีรูราง)

**ตำแหน่งขา ESP32 เมื่อ `board: { row: 5 }`** — บอร์ดกว้างจนเหลือรูว่างแค่คอลัมน์ **a** ใช้สายจากรู `a<แถว>` ได้เฉพาะแถวขวา:

| แถว | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ขา | D23 | D22 | TX0 | RX0 | D21 | D19 | D18 | D5 | TX2 | RX2 | D4 | D2 | D15 | GND | 3V3 |
| id | R0 | R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 | R10 | R11 | R12 | R13 | R14 |

**เบรดบอร์ด 2 แผ่น `breadboard: { rows: 30, count: 2 }`** — บอร์ดคร่อมกลางระหว่าง 2 แผ่น ใช้ขาได้ครบทั้งสองแถว (ไม่ต้อง flip) ชื่อรูต้องขึ้นต้นด้วยเลขแผ่น เช่น `"1:g16"`, `"2:c19"`, `"2:J-:20"`
- แผ่น 1 (ด้านหลัง): แถวขวา D23…3V3 เสียบคอลัมน์ **j** แถว 5–19 → รูว่าง `1:f`–`1:i` ของแถวนั้น (ลำดับแถวเหมือนตารางแรก)
- แผ่น 2 (ด้านหน้า): แถวซ้าย EN…VIN เสียบคอลัมน์ **a** แถว 5–19 (EN = แถว 5, VP = 6, VN = 7, D34 = 8, D35 = 9, D32 = 10, D33 = 11, D25 = 12, D26 = 13, D27 = 14, D14 = 15, D12 = 16, D13 = 17, GND = 18, VIN = 19) → รูว่าง `2:b`–`2:e`
- รางไฟที่ใช้ได้: `1:A±` (ขอบหลัง) และ `2:J±` (ขอบหน้า) ส่วนรางตรงกลางถูกบอร์ดบังอยู่

**เมื่อ `board: { row: 5, flip: true }`** (หมุนบอร์ด 180° ให้ใช้ขาแถวซ้ายได้ เช่น VIN 5 V หรือขา ADC1):

| แถว | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ขา | VIN | GND | D13 | D12 | D14 | D27 | D26 | D25 | D33 | D32 | D35 | D34 | VN | VP | EN |
| id | L14 | L13 | L12 | L11 | L10 | L9 | L8 | L7 | L6 | L5 | L4 | L3 | L2 | L1 | L0 |

เมื่อ flip เสาอากาศของบอร์ดจะยื่นคลุมแถว 20–23 ควรวางชิ้นส่วนตั้งแต่แถว 24 ขึ้นไป

**ชนิดชิ้นส่วน (`parts[].type`)**

| type | ฟิลด์ | หมายเหตุ |
|---|---|---|
| `led` | `color` (red/green/blue/yellow/white), `anode`, `cathode`, `gpio`, `brightness` | สว่างตามระดับขา (รองรับ PWM) |
| `resistor` | `ohms`, `from`, `to` | แถบสีคำนวณจากค่าอัตโนมัติ — ขาต้องอยู่คนละแถว |
| `button` | `from` (เช่น `e21`), `to` (มุมตรงข้าม เช่น `f23`) | ปุ่ม 4 ขาคร่อมร่องกลาง |
| `pot` | `pins: [ขา1, ขากลาง, ขา3]`, `label` | VR ลูกบิดหมุนตาม slider |
| `ldr` | `from`, `to` | |
| `touchpad` | `at` | แผ่นโลหะสำหรับ Touch |
| `piezo` | `plus`, `minus`, `gpio` | สั่นและแสดงวงคลื่นเมื่อ tone() |
| `servo` | `pins: [GND, VCC, SIG]`, `gpio`, `at: { row, front }`, `bin` | ตัววางหน้าเบรดบอร์ด, `bin: true` = มีถังขยะ |
| `ultrasonic` | `pins: [VCC, TRIG, ECHO, GND]`, `distance` | HC-SR04 พร้อมวัตถุเลื่อนตาม slider |
| `lcd` | `pins: [GND, VCC, SDA, SCL]` | จอ 16×2 แสดงข้อความจาก `lcdPrint` |
| `rgb` | `pins: [R, ขาร่วม, G, B]`, `gpio: { r, g, b }` | LED RGB แคโทดร่วม ผสมสีอัตโนมัติ |
| `oled` | `pins: [GND, VCC, SCL, SDA]` | จอ OLED 128×64 พิกเซลขาวดำจริง วาดจากคำสั่ง `oled…` |
| `dht` | `pins: [VCC, DATA, NC, GND]` | DHT22 อ่านค่าจากอินพุต `{ temp, hum, dhtFail }` |
| `soil` | `pins: [GND, VCC, AOUT]`, `at: { row, front }` | เซนเซอร์ดินในกระถาง ดินและใบไม้เปลี่ยนสีตาม `toPart` (0–1) |
| `relay` | `pins: [IN, VCC, GND]`, `gpio`, `activeLow`, `at: { row, front }` | รีเลย์ + หลอดไฟ + รางถ่าน มีเสียงคลิก (ใส่ `sound: true`) |
| `pir` | `pins: [VCC, OUT, GND]` | PIR HC-SR501 กดค้างเพื่อจำลองคนเดินผ่าน |
| `keypad` | `pins: [R1…R4, C1…C4]`, `at: { row, front }` | Keypad 4×4 กดปุ่มในฉากได้ |
| `rc522` | `pins: [SDA, SCK, MOSI, MISO, IRQ, GND, RST, 3.3V]`, `at: { row, front }` | เครื่องอ่าน RFID แสดงบัตรเมื่อแตะ |
| `router` | `at: { row, back }`, `cloud: true` (ไม่บังคับ) | เราเตอร์ Wi-Fi หลังเบรดบอร์ด มีวงคลื่นและแพ็กเก็ตข้อมูล (ไม่ต้องต่อสาย) ถ้าใส่ `cloud` จะมีก้อนเมฆแทนบริการบนอินเทอร์เน็ต |

**สายไฟ (`wires`)**: `from`, `to`, `color` (red, black, yellow, green, blue, orange, white, purple หรือรหัส `#rrggbb`), `height` (ความโค้ง มม.)

**เส้นทางกระแส (`flows`)**: เรียงชื่อรู/สาย/ชิ้นส่วนจากขั้ว + ไป − ระบบต่อจุดให้เอง อนุภาคจะวิ่งเมื่อขา `gpio` เป็น HIGH (`scale` = ความเร็วสัมพัทธ์)

**อินพุตระหว่างรัน (`inputs`)**

```js
inputs: [
  { type: "button", part: "btn1", gpio: 4, label: "ปุ่ม D4" },          // กดค้าง → LOW (activeLow: false = HIGH, icon: "🚶" เปลี่ยนไอคอน)
  { type: "touch",  part: "pad1", gpio: 4, label: "แตะแผ่นโลหะ" },       // touchRead() ลดลงเมื่อแตะ
  { type: "slider", part: "pot1", gpio: 4, label: "หมุน VR", min: 0, max: 100, value: 50, unit: "%",
    toAnalog: (v) => v / 100 * 4095,     // ค่า ADC 0–4095
    toPart: (v) => v / 100,              // ส่งให้ชิ้นส่วน (หมุน VR / ระยะ HC-SR04)
    // toInput: (v) => ({ pulseUs: v * 58 }),  // ค่าอื่น ๆ เช่นพัลส์ ECHO
    // ambient: (v) => v / 100,                // ความสว่างของฉาก 0–1
    // format: (v) => `${v} lux`,              // ข้อความที่แสดง
  },
  { type: "toggle", gpio: 4, label: "ถอดสาย DATA", toInput: (on) => ({ dhtFail: on }) },   // สวิตช์เปิด/ปิด
  { type: "keypad", part: "kp", label: "Keypad" },                                         // แผงปุ่มใต้ฉาก + ปุ่มในฉาก
  { type: "cards", part: "rc", cards: [{ label: "บัตร A", uid: "A1 B2 C3 D4", color: "#2f6fd6" }] },  // ปุ่มแตะบัตร RFID
]
```

**เครือข่ายและโทรศัพท์จำลอง** — ใส่ `net: true` เพื่อแสดงสถานะ Wi-Fi และ `phone: true` เพื่อแสดงโทรศัพท์ข้างฉาก โทรศัพท์เปิดหน้าเว็บที่สคริปต์ส่งด้วย `serverSend` จริง (แสดงใน Shadow DOM) ลิงก์ที่ขึ้นต้นด้วย `/` จะส่งคำขอกลับมาที่ `serverNextRequest()` ดูตัวอย่างที่ `25-webserver.js` — ทั้งหมดเป็นการจำลอง ไม่มีการเชื่อมต่อเครือข่ายจริง

**แอปบนโทรศัพท์จำลอง** — แทน `phone: true` ด้วยอ็อบเจกต์: `{ app: "dashboard", title, widgets: [{ type: "gauge" | "switch", topic, label, unit, min, max, on, off }] }` (รับ `mqttPublish` และส่งคำสั่งกลับเข้า `mqttNext()`; เพิ่ม `type: "status"` สำหรับค่าข้อความ, `checked: true` ให้สวิตช์เริ่มเปิด และ `compact: true` เพื่อวางการ์ดแบบ 2 คอลัมน์), `{ app: "notify", title }` (รับ `httpPost` เป็นการแจ้งเตือน ใช้ header `Title`) หรือ `{ app: "sheet", title, columns, toRow: (req) => [...] }` (แปลง `httpPost` เป็นแถวในสเปรดชีต) ดูตัวอย่างที่บท 26–28 และ `{ app: "terminal", title, port, udpPort, stats, send, quick: [...] }` (เทอร์มินัล TCP/UDP ดูบท 30–31)

**แผงแพ็กเก็ต** — ใส่ `packets: true` เพื่อแสดงรายการ TCP/UDP/DNS และใช้สไลเดอร์ `toNet: (v) => ({ loss: v / 100 })` เพื่อจำลองแพ็กเก็ตหาย

```js
inputs: [{ type: "toggle", label: "ปิดเราเตอร์", toNet: (on) => ({ routerOn: !on }) }]   // หรือ passOk: false = รหัสผ่านผิด
```

**สคริปต์จำลอง (`script`)** — ไม่ได้แปลภาษา C++ จริง แต่ระบุว่าแต่ละบรรทัดทำอะไร

```js
script: {
  setup: [
    { line: 5, action: (sim) => sim.pinMode(2, sim.OUTPUT) },
  ],
  loop: [
    { line: 9,  action: (sim) => sim.digitalWrite(2, sim.HIGH) },
    { line: 10, delay: 500 },                                   // delay(500)
    { line: 14, action: (sim) => (sim.digitalRead(4) === sim.LOW ? null : "else") }, // if → กระโดด
    { line: 17, label: "else", action: (sim) => sim.digitalWrite(2, sim.LOW) },
  ],
}
```

- `line` = เลขบรรทัดในโค้ด (ไฮไลต์ขณะรัน), `delay` = เวลา ms ของ `delay()`
- `action` คืนชื่อ `label` เพื่อกระโดด (ใช้ทำ if/else และลูป for) คืน `null` เพื่อไปบรรทัดถัดไป
- เก็บตัวแปรของโปรแกรมใน `sim.vars` เช่น `sim.vars.count` (ล้างเมื่อกดรีเซ็ต)
- `loop: []` = loop() ว่าง โปรแกรมจบหลัง setup
- `lineTime: 20` (ระดับเดียวกับ setup/loop) = ให้ทุกบรรทัดใช้เวลาบอร์ด 20 ms — **จำเป็นสำหรับโค้ดที่ใช้ `millis()` โดยไม่มี `delay()`** ไม่งั้นเวลาในการจำลองจะไม่เดิน
- คืนค่า `0` จาก action = กลับไปเริ่ม loop() ใหม่ทันที (ใช้แทน `}` ท้าย loop เช่นหลัง `break;`)

**คำสั่งที่ใช้ได้ใน `action(sim)`**

| กลุ่ม | คำสั่ง |
|---|---|
| ดิจิทัล | `pinMode(g, mode)`, `digitalWrite(g, v)`, `digitalRead(g)` — ค่าคงที่ `sim.HIGH`, `sim.LOW`, `sim.OUTPUT`, `sim.INPUT`, `sim.INPUT_PULLUP` |
| แอนะล็อก / PWM | `analogRead(g)`, `analogReadResolution(bits)`, `analogWrite(g, 0–255)`, `ledcAttach(g, freq, bits)`, `ledcWrite(g, duty)`, `touchRead(g)`, `map(x, a, b, c, d)`, `constrain(x, lo, hi)` |
| Wi-Fi | `wifiBegin(ssid)`, `wifiConnected()`, `wifiStatus()`, `wifiIP()`, `wifiRSSI()`, `ntpConfig()`, `ntpTime()` (คืน `{ h, m, s, text }` หรือ `null`) |
| เว็บเซิร์ฟเวอร์ | `serverBegin()`, `serverNextRequest()` (คืน path หรือ `null`), `serverSend(code, type, body)` |
| TCP/IP | `wifiSubnet()`, `wifiGateway()`, `wifiDNS()`, `wifiMAC()`, `dnsResolve(host)`, `tcpListen(port)`, `tcpAccept()`, `tcpConnected()`, `tcpAvailable()`, `tcpRead()`, `tcpWrite(text)`, `tcpStop()`, `udpSend(port, text)` |
| MQTT / HTTP | `mqttConnect()`, `mqttConnected()`, `mqttSubscribe(topic)`, `mqttPublish(topic, payload)`, `mqttNext()` (คืน `{ topic, payload }` หรือ `null`), `httpPost(url, body, headers, okCode = 200)` (คืนรหัสตอบกลับ หรือ `-1` เมื่อไม่มี Wi-Fi) |
| เซนเซอร์ | `dhtReadTemp(g)`, `dhtReadHum(g)` (คืน `NaN` เมื่ออินพุต `dhtFail` เป็นจริง), `keypadGetKey()` (คืน `null` ถ้าไม่มี), `rfidNewCard()`, `rfidReadUid()` |
| เวลา | `millis()`, `delay(ms)` (ภายใน action), `delayMicroseconds(us)`, `pulseIn(g)` |
| เสียง / มอเตอร์ | `tone(g, freq, ms?)`, `noTone(g)`, `servoAttach(g)`, `servoWrite(g, angle)` |
| Serial | `serialBegin(baud)`, `serialPrint(x)`, `serialPrintln(x)` |
| LCD | `lcdInit()`, `lcdClear()`, `lcdSetCursor(col, row)`, `lcdPrint(text)`, `lcdBacklight(on)` |
| OLED | `oledBegin()`, `oledClear()`, `oledTextSize(n)`, `oledCursor(x, y)`, `oledPrint(x)`, `oledPrintln(x)`, `oledRect(x, y, w, h, fill)`, `oledLine(x0, y0, x1, y1)`, `oledCircle(x, y, r, fill)`, `oledDisplay()` — วาดลง buffer แล้ว `oledDisplay()` จึงขึ้นจอ (เหมือน Adafruit_SSD1306) |

#### แท็บ 5 — `quiz`

```js
quiz: {
  passPercent: 70,     // ไม่ใส่ = ใช้ค่าจาก config.js
  questions: [
    { type: "mcq", q: "คำถาม", choices: ["ก", "ข", "ค", "ง"], answer: 1, explain: "เหตุผล" }, // answer = index เริ่ม 0
    { type: "tf",  q: "ข้อความ", answer: true, explain: "เหตุผล" },
  ],
}
```

ระบบสุ่มลำดับข้อและตัวเลือกให้เอง (ใส่ `shuffleChoices: false` ในข้อที่ไม่ต้องการสลับตัวเลือก เช่น "ถูกทุกข้อ")

### ขั้นที่ 4: ทดสอบ

เปิด `http://localhost:8000/lesson.html?id=14` ตรวจทั้ง 5 แท็บ — ถ้ามีข้อผิดพลาดจะแสดงในหน้าเว็บและใน Console ของเบราว์เซอร์ (`F12`)

---

## 6. เพิ่มชิ้นส่วน 3 มิติใหม่

ชิ้นส่วนทุกชิ้นสร้างจาก geometry ของ Three.js (ไม่ใช้ไฟล์ .glb) หน่วยเป็น **มิลลิเมตร** แกน x = ตามแถวเบรดบอร์ด, y = ขึ้นบน, z = ตามคอลัมน์ ผิวบนของเบรดบอร์ดอยู่ที่ y = 0

### ขั้นที่ 1: เขียนฟังก์ชันใน `js/engine/parts.js`

ทุกชิ้นคืนค่า object รูปแบบเดียวกัน ตัวอย่างเซนเซอร์ 3 ขา:

```js
export function createTempSensor(o = {}) {
  const [p0, p1, p2] = o.legs;                 // ตำแหน่งรู (THREE.Vector3)
  const g = new THREE.Group();
  for (const p of o.legs) g.add(box(0.5, 6, 0.5, "silver", p.x, 2, p.z));   // ขา
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 2.4, 5, 24, 1, false, 0, Math.PI),     // ทรงครึ่งกระบอก (TO-92)
    material("chip"));
  body.position.set(p1.x, 7, p1.z);
  g.add(body);
  const hit = hitBox(9, 12, 6, p1.x, 5, p1.z);  // กล่องรับการแตะ (ไม่ถูกวาด)
  g.add(hit);
  return {
    kind: "temp",
    object: g,
    pickables: [{ mesh: hit, info: { type: "component", id: o.id, part: "temp", priority: 5,
      title: "เซนเซอร์อุณหภูมิ", desc: "คำอธิบายที่แสดงเมื่อผู้เรียนแตะชิ้นส่วนนี้" } }],
    setValue(v) { /* เปลี่ยนรูปลักษณ์ตาม slider (ไม่จำเป็น) */ },
  };
}
```

ตัวช่วยที่มีให้ใน parts.js: `box(w, h, d, วัสดุ, x, y, z)`, `material("silver" | "gold" | "plastic" | "chip" | "shield" | …)`, `hitBox(...)`, `decal(canvas, w, d, y)` (ลายสกรีนจาก canvas)

ฟังก์ชันเสริมที่ engine เรียกใช้ถ้ามี: `setLevel(0–1)` (ตามขา gpio), `setPressed(bool)` (ปุ่ม), `setValue(v)` (slider), `flowPoints()` (เส้นทางอนุภาคกระแส), `tick(dt)` (แอนิเมชัน)

### ขั้นที่ 2: ลงทะเบียนใน `PLACERS` ของ `js/engine/sim-scene.js`

```js
temp: (p, bb) => createTempSensor({ id: p.id, legs: p.pins.map((h) => bb.hole(h)) }),
```

### ขั้นที่ 3: ใช้ในบทเรียน

```js
parts: [{ id: "t1", type: "temp", pins: ["c24", "c25", "c26"] }],
inputs: [{ type: "slider", part: "t1", gpio: 4, label: "🌡️ อุณหภูมิ", min: 0, max: 50, value: 25, unit: "°C",
           toAnalog: (c) => (c * 0.01 / 3.3) * 4095, toPart: (c) => c }],
```

> เคล็ดลับประสิทธิภาพ: ใช้วัสดุร่วมกันผ่าน `material()` และใช้ `InstancedMesh` เมื่อมีชิ้นซ้ำจำนวนมาก (ดูขา ESP32 และรูเบรดบอร์ดเป็นตัวอย่าง)

---

## 7. ความก้าวหน้าและไฟล์ Excel / JSON

- แถบบน: หน้าแรก · **บทเรียน** (เมนูย่อย ESP32 / Arduino UNO R3 แสดงรายชื่อบท ใช้ชื่อจาก `title` ในทะเบียนบท) · ความก้าวหน้า · ปุ่มธีม
- ชื่อและรหัสนักศึกษาใช้ร่วมกันทุกบอร์ด (`esp32lab.student`) ส่วนความก้าวหน้าแยกตามบอร์ด
- ความก้าวหน้าเก็บใน `localStorage` ของเบราว์เซอร์เครื่องนั้น (key `esp32lab.progress.v1`) — ล้างข้อมูลเบราว์เซอร์หรือเปลี่ยนเครื่อง ความก้าวหน้าจะหาย
- หน้า **ความก้าวหน้า** มีช่องกรอก **ชื่อ–นามสกุล** และ **รหัสนักศึกษา** ปุ่ม **ส่งออกผลเป็น Excel** (ต้องกรอกทั้งสองช่อง) ลิงก์ **ส่งออกเป็น JSON** สำหรับข้อมูลดิบ และ **รีเซ็ตความก้าวหน้า**
- ชื่อไฟล์: `makerlab-<รหัสนักศึกษา>-<วันที่>.xlsx` (หรือ `.json`)

ไฟล์ Excel มี 3 ชีต:

| ชีต | เนื้อหา |
|---|---|
| สรุป | ชื่อ, รหัส, วันเวลาส่งออก, จำนวนบทที่ผ่าน/กำลังเรียน/ยังไม่เริ่ม, ความก้าวหน้า %, คะแนนเฉลี่ย, เกณฑ์ผ่าน |
| รายบท | 1 แถวต่อบท: หมวด, สถานะ (สีเขียว = ผ่าน, สีส้ม = กำลังเรียน), คะแนนสูงสุด, จำนวนครั้งที่สอบ, วันที่ผ่าน, เปิดครั้งแรก/ล่าสุด, จำนวนแท็บที่เปิดดู |
| ประวัติสอบ | 1 แถวต่อการสอบ 1 ครั้ง พร้อมวันเวลา คะแนน และผล (เก็บล่าสุด 20 ครั้งต่อบท) |

หัวตารางตรึงไว้และมีตัวกรอง วันที่เป็นค่าวันที่จริงของ Excel จึงเรียงและกรองได้ (แสดงตามรูปแบบวันที่ของเครื่อง เช่น ปี พ.ศ. บนเครื่องที่ตั้งภาษาไทย) ไฟล์สร้างในเบราว์เซอร์ด้วย `js/engine/xlsx.js` ไม่ต้องใช้อินเทอร์เน็ตหรือไลบรารีเพิ่ม

รูปแบบไฟล์ JSON (สำหรับนำเข้าระบบอื่น):

```json
{
  "app": "TRU Maker Lab",
  "format": "esp32lab-progress",
  "formatVersion": 1,
  "exportedAt": "2026-11-08T04:44:09.644Z",
  "student": { "name": "สมชาย ใจดี", "studentId": "6612345678" },
  "summary": { "lessonsTotal": 34, "lessonsPassed": 5, "lessonsStarted": 1, "percent": 15 },
  "lessons": [
    {
      "id": "05", "title": "ไฟกะพริบ", "status": "passed",
      "tabsVisited": ["principle", "wiring", "code", "sim", "quiz"],
      "quizBest": 100, "quizAttempts": 2,
      "quizHistory": [{ "at": "2026-11-08T04:44:03Z", "score": 60 }, { "at": "2026-11-08T04:44:05Z", "score": 100 }],
      "passedAt": "2026-11-08T04:44:05Z", "lastOpenedAt": "2026-11-08T04:44:09Z"
    }
  ]
}
```

`status`: `passed` (ผ่านแบบทดสอบ) · `started` (เปิดบทแล้ว) · `not-started`

> **ข้อจำกัด:** เว็บไม่มี backend ข้อมูลและเฉลยอยู่ฝั่งผู้เรียนทั้งหมด ผู้ที่มีความรู้ด้านเว็บสามารถแก้ไขผลได้ และไฟล์ Excel ก็แก้ไขได้ง่าย จึงเหมาะกับการติดตามการเรียนรู้ ไม่ใช่การสอบวัดผลอย่างเป็นทางการ

---

**เอกสาร PDF ของแต่ละบท:** ปุ่ม **📄 เอกสาร PDF** ในหน้าบทเรียนเปิด `print.html?id=xx` ซึ่งจัดเนื้อหาทั้ง 5 แท็บเป็นเอกสาร A4 พร้อมภาพวงจร 3 มิติ 2 มุมที่สร้างจากฉากจำลองโดยอัตโนมัติ กด **บันทึกเป็น PDF** แล้วเลือกปลายทาง "Save as PDF" ในหน้าต่างพิมพ์ ใช้การพิมพ์ของเบราว์เซอร์เพื่อให้สระและวรรณยุกต์ไทยถูกต้อง และข้อความใน PDF ค้นหาได้ เฉลยแบบทดสอบจะไม่แสดง เว้นแต่ตั้ง `printAnswerKey: true` (ข้อความเฉลยยังอยู่ในไฟล์ JS ของบทเรียนอยู่แล้ว การปิดตัวเลือกนี้จึงไม่ใช่การป้องกันโกง)

**คู่มือรวมเล่ม:** หน้าแรกส่วน "เอกสารและงานอบรม" → `handbook.html` เลือกบท (ติ๊กทั้งหมวดได้) ตั้งชื่อเล่ม แล้วกด **สร้างเอกสาร** ระบบสร้างปก สารบัญ (กดในไฟล์ PDF เพื่อไปยังบทได้) และภาพวงจร 3 มิติของทุกบท ทั้ง 34 บทใช้เวลาประมาณ 1–2 นาที ลิงก์ `handbook.html?ids=01,05,13` เปิดพร้อมเลือกบทไว้ให้ ท้ายกระดาษแสดงชื่อบทของหน้านั้นและเลขหน้า (สารบัญไม่มีเลขหน้า เพราะเบราว์เซอร์ยังคำนวณเลขหน้าปลายทางให้ไม่ได้)

**รวมคะแนนทั้งห้อง:** `teacher.html` ลากไฟล์ .xlsx หรือ .json ที่นักศึกษาส่งมาหลายไฟล์พร้อมกัน ไฟล์อ่านในเบราว์เซอร์เท่านั้น ไม่อัปโหลด ปิดหน้าแล้วข้อมูลหาย ได้ตารางนักศึกษาและสรุปรายบท และดาวน์โหลด Excel 3 ชีต: **ภาพรวมห้อง** (1 แถวต่อคน), **คะแนนรายบท** (ตารางคน × บท สีเขียว = ผ่าน), **สรุปรายบท** (จำนวนผ่าน คะแนนเฉลี่ย) รหัสซ้ำหลายไฟล์ใช้ไฟล์ที่ส่งออกล่าสุด

คอลัมน์ **ข้อสังเกต** ตรวจความสอดคล้องเบื้องต้น เช่น สถานะผ่านแต่คะแนนต่ำกว่าเกณฑ์, คะแนนสูงสุดไม่ตรงกับประวัติสอบ, ไฟล์ Excel ถูกเปิดแล้วบันทึกใหม่ด้วยโปรแกรมอื่น, ชื่อซ้ำต่างรหัส ข้อสังเกตไม่ได้พิสูจน์ว่าทุจริต และไฟล์ที่ไม่มีข้อสังเกตก็ยังอาจถูกแก้ได้

## 8. เบราว์เซอร์ที่รองรับและประสิทธิภาพ

| เบราว์เซอร์ | รุ่นขั้นต่ำ |
|---|---|
| Chrome / Edge (Windows, Android) | 89+ |
| Safari (macOS, iPhone, iPad) | 16.4+ (iOS 16.4) |
| Firefox | 108+ |

ฉาก 3 มิติต้องใช้ WebGL และ import map ถ้าเบราว์เซอร์เก่ากว่านี้จะขึ้นข้อความเตือน ส่วนเนื้อหา โค้ด และแบบทดสอบยังใช้ได้

**การออกแบบเพื่อมือถือ**

- เรนเดอร์เฉพาะตอนฉากเปลี่ยน (หมุนกล้อง / LED เปลี่ยน / มีแอนิเมชัน) ตอนนิ่งไม่ใช้ GPU
- หยุดเรนเดอร์และหยุดการจำลองเมื่อเลื่อนฉากออกนอกจอ สลับแท็บบทเรียน หรือสลับแอป
- จำกัด pixel ratio ที่ 1.5 บนอุปกรณ์จอสัมผัส (2 บนเดสก์ท็อป) และไม่ใช้ shadow map
- โหลด Three.js เฉพาะตอนเปิดแท็บ 3 มิติ / เครื่องมือบอร์ด 3 มิติ หน้าอื่นเปิดเร็ว
- ฉากใหญ่ที่สุด (บทที่ 13) ใช้ประมาณ 150 draw call / 45,000 สามเหลี่ยม

---

## 9. แก้ปัญหาที่พบบ่อย

| อาการ | สาเหตุ / วิธีแก้ |
|---|---|
| แก้เนื้อหาแล้วหน้าเว็บยังเป็นแบบเก่า | เบราว์เซอร์ใช้ไฟล์ในแคช — เปิดเว็บด้วย `python3 serve.py` หรือเปิด DevTools → Network → ติ๊ก Disable cache แล้วโหลดหน้าใหม่ |
| หน้าเว็บว่าง / ขึ้นแถบแดง "ต้องเปิดผ่านเว็บเซิร์ฟเวอร์" | เปิดไฟล์ด้วยการดับเบิลคลิก (`file://`) — ให้รัน `python -m http.server` ตามหัวข้อ 1 |
| แก้ไฟล์บทเรียนแล้วหน้าเว็บไม่เปลี่ยน | เบราว์เซอร์จำไฟล์เก่า กด `Ctrl + Shift + R` / `Cmd + Shift + R` |
| บทเรียนขึ้น 🔒 | ต้องผ่านแบบทดสอบบทก่อนหน้า หรือปิดการล็อกที่ `lockLessons` |
| ไม่มีเสียงในบท Piezo | เบราว์เซอร์อนุญาตเสียงหลังผู้ใช้กดปุ่มเท่านั้น กด ▶ รัน แล้วตรวจปุ่ม 🔊 และเสียงของเครื่อง / iPhone ปิดโหมดเงียบ |
| ฉาก 3 มิติไม่ขึ้น | เปิด `chrome://gpu` ตรวจว่า WebGL เปิดอยู่ หรืออัปเดตเบราว์เซอร์ |
| ลากฉาก 3 มิติแล้วหน้าเว็บไม่เลื่อน | ตั้งใจให้นิ้วบนฉากใช้หมุนกล้อง ให้เลื่อนหน้าโดยแตะนอกฉาก |
| หาไฟล์ Excel / JSON ที่ส่งออกบน iPhone ไม่เจอ | Safari จะถามว่าจะดาวน์โหลดหรือไม่ กด "ดาวน์โหลด" แล้วดูไฟล์ในแอป Files → Downloads |

---

## 10. สัญญาอนุญาต

- **Three.js** r187 — MIT License (`vendor/three/LICENSE`)
- **IBM Plex Sans Thai / IBM Plex Mono** — SIL Open Font License 1.1 (`assets/fonts/OFL-LICENSE.txt`)
- เนื้อหาบทเรียน โค้ด และโมเดล 3 มิติในโปรเจกต์นี้เขียนขึ้นใหม่ทั้งหมด — ผู้สอนกำหนดสัญญาอนุญาตเองได้ เช่น ใส่ไฟล์ `LICENSE` แบบ CC BY 4.0 (เนื้อหา) และ MIT (โค้ด)
