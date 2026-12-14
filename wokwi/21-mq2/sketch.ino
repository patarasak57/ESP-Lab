// บทที่ 21: เตือนแก๊สรั่ว 3 ระดับด้วย MQ-2
const int GAS_AO = A0;
const int LED_OK = 5;       // เขียว: ปกติ
const int LED_WARN = 6;     // เหลือง: เฝ้าระวัง
const int LED_ALARM = 7;    // แดง: อันตราย
const int WARN_LEVEL = 930;    // Wokwi: ประมาณ 800 ppm (ของจริงในบทใช้ 300)
const int ALARM_LEVEL = 970;   // Wokwi: ประมาณ 3000 ppm (ของจริงในบทใช้ 500)

void setup() {
  Serial.begin(115200);
  pinMode(LED_OK, OUTPUT);
  pinMode(LED_WARN, OUTPUT);
  pinMode(LED_ALARM, OUTPUT);
  Serial.println("อุ่นเครื่อง MQ-2...");
  delay(2000);              // สาธิต: ของจริงควรรอ 1–2 นาที
}

void loop() {
  int gas = analogRead(GAS_AO);
  Serial.print("gas = ");
  Serial.println(gas);
  digitalWrite(LED_OK, gas < WARN_LEVEL);
  digitalWrite(LED_WARN, gas >= WARN_LEVEL && gas < ALARM_LEVEL);
  digitalWrite(LED_ALARM, gas >= ALARM_LEVEL);
  delay(500);
}
