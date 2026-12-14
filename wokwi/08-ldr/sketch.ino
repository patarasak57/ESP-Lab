// บทที่ 8: LDR ไฟกลางคืนอัตโนมัติ
const int LDR_PIN = A0;     // ขา AO ของโมดูล LDR ใน Wokwi
const int LED_PIN = 2;
const int DARK = 700;       // Wokwi: สูงกว่าค่านี้ = มืด (ประมาณ 30 lux)

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  int light = analogRead(LDR_PIN);   // Wokwi: ค่ามาก = มืด, ค่าน้อย = สว่าง
  Serial.print("แสง = ");
  Serial.println(light);
  if (light > DARK) {               // Wokwi กลับด้านกับวงจรในบท
    digitalWrite(LED_PIN, HIGH);     // มืด → เปิดไฟ
  } else {
    digitalWrite(LED_PIN, LOW);      // สว่าง → ปิดไฟ
  }
  delay(300);
}
