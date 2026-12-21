// จอแสดงผลใน Wokwi: LCD 20×4 แบบ I²C (SDA = A4, SCL = A5)
// โค้ดเหมือนบทที่ 14 ต่างแค่ขนาดจอ 20×4
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 20, 4);   // แอดเดรส 0x27, 20 ตัวอักษร, 4 บรรทัด

void setup() {
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0); lcd.print("TRU Maker Lab");
  lcd.setCursor(0, 1); lcd.print("LCD 20x4 (I2C)");
  lcd.setCursor(0, 2); lcd.print("--------------------");
}

void loop() {
  lcd.setCursor(0, 3);
  lcd.print("Uptime: ");
  lcd.print(millis() / 1000);
  lcd.print(" s   ");
  delay(1000);
}
