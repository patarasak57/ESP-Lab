// เซนเซอร์ใน Wokwi: BMP180 วัดความกดอากาศและอุณหภูมิ (I²C: SDA = A4, SCL = A5)
// คลิกที่ BMP180 ระหว่างจำลอง แล้วเลื่อนแถบความกดอากาศ/อุณหภูมิ
#include <Wire.h>
#include <Adafruit_BMP085.h>   // ไลบรารีของ BMP085 ใช้กับ BMP180 ได้

Adafruit_BMP085 bmp;

void setup() {
  Serial.begin(115200);
  if (!bmp.begin()) {                       // ที่อยู่ I²C 0x77
    Serial.println("ไม่พบ BMP180 ตรวจสาย SDA/SCL");
    while (true);
  }
  Serial.println("BMP180 พร้อม");
}

void loop() {
  float c = bmp.readTemperature();
  long pa = bmp.readPressure();             // หน่วยปาสคาล (Pa)
  float m = bmp.readAltitude();             // ความสูงโดยประมาณ เทียบกับ 101325 Pa ที่ระดับน้ำทะเล
  Serial.print("อุณหภูมิ = "); Serial.print(c, 1); Serial.print(" °C  ");
  Serial.print("ความกด = "); Serial.print(pa / 100.0, 1); Serial.print(" hPa  ");
  Serial.print("ความสูง ≈ "); Serial.print((int)m); Serial.println(" m");
  delay(1000);
}
