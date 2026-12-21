# โปรเจกต์ Wokwi สำหรับวันที่ 1 ของการอบรม

โปรเจกต์สำเร็จรูปของฉบับ Arduino UNO ใช้จำลองบน [wokwi.com](https://wokwi.com) ก่อนต่อบอร์ดจริงในวันที่ 2
โค้ดเหมือนในบทเรียน TRU Maker Lab ทุกบรรทัด ยกเว้นจุดที่ Wokwi ไม่มีอุปกรณ์ตรงรุ่น (ดูหัวข้อ "จุดที่ต่างจากของจริง")

**วันที่ 1 (5 บท ปูทางสู่โครงงานที่จอดรถอัจฉริยะ)**

| โฟลเดอร์ | บท | อุปกรณ์ใน Wokwi |
|---|---|---|
| `04-blink` | 4 ไฟกะพริบ | LED + ตัวต้านทาน 220 Ω ที่ขา 2 |
| `06-switch` | 6 สวิตช์ | ปุ่มกดขา 4 (INPUT_PULLUP), LED ที่ขา 2 |
| `10-servo` | 10 Servo | เซอร์โวขา 9 |
| `11-smart-bin` | 11 ถังขยะอัตโนมัติ | HC-SR04 (TRIG 7, ECHO 8), เซอร์โวขา 9 |
| `13-state-machine` | 13 State machine | LED RGB แคโทดร่วมที่ขา 9/10/11, ปุ่มกดขา 4 |

**วันที่ 2 (โครงงาน ฝึกใน Wokwi ก่อนต่อจริง)**

| โฟลเดอร์ | บท | อุปกรณ์ใน Wokwi |
|---|---|---|
| `29-smart-parking` | 29 โครงงาน: ที่จอดรถอัจฉริยะ | HC-SR04 (7, 8), เซอร์โวไม้กั้นขา 9, ปุ่มแทน IR ทางออกขา 2, LED เขียว 5 / แดง 6 |

**เซนเซอร์ใน Wokwi (ครบทุกตัวในหมวด Sensor ของ Wokwi)**

| โฟลเดอร์ | เซนเซอร์ | ต่อกับ UNO | ไลบรารี |
|---|---|---|---|
| `28-hc-sr04` | HC-SR04 วัดระยะ (บท 28) | TRIG 7, ECHO 8, LED 4/5/6 | – |
| `21-mq2` | MQ-2 แก๊สและควัน (บท 21) | AOUT → A0, LED 5/6/7 | – |
| `15-dht` | DHT22 อุณหภูมิและความชื้น (บท 15) | ขา 4, LCD I²C | DHT sensor library, Adafruit Unified Sensor, LiquidCrystal I2C |
| `sensor-ds18b20` | DS18B20 อุณหภูมิ 1-Wire | DQ → 2, LED 6 | OneWire, DallasTemperature |
| `18-pir` | PIR ตรวจจับการเคลื่อนไหว (บท 18) | OUT → 2, LED 6 | – |
| `sensor-ntc` | เทอร์มิสเตอร์ NTC | OUT → A0, LED 6 | – |
| `08-ldr` | โมดูล LDR (บท 8) | AO → A0, LED 2 | – |
| `sensor-mpu6050` | MPU6050 ความเร่ง + ไจโร | SDA A4, SCL A5, LED 6 | Adafruit MPU6050, Adafruit Unified Sensor |
| `sensor-bmp180` | BMP180 ความกดอากาศ | SDA A4, SCL A5 | Adafruit BMP085 Library |
| `sensor-mfrc522` | MFRC522 อ่านบัตร RFID | SS 10, SCK 13, MOSI 11, MISO 12, RST 9, ไฟ 3.3V, LED 5/6 | MFRC522 |
| `sensor-ds1307` | DS1307 นาฬิกาเวลาจริง | SDA A4, SCL A5 | RTClib |

โฟลเดอร์ที่ขึ้นต้นด้วย `sensor-` เป็นตัวอย่างสั้น ๆ ของเซนเซอร์ที่ไม่มีบทในเว็บ ส่วนที่ขึ้นต้นด้วยเลขบทใช้โค้ดจากบทเรียน

**จอแสดงผลใน Wokwi (ครบทุกตัวในหมวด Display ของ Wokwi, ชุดคิตไม่มีจอ ใช้ลองใน Wokwi อย่างเดียว)**

| โฟลเดอร์ | จอ | ต่อกับ UNO | ไลบรารี |
|---|---|---|---|
| `13-state-machine` | RGB LED (บท 13) | ขา 9/10/11 | – |
| `14-lcd-i2c` | LCD 16×2 I²C (บท 14) | SDA A4, SCL A5 | LiquidCrystal I2C |
| `display-lcd1602` | LCD 16×2 แบบขนาน | RS 12, E 11, D4–D7 → 10–7 | LiquidCrystal |
| `display-lcd2004-i2c` | LCD 20×4 I²C | SDA A4, SCL A5 | LiquidCrystal I2C |
| `display-lcd2004` | LCD 20×4 แบบขนาน | RS 12, E 11, D4–D7 → 10–7 | LiquidCrystal |
| `display-ssd1306` | OLED SSD1306 128×64 | SDA A4, SCL A5 | Adafruit SSD1306, Adafruit GFX Library |
| `display-sh1107` | Grove OLED SH1107 128×128 | SDA A4, SCL A5 | U8g2 |
| `display-nokia5110` | Nokia 5110 84×48 | CLK 7, DIN 6, DC 5, CE 4, RST 3, ไฟ 3.3V | Adafruit PCD8544 Nokia 5110 LCD library, Adafruit GFX Library |
| `display-ili9341` | TFT ILI9341 2.8" | CS 10, DC 9, MOSI 11, SCK 13, MISO 12 | Adafruit ILI9341, Adafruit GFX Library |
| `display-ili9341-touch` | TFT ILI9341 2.8" จอสัมผัส | SPI เหมือนด้านบน + ทัช SDA A4, SCL A5 | Adafruit ILI9341, Adafruit FT6206 Library, Adafruit GFX Library |
| `display-epaper` | e-Paper 2.9" (beta) | CLK 13, DIN 11, CS 10, DC 9, RST 8, BUSY 7, ไฟ 3.3V | – |
| `display-max7219` | LED Dot Matrix MAX7219 × 4 | DIN 11, CLK 13, CS 10 | MD_Parola, MD_MAX72XX |
| `display-neopixel` | NeoPixel 1 ดวง | ขา 6 | Adafruit NeoPixel |
| `display-led-ring` | วงแหวน NeoPixel 16 ดวง | ขา 6 | Adafruit NeoPixel |
| `display-led-strip` | แถบไฟ NeoPixel 8 ดวง | ขา 6 | Adafruit NeoPixel |
| `display-led-matrix` | LED Matrix NeoPixel 8×8 | ขา 6 | Adafruit NeoPixel |
| `display-neopixel-meter` | NeoPixel Meter (วัด FPS) | ขา 6 | Adafruit NeoPixel |
| `display-7segment` | 7-Segment 1 หลัก | A–G → 2–8 | – |
| `display-7segment-4` | 7-Segment 4 หลัก | segment → 2–9, หลัก → 10–13 | SevSeg |
| `display-tm1637` | TM1637 นาฬิกา | CLK 2, DIO 3 | TM1637 |
| `display-tm1637-dp` | TM1637 จุดทศนิยม | CLK 2, DIO 3, ตัวต้านทานปรับค่า A0 | TM1637 |
| `display-bar-graph` | LED Bar Graph 10 ช่อง | 2–11, ตัวต้านทานปรับค่า A0 | – |

**บทเสริม (ไม่ได้ใช้ในแผนอบรมปัจจุบัน)**

| โฟลเดอร์ | บท | อุปกรณ์ใน Wokwi |
|---|---|---|
| `07-vr-adc-pwm` | 7 VR, ADC และ PWM | Potentiometer ที่ A0, LED ที่ขา 9 |
| `17-relay` | 17 รีเลย์ | โมดูลรีเลย์ (ตั้งให้สั่งด้วย LOW) ขา 7, ปุ่มกดขา 4, LED แทนหลอดไฟฝั่งโหลด |

## วิธีเปิด

ง่ายที่สุดคือหน้า **Wokwi** บนเว็บ (`wokwi.html`) มีปุ่มคัดลอก `sketch.ino` / `diagram.json` ของทุกบทในโฟลเดอร์นี้ และปุ่มเปิด Wokwi เปล่า ถ้าเพิ่มโปรเจกต์ใหม่ ให้เพิ่มรายการใน `js/wokwi-projects.js` ด้วย

หรือทำเอง:


1. ไปที่ <https://wokwi.com/projects/new/arduino-uno>
2. แท็บ `sketch.ino`: ลบของเดิม แล้ววางเนื้อหาไฟล์ `sketch.ino` ของบทนั้น
3. แท็บ `diagram.json`: ลบของเดิม แล้ววางเนื้อหาไฟล์ `diagram.json`
4. ถ้าโฟลเดอร์มีไฟล์ `libraries.txt` (เช่น บท 10, 11, 15, 29 และเซนเซอร์ที่ใช้ไลบรารี): เปิด Library Manager แล้วเพิ่มไลบรารีตามรายชื่อในไฟล์ เช่น **Servo** ถ้าไม่เพิ่มจะคอมไพล์ไม่ผ่าน (`Servo.h: No such file`) แม้ใน Arduino IDE จริงจะมีไลบรารีนี้ติดมาแล้ว
5. กดปุ่ม ▶ เริ่มจำลอง (ถ้าไม่ล็อกอินอาจต้องรอคิวคอมไพล์สักครู่)

วิทยากรควรทำขั้นตอนนี้ครั้งเดียวด้วยบัญชี Wokwi ของตัวเอง กด **Save** แล้วส่งลิงก์ให้นักศึกษา นักศึกษาจะเปิดแล้วกดรันได้ทันที

## จุดที่ต่างจากของจริง

- **บท 29:** Wokwi ไม่มีโมดูล IR จึงใช้ปุ่มสีดำแทน กดปุ่ม = มีรถผ่านทางออก โค้ดตั้งขา 2 เป็น `INPUT_PULLUP` จึงใช้กับโมดูล IR จริงได้โดยไม่ต้องแก้ ส่วน HC-SR04 ให้คลิกที่ตัวเซนเซอร์แล้วเลื่อนแถบระยะ (ใกล้กว่า 10 cm = มีรถ)
- **บท 8:** Wokwi มีแต่โมดูล LDR ซึ่งให้ค่ามากเมื่อมืด กลับด้านกับวงจรในบท ไฟล์นี้จึงใช้ `light > 700` แทน `light < 300`
- **บท 21:** MQ-2 ใน Wokwi ให้ค่าสูงกว่าของจริงมาก (10 ppm ≈ 646, 400 ppm ≈ 907, 1000 ppm ≈ 940, 10000 ppm ≈ 989) ไฟล์นี้จึงตั้งเกณฑ์ 930 / 970 แทน 300 / 500
- **บท 6:** ปุ่มใน Wokwi จำลองหน้าสัมผัสเด้ง กดครั้งเดียวอาจเห็น "กดปุ่ม / ปล่อยปุ่ม" ซ้ำ 2 รอบ ใช้เป็นตัวอย่างสอนเรื่องสัญญาณเด้งในบทนี้ได้เลย

- **บท 15:** Wokwi มีแค่ DHT22 โค้ดจึงเป็น `DHT dht(4, DHT22);` ตอนต่อ DHT11 จริงให้แก้เป็น `DHT11` ขาข้อมูลของ DHT22 ใน Wokwi ชื่อ `SDA`
- **บท 17:** รีเลย์ใน Wokwi ค่าเริ่มต้นสั่งด้วย HIGH ไฟล์นี้ตั้ง `"transistor": "pnp"` ไว้แล้ว ให้สั่งด้วย LOW เหมือนโมดูลจริง ถ้าลากรีเลย์ใหม่ใน Wokwi ต้องตั้งค่านี้เองทุกครั้ง
  ปุ่มใน Wokwi จำลองหน้าสัมผัสเด้งด้วย โค้ดบทนี้จึงหน่วง `delay(50)` ทุกครั้งที่ปุ่มเปลี่ยนสถานะ ทั้งตอนกดและตอนปล่อย ถ้าหน่วงแค่ตอนกด รีเลย์จะสลับซ้ำตอนปล่อยปุ่ม
- **e-Paper:** ชิปจำลองของ Wokwi รับข้อมูลได้ทีละ 1 ไบต์ต่อการดึง CS ลงหนึ่งครั้ง ไลบรารี GxEPD2 จึงวาดไม่ขึ้น ไฟล์นี้เขียนคำสั่ง SSD1680 เองแบบไม่ใช้ไลบรารี และจำลองช้ามาก (รอ 2–3 นาที)
- **7-Segment, Bar Graph, Nokia 5110:** ใน Wokwi ไม่ต้องใช้ตัวต้านทานหรือตัวแบ่งแรงดัน แต่ของจริงต้องมี
- ต่อสายตรงจากบอร์ดไปที่อุปกรณ์ ไม่ผ่านเบรดบอร์ด ตำแหน่งรูบนเบรดบอร์ดของจริงดูได้จากตารางต่อสายในบทเรียน

ตารางเทียบอุปกรณ์ทุกชิ้นในชุดคิตกับ Wokwi อยู่ในเอกสารกำหนดการอบรม หัวข้อ "อุปกรณ์ใน Wokwi เทียบกับของจริง"

## สร้างไฟล์ใหม่

ถ้าโค้ดในบทเรียนเปลี่ยน ให้แก้ `sketch.ino` ตามบทเรียน ส่วน `diagram.json` แก้เมื่อขาที่ใช้ในบทเปลี่ยนเท่านั้น
