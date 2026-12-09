// บทที่ 10: Servo กวาดมุม
#include <Servo.h>

Servo myServo;
const int SERVO_PIN = 9;

void setup() {
  Serial.begin(115200);
  myServo.attach(SERVO_PIN, 500, 2400);   // ความกว้างพัลส์ 0.5–2.4 ms
}

void loop() {
  for (int angle = 0; angle <= 180; angle += 45) {
    myServo.write(angle);
    Serial.print("มุม = ");
    Serial.println(angle);
    delay(600);
  }
  for (int angle = 180; angle >= 0; angle -= 45) {
    myServo.write(angle);
    delay(300);
  }
}
