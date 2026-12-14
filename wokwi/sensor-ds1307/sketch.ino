// เซนเซอร์ใน Wokwi: นาฬิกาเวลาจริง DS1307 (I²C: SDA = A4, SCL = A5)
// Wokwi ตั้งเวลาเริ่มต้นเป็นเวลาปัจจุบันให้เอง ของจริงต้องตั้งเวลาครั้งแรกด้วย rtc.adjust()
// ชุดคิตใช้ DS1302 (บทที่ 26) ซึ่งต่อสายต่างกัน แต่หลักการอ่านเวลาเหมือนกัน
#include <RTClib.h>

RTC_DS1307 rtc;

void print2(int n) {            // เติม 0 ข้างหน้าให้ครบ 2 หลัก
  if (n < 10) Serial.print('0');
  Serial.print(n);
}

void setup() {
  Serial.begin(115200);
  if (!rtc.begin()) {
    Serial.println("ไม่พบ DS1307 ตรวจสาย SDA/SCL");
    while (true);
  }
  if (!rtc.isrunning()) {
    rtc.adjust(DateTime(F(__DATE__), F(__TIME__)));   // ตั้งเป็นเวลาที่คอมไพล์
  }
}

void loop() {
  DateTime now = rtc.now();
  print2(now.day()); Serial.print('/');
  print2(now.month()); Serial.print('/');
  Serial.print(now.year()); Serial.print("  ");
  print2(now.hour()); Serial.print(':');
  print2(now.minute()); Serial.print(':');
  print2(now.second()); Serial.println();
  delay(1000);
}
