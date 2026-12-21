// จอแสดงผลใน Wokwi: NeoPixel Meter (FPS) วัดว่าโค้ดส่งข้อมูลให้แถบไฟกี่ครั้งต่อวินาที
// ต่อ Meter ที่สายข้อมูลเดียวกับแถบไฟ (ขา 6) ไม่มีในของจริง เป็นเครื่องมือดีบักของ Wokwi
// ลองแก้ delay() แล้วดูตัวเลข FPS เปลี่ยน
#include <Adafruit_NeoPixel.h>

const int PIN = 6;
const int COUNT = 16;
const int FRAME_MS = 20;     // 20 ms ต่อเฟรม ≈ 50 FPS
Adafruit_NeoPixel strip(COUNT, PIN, NEO_GRB + NEO_KHZ800);

void setup() {
  strip.begin();
  strip.setBrightness(80);
}

void loop() {
  static uint16_t offset = 0;
  for (int i = 0; i < COUNT; i++) {
    strip.setPixelColor(i, strip.ColorHSV(offset + i * 4096));
  }
  strip.show();              // ทุกครั้งที่เรียก show() = 1 เฟรม
  offset += 512;
  delay(FRAME_MS);
}
