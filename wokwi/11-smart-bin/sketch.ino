// บทที่ 11: ถังขยะอัตโนมัติ
#include <Servo.h>

const int TRIG_PIN = 7;
const int ECHO_PIN = 8;
const int SERVO_PIN = 9;
const int OPEN_DISTANCE = 20;    // ใกล้กว่านี้ (cm) = เปิดฝา
Servo lid;

long readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);         // ส่งพัลส์ 10 µs
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long duration = pulseIn(ECHO_PIN, HIGH, 30000);  // เวลาไป-กลับ (µs)
  return duration / 58;                 // แปลงเป็นเซนติเมตร
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  lid.attach(SERVO_PIN, 500, 2400);
  lid.write(0);                         // ปิดฝาไว้ก่อน
}

void loop() {
  long cm = readDistanceCm();
  Serial.print("ระยะ = ");
  Serial.print(cm);
  Serial.println(" cm");
  if (cm > 0 && cm < OPEN_DISTANCE) {
    lid.write(90);                      // มีคนอยู่ใกล้ → เปิดฝา
    delay(3000);                        // ค้างไว้ 3 วินาที
  } else {
    lid.write(0);                       // ไม่มีใคร → ปิดฝา
  }
  delay(200);
}
