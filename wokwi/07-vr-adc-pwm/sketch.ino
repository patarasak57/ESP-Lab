// บทที่ 7: ใช้ VR ปรับความสว่าง LED (Arduino UNO)
const int POT_PIN = A0;   // ขากลางของ VR → A0
const int LED_PIN = 9;    // ขาที่มีเครื่องหมาย ~ (PWM)

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  int raw = analogRead(POT_PIN);          // 0–1023
  float volt = raw * 5.0 / 1023.0;        // แปลงเป็นโวลต์
  int duty = map(raw, 0, 1023, 0, 255);   // ย่อสเกลเป็น 0–255
  analogWrite(LED_PIN, duty);             // PWM 8 บิต
  Serial.print("ADC=");
  Serial.print(raw);
  Serial.print("  V=");
  Serial.print(volt);
  Serial.print("  duty=");
  Serial.println(duty);
  delay(200);
}
