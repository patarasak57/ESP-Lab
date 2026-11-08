// =============================================================
// esp32-pins.js — ข้อมูลขาของบอร์ด ESP32 DevKit V1 (30 ขา)
// มองจากด้านบน ให้เสาอากาศอยู่ด้านบน และพอร์ต USB อยู่ด้านล่าง:
//   แถวซ้าย (L) จากบนลงล่าง: EN … VIN
//   แถวขวา (R) จากบนลงล่าง: D23 … 3V3
// index 0 = ขาที่อยู่ใกล้เสาอากาศที่สุด
// =============================================================

// ชนิดหลักของขา → ใช้กำหนดสีป้ายชื่อ
// power | gnd | ctrl | gpio | input (รับเข้าอย่างเดียว)
// tags ใช้กรองขาบนหน้าเครื่องมือ: adc1 adc2 touch dac uart i2c spi strap input led

const P = (side, index, label, gpio, kind, tags, funcs, note, warn) =>
  ({ id: `${side}${index}`, side, index, label, gpio, kind, tags, funcs, note, warn: warn ?? null });

export const ESP32_PINS = [
  // ---------- แถวซ้าย ----------
  P("L", 0, "EN", null, "ctrl", [], ["รีเซ็ตชิป (Active LOW)"],
    "ขา Enable ของชิป ถ้าดึงลง GND ชิปจะรีเซ็ต เหมือนกดปุ่ม EN บนบอร์ด"),
  P("L", 1, "VP", 36, "input", ["adc1", "input"], ["ADC1_CH0", "SENSOR_VP"],
    "GPIO36 อ่านค่าแอนะล็อกได้ (ADC1) เหมาะกับเซนเซอร์แอนะล็อก ใช้ได้แม้เปิด Wi-Fi",
    "รับเข้าอย่างเดียว และไม่มีตัวต้านทาน pull-up/pull-down ภายใน"),
  P("L", 2, "VN", 39, "input", ["adc1", "input"], ["ADC1_CH3", "SENSOR_VN"],
    "GPIO39 อ่านค่าแอนะล็อกได้ (ADC1)",
    "รับเข้าอย่างเดียว และไม่มีตัวต้านทาน pull-up/pull-down ภายใน"),
  P("L", 3, "D34", 34, "input", ["adc1", "input"], ["ADC1_CH6"],
    "GPIO34 อ่านค่าแอนะล็อกได้ (ADC1)",
    "รับเข้าอย่างเดียว ใช้ขับ LED ไม่ได้ และไม่มี pull-up ภายใน"),
  P("L", 4, "D35", 35, "input", ["adc1", "input"], ["ADC1_CH7"],
    "GPIO35 อ่านค่าแอนะล็อกได้ (ADC1)",
    "รับเข้าอย่างเดียว ใช้ขับ LED ไม่ได้ และไม่มี pull-up ภายใน"),
  P("L", 5, "D32", 32, "gpio", ["adc1", "touch"], ["ADC1_CH4", "TOUCH9", "PWM"],
    "GPIO32 ใช้เป็นอินพุต/เอาต์พุตทั่วไป อ่านแอนะล็อก (ADC1) และใช้เป็นขาสัมผัสได้"),
  P("L", 6, "D33", 33, "gpio", ["adc1", "touch"], ["ADC1_CH5", "TOUCH8", "PWM"],
    "GPIO33 ใช้เป็นอินพุต/เอาต์พุตทั่วไป อ่านแอนะล็อก (ADC1) และใช้เป็นขาสัมผัสได้"),
  P("L", 7, "D25", 25, "gpio", ["adc2", "dac"], ["DAC1", "ADC2_CH8", "PWM"],
    "GPIO25 มีวงจร DAC ส่งแรงดันแอนะล็อกจริง 0–3.3 V ออกมาได้ (8 บิต)",
    "ADC2 อ่านค่าไม่ได้ขณะเปิด Wi-Fi"),
  P("L", 8, "D26", 26, "gpio", ["adc2", "dac"], ["DAC2", "ADC2_CH9", "PWM"],
    "GPIO26 มีวงจร DAC ช่องที่ 2",
    "ADC2 อ่านค่าไม่ได้ขณะเปิด Wi-Fi"),
  P("L", 9, "D27", 27, "gpio", ["adc2", "touch"], ["ADC2_CH7", "TOUCH7", "PWM"],
    "GPIO27 ใช้งานทั่วไปได้ดี เป็นขาสัมผัสได้",
    "ADC2 อ่านค่าไม่ได้ขณะเปิด Wi-Fi"),
  P("L", 10, "D14", 14, "gpio", ["adc2", "touch", "spi"], ["ADC2_CH6", "TOUCH6", "HSPI_CLK", "PWM"],
    "GPIO14 ใช้งานทั่วไปได้ เป็นขาสัมผัสและ SPI (HSPI) ได้",
    "ขานี้ส่งสัญญาณ PWM ออกมาสั้น ๆ ตอนบูต อุปกรณ์ที่ต่ออยู่อาจกระตุก"),
  P("L", 11, "D12", 12, "gpio", ["adc2", "touch", "spi", "strap"], ["ADC2_CH5", "TOUCH5", "HSPI_MISO", "MTDI"],
    "GPIO12 ใช้งานทั่วไปได้ แต่เป็นขากำหนดโหมดตอนบูต (strapping)",
    "ต้องเป็น LOW ตอนเปิดเครื่อง ถ้าถูกดึงเป็น HIGH บอร์ดอาจบูตไม่ขึ้น — หลีกเลี่ยงการต่อ pull-up"),
  P("L", 12, "D13", 13, "gpio", ["adc2", "touch", "spi"], ["ADC2_CH4", "TOUCH4", "HSPI_MOSI", "PWM"],
    "GPIO13 ใช้งานทั่วไปได้ เป็นขาสัมผัสและ SPI (HSPI) ได้",
    "ADC2 อ่านค่าไม่ได้ขณะเปิด Wi-Fi"),
  P("L", 13, "GND", null, "gnd", [], ["กราวด์ 0 V"],
    "จุดอ้างอิง 0 V ของวงจร ทุกอุปกรณ์ต้องต่อ GND ร่วมกับบอร์ด"),
  P("L", 14, "VIN", null, "power", [], ["ไฟเข้า 5 V"],
    "รับไฟ 5 V จากภายนอก (หรือมีไฟ 5 V จาก USB ออกมาเมื่อเสียบสาย) แล้วผ่านเรกูเลเตอร์ลดเหลือ 3.3 V",
    "ห้ามต่อ 5 V เข้าขา GPIO ใด ๆ โดยตรง"),

  // ---------- แถวขวา ----------
  P("R", 0, "D23", 23, "gpio", ["spi"], ["VSPI_MOSI", "PWM"],
    "GPIO23 ใช้งานทั่วไปได้ และเป็นขา MOSI ของ SPI หลัก (VSPI)"),
  P("R", 1, "D22", 22, "gpio", ["i2c"], ["I2C_SCL", "PWM"],
    "GPIO22 เป็นขานาฬิกา SCL ของ I²C ตามค่าเริ่มต้น (ใช้กับจอ LCD I²C)"),
  P("R", 2, "TX0", 1, "gpio", ["uart"], ["U0_TXD"],
    "GPIO1 ขาส่งข้อมูล Serial ไปยังคอมพิวเตอร์ผ่าน USB",
    "ถูกใช้โดย Serial Monitor และตอนอัปโหลดโปรแกรม — ไม่ควรต่ออุปกรณ์อื่น"),
  P("R", 3, "RX0", 3, "gpio", ["uart"], ["U0_RXD"],
    "GPIO3 ขารับข้อมูล Serial จากคอมพิวเตอร์ผ่าน USB",
    "ถูกใช้โดย Serial Monitor และตอนอัปโหลดโปรแกรม — ไม่ควรต่ออุปกรณ์อื่น"),
  P("R", 4, "D21", 21, "gpio", ["i2c"], ["I2C_SDA", "PWM"],
    "GPIO21 เป็นขาข้อมูล SDA ของ I²C ตามค่าเริ่มต้น"),
  P("R", 5, "D19", 19, "gpio", ["spi"], ["VSPI_MISO", "PWM"],
    "GPIO19 ใช้งานทั่วไปได้ และเป็นขา MISO ของ VSPI"),
  P("R", 6, "D18", 18, "gpio", ["spi"], ["VSPI_CLK", "PWM"],
    "GPIO18 ใช้งานทั่วไปได้ และเป็นขานาฬิกา SCK ของ VSPI"),
  P("R", 7, "D5", 5, "gpio", ["spi", "strap"], ["VSPI_SS", "PWM"],
    "GPIO5 ใช้งานทั่วไปได้ และเป็นขาเลือกอุปกรณ์ (SS) ของ VSPI",
    "เป็นขา strapping และส่ง PWM สั้น ๆ ตอนบูต"),
  P("R", 8, "TX2", 17, "gpio", ["uart"], ["U2_TXD", "PWM"],
    "GPIO17 ขาส่งของ Serial2 ใช้สื่อสารกับโมดูลอื่น เช่น GPS"),
  P("R", 9, "RX2", 16, "gpio", ["uart"], ["U2_RXD", "PWM"],
    "GPIO16 ขารับของ Serial2"),
  P("R", 10, "D4", 4, "gpio", ["adc2", "touch"], ["ADC2_CH0", "TOUCH0", "PWM"],
    "GPIO4 ใช้งานทั่วไปได้ และเป็นขาสัมผัส T0",
    "ADC2 อ่านค่าไม่ได้ขณะเปิด Wi-Fi"),
  P("R", 11, "D2", 2, "gpio", ["adc2", "touch", "strap", "led"], ["ADC2_CH2", "TOUCH2", "PWM", "LED บนบอร์ด"],
    "GPIO2 ต่อกับ LED สีน้ำเงินบนบอร์ด เหมาะกับการทดลองไฟกะพริบ",
    "เป็นขา strapping — ถ้าถูกดึงเป็น HIGH ตอนอัปโหลด อาจอัปโหลดไม่สำเร็จ"),
  P("R", 12, "D15", 15, "gpio", ["adc2", "touch", "spi", "strap"], ["ADC2_CH3", "TOUCH3", "HSPI_SS", "MTDO"],
    "GPIO15 ใช้งานทั่วไปได้",
    "เป็นขา strapping และส่ง PWM สั้น ๆ ตอนบูต"),
  P("R", 13, "GND", null, "gnd", [], ["กราวด์ 0 V"],
    "จุดอ้างอิง 0 V ของวงจร"),
  P("R", 14, "3V3", null, "power", [], ["ไฟออก 3.3 V"],
    "จ่ายไฟ 3.3 V จากเรกูเลเตอร์บนบอร์ด ใช้เลี้ยงเซนเซอร์ได้ (รวมไม่เกินราว 500 mA)",
    "ห้ามลัดวงจร 3V3 กับ GND"),
];

