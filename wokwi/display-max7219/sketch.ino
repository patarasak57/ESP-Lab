// จอแสดงผลใน Wokwi: LED Dot Matrix MAX7219 8×8 ต่อกัน 4 แผง (SPI: DIN 11, CLK 13, CS 10)
// ตัวหนังสือวิ่งด้วยไลบรารี MD_Parola
#include <MD_Parola.h>
#include <MD_MAX72xx.h>
#include <SPI.h>

#define HARDWARE_TYPE MD_MAX72XX::PAROLA_HW   // ตรงกับ layout "parola" ใน Wokwi (โมดูลจริงส่วนใหญ่เป็น FC16_HW)
const int MAX_DEVICES = 4;
const int CS_PIN = 10;

MD_Parola matrix(HARDWARE_TYPE, CS_PIN, MAX_DEVICES);

void setup() {
  matrix.begin();
  matrix.setIntensity(5);                   // ความสว่าง 0–15
  matrix.displayText("TRU Maker Lab", PA_CENTER, 60, 0, PA_SCROLL_LEFT, PA_SCROLL_LEFT);
}

void loop() {
  if (matrix.displayAnimate()) {            // true = วิ่งจบหนึ่งรอบ
    matrix.displayReset();                  // เริ่มรอบใหม่
  }
}
