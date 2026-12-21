// จอแสดงผลใน Wokwi: OLED SSD1306 128×64 (I²C: SDA = A4, SCL = A5)
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 oled(128, 64, &Wire, -1);   // กว้าง 128 สูง 64 จุด, ไม่ใช้ขา reset

void setup() {
  Serial.begin(115200);
  if (!oled.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {   // แอดเดรส I²C 0x3C
    Serial.println("ไม่พบจอ OLED ตรวจสาย SDA/SCL");
    while (true);
  }
}

void loop() {
  unsigned long sec = millis() / 1000;
  oled.clearDisplay();                       // ล้างบัฟเฟอร์ (ยังไม่ขึ้นจอ)
  oled.setTextColor(SSD1306_WHITE);
  oled.setTextSize(1);
  oled.setCursor(0, 0);
  oled.println("TRU Maker Lab");            // ฟอนต์ในตัวมีแต่อักษรอังกฤษ
  oled.setTextSize(2);
  oled.setCursor(0, 20);
  oled.print(sec);
  oled.println(" s");
  int w = (sec % 11) * 124 / 10;             // แถบความคืบหน้า 0–100%
  oled.drawRect(0, 46, 128, 16, SSD1306_WHITE);
  oled.fillRect(2, 48, w, 12, SSD1306_WHITE);
  oled.display();                            // ส่งบัฟเฟอร์ขึ้นจอทีเดียว
  delay(200);
}
