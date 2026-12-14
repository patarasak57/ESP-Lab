// เซนเซอร์ใน Wokwi: MFRC522 อ่านบัตร RFID เปิดประตูด้วยบัตรที่ลงทะเบียน
// ต่อแบบ SPI: SDA(SS) 10, SCK 13, MOSI 11, MISO 12, RST 9, ไฟเลี้ยง 3.3V
// ใน Wokwi: คลิกที่เครื่องอ่าน เลือกบัตร แล้วกด Tap (บัตรสีน้ำเงิน = บัตรที่ลงทะเบียน)
#include <SPI.h>
#include <MFRC522.h>

const int SS_PIN = 10;
const int RST_PIN = 9;
const int LED_OK = 5;     // เขียว: ผ่าน
const int LED_NO = 6;     // แดง: ไม่ผ่าน
const byte ALLOWED[4] = {0x01, 0x02, 0x03, 0x04};   // UID ของบัตรสีน้ำเงินใน Wokwi

MFRC522 rfid(SS_PIN, RST_PIN);

void setup() {
  Serial.begin(115200);
  pinMode(LED_OK, OUTPUT);
  pinMode(LED_NO, OUTPUT);
  SPI.begin();
  rfid.PCD_Init();
  Serial.println("แตะบัตร...");
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent()) return;   // ยังไม่มีบัตร
  if (!rfid.PICC_ReadCardSerial()) return;     // อ่านเลขบัตรไม่สำเร็จ

  Serial.print("UID:");
  for (byte i = 0; i < rfid.uid.size; i++) {
    Serial.print(rfid.uid.uidByte[i] < 0x10 ? " 0" : " ");
    Serial.print(rfid.uid.uidByte[i], HEX);
  }

  bool ok = rfid.uid.size == 4 && memcmp(rfid.uid.uidByte, ALLOWED, 4) == 0;
  Serial.println(ok ? "  → ผ่าน" : "  → ไม่ได้ลงทะเบียน");
  digitalWrite(ok ? LED_OK : LED_NO, HIGH);
  delay(1500);
  digitalWrite(LED_OK, LOW);
  digitalWrite(LED_NO, LOW);

  rfid.PICC_HaltA();      // บอกบัตรให้หยุด รอบัตรใบถัดไป
}
