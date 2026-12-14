// เซนเซอร์ใน Wokwi: DS18B20 วัดอุณหภูมิผ่านสาย 1-Wire
// คลิกที่ DS18B20 ระหว่างจำลอง แล้วเลื่อนแถบอุณหภูมิ
#include <OneWire.h>
#include <DallasTemperature.h>

const int ONE_WIRE_PIN = 2;   // ขา DQ (ของจริงต้องมีตัวต้านทาน 4.7 kΩ จาก DQ ไป 5V)
const int LED_HOT = 6;
const float HOT = 30.0;       // ร้อนกว่านี้ = เปิดไฟเตือน

OneWire oneWire(ONE_WIRE_PIN);
DallasTemperature sensors(&oneWire);

void setup() {
  Serial.begin(115200);
  pinMode(LED_HOT, OUTPUT);
  sensors.begin();
  Serial.print("พบเซนเซอร์ ");
  Serial.print(sensors.getDeviceCount());
  Serial.println(" ตัว");
}

void loop() {
  sensors.requestTemperatures();            // สั่งทุกตัวบนสายให้วัด
  float c = sensors.getTempCByIndex(0);     // อ่านตัวแรก
  if (c == DEVICE_DISCONNECTED_C) {
    Serial.println("อ่านค่าไม่ได้ ตรวจสายขา DQ");
  } else {
    Serial.print("อุณหภูมิ = ");
    Serial.print(c, 1);
    Serial.println(" °C");
    digitalWrite(LED_HOT, c > HOT);
  }
  delay(1000);
}
