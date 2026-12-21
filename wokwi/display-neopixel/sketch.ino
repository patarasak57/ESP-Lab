// จอแสดงผลใน Wokwi: NeoPixel (WS2812) 1 ดวง ข้อมูลขา 6
// ไฟดวงเดียวแสดงได้ทุกสี สั่งด้วยสายข้อมูลเส้นเดียว
#include <Adafruit_NeoPixel.h>

const int PIN = 6;
Adafruit_NeoPixel pixel(1, PIN, NEO_GRB + NEO_KHZ800);

void setup() {
  pixel.begin();
  pixel.setBrightness(80);                  // 0–255 ของจริงสว่างมาก ลดลงหน่อย
}

void loop() {
  for (long hue = 0; hue < 65536; hue += 512) {   // หมุนวงล้อสี
    pixel.setPixelColor(0, pixel.ColorHSV(hue));
    pixel.show();
    delay(10);
  }
}
