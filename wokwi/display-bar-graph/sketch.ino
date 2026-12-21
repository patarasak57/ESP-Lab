// จอแสดงผลใน Wokwi: LED Bar Graph 10 ช่อง แสดงระดับจากตัวต้านทานปรับค่า (A0)
// ขา A1–A10 ต่อขา 2–11, ขา C1–C10 ต่อ GND (ของจริงต้องมีตัวต้านทาน 220 Ω ทุกช่อง)
const int FIRST_PIN = 2;
const int BARS = 10;
const int POT = A0;

void setup() {
  for (int i = 0; i < BARS; i++) pinMode(FIRST_PIN + i, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  int level = map(analogRead(POT), 0, 1023, 0, BARS);   // 0–10 ช่อง
  for (int i = 0; i < BARS; i++) {
    digitalWrite(FIRST_PIN + i, i < level);              // ช่องที่ต่ำกว่าระดับ = ติด
  }
  Serial.println(level);                               // ดูระดับใน Serial Monitor
  delay(200);
}
