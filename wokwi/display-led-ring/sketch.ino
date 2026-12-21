// จอแสดงผลใน Wokwi: วงแหวน NeoPixel 16 ดวง ข้อมูลขา 6
#include <Adafruit_NeoPixel.h>

const int PIN = 6;
const int COUNT = 16;
Adafruit_NeoPixel ring(COUNT, PIN, NEO_GRB + NEO_KHZ800);

void setup() {
  ring.begin();
  ring.setBrightness(80);
}

void loop() {
  static uint16_t offset = 0;
  for (int i = 0; i < COUNT; i++) {          // ไล่สีรุ้งรอบวง แล้วหมุนทีละนิด
    uint16_t hue = offset + i * 65536L / COUNT;
    ring.setPixelColor(i, ring.ColorHSV(hue));
  }
  ring.show();
  offset += 1024;
  delay(30);
}
