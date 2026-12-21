// จอแสดงผลใน Wokwi: LCD 16×2 แบบขนาน (ต่อ 6 ขา ไม่ใช้โมดูล I²C)
// ชุดคิตใช้แบบ I²C (บทที่ 14) ต่อแค่ 4 สาย แบบนี้ใช้สายมากกว่าแต่ไม่ต้องมีโมดูลเพิ่ม
#include <LiquidCrystal.h>

//                RS  E  D4 D5 D6 D7
LiquidCrystal lcd(12, 11, 10, 9, 8, 7);

void setup() {
  lcd.begin(16, 2);          // 16 ตัวอักษร 2 บรรทัด
  lcd.print("Hello, Arduino!");
}

void loop() {
  lcd.setCursor(0, 1);
  lcd.print("Uptime: ");
  lcd.print(millis() / 1000);
  lcd.print(" s   ");
  delay(1000);
}
