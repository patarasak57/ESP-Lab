// จอแสดงผลใน Wokwi: 7-Segment 4 หลัก TM1637 แบบมีโคลอน นาฬิกานับ นาที:วินาที
// ชิป TM1637 จัดการ multiplex ให้เอง ต่อแค่ 2 สาย (CLK 2, DIO 3)
#include <TM1637Display.h>

const int CLK = 2;
const int DIO = 3;
TM1637Display display(CLK, DIO);

void setup() {
  display.setBrightness(5);                 // 0–7
}

void loop() {
  unsigned long s = millis() / 1000;
  int mmss = (s / 60 % 100) * 100 + s % 60;  // เช่น 1 นาที 5 วินาที = 105 → 01:05
  bool blink = (millis() / 500) % 2;         // โคลอนกะพริบทุกครึ่งวินาที
  display.showNumberDecEx(mmss, blink ? 0b01000000 : 0, true);
  delay(100);
}
