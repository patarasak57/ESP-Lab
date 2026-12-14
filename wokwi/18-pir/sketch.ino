// บทที่ 18: ไฟอัตโนมัติด้วยเซนเซอร์ PIR
const int PIR_PIN = 2; 
const int LED_PIN = 6; 
const unsigned long HOLD_MS = 5000;   // ไฟค้างนานเท่าไรหลังไม่มีการเคลื่อนไหว
unsigned long lastMotion = 0;
bool lightOn = false;

void setup() {
  Serial.begin(115200);
  pinMode(PIR_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  // delay(30000);   // ของจริง: รอ PIR อุ่นเครื่อง 30–60 วินาที
}

void loop() {
  if (digitalRead(PIR_PIN) == HIGH) {
    lastMotion = millis();
    if (!lightOn) {
      lightOn = true;
      digitalWrite(LED_PIN, HIGH);
      Serial.println("พบการเคลื่อนไหว → เปิดไฟ");
    }
  }
  if (lightOn && millis() - lastMotion >= HOLD_MS) {
    lightOn = false;
    digitalWrite(LED_PIN, LOW);
    Serial.println("ไม่มีการเคลื่อนไหว → ปิดไฟ");
  }
}
