// บทที่ 28: วัดระยะด้วย HC-SR04 แสดงผลด้วยไฟ 3 ดวง
const int TRIG_PIN = 7;
const int ECHO_PIN = 8;
const int LED_FAR = 4;     // เขียว: ไกลกว่า 30 cm
const int LED_MID = 5;     // เหลือง: 10–30 cm
const int LED_NEAR = 6;    // แดง: ใกล้กว่า 10 cm

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(LED_FAR, OUTPUT);
  pinMode(LED_MID, OUTPUT);
  pinMode(LED_NEAR, OUTPUT);
}

void loop() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);          // ส่งพัลส์ 10 µs สั่งให้วัด
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long duration = pulseIn(ECHO_PIN, HIGH, 30000);  // เวลาไป-กลับ (µs)
  long cm = duration / 58;                // แปลงเป็นเซนติเมตร

  if (duration == 0) {
    Serial.println("ไม่พบวัตถุ (ไกลเกินไป)");
  } else {
    Serial.print("ระยะ = ");
    Serial.print(cm);
    Serial.println(" cm");
  }
  digitalWrite(LED_NEAR, (duration > 0 && cm < 10) ? HIGH : LOW);
  digitalWrite(LED_MID, (cm >= 10 && cm < 30) ? HIGH : LOW);
  digitalWrite(LED_FAR, (cm >= 30 || duration == 0) ? HIGH : LOW);
  delay(200);
}
