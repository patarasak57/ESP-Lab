// จอแสดงผลใน Wokwi: แถบไฟ NeoPixel 8 ดวง ข้อมูลขา 6
// ไฟวิ่งไป–กลับ (Knight Rider)
#include <Adafruit_NeoPixel.h>

const int PIN = 6;
const int COUNT = 8;
Adafruit_NeoPixel strip(COUNT, PIN, NEO_GRB + NEO_KHZ800);

void setup() {
  strip.begin();
  strip.setBrightness(80);
}

void loop() {
  static int pos = 0, dir = 1;
  strip.clear();
  strip.setPixelColor(pos, strip.Color(255, 0, 0));           // ดวงหลัก
  if (pos - dir >= 0 && pos - dir < COUNT)
    strip.setPixelColor(pos - dir, strip.Color(40, 0, 0));    // หางจาง ๆ
  strip.show();
  pos += dir;
  if (pos == 0 || pos == COUNT - 1) dir = -dir;               // ชนขอบแล้วกลับทาง
  delay(80);
}
