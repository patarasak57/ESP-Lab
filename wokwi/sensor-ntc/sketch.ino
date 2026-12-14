// เซนเซอร์ใน Wokwi: เทอร์มิสเตอร์ NTC วัดอุณหภูมิด้วยขาแอนะล็อก
// คลิกที่เซนเซอร์ระหว่างจำลอง แล้วเลื่อนแถบอุณหภูมิ
const int NTC_PIN = A0;
const int LED_HOT = 6;
const float BETA = 3950;      // ค่า Beta ของเทอร์มิสเตอร์ (ดูจาก datasheet)
const float HOT = 30.0;

void setup() {
  Serial.begin(115200);
  pinMode(LED_HOT, OUTPUT);
}

void loop() {
  int raw = analogRead(NTC_PIN);
  // สมการ Beta: แปลงค่า ADC เป็นความต้านทาน แล้วเป็นอุณหภูมิ (เคลวิน → เซลเซียส)
  float c = 1 / (log(1 / (1023.0 / raw - 1)) / BETA + 1.0 / 298.15) - 273.15;
  Serial.print("ADC = ");
  Serial.print(raw);
  Serial.print("  อุณหภูมิ = ");
  Serial.print(c, 1);
  Serial.println(" °C");
  digitalWrite(LED_HOT, c > HOT);
  delay(500);
}
