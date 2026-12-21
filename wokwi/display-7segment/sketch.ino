// จอแสดงผลใน Wokwi: 7-Segment 1 หลัก แบบแคโทดร่วม นับ 0–9
// ขา A–G ต่อขา 2–8 ขา COM ต่อ GND (ของจริงต้องมีตัวต้านทาน 220 Ω ทุกขา segment)
const int SEG[7] = {2, 3, 4, 5, 6, 7, 8};   // A B C D E F G

//                          ABCDEFG
const byte DIGITS[10] = { 0b1111110,  // 0
                          0b0110000,  // 1
                          0b1101101,  // 2
                          0b1111001,  // 3
                          0b0110011,  // 4
                          0b1011011,  // 5
                          0b1011111,  // 6
                          0b1110000,  // 7
                          0b1111111,  // 8
                          0b1111011 }; // 9

void show(int n) {
  for (int s = 0; s < 7; s++) {
    digitalWrite(SEG[s], (DIGITS[n] >> (6 - s)) & 1);   // บิตซ้ายสุด = A
  }
}

void setup() {
  for (int s = 0; s < 7; s++) pinMode(SEG[s], OUTPUT);
}

void loop() {
  for (int n = 0; n <= 9; n++) {
    show(n);
    delay(700);
  }
}
