// บทที่ 4: ไฟกะพริบ
const int LED_PIN = 2;   // ขาดิจิทัลที่ต่อ LED

void setup() {
  Serial.begin(115200);       // เปิดการสื่อสาร Serial
  pinMode(LED_PIN, OUTPUT);   // ตั้งขาเป็นเอาต์พุต
}

void loop() {
  digitalWrite(LED_PIN, HIGH);  // จ่าย 5 V → LED ติด
  Serial.println("LED ON");
  delay(500);                   // รอ 500 ms
  digitalWrite(LED_PIN, LOW);   // 0 V → LED ดับ
  Serial.println("LED OFF");
  delay(500);                   // รอ 500 ms แล้ววนใหม่
}
