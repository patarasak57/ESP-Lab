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

export function createSimulator() {
  const listeners = {};
  const emit = (ev, ...a) => (listeners[ev] ?? []).forEach((fn) => { try { fn(...a); } catch (e) { console.error(e); } });

  // ---------- สถานะของบอร์ด ----------
  let pins;        // gpio → { mode, digital, duty, pwm, input:{digital,analog} }
  let millisV;     // เวลาเสมือนของบอร์ด (ms)
  let serialOn;
  let ledc;        // pin → { freq, res }
  let servo;       // pin → angle
  let lcd;         // { lines: ["",""], cursor:[c,r], backlight }
  let adcBits = 12;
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
      if (p.mode !== OUTPUT) console.warn(`digitalWrite(${g}) แต่ขายังไม่ได้ตั้งเป็น OUTPUT`);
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
    adcBits = 12;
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
    const vDur = (step.delay ?? 0) + pendingExtraDelay + LINE_COST_MS;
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

    load(s) { script = { setup: s?.setup ?? [], loop: s?.loop ?? [] }; this.reset(); },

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
    /** ปิด/เปิดเสียงลำโพง (เสียงจาก tone) */
    setMuted(m) { muted = !!m; if (muted) audio.stop(); },
    get muted() { return muted; },
    lcdState: () => lcd,
  };
}
