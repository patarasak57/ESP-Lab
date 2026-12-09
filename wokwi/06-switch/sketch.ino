// บทที่ 6: สวิตช์ปุ่มกด
const int BUTTON_PIN = 4;   // ปุ่มกดต่อขา D4
const int LED_PIN = 2;      // LED ต่อขา D2
int lastState = HIGH;       // สถานะปุ่มรอบก่อน

void setup() {
  Serial.begin(115200);
  pinMode(BUTTON_PIN, INPUT_PULLUP);   // เปิดตัวต้านทาน pull-up ภายใน
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  int state = digitalRead(BUTTON_PIN);  // อ่านสถานะปุ่ม
  if (state == LOW) {                   // กด → ขาถูกดึงลง GND
    digitalWrite(LED_PIN, HIGH);
  } else {
    digitalWrite(LED_PIN, LOW);
  }
  if (state != lastState) {             // พิมพ์เฉพาะตอนสถานะเปลี่ยน
    Serial.println(state == LOW ? "กดปุ่ม" : "ปล่อยปุ่ม");
    lastState = state;
  }
  delay(20);
}
