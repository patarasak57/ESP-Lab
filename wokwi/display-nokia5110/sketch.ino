// จอแสดงผลใน Wokwi: Nokia 5110 (PCD8544) 84×48 จุด ขาวดำ
// ต่อแบบ SPI ด้วยซอฟต์แวร์: CLK 7, DIN 6, DC 5, CE 4, RST 3 • ของจริงใช้ไฟ 3.3V
#include <Adafruit_GFX.h>
#include <Adafruit_PCD8544.h>

//                         CLK DIN DC CE RST
Adafruit_PCD8544 display(7, 6, 5, 4, 3);

void setup() {
  display.begin();
  display.setContrast(50);
}

void loop() {
  unsigned long sec = millis() / 1000;
  display.clearDisplay();
  display.setTextColor(BLACK);
  display.setTextSize(1);
  display.setCursor(0, 0);
  display.println("TRU Maker Lab");
  display.setTextSize(2);
  display.setCursor(0, 16);
  display.print(sec);
  display.print("s");
  display.drawRect(0, 38, 84, 10, BLACK);
  display.fillRect(2, 40, (sec % 11) * 80 / 10, 6, BLACK);
  display.display();
  delay(200);
}
