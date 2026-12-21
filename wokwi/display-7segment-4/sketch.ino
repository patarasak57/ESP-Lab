// จอแสดงผลใน Wokwi: 7-Segment 4 หลัก แบบแคโทดร่วม จับเวลา 000.0 วินาที
// ไลบรารี SevSeg สลับเปิดทีละหลักเร็วมาก (multiplexing) ตาเห็นติดพร้อมกันทั้ง 4 หลัก
// segment A–G, DP ต่อขา 2–9 • หลัก 1–4 ต่อขา 10–13
#include <SevSeg.h>

SevSeg sevseg;

void setup() {
  byte digitPins[] = {10, 11, 12, 13};
  byte segmentPins[] = {2, 3, 4, 5, 6, 7, 8, 9};
  bool resistorsOnSegments = true;          // ของจริง: ตัวต้านทานอยู่ที่ขา segment
  sevseg.begin(COMMON_CATHODE, 4, digitPins, segmentPins, resistorsOnSegments);
  sevseg.setBrightness(90);
}

void loop() {
  int tenths = (millis() / 100) % 10000;     // หน่วย 0.1 วินาที
  sevseg.setNumber(tenths, 1);              // ทศนิยม 1 ตำแหน่ง
  sevseg.refreshDisplay();                  // ต้องเรียกถี่ ๆ ห้ามใช้ delay() ยาว
}
