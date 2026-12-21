// จอแสดงผลใน Wokwi: LCD 20×4 แบบขนาน (ต่อ 6 ขา)
#include <LiquidCrystal.h>

//                RS  E  D4 D5 D6 D7
LiquidCrystal lcd(12, 11, 10, 9, 8, 7);

void setup() {
  lcd.begin(20, 4);          // 20 ตัวอักษร 4 บรรทัด
  lcd.setCursor(0, 0); lcd.print("TRU Maker Lab");
  lcd.setCursor(0, 1); lcd.print("LCD 20x4 (parallel)");
  lcd.setCursor(0, 2); lcd.print("--------------------");
}

void loop() {
  lcd.setCursor(0, 3);
  lcd.print("Uptime: ");
  lcd.print(millis() / 1000);
  lcd.print(" s   ");
  delay(1000);
}
