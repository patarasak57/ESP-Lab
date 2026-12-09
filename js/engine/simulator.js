// =============================================================
// simulator.js — จำลองการทำงานของ ESP32 แบบ "สคริปต์คู่บรรทัดโค้ด"
// ไม่ได้แปลภาษา C++ จริง: แต่ละบทเขียนสคริปต์ JavaScript ที่บอกว่า
// บรรทัดที่เท่าไรของโค้ด Arduino ทำอะไร เช่น
//   { line: 10, action: (sim) => sim.digitalWrite(2, HIGH) }
//   { line: 12, delay: 500 }                       ← delay(500)
//   { line: 20, action: (sim) => sim.digitalRead(4) === LOW ? "pressed" : null }
//   { line: 21, label: "pressed", ... }            ← action คืนชื่อ label = กระโดดไปขั้นนั้น
//
// script = { setup: [ขั้นตอน...], loop: [ขั้นตอน...] }
// setup ทำครั้งเดียว แล้ว loop วนไม่รู้จบ — เหมือน Arduino
// =============================================================

export const HIGH = 1, LOW = 0;
export const INPUT = "INPUT", OUTPUT = "OUTPUT", INPUT_PULLUP = "INPUT_PULLUP", INPUT_PULLDOWN = "INPUT_PULLDOWN";

const DWELL_MS = 150;   // เวลาค้างไฮไลต์ต่อบรรทัด (ms จริงที่ความเร็ว 1×) — ไม่นับเป็นเวลาของบอร์ด
                        // บรรทัดที่มี delay ไม่ค้างเพิ่ม เพื่อให้จังหวะที่ 1× ใกล้ของจริง
const LINE_COST_MS = 0; // เวลาบอร์ดที่ใช้ต่อบรรทัด (ถือว่าเร็วมากจนเป็น 0)

import { createPacketNet } from "./net-sim.js";

