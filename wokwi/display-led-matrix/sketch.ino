// จอแสดงผลใน Wokwi: LED Matrix NeoPixel 8×8 ข้อมูลขา 6
// ไฟเรียงต่อกันทีละแถว ซ้ายไปขวา: ดวงที่ (แถว y, คอลัมน์ x) = y * 8 + x
#include <Adafruit_NeoPixel.h>

const int PIN = 6;
const int W = 8, H = 8;
Adafruit_NeoPixel matrix(W * H, PIN, NEO_GRB + NEO_KHZ800);

const byte SMILE[8] = {      // หน้ายิ้ม 1 บิต = 1 จุด
  0b00111100,
  0b01000010,
  0b10100101,
  0b10000001,
  0b10100101,
  0b10011001,
  0b01000010,
  0b00111100,
};

void setup() {
  matrix.begin();
  matrix.setBrightness(60);
}

void loop() {
  static uint16_t hue = 0;
  for (int y = 0; y < H; y++) {
    for (int x = 0; x < W; x++) {
      bool on = SMILE[y] & (0x80 >> x);
      matrix.setPixelColor(y * W + x, on ? matrix.ColorHSV(hue) : 0);
    }
  }
  matrix.show();
  hue += 512;                // เปลี่ยนสีหน้ายิ้มเรื่อย ๆ
  delay(30);
}
