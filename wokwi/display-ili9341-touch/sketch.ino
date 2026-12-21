// จอแสดงผลใน Wokwi: TFT ILI9341 2.8" แบบสัมผัส (จอ SPI + ทัชสกรีน FT6206 ผ่าน I²C)
// คลิกหรือลากเมาส์บนจอระหว่างจำลอง = นิ้วแตะ
#include <SPI.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ILI9341.h>
#include <Adafruit_FT6206.h>

const int TFT_CS = 10;
const int TFT_DC = 9;
Adafruit_ILI9341 tft(TFT_CS, TFT_DC);
Adafruit_FT6206 touch;

void setup() {
  Serial.begin(115200);
  tft.begin();
  if (!touch.begin(40)) {                    // ความไวการแตะ 40
    Serial.println("ไม่พบทัชสกรีน FT6206 ตรวจสาย SDA/SCL");
  }
  tft.fillScreen(ILI9341_BLACK);
  tft.setTextColor(ILI9341_WHITE);
  tft.setTextSize(2);
  tft.setCursor(10, 10);
  tft.print("Touch to draw");
}

void loop() {
  if (!touch.touched()) return;
  TS_Point p = touch.getPoint();             // พิกัดที่แตะ (x 0–239, y 0–319)
  tft.fillCircle(p.x, p.y, 4, ILI9341_CYAN);
  Serial.print("แตะที่ x=");
  Serial.print(p.x);
  Serial.print(" y=");
  Serial.println(p.y);
  delay(20);
}
