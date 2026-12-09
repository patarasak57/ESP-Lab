// บทที่ 15: เครื่องวัดอุณหภูมิและความชื้น DHT11 (Arduino UNO + LCD I2C)
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);   // จอ LCD จากบทที่ 14
DHT dht(4, DHT22);                    // Wokwi มีแค่ DHT22 — ต่อของจริงเปลี่ยนเป็น DHT11
unsigned long lastRead = 0;

void setup() {
  Serial.begin(115200);
  dht.begin();
  lcd.init();
  lcd.backlight();
}

void loop() {
  if (millis() - lastRead < 2000) return;   // ไลบรารีอ่านค่าใหม่ได้ทุก 2 วินาที
  lastRead = millis();

  float h = dht.readHumidity();
  float t = dht.readTemperature();
  if (isnan(h) || isnan(t)) {               // อ่านไม่สำเร็จ
    Serial.println("อ่าน DHT11 ไม่สำเร็จ");
    lcd.setCursor(0, 0);
    lcd.print("Sensor error    ");
    return;
  }
  Serial.print("T=");
  Serial.print(t, 0);
  Serial.print(" C  H=");
  Serial.print(h, 0);
  Serial.println(" %");
  lcd.setCursor(0, 0);
  lcd.print("Temp: ");
  lcd.print(t, 0);
  lcd.print(" C   ");
  lcd.setCursor(0, 1);
  lcd.print("Humi: ");
  lcd.print(h, 0);
  lcd.print(" %   ");
}
