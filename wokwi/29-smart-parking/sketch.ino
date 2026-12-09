// บทที่ 29: ที่จอดรถอัจฉริยะ
#include <Servo.h>

const int TRIG_PIN = 7;        // HC-SR04 ทางเข้า
const int ECHO_PIN = 8;
const int SERVO_PIN = 9;       // เซอร์โวไม้กั้น
const int EXIT_IR_PIN = 2;     // IR ทางออก: LOW = มีรถบัง
const int LED_FREE = 5;        // เขียว: ยังมีที่ว่าง
const int LED_FULL = 6;        // แดง: เต็ม
const int CAPACITY = 3;        // จำนวนช่องจอด
const int CAR_DISTANCE = 10;   // ใกล้กว่านี้ (cm) = มีรถรอหน้าไม้กั้น
const int GATE_CLOSED = 0;
const int GATE_OPEN = 90;

Servo gate;
int cars = 0;                  // รถที่จอดอยู่ตอนนี้
bool lastExit = false;         // IR ทางออกถูกบังในรอบก่อนหรือไม่

enum State { WAIT_CAR, GATE_UP };
State state = WAIT_CAR;
unsigned long clearSince = 0;  // เวลาล่าสุดที่ยังเห็นรถใต้ไม้กั้น

long readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long duration = pulseIn(ECHO_PIN, HIGH, 30000);
  return duration / 58;
}

void showStatus() {
  bool full = cars >= CAPACITY;
  digitalWrite(LED_FREE, full ? LOW : HIGH);
  digitalWrite(LED_FULL, full ? HIGH : LOW);
  Serial.print("ที่ว่าง: ");
  Serial.print(CAPACITY - cars);
  Serial.print(" / ");
  Serial.println(CAPACITY);
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(EXIT_IR_PIN, INPUT_PULLUP);   // ใช้ได้ทั้งโมดูล IR และปุ่มกดใน Wokwi
  pinMode(LED_FREE, OUTPUT);
  pinMode(LED_FULL, OUTPUT);
  gate.attach(SERVO_PIN, 500, 2400);
  gate.write(GATE_CLOSED);
  showStatus();
}

void loop() {
  long cm = readDistanceCm();
  bool carAtGate = cm > 0 && cm < CAR_DISTANCE;

  switch (state) {
    case WAIT_CAR:
      if (carAtGate && cars < CAPACITY) {
        gate.write(GATE_OPEN);
        Serial.println("รถเข้า: ยกไม้กั้น");
        clearSince = millis();
        state = GATE_UP;
      }
      break;
    case GATE_UP:
      if (carAtGate) {
        clearSince = millis();            // รถยังอยู่ใต้ไม้กั้น เริ่มนับใหม่
      } else if (millis() - clearSince > 2000) {
        gate.write(GATE_CLOSED);          // รถพ้นไปแล้ว 2 วินาที
        cars++;
        showStatus();
        state = WAIT_CAR;
      }
      break;
  }

  bool exitBlocked = digitalRead(EXIT_IR_PIN) == LOW;
  if (exitBlocked && !lastExit && cars > 0) {   // เพิ่งเริ่มบัง = รถ 1 คันออก
    cars--;
    Serial.println("รถออก");
    showStatus();
  }
  lastExit = exitBlocked;
  delay(100);
}
