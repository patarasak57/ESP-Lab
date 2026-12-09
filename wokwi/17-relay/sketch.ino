// บทที่ 17: สั่งรีเลย์ด้วยปุ่มกด
const int RELAY_PIN = 7; 
const int BUTTON_PIN = 4;
const int RELAY_ON = LOW;      // โมดูลส่วนใหญ่ active LOW
const int RELAY_OFF = HIGH;
bool relayOn = false;
int lastButton = HIGH;

void setup() {
  Serial.begin(115200);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  digitalWrite(RELAY_PIN, RELAY_OFF);   // ตั้งค่าก่อนเปิดเอาต์พุต กันรีเลย์กระตุกตอนบูต
  pinMode(RELAY_PIN, OUTPUT);
}

void loop() {
  int button = digitalRead(BUTTON_PIN);
  if (button != lastButton) {                  // ปุ่มเปลี่ยนสถานะ (กดหรือปล่อย)
    if (button == LOW) {                       // เปลี่ยนเป็น LOW = เพิ่งกด (ขอบขาลง)
      relayOn = !relayOn;
      digitalWrite(RELAY_PIN, relayOn ? RELAY_ON : RELAY_OFF);
      Serial.println(relayOn ? "รีเลย์: เปิด" : "รีเลย์: ปิด");
    }
    delay(50);                                 // กันสัญญาณเด้ง ทั้งตอนกดและตอนปล่อย
  }
  lastButton = button;
}
