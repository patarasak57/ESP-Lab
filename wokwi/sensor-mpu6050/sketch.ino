// เซนเซอร์ใน Wokwi: MPU6050 วัดความเร่งและการหมุน (I²C: SDA = A4, SCL = A5)
// คลิกที่ MPU6050 ระหว่างจำลอง แล้วเลื่อนแถบความเร่ง/การหมุน
#include <Adafruit_MPU6050.h>
#include <Adafruit_Sensor.h>
#include <Wire.h>

const int LED_TILT = 6;
Adafruit_MPU6050 mpu;

void setup() {
  Serial.begin(115200);
  pinMode(LED_TILT, OUTPUT);
  if (!mpu.begin()) {                       // ที่อยู่ I²C 0x68
    Serial.println("ไม่พบ MPU6050 ตรวจสาย SDA/SCL");
    while (true);
  }
  Serial.println("MPU6050 พร้อม");
}

void loop() {
  sensors_event_t a, g, temp;
  mpu.getEvent(&a, &g, &temp);
  // ความเร่งหน่วย m/s² (1 g ≈ 9.8) วางนิ่งบนโต๊ะ: z ≈ 9.8
  Serial.print("ax="); Serial.print(a.acceleration.x, 1);
  Serial.print(" ay="); Serial.print(a.acceleration.y, 1);
  Serial.print(" az="); Serial.print(a.acceleration.z, 1);
  // ความเร็วเชิงมุมหน่วย rad/s
  Serial.print("  gx="); Serial.print(g.gyro.x, 2);
  Serial.print(" gy="); Serial.print(g.gyro.y, 2);
  Serial.print(" gz="); Serial.println(g.gyro.z, 2);
  // เอียงมาก (แกน x หรือ y เกิน ~0.5 g) → ไฟเตือน
  bool tilted = abs(a.acceleration.x) > 5 || abs(a.acceleration.y) > 5;
  digitalWrite(LED_TILT, tilted);
  delay(500);
}
