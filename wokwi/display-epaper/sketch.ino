// จอแสดงผลใน Wokwi: e-Paper 2.9" (SSD1680, 296×128) — ไม่ใช้ไลบรารี
// UNO มี RAM แค่ 2 KB เก็บภาพทั้งจอ (4.7 KB) ไม่ได้ จึง "คำนวณ" ทีละพิกเซลตอนส่ง
// ขา: CLK→13, DIN→11, CS→10, DC→9, RST→8, BUSY→7, VCC→3.3V
// หมายเหตุ: ชิปจำลองใน Wokwi รับได้ทีละ 1 ไบต์ต่อการกด CS จึงต้องดึง CS ลง-ขึ้นทุกไบต์
#include <SPI.h>

const int EPD_CS = 10, EPD_DC = 9, EPD_RST = 8, EPD_BUSY = 7;
const int W = 296, H = 128;          // แนวนอน (ตามที่เห็นใน Wokwi)

// ฟอนต์ 5×7 เฉพาะตัวที่ใช้
const char CHARS[] = "TRUMAKELB-P0123456789 .X";
const byte FONT[][5] = {
  {0x01,0x01,0x7F,0x01,0x01}, {0x7F,0x09,0x19,0x29,0x46}, {0x3F,0x40,0x40,0x40,0x3F}, // T R U
  {0x7F,0x02,0x0C,0x02,0x7F}, {0x7E,0x11,0x11,0x11,0x7E}, {0x7F,0x08,0x14,0x22,0x41}, // M A K
  {0x7F,0x49,0x49,0x49,0x41}, {0x7F,0x40,0x40,0x40,0x40}, {0x7F,0x49,0x49,0x49,0x36}, // E L B
  {0x08,0x08,0x08,0x08,0x08}, {0x7F,0x09,0x09,0x09,0x06},                             // - P
  {0x3E,0x51,0x49,0x45,0x3E}, {0x00,0x42,0x7F,0x40,0x00}, {0x42,0x61,0x51,0x49,0x46}, // 0 1 2
  {0x21,0x41,0x45,0x4B,0x31}, {0x18,0x14,0x12,0x7F,0x10}, {0x27,0x45,0x45,0x45,0x39}, // 3 4 5
  {0x3C,0x4A,0x49,0x49,0x30}, {0x01,0x71,0x09,0x05,0x03}, {0x36,0x49,0x49,0x49,0x36}, // 6 7 8
  {0x06,0x49,0x49,0x29,0x1E}, {0x00,0x00,0x00,0x00,0x00}, {0x00,0x60,0x60,0x00,0x00}, // 9 ' ' .
  {0x63,0x14,0x08,0x14,0x63}                                                          // X
};

struct Text { const char *s; int x, y, scale; };
Text lines[] = {
  {"TRU MAKER LAB", 20, 20, 3},
  {"E-PAPER 2.9", 20, 60, 2},
  {"296X128", 20, 90, 2},
};

// พิกเซลที่ (x, y) เป็นสีดำไหม
bool isBlack(int x, int y) {
  if (x < 4 || x >= W - 4 || y < 4 || y >= H - 4) return x < 2 || x >= W - 2 || y < 2 || y >= H - 2; // กรอบ
  for (Text &t : lines) {
    int cx = (x - t.x) / t.scale, cy = (y - t.y) / t.scale;
    if (x < t.x || y < t.y || cy >= 7) continue;
    int i = cx / 6, col = cx % 6;
    if (i >= (int)strlen(t.s) || col == 5) continue;
    const char *p = strchr(CHARS, t.s[i]);
    if (p && (FONT[p - CHARS][col] >> cy) & 1) return true;
  }
  return false;
}

void sendByte(byte b) {               // 1 ไบต์ = 1 ครั้งที่ CS ต่ำ
  digitalWrite(EPD_CS, LOW);
  SPI.transfer(b);
  digitalWrite(EPD_CS, HIGH);
}
void command(byte c) { digitalWrite(EPD_DC, LOW);  sendByte(c); }
void data(byte d)    { digitalWrite(EPD_DC, HIGH); sendByte(d); }
void waitBusy()      { while (digitalRead(EPD_BUSY) == HIGH) delay(5); }

void setup() {
  Serial.begin(115200);
  pinMode(EPD_CS, OUTPUT); pinMode(EPD_DC, OUTPUT);
  pinMode(EPD_RST, OUTPUT); pinMode(EPD_BUSY, INPUT);
  digitalWrite(EPD_CS, HIGH);
  SPI.begin();

  digitalWrite(EPD_RST, LOW); delay(20); digitalWrite(EPD_RST, HIGH); delay(20);
  waitBusy();
  command(0x12); delay(10); waitBusy();               // software reset
  command(0x01); data(0x27); data(0x01); data(0x00);  // 296 แถว
  command(0x11); data(0x03);                          // เขียน x++ แล้ว y++
  command(0x44); data(0x00); data(0x0F);              // x: 0–15 (128 จุด / 8)
  command(0x45); data(0x00); data(0x00); data(0x27); data(0x01); // y: 0–295
  command(0x3C); data(0x05);
  command(0x4E); data(0x00);
  command(0x4F); data(0x00); data(0x00);
  waitBusy();

  Serial.println("Drawing...");
  command(0x24);                                      // เขียนภาพขาว-ดำ
  digitalWrite(EPD_DC, HIGH);
  for (int row = 0; row < W; row++) {                 // แถวของชิป = แกน x ของภาพ
    for (int xb = 0; xb < 16; xb++) {
      byte b = 0xFF;                                  // 1 = ขาว
      for (int bit = 0; bit < 8; bit++) {
        int col = xb * 8 + bit;                       // คอลัมน์ของชิป = แกน y (กลับด้าน)
        if (isBlack(row, H - 1 - col)) b &= ~(0x80 >> bit);
      }
      sendByte(b);
    }
  }
  command(0x22); data(0xF7);                          // สั่งรีเฟรชทั้งจอ
  command(0x20);
  waitBusy();
  Serial.println("Done!");
}

void loop() {
  // e-Paper คงภาพไว้ได้แม้ตัดไฟ จึงไม่ต้องวาดซ้ำ
}
