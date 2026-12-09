// เครื่องมือ: PWM และ duty cycle — กราฟรูปคลื่น + LED จำลอง + โค้ดที่ตรงกัน
// โหมด "duty + ความถี่" (ledcWrite) และโหมด "เวลาติด/ดับ" (digitalWrite + delay แบบบทไฟกะพริบ)
import { sliderRow, segmented, h, fmt, fmtTime } from "./common.js";
import { board, isUno } from "../board.js";

// UNO: analogWrite() 8 บิต ความถี่คงที่ราว 490 Hz (ขา 5, 6 ราว 980 Hz) • ESP32: ledcAttach/ledcWrite ปรับได้
const VCC = board.logicV;
const PIN = isUno ? 9 : 2;

export function mount(root, opts = {}) {
  const st = { mode: opts.mode ?? "pwm", duty: 50, freq: 1000, bits: 8, onMs: 500, offMs: 500 };

  root.innerHTML = "";
  const wrap = h(`<div class="tl">
    <div data-mode></div>
    <div class="tl-cols">
      <div class="card tl-card tl-controls" data-controls></div>
      <div class="card tl-card" style="display:flex;flex-direction:column;gap:12px">
        <div class="led-preview"><span class="led-dot" data-led></span>
          <div><div class="small muted">ตาคนเห็น LED เป็น</div><b data-seen></b></div></div>
        <div class="tl-stats" data-stats></div>
      </div>
    </div>
    <div class="card tl-card"><h3>รูปคลื่นบนขา${isUno ? "ดิจิทัล" : " GPIO"} (3 คาบ)</h3><div data-wave></div></div>
    <div class="card tl-card"><h3>โค้ดที่ได้ผลแบบนี้</h3><pre class="tl-code" data-code></pre></div>
  </div>`);
  root.appendChild(wrap);
  const $ = (s) => wrap.querySelector(s);

  const ctr = $("[data-controls]");
  const sDuty = sliderRow({ label: "Duty cycle", unit: "%", min: 0, max: 100, step: 1, value: st.duty, onInput: (v) => { st.duty = v; update(); } });
  const sFreq = sliderRow({ label: "ความถี่", unit: "Hz", min: 1, max: 5000, log: true, digits: 2, value: st.freq, onInput: (v) => { st.freq = v; update(); } });
  const bitsSeg = segmented({
    label: "ความละเอียด", value: st.bits,
    options: [8, 10, 12].map((b) => ({ value: b, label: `${b} บิต` })),
    onChange: (b) => { st.bits = b; update(); },
  });
  const sOn = sliderRow({ label: "เวลาติด (HIGH)", unit: "ms", min: 0, max: 2000, step: 10, value: st.onMs, onInput: (v) => { st.onMs = v; update(); } });
  const sOff = sliderRow({ label: "เวลาดับ (LOW)", unit: "ms", min: 0, max: 2000, step: 10, value: st.offMs, onInput: (v) => { st.offMs = v; update(); } });
  const bitsWrap = h(`<div><div class="small muted" style="margin-bottom:6px">ความละเอียด PWM (ledcAttach)</div></div>`);
  bitsWrap.appendChild(bitsSeg.el);

  const modeSeg = segmented({
    label: "โหมด", value: st.mode,
    options: [{ value: "pwm", label: "Duty + ความถี่ (PWM)" }, { value: "blink", label: "เวลาติด / ดับ (ms)" }],
    onChange: (m) => { st.mode = m; layout(); },
  });
  $("[data-mode]").appendChild(modeSeg.el);

  function layout() {
    ctr.innerHTML = "";
    if (st.mode === "pwm" && isUno) ctr.append(sDuty.el, h(`<p class="small muted" style="margin:0">UNO สร้าง PWM ด้วย <code>analogWrite()</code> ความละเอียด 8 บิต (0–255) ที่ความถี่คงที่ราว 490 Hz (ขา 5 และ 6 ราว 980 Hz) ใช้ได้เฉพาะขาที่มี ~</p>`));
    else if (st.mode === "pwm") ctr.append(sDuty.el, sFreq.el, bitsWrap);
    else ctr.append(sOn.el, sOff.el, h(`<p class="small muted" style="margin:0">เหมือนโค้ดบทไฟกะพริบ: ลองลดเวลาทั้งสองให้เหลือ 10 ms แล้วดูว่า LED ยังดูกะพริบไหม</p>`));
    update();
  }

  // ค่าที่ใช้ร่วม: period (s), duty (0–1)
  function derived() {
    if (st.mode === "pwm") return { period: 1 / (isUno ? 490 : st.freq), d: st.duty / 100 };
    const total = st.onMs + st.offMs;
    return { period: Math.max(total, 1) / 1000, d: total ? st.onMs / total : 0 };
  }

  function update() {
    const { period, d } = derived();
    const freq = 1 / period;
    const max = (1 << (isUno ? 8 : st.bits)) - 1;
    const vavg = d * VCC;
    $("[data-stats]").innerHTML = `
      <div class="tl-stat"><span>Duty cycle</span><b>${fmt(d * 100)}%</b></div>
      <div class="tl-stat"><span>ความถี่ / คาบ</span><b>${fmt(freq)} Hz · ${fmtTime(period)}</b></div>
      <div class="tl-stat"><span>แรงดันเฉลี่ย</span><b>${fmt(vavg)} V</b></div>
      ${st.mode === "pwm" ? `<div class="tl-stat"><span>ค่า ${isUno ? "analogWrite (8" : `ledcWrite (${st.bits}`} บิต)</span><b>${Math.round(d * max)} / ${max}</b></div>` : ""}`;
    blinking = freq <= 15 && d > 0 && d < 1;
    $("[data-seen]").textContent = d === 0 ? "ดับสนิท" : d === 1 ? "ติดสว่างเต็มที่" : blinking ? `กะพริบ ${fmt(freq)} ครั้งต่อวินาที` : freq < 50 ? "กะพริบเร็วจนเกือบเห็นเป็นแสงต่อเนื่อง" : `ติดค้าง ความสว่างประมาณ ${Math.round(d * 100)}%`;
    if (!blinking) setLed(d);
    loop();
    drawWave(period, d);
    $("[data-code]").textContent = st.mode === "pwm"
      ? (isUno
        ? `const int LED_PIN = ${PIN};   // ขาที่มี ~\n\nvoid setup() {\n  pinMode(LED_PIN, OUTPUT);\n}\n\nvoid loop() {\n  analogWrite(LED_PIN, ${Math.round(d * max)});   // duty ${fmt(d * 100)}% ของ ${max}\n}`
        : `const int LED_PIN = ${PIN};\n\nvoid setup() {\n  ledcAttach(LED_PIN, ${Math.round(freq)}, ${st.bits});   // ขา, ความถี่ (Hz), ความละเอียด (บิต)\n}\n\nvoid loop() {\n  ledcWrite(LED_PIN, ${Math.round(d * max)});         // duty ${fmt(d * 100)}% ของ ${max}\n}`)
      : `void loop() {\n  digitalWrite(${PIN}, HIGH);\n  delay(${st.onMs});\n  digitalWrite(${PIN}, LOW);\n  delay(${st.offMs});\n}`;
  }

  function setLed(level) {
    const led = $("[data-led]");
    const l = Math.max(0, Math.min(1, level));
    led.style.background = `color-mix(in srgb, #ff3030 ${Math.round(15 + l * 85)}%, #3a0c0c)`;
    led.style.boxShadow = l > 0.02 ? `0 0 ${6 + l * 26}px ${2 + l * 10}px rgba(255,60,60,${0.15 + l * 0.55})` : "none";
  }

  // LED กะพริบตามเวลาจริงเมื่อความถี่ต่ำ
  let blinking = false, raf = null, visible = true;
  const t0 = performance.now();
  function loop() {
    if (raf || !blinking || !visible) return;
    const tick = (t) => {
      raf = null;
      if (!blinking || !visible || !wrap.isConnected) return;
      const { period, d } = derived();
      const phase = (((t - t0) / 1000) % period) / period;
      setLed(phase < d ? 1 : 0);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; loop(); });
  io.observe(wrap);

  function drawWave(period, d) {
    const W = 600, Hh = 190, x0 = 54, x1 = 585, yH = 40, yL = 140;
    const pw = (x1 - x0) / 3;
    let pts = `${x0},${d >= 1 ? yH : yL}`;
    for (let k = 0; k < 3; k++) {
      const xs = x0 + k * pw, xm = xs + pw * d, xe = xs + pw;
      if (d > 0 && d < 1) pts += ` ${xs},${yH} ${xm},${yH} ${xm},${yL} ${xe},${yL}`;
      else pts += ` ${xe},${d >= 1 ? yH : yL}`;
    }
    const yAvg = yL - (yL - yH) * d;
    $("[data-wave]").innerHTML = `
    <svg class="tl-svg" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="รูปคลื่น PWM duty ${Math.round(d * 100)} เปอร์เซ็นต์">
      <line x1="${x0}" y1="20" x2="${x0}" y2="${yL + 8}" style="stroke:var(--border-strong)" stroke-width="1.5"/>
      <line x1="${x0}" y1="${yL}" x2="${x1}" y2="${yL}" style="stroke:var(--border-strong)" stroke-width="1.5"/>
      <line x1="${x0}" y1="${yH}" x2="${x1}" y2="${yH}" style="stroke:var(--border)" stroke-dasharray="4 4"/>
      <text x="${x0 - 8}" y="${yH + 4}" text-anchor="end" style="fill:var(--text-2);font:12px var(--font-mono)">3.3V</text>
      <text x="${x0 - 8}" y="${yL + 4}" text-anchor="end" style="fill:var(--text-2);font:12px var(--font-mono)">0V</text>
      ${d > 0 && d < 1 ? [0, 1, 2].map((k) => `<rect x="${x0 + k * pw}" y="${yH}" width="${pw * d}" height="${yL - yH}" style="fill:var(--accent)" opacity="0.12"/>`).join("") : ""}
      <polyline points="${pts}" fill="none" style="stroke:var(--accent)" stroke-width="3" stroke-linejoin="round"/>
      <line x1="${x0}" y1="${yAvg}" x2="${x1}" y2="${yAvg}" style="stroke:var(--warn)" stroke-width="2" stroke-dasharray="7 5"/>
      <text x="${x1}" y="${yAvg - 6}" text-anchor="end" style="fill:var(--warn);font:600 12px var(--font-sans)">ค่าเฉลี่ย ≈ ${fmt(d * VCC)} V</text>
      <line x1="${x0}" y1="${yL + 22}" x2="${x0 + pw}" y2="${yL + 22}" style="stroke:var(--text-3)"/>
      <line x1="${x0}" y1="${yL + 17}" x2="${x0}" y2="${yL + 27}" style="stroke:var(--text-3)"/>
      <line x1="${x0 + pw}" y1="${yL + 17}" x2="${x0 + pw}" y2="${yL + 27}" style="stroke:var(--text-3)"/>
      <text x="${x0 + pw / 2}" y="${yL + 42}" text-anchor="middle" style="fill:var(--text-2);font:12px var(--font-mono)">1 คาบ = ${fmtTime(period)}</text>
      ${d > 0 && d < 1 ? `<text x="${x0 + (pw * d) / 2}" y="${yH - 8}" text-anchor="middle" style="fill:var(--accent);font:600 12px var(--font-mono)">HIGH ${fmtTime(period * d)}</text>` : ""}
    </svg>`;
  }

  layout();
  return { destroy() { io.disconnect(); if (raf) cancelAnimationFrame(raf); root.innerHTML = ""; } };
}
