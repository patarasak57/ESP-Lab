// จอแสดงผลใน Wokwi: Grove OLED SH1107 128×128 (I²C: SDA = A4, SCL = A5)
// ใช้ U8g2 แบบ page buffer (_1_) วาดทีละส่วน ประหยัด RAM ของ UNO
#include <U8g2lib.h>
#include <Wire.h>

U8G2_SH1107_128X128_1_HW_I2C u8g2(U8G2_R0);

void setup() {
  u8g2.begin();
}

void loop() {
  unsigned long sec = millis() / 1000;
  u8g2.firstPage();
  do {                                        // วนวาดซ้ำจนครบทุก page
    u8g2.setFont(u8g2_font_ncenB10_tr);
    u8g2.drawStr(0, 16, "TRU Maker Lab");
    u8g2.setFont(u8g2_font_logisoso32_tn);
    u8g2.setCursor(0, 72);
    u8g2.print(sec);
    u8g2.drawFrame(0, 96, 128, 20);
    u8g2.drawBox(2, 98, (sec % 11) * 124 / 10, 16);
  } while (u8g2.nextPage());
  delay(200);
}
