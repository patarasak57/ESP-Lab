// บทที่ 14: จอ LCD 16x2 แบบ I2C
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);   // แอดเดรส 0x27, 16 ตัวอักษร, 2 บรรทัด

void setup() {
  lcd.init();              // เริ่มต้นจอ (ใช้ SDA = A4, SCL = A5)
  lcd.backlight();         // เปิดไฟพื้นหลัง
  lcd.setCursor(0, 0);     // คอลัมน์ 0 บรรทัด 0
  lcd.print("Hello, Arduino!");
}

void loop() {
  unsigned long sec = millis() / 1000;
  lcd.setCursor(0, 1);           // บรรทัดที่ 2
  lcd.print("Uptime: ");
  lcd.print(sec);
  lcd.print(" s   ");            // เว้นวรรคทับตัวเลขเก่าที่ยาวกว่า
  delay(1000);
}