export const PIN_KIND_LABEL = {
  power: "ไฟเลี้ยง",
  gnd: "กราวด์",
  ctrl: "ควบคุม",
  gpio: "GPIO",
  input: "รับเข้าอย่างเดียว",
};

// ตัวกรองบนหน้าเครื่องมือ
export const PIN_FILTERS = [
  { id: "all",   label: "ทั้งหมด",           test: () => false },
  { id: "power", label: "ไฟเลี้ยง / GND",    test: (p) => p.kind === "power" || p.kind === "gnd" },
  { id: "adc",   label: "ADC (แอนะล็อก)",    test: (p) => p.tags.includes("adc1") || p.tags.includes("adc2") },
  { id: "touch", label: "Touch",             test: (p) => p.tags.includes("touch") },
  { id: "dac",   label: "DAC",               test: (p) => p.tags.includes("dac") },
  { id: "input", label: "รับเข้าอย่างเดียว",   test: (p) => p.tags.includes("input") },
  { id: "strap", label: "ระวังตอนบูต",        test: (p) => p.tags.includes("strap") },
  { id: "uart",  label: "UART",              test: (p) => p.tags.includes("uart") },
  { id: "i2c",   label: "I²C",               test: (p) => p.tags.includes("i2c") },
  { id: "spi",   label: "SPI",               test: (p) => p.tags.includes("spi") },
];

export const pinByGpio = (gpio) => ESP32_PINS.find((p) => p.gpio === gpio) ?? null;
export const pinByLabel = (label) => ESP32_PINS.find((p) => p.label === label) ?? null;
