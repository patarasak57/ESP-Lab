// บทที่ 13: ไฟจราจรด้วย state machine
const int PIN_R = 9, PIN_G = 10, PIN_B = 11;   // LED RGB (แคโทดร่วม)
const int BUTTON_PIN = 4;                         // ปุ่มขอข้ามถนน

enum State { GREEN, YELLOW, RED };
State state = GREEN;
unsigned long enteredAt = 0;   // เวลาที่เข้าสถานะปัจจุบัน

void setColor(int r, int g, int b) {
  digitalWrite(PIN_R, r);
  digitalWrite(PIN_G, g);
  digitalWrite(PIN_B, b);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_R, OUTPUT);
  pinMode(PIN_G, OUTPUT);
  pinMode(PIN_B, OUTPUT);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  setColor(LOW, HIGH, LOW);   // เริ่มที่ไฟเขียว
  Serial.println("สถานะ: GREEN");
}

void loop() {
  unsigned long elapsed = millis() - enteredAt;
  switch (state) {
    case GREEN:
      if (elapsed >= 6000 || digitalRead(BUTTON_PIN) == LOW) {
        state = YELLOW; enteredAt = millis();
        setColor(HIGH, HIGH, LOW);          // แดง + เขียว = เหลือง
        Serial.println("สถานะ: YELLOW");
      }
      break;
    case YELLOW:
      if (elapsed >= 2000) {
        state = RED; enteredAt = millis();
        setColor(HIGH, LOW, LOW);
        Serial.println("สถานะ: RED (คนข้ามได้)");
      }
      break;
    case RED:
      if (elapsed >= 5000) {
        state = GREEN; enteredAt = millis();
        setColor(LOW, HIGH, LOW);
        Serial.println("สถานะ: GREEN");
      }
      break;
  }
}