export function createSimulator(opts = {}) {
  const ADC_BITS = opts.adcBits ?? 12;   // ESP32 = 12 บิต, Arduino UNO = 10 บิต
  const listeners = {};
  const emit = (ev, ...a) => (listeners[ev] ?? []).forEach((fn) => { try { fn(...a); } catch (e) { console.error(e); } });

  // ---------- สถานะของบอร์ด ----------
  let pins;        // gpio → { mode, digital, duty, pwm, input:{digital,analog} }
  let millisV;     // เวลาเสมือนของบอร์ด (ms)
  let serialOn;
  let ledc;        // pin → { freq, res }
  let servo;       // pin → angle
  let lcd;         // { lines: ["",""], cursor:[c,r], backlight }
  let adcBits = ADC_BITS;
  let oled = { ops: [], cx: 0, cy: 0, size: 1 };
  const newNet = () => ({ begun: false, status: "WL_IDLE", connectAt: null, routerOn: true, passOk: true, ip: "192.168.1.50", ssid: "TRU-Lab", ntp: false, server: false, queue: [], current: null, mqtt: false, subs: new Set(), inbox: [] });
  let net = newNet();
  const pnet = createPacketNet({
    log: (e) => emit("pktlog", { ...e, time: millisV }),
    anim: (dir, lost) => emit("packet", dir, lost),
    app: (ev) => emit("tcp", ev),
    udp: (m) => emit("udp", m),
    canSend: () => net.routerOn && net.status === "WL_CONNECTED",
    boardIp: () => net.ip,
  });
  const keyQueue = [];   // ปุ่ม Keypad ที่กดแล้วรออ่าน
  const cardQueue = [];  // บัตร RFID ที่แตะแล้วรออ่าน
  const inputs = new Map(); // ค่าอินพุตจาก UI (คงอยู่แม้รีเซ็ต) gpio → { digital, analog }

  function pin(g) {
    if (!pins.has(g)) pins.set(g, { mode: INPUT, digital: LOW, duty: 0, pwm: false });
    return pins.get(g);
  }

  /** ระดับเอาต์พุต 0..1 ของขา (HIGH = 1, PWM = duty) */
  function outputLevel(g) {
    const p = pins.get(g);
    if (!p || p.mode !== OUTPUT) return 0;
    return p.pwm ? p.duty : p.digital;
  }

  function changed(g) { emit("pin", g, { ...pin(g), level: outputLevel(g) }); }

  // ---------- Arduino API ที่สคริปต์เรียกได้ ----------
  const api = {
    HIGH, LOW, INPUT, OUTPUT, INPUT_PULLUP, INPUT_PULLDOWN,

    pinMode(g, mode) { const p = pin(g); p.mode = mode; p.configured = true; changed(g); },

    digitalWrite(g, v) {
      const p = pin(g);
      p.digital = v ? HIGH : LOW;
      p.pwm = false;
      changed(g);
    },

    digitalRead(g) {
      const p = pin(g);
      const inp = inputs.get(g);
      if (inp?.digital !== undefined && inp.digital !== null) return inp.digital ? HIGH : LOW;
      if (p.mode === INPUT_PULLUP) return HIGH;
      if (p.mode === OUTPUT) return p.digital;
      return LOW;
    },

    /** ค่า ADC (ค่าเริ่มต้น 12 บิต 0–4095) — ค่าอินพุตเก็บเป็นสเกล 12 บิตเสมอ */
    analogRead(g) {
      const v = Math.max(0, Math.min(4095, inputs.get(g)?.analog ?? 0));
      return Math.round((v / 4095) * ((1 << adcBits) - 1));
    },
    analogReadResolution(bits) { adcBits = Math.max(9, Math.min(12, bits)); },

    /** touchRead (ESP32 รุ่นมาตรฐาน): ไม่แตะ ≈ 70, แตะ ≈ 15 พร้อมสัญญาณรบกวนเล็กน้อย */
    touchRead(g) {
      const base = inputs.get(g)?.touch ? 15 : 72;
      return base + Math.round((Math.random() - 0.5) * 6);
    },

    /** DHT22: คืน NaN เมื่อสายหลุด (อินพุต dhtFail) เหมือนไลบรารีจริง */
    dhtReadTemp(g) { const i = inputs.get(g) ?? {}; return i.dhtFail ? NaN : +(i.temp ?? 25).toFixed(1); },
    dhtReadHum(g) { const i = inputs.get(g) ?? {}; return i.dhtFail ? NaN : +(i.hum ?? 50).toFixed(1); },

    constrain: (x, lo, hi) => Math.min(hi, Math.max(lo, x)),

    /** Keypad: คืนตัวอักษรที่กดไว้ทีละตัว หรือ null ถ้าไม่มี (เหมือน keypad.getKey()) */
    keypadGetKey: () => keyQueue.shift() ?? null,

    /** RFID: มีบัตรแตะใหม่หรือไม่ และอ่าน UID ของบัตรนั้น */
    rfidNewCard: () => cardQueue.length > 0,
    rfidReadUid: () => cardQueue.shift() ?? null,

    // ---------- Wi-Fi (จำลอง ไม่มีการเชื่อมต่อจริง) ----------
    wifiBegin(ssid) { net.begun = true; net.connectAt = null; net.ssid = ssid ?? net.ssid; api.wifiStatus(); },
    /** คืน true เมื่อเชื่อมต่อแล้ว — เราเตอร์ต้องเปิด และรหัสผ่านถูก ใช้เวลาเชื่อมต่อราว 2.4 วินาทีของบอร์ด */
    wifiConnected: () => api.wifiStatus() === "WL_CONNECTED",
    wifiStatus() {
      let st = "WL_DISCONNECTED";
      if (net.begun && net.routerOn && net.passOk) {
        if (net.connectAt === null) net.connectAt = millisV + 2400;
        if (millisV >= net.connectAt) st = "WL_CONNECTED";
      } else {
        net.connectAt = null;
      }
      if (st !== net.status) { net.status = st; emit("net", api.netState()); }
      return st;
    },
    wifiIP: () => (net.status === "WL_CONNECTED" ? net.ip : "0.0.0.0"),
    wifiRSSI: () => (net.status === "WL_CONNECTED" ? -52 - Math.round(Math.random() * 12) : 0),
    netState: () => ({ status: net.status, connected: net.status === "WL_CONNECTED", ip: net.ip, ssid: net.ssid, routerOn: net.routerOn }),

    /** เวลาจาก NTP (เวลาจริงของเครื่องผู้เรียน ตาม UTC+7) — คืน null ถ้ายังไม่ได้เชื่อมต่อ */
    ntpTime() {
      if (net.status !== "WL_CONNECTED" || !net.ntp) return null;
      const d = new Date(Date.now() + 7 * 3600e3);
      const p2 = (n) => String(n).padStart(2, "0");
      return { h: d.getUTCHours(), m: d.getUTCMinutes(), s: d.getUTCSeconds(), text: `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())}` };
    },
    ntpConfig() { net.ntp = true; },

    // ---------- เว็บเซิร์ฟเวอร์ (จำลอง) ----------
    serverBegin() { net.server = true; },
    /** คำขอถัดไปจากโทรศัพท์ หรือ null ถ้าไม่มี (เหมือน server.handleClient()) */
    serverNextRequest() {
      const r = net.queue.shift();
      if (!r) return null;
      net.current = r;
      emit("packet", "in");
      return r.path;
    },
    /** ส่งคำตอบกลับ เหมือน server.send(code, type, body) */
    serverSend(code, type, body) {
      const r = net.current;
      net.current = null;
      if (!r) return;
      emit("packet", "out");
      r.resolve({ code, type, body });
    },

    // ---------- TCP/IP (จำลอง) ----------
    wifiSubnet: () => (net.status === "WL_CONNECTED" ? "255.255.255.0" : "0.0.0.0"),
    wifiGateway: () => (net.status === "WL_CONNECTED" ? "192.168.1.1" : "0.0.0.0"),
    wifiDNS: () => (net.status === "WL_CONNECTED" ? "192.168.1.1" : "0.0.0.0"),
    wifiMAC: () => "24:6F:28:A1:B2:C3",
    dnsResolve: (host) => pnet.dns(host),
    tcpListen: (port) => pnet.listen(port),
    tcpAccept: () => pnet.accept(),
    tcpConnected: () => pnet.connected(),
    tcpAvailable: () => pnet.available(),
    tcpRead: () => pnet.read(),
    tcpWrite: (text) => pnet.write(text),
    tcpStop: () => pnet.stop(),
    udpSend: (port, text) => pnet.udpSend(port, text),

    // ---------- MQTT (จำลอง) ----------
    mqttConnect() {
      if (!api.wifiConnected()) return false;
      net.mqtt = true;
      emit("packet", "out");
      return true;
    },
    mqttConnected: () => net.mqtt && api.wifiConnected(),
    mqttSubscribe(topic) { net.subs.add(topic); },
    mqttPublish(topic, payload) {
      if (!api.mqttConnected()) return false;
      emit("packet", "out");
      emit("mqtt", { topic, payload: String(payload) });
      return true;
    },
    /** ข้อความที่รอส่งเข้า callback (เรียกใน mqtt.loop()) หรือ null */
    mqttNext: () => net.inbox.shift() ?? null,

    // ---------- HTTP client (จำลอง) ----------
    /** ส่งคำขอ POST: คืนรหัสตอบกลับ (ปกติ 200) เมื่อมี Wi-Fi หรือ −1 ถ้าส่งไม่ได้ และแจ้ง UI ผ่านเหตุการณ์ http */
    httpPost(url, body, headers = {}, okCode = 200) {
      if (!api.wifiConnected()) return -1;
      emit("packet", "out");
      emit("http", { url, body: String(body), headers });
      setTimeout(() => emit("packet", "in"), 350);
      return okCode;
    },

    /** map() แบบเดียวกับ Arduino (จำนวนเต็ม) */
    map: (x, a, b, c, d) => Math.trunc(((x - a) * (d - c)) / (b - a) + c),

    /** analogWrite 8 บิต 0–255 (ESP32 core 3.x รองรับ) */
    analogWrite(g, v) {
      const p = pin(g);
      p.mode = OUTPUT;
      p.pwm = true;
      p.duty = Math.max(0, Math.min(255, v)) / 255;
      changed(g);
    },

    ledcAttach(g, freq = 5000, res = 8) { ledc.set(g, { freq, res }); pin(g).mode = OUTPUT; changed(g); },

    ledcWrite(g, v) {
      const cfg = ledc.get(g) ?? { res: 8 };
      const max = (1 << cfg.res) - 1;
      const p = pin(g);
      p.mode = OUTPUT;
      p.pwm = true;
      p.duty = Math.max(0, Math.min(max, v)) / max;
      changed(g);
    },

    millis: () => Math.floor(millisV),

    /** ใช้ในสคริปต์เมื่อต้องการ delay ภายใน action (ปกติใช้ฟิลด์ delay ของขั้นตอนแทน) */
    delay(ms) { pendingExtraDelay += ms; },

    tone(g, freq, duration) {
      audio.start(freq);
      tonePin = g;
      emit("tone", g, freq);
      if (duration) toneStopAt = millisV + duration;
    },
    noTone(g) { audio.stop(); emit("tone", g, 0); toneStopAt = null; tonePin = null; },

    /** เวลาเป็นไมโครวินาที (บวกเข้ากับเวลาของบรรทัดนี้) */
    delayMicroseconds(us) { pendingExtraDelay += us / 1000; },

    /** pulseIn(ขา): ความยาวพัลส์ (µs) จากค่าอินพุต pulseUs เช่น ขา ECHO ของ HC-SR04 */
    pulseIn(g) { return Math.round(inputs.get(g)?.pulseUs ?? 0); },

    servoAttach(g) { servo.set(g, servo.get(g) ?? 90); pin(g).mode = OUTPUT; emit("servo", g, servo.get(g)); },

    servoWrite(g, angle) {
      const a = Math.max(0, Math.min(180, angle));
      servo.set(g, a);
      emit("servo", g, a);
    },

    serialBegin(baud = 115200) { serialOn = true; emit("serial", null, { begin: baud }); },
    serialPrint(text) { serialOut(String(text), false); },
    serialPrintln(text = "") { serialOut(String(text), true); },

    // ---------- จอ OLED (เทียบกับ Adafruit_SSD1306) ----------
    // คำสั่งวาดเก็บในหน่วยความจำก่อน แล้ว oledDisplay() จึงส่งขึ้นจอ (เหมือน display.display())
    oledBegin() { oled = { ops: [], cx: 0, cy: 0, size: 1 }; emit("oled", []); },
    oledClear() { oled.ops = []; oled.cx = 0; oled.cy = 0; },
    oledTextSize(n) { oled.size = Math.max(1, n | 0); },
    oledCursor(x, y) { oled.cx = x; oled.cy = y; },
    oledPrint(text) {
      const s = String(text);
      oled.ops.push({ t: "text", x: oled.cx, y: oled.cy, size: oled.size, s });
      oled.cx += s.length * 6 * oled.size;
    },
    oledPrintln(text = "") { api.oledPrint(text); oled.cx = 0; oled.cy += 8 * oled.size; },
    oledRect(x, y, w, h, fill = false) { oled.ops.push({ t: "rect", x, y, w, h, fill }); },
    oledLine(x0, y0, x1, y1) { oled.ops.push({ t: "line", x0, y0, x1, y1 }); },
    oledCircle(x, y, r, fill = false) { oled.ops.push({ t: "circle", x, y, r, fill }); },
    oledDisplay() { emit("oled", oled.ops.slice()); },

    lcdInit() { lcd.backlight = true; emit("lcd", lcd); },
    lcdBacklight(on = true) { lcd.backlight = on; emit("lcd", lcd); },
    lcdClear() { lcd.lines = ["", ""]; lcd.cursor = [0, 0]; emit("lcd", lcd); },
    lcdSetCursor(c, r) { lcd.cursor = [c, r]; },
    lcdPrint(text) {
      const [c, r] = lcd.cursor;
      const line = (lcd.lines[r] ?? "").padEnd(16, " ");
      const s = String(text);
      lcd.lines[r] = (line.slice(0, c) + s + line.slice(c + s.length)).slice(0, 16).replace(/\s+$/, "");
      lcd.cursor = [Math.min(16, c + s.length), r];
      emit("lcd", lcd);
    },

    /** ตัวแปรของโปรแกรม เช่น sim.vars.count — ถูกล้างเมื่อกดรีเซ็ต */
    vars: {},

    /** อ่านสถานะ (ใช้ใน UI/ฉาก 3 มิติ) */
    level: outputLevel,
    pinState: (g) => ({ ...pin(g), level: outputLevel(g) }),
  };

  function serialOut(text, newline) {
    if (!serialOn) { console.warn("Serial.print ก่อน Serial.begin — ข้อความจะไม่แสดง"); return; }
    emit("serial", text + (newline ? "\n" : ""), { millis: Math.floor(millisV) });
  }

  // ---------- เสียงจริงด้วย Web Audio ----------
  let toneStopAt = null;
  let tonePin = null;
  let muted = false;
  const audio = (() => {
    let ctx = null, osc = null, gain = null;
    return {
      unlock() {
        try {
          ctx ??= new (window.AudioContext || window.webkitAudioContext)();
          if (ctx.state === "suspended") ctx.resume();
        } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
      },
      start(freq) {
        this.unlock();
        if (!ctx) return;
        if (!osc) {
          osc = ctx.createOscillator();
          gain = ctx.createGain();
          osc.type = "square"; // piezo ให้เสียงคล้ายคลื่นสี่เหลี่ยม
          gain.gain.value = 0;
          osc.connect(gain).connect(ctx.destination);
          osc.start();
        }
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setTargetAtTime(muted ? 0 : 0.06, ctx.currentTime, 0.01);
      },
      stop() { if (gain && ctx) gain.gain.setTargetAtTime(0, ctx.currentTime, 0.01); },
      /** เสียงคลิกสั้น ๆ ของรีเลย์ */
      click() {
        if (muted) return;
        this.unlock();
        if (!ctx) return;
        const o = ctx.createOscillator(), g2 = ctx.createGain();
        o.type = "square"; o.frequency.value = 1600;
        g2.gain.setValueAtTime(0.08, ctx.currentTime);
        g2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.025);
        o.connect(g2).connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + 0.03);
      },
    };
  })();

  // ---------- ตัวรันสคริปต์ ----------
  let script = { setup: [], loop: [] };
  let pc;               // { phase: "setup" | "loop", i }
  let runState = "idle"; // idle | running | paused | done (loop ว่าง จบโปรแกรม)
  let speed = 1;
  let pending = null;   // ขั้นตอนที่กำลังรอ { realLeft, vStart, vEnd, vDur }
  let pendingExtraDelay = 0;
  let raf = null;
  let lastT = 0;
  let currentLine = null;

  function resetState() {
    pins = new Map();
    ledc = new Map();
    servo = new Map();
    lcd = { lines: ["", ""], cursor: [0, 0] };
    millisV = 0;
    serialOn = false;
    adcBits = ADC_BITS;
    oled = { ops: [], cx: 0, cy: 0, size: 1 };
    keyQueue.length = 0;
    cardQueue.length = 0;
    if (net) {
      for (const r of [...net.queue, net.current].filter(Boolean)) r.reject?.(new Error("บอร์ดถูกรีเซ็ต"));
      // ค่าจากสวิตช์ในหน้าเว็บ (เราเตอร์ / รหัสผ่าน) คงอยู่หลังรีเซ็ต
      const { routerOn, passOk } = net;
      net = { ...newNet(), routerOn, passOk };
      pnet.reset();
    }
    if (typeof api !== "undefined") for (const k of Object.keys(api.vars)) delete api.vars[k];
    pc = { phase: "setup", i: 0 };
    pending = null;
    pendingExtraDelay = 0;
    currentLine = null;
    toneStopAt = null;
    tonePin = null;
    audio.stop();
  }
  resetState();

  function steps() { return pc.phase === "setup" ? script.setup : script.loop; }

  function advance(jump) {
    if (jump !== undefined && jump !== null && jump !== false) {
      // กระโดดไปยัง label (ค้นใน phase ปัจจุบันก่อน แล้วค่อยอีก phase)
      for (const phase of [pc.phase, pc.phase === "setup" ? "loop" : "setup"]) {
        const list = phase === "setup" ? script.setup : script.loop;
        const idx = typeof jump === "number" ? jump : list.findIndex((s) => s.label === jump);
        if (idx >= 0 && idx < list.length) { pc = { phase, i: idx }; return; }
      }
      console.warn("ไม่พบ label:", jump);
    }
    pc.i++;
    if (pc.i >= steps().length) {
      if (pc.phase === "setup") { pc = { phase: "loop", i: 0 }; emit("phase", "loop"); }
      else { pc.i = 0; emit("loop-restart"); }
    }
  }

  /** ทำ 1 ขั้นตอน แล้วตั้งค่า pending สำหรับเวลารอ */
  function execOne() {
    const list = steps();
    if (!list.length) { if (pc.phase === "setup") { pc = { phase: "loop", i: 0 }; return execOne(); } return false; }
    const step = list[pc.i];
    currentLine = step.line ?? null;
    emit("line", currentLine, { phase: pc.phase, index: pc.i, step });
    pendingExtraDelay = 0;
    let jump = null;
    try { jump = step.action?.(api) ?? null; } catch (e) { console.error("สคริปต์จำลองผิดพลาดที่บรรทัด", step.line, e); }
    // script.lineTime: เวลาบอร์ด (ms) ต่อบรรทัด สำหรับบทที่ใช้ millis() โดยไม่มี delay() — ไม่งั้นเวลาจะไม่เดิน
    const vDur = (step.delay ?? 0) + pendingExtraDelay + (script.lineTime ?? LINE_COST_MS);
    pending = {
      vStart: millisV, vEnd: millisV + vDur, vDur,
      realDelay: vDur, realDwell: step.dwell ?? (vDur > 0 ? 0 : DWELL_MS), elapsed: 0,
    };
    advance(typeof jump === "string" || typeof jump === "number" ? jump : null);
    return true;
  }

  function finishPending() {
    if (!pending) return;
    millisV = pending.vEnd;
    pending = null;
    checkTone();
    emit("time", millisV);
  }

  function checkTone() {
    if (toneStopAt !== null && millisV >= toneStopAt) { audio.stop(); emit("tone", tonePin, 0); toneStopAt = null; tonePin = null; }
  }

  function frame(t) {
    raf = null;
    if (runState !== "running") return;
    let dt = Math.min(100, t - lastT); // ms จริง
    lastT = t;
    let guard = 0;
    while (dt > 0 && runState === "running" && guard++ < 50) {
      if (!pending) { if (!execOne()) { setRunState("done"); return; } }
      const total = (pending.realDelay + pending.realDwell) / speed;
      const left = total - pending.elapsed;
      const use = Math.min(dt, left);
      pending.elapsed += use;
      dt -= use;
      // เวลาบอร์ดเดินเฉพาะช่วง delay (ช่วงค้างไฮไลต์ไม่นับ)
      const vProg = pending.vDur ? Math.min(1, (pending.elapsed * speed) / pending.realDelay) : 1;
      millisV = pending.vStart + pending.vDur * vProg;
      checkTone();
      if (pending.elapsed >= total - 0.001) { finishPending(); }
    }
    emit("time", millisV);
    raf = requestAnimationFrame(frame);
  }

  function setRunState(s) {
    if (runState === s) return;
    runState = s;
    emit("state", s);
  }

  // ---------- ควบคุมการรัน ----------
  return {
    ...api,
    on(ev, fn) { (listeners[ev] ??= []).push(fn); return () => { listeners[ev] = listeners[ev].filter((f) => f !== fn); }; },

    load(s) { script = { setup: s?.setup ?? [], loop: s?.loop ?? [], lineTime: s?.lineTime ?? 0 }; this.reset(); },

    run() {
      audio.unlock(); // ต้องเรียกจากการกดปุ่มของผู้ใช้ (นโยบายเสียงของเบราว์เซอร์)
      if (runState === "running") return;
      if (runState === "done") this.reset(); // loop() ว่าง → รันใหม่ตั้งแต่ต้น
      setRunState("running");
      lastT = performance.now();
      raf = requestAnimationFrame(frame);
    },

    pause() {
      if (runState !== "running") return;
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      audio.stop();
      setRunState("paused");
    },

    /** ทำทีละบรรทัด: จบการรอของบรรทัดก่อนทันที แล้วทำบรรทัดถัดไป */
    step() {
      audio.unlock();
      if (runState === "running") this.pause();
      if (runState === "done") this.reset();
      finishPending();
      if (!execOne()) { setRunState("done"); return; }
      if (runState === "idle") setRunState("paused");
      emit("time", millisV);
    },

    reset() {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      const used = pins ? [...pins.keys()] : [];
      resetState();
      setRunState("idle");
      runState = "idle";
      emit("reset");
      used.forEach((g) => changed(g));
      emit("line", null, {});
      emit("time", 0);
    },

    setSpeed(x) { speed = Math.max(0.05, x); },
    getSpeed: () => speed,
    get state() { return runState; },
    get line() { return currentLine; },
    get time() { return millisV; },

    /** ค่าอินพุตจาก UI: setInput(4, { digital: 0 }) หรือ setInput(34, { analog: 2048 }) */
    setInput(g, value) {
      inputs.set(g, { ...(inputs.get(g) ?? {}), ...value });
      emit("input", g, inputs.get(g));
    },
    getInput: (g) => inputs.get(g) ?? {},
    servoAngle: (g) => servo.get(g) ?? 90,
    servoAttached: (g) => servo.has(g),
    click: () => audio.click(),
    /** ค่าเครือข่ายจาก UI เช่น setNet({ routerOn: false }) */
    setNet(v) {
      Object.assign(net, v);
      // เครือข่ายล่ม = การเชื่อมต่อ MQTT หลุด ต้องต่อและ subscribe ใหม่
      if (!net.routerOn || !net.passOk) { net.mqtt = false; net.subs.clear(); }
      if ("loss" in v) pnet.setLoss(v.loss);
      if (net.begun) api.wifiStatus();
      emit("net", api.netState());
    },
    /** แอปเทอร์มินัลบนโทรศัพท์: เชื่อมต่อ / ส่ง / ปิด TCP */
    tcpConnect: (ip, port) => pnet.appConnect(ip, port),
    tcpAppSend: (text) => pnet.appSend(text),
    tcpAppClose: () => pnet.appClose(),
    /** แอปบนโทรศัพท์ส่งข้อความ MQTT มายังบอร์ด คืน false ถ้าส่งไม่ถึง */
    mqttFromApp(topic, payload) {
      if (!net.routerOn || !api.mqttConnected() || !net.subs.has(topic) || runState !== "running") return false;
      net.inbox.push({ topic, payload: String(payload) });
      emit("packet", "in");
      return true;
    },
    /** โทรศัพท์ส่งคำขอ HTTP มายังบอร์ด (จำลอง) */
    netRequest(path, host) {
      return new Promise((resolve, reject) => {
        const fail = (m) => setTimeout(() => reject(new Error(m)), 900);
        if (!net.routerOn) return fail("โทรศัพท์ไม่มี Wi-Fi เพราะเราเตอร์ปิดอยู่");
        if (host !== net.ip) return fail(`ไม่พบอุปกรณ์ที่ ${host} — ดู IP ที่ถูกต้องจาก Serial Monitor`);
        if (net.status !== "WL_CONNECTED") return fail("บอร์ดยังไม่ได้ต่อ Wi-Fi");
        if (!net.server) return fail("บอร์ดยังไม่ได้เริ่มเว็บเซิร์ฟเวอร์ (server.begin)");
        if (runState !== "running") return fail("โปรแกรมบนบอร์ดหยุดอยู่ กด ▶ รัน ก่อน");
        const timer = setTimeout(() => reject(new Error("บอร์ดไม่ตอบ (หมดเวลา)")), 6000);
        net.queue.push({
          path,
          resolve: (res) => { clearTimeout(timer); resolve(res); },
          reject: (e) => { clearTimeout(timer); reject(e); },
        });
        emit("packet", "request");
      });
    },
    /** อินพุตจาก UI: กดปุ่ม Keypad / แตะบัตร RFID */
    pushKey(ch) { if (runState === "running" || runState === "paused") keyQueue.push(ch); },
    pushCard(uid) { if (runState === "running" || runState === "paused") cardQueue.push(uid); },
    /** ปิด/เปิดเสียงลำโพง (เสียงจาก tone) */
    setMuted(m) { muted = !!m; if (muted) audio.stop(); },
    get muted() { return muted; },
    lcdState: () => lcd,
  };
}
