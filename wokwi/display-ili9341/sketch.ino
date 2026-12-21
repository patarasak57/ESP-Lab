// จอแสดงผลใน Wokwi: TFT ILI9341 2.8" 240×320 สี (SPI: CS 10, DC 9, MOSI 11, SCK 13, MISO 12)
#include <SPI.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ILI9341.h>

const int TFT_CS = 10;
const int TFT_DC = 9;
Adafruit_ILI9341 tft(TFT_CS, TFT_DC);

void setup() {
  tft.begin();
  tft.setRotation(0);                        // แนวตั้ง 240×320 (ตรงกับจอใน Wokwi) • 1 = แนวนอน
  tft.fillScreen(ILI9341_BLACK);
  tft.setTextColor(ILI9341_WHITE);
  tft.setTextSize(2);
  tft.setCursor(42, 20);
  tft.print("TRU Maker Lab");
  tft.fillRect(20, 60, 60, 50, ILI9341_RED);     // สี่เหลี่ยม 3 สี
  tft.fillRect(90, 60, 60, 50, ILI9341_GREEN);
  tft.fillRect(160, 60, 60, 50, ILI9341_BLUE);
  tft.drawCircle(120, 210, 50, ILI9341_YELLOW);
}

void loop() {
  static int sec = -1;
  int now = millis() / 1000;
  if (now == sec) return;                    // วาดใหม่เมื่อวินาทีเปลี่ยนเท่านั้น
  sec = now;
  tft.fillRect(90, 195, 60, 30, ILI9341_BLACK);    // ลบตัวเลขเก่า
  tft.setTextSize(3);
  tft.setTextColor(ILI9341_YELLOW);
  tft.setCursor(sec % 100 < 10 ? 112 : 103, 199);
  tft.print(sec % 100);
}
