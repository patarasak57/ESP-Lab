// จอแสดงผลใน Wokwi: 7-Segment 4 หลัก TM1637 แบบมีจุดทศนิยมทุกหลัก (CLK 2, DIO 3)
// แสดงค่าจากตัวต้านทานปรับค่า (A0) เป็นแรงดัน 0.00–5.00 V
#include <TM1637Display.h>

const int CLK = 2;
const int DIO = 3;
const int POT = A0;
TM1637Display display(CLK, DIO);

void setup() {
  display.setBrightness(5);
}

void loop() {
  int raw = analogRead(POT);                       // 0–1023
  int centivolt = (long)raw * 500 / 1023;          // 0–500 = 0.00–5.00 V
  // บิต 0b01000000 = จุดหลังหลักที่ 2 → แสดงแบบ 00.00 ใช้ 4 หลักขวา: " 3.27"
  display.showNumberDecEx(centivolt, 0b01000000, true);
  delay(100);
}
