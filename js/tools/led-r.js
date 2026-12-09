// เครื่องมือ: คำนวณตัวต้านทานจำกัดกระแสของ LED (ค่าเริ่มต้นไฟ 3.3 V ของ ESP32)
import { sliderRow, segmented, h, fmt, fmtCurrent, note, escapeHtml } from "./common.js";
import { formatOhms, e12AtLeast, resistorBands, resistorSvg } from "../engine/resistor-colors.js";

const LEDS = [
  { id: "red", name: "แดง", vf: 2.0, hex: "#ff3b3b" },
  { id: "yellow", name: "เหลือง", vf: 2.1, hex: "#ffd21f" },
  { id: "green", name: "เขียว", vf: 2.2, hex: "#22c55e" },
  { id: "blue", name: "น้ำเงิน", vf: 3.0, hex: "#3b82f6" },
  { id: "white", name: "ขาว", vf: 3.0, hex: "#e8eefc" },
];

import { isUno } from "../board.js";

export function mount(root, opts = {}) {
  const st = { vs: opts.vs ?? (isUno ? 5 : 3.3), led: opts.led ?? "red", vf: 2.0, mA: opts.mA ?? 8 };
  st.vf = LEDS.find((l) => l.id === st.led).vf;

  root.innerHTML = "";
  const wrap = h(`<div class="tl">
    <div class="tl-cols">
      <div class="card tl-card tl-controls" data-controls></div>
      <div class="card tl-card" style="display:flex;flex-direction:column;gap:12px" data-result></div>
    </div>
    <div class="card tl-card"><h3>วงจร</h3><div data-circuit></div></div>
  </div>`);
  root.appendChild(wrap);
  const $ = (s) => wrap.querySelector(s);

  const vsSeg = segmented({
    label: "แรงดันแหล่งจ่าย", value: st.vs,
    options: isUno
      ? [{ value: 5, label: "5 V (ขาดิจิทัลของ UNO)" }, { value: 3.3, label: "3.3 V (ขา 3.3V)" }]
      : [{ value: 3.3, label: "3.3 V (GPIO ของ ESP32)" }, { value: 5, label: "5 V (ขา VIN)" }],
    onChange: (v) => { st.vs = v; update(); },
  });
  const colorEl = h(`<div><div class="small muted" style="margin-bottom:6px">สี LED (กำหนดแรงดันตกคร่อม Vf)</div>
    <div class="swatches" role="radiogroup" aria-label="สี LED">${LEDS.map((l) =>
      `<button type="button" class="swatch" role="radio" data-led="${l.id}" title="${l.name} (Vf ≈ ${l.vf} V)" aria-label="${l.name}" style="background:${l.hex}" aria-checked="${l.id === st.led}"></button>`).join("")}</div></div>`);
  const sVf = sliderRow({ label: "Vf ของ LED", unit: "V", min: 1.5, max: 3.6, step: 0.1, value: st.vf, onInput: (v) => { st.vf = v; update(); } });
  const sI = sliderRow({ label: "กระแสที่ต้องการ", unit: "mA", min: 1, max: 20, step: 0.5, value: st.mA, onInput: (v) => { st.mA = v; update(); } });
  colorEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-led]");
    if (!b) return;
    st.led = b.dataset.led;
    colorEl.querySelectorAll("[data-led]").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
    st.vf = LEDS.find((l) => l.id === st.led).vf;
    sVf.set(st.vf);
    update();
  });
  $("[data-controls]").append(
    h(`<div class="small muted">แหล่งจ่าย</div>`), vsSeg.el, colorEl, sVf.el, sI.el,
    h(`<p class="small muted" style="margin:0">สูตร: <code>R = (Vs − Vf) ÷ I</code> — แรงดันที่เหลือจากที่ LED ใช้ ต้องตกคร่อมตัวต้านทาน</p>`),
  );

  function update() {
    const I = st.mA / 1000;
    const vr = st.vs - st.vf;
    const led = LEDS.find((l) => l.id === st.led);
    if (vr <= 0.05) {
      $("[data-result]").innerHTML = note("danger",
        `แรงดันแหล่งจ่าย ${st.vs} V ไม่พอสำหรับ LED ที่ต้องการ ${fmt(st.vf)} V — LED จะไม่ติดหรือติดหรี่มาก ใช้แหล่งจ่าย 5 V ร่วมกับทรานซิสเตอร์แทน`);
      drawCircuit(null, led);
      return;
    }
    const rExact = vr / I;
    const rStd = e12AtLeast(rExact);
    const iReal = vr / rStd;
    const pR = vr * iReal;
    const bands = resistorBands(rStd);
    let warn = "";
    if (vr < 0.6) warn += note("warn", `แรงดันเหลือคร่อมตัวต้านทานเพียง ${fmt(vr)} V ความสว่างจะเปลี่ยนมากเมื่อแรงดันแกว่งเล็กน้อย ${isUno ? "" : "LED สีน้ำเงิน/ขาวที่ 3.3 V จึงมักหรี่กว่าที่คาด"}`);
    if (iReal > 0.02) warn += note("warn", (isUno ? "กระแสเกิน 20 mA — สูงเกินที่แนะนำสำหรับขาดิจิทัลของ UNO" : "กระแสเกิน 20 mA — สูงเกินที่แนะนำสำหรับขา GPIO ของ ESP32 (แนะนำ 5–12 mA)"));
    else warn += note("ok", (isUno ? "ค่านี้ปลอดภัยต่อทั้ง LED และขาของ UNO" : "ค่านี้ปลอดภัยต่อทั้ง LED และขา GPIO ของ ESP32"));
    $("[data-result]").innerHTML = `
      <div class="tl-readout"><span class="lbl">ใช้ตัวต้านทานค่ามาตรฐาน (E12) อย่างน้อย</span><span class="big">${formatOhms(rStd)}</span></div>
      ${resistorSvg(bands, { width: 260 })}
      <div class="band-names">${bands.map((b) => `<span class="chip"><i style="background:${b.hex}"></i>${escapeHtml(b.name)}</span>`).join("")}</div>
      <div class="tl-formula">R = (${fmt(st.vs)} − ${fmt(st.vf)}) V ÷ ${fmt(st.mA)} mA = ${formatOhms(rExact)}</div>
      <div class="tl-stats">
        <div class="tl-stat"><span>ค่าที่คำนวณได้</span><b>${formatOhms(rExact)}</b></div>
        <div class="tl-stat"><span>กระแสจริงเมื่อใช้ ${formatOhms(rStd)}</span><b>${fmtCurrent(iReal)}</b></div>
        <div class="tl-stat"><span>กำลังไฟบนตัวต้านทาน</span><b>${fmt(pR * 1000)} mW</b></div>
      </div>
      ${warn}`;
    drawCircuit(rStd, led, iReal);
  }

  function drawCircuit(r, led, i) {
    const glow = i ? Math.min(1, i / 0.012) : 0;
    $("[data-circuit]").innerHTML = `
    <svg class="tl-svg" viewBox="0 0 520 150" role="img" aria-label="วงจร GPIO ต่อตัวต้านทานและ LED ลงกราวด์">
      <rect x="10" y="35" width="90" height="92" rx="8" style="fill:var(--surface-2);stroke:var(--border-strong)" stroke-width="1.5"/>
      <text x="55" y="70" text-anchor="middle" style="fill:var(--text);font:600 14px var(--font-sans)">${isUno ? (st.vs === 5 ? "ขา D" : "3.3V") : st.vs === 5 ? "VIN" : "GPIO"}</text>
      <text x="55" y="90" text-anchor="middle" style="fill:var(--text-2);font:600 13px var(--font-mono)">${st.vs} V</text>
      <polyline points="100,60 170,60" fill="none" style="stroke:#e5484d" stroke-width="3"/>
      <polyline points="170,60 180,60 186,46 198,74 210,46 222,74 234,46 246,74 252,60 300,60" fill="none" style="stroke:var(--text)" stroke-width="2.5" stroke-linejoin="round"/>
      <text x="211" y="98" text-anchor="middle" style="fill:var(--text);font:600 13px var(--font-mono)">${r ? formatOhms(r) : "—"}</text>
      <text x="211" y="116" text-anchor="middle" style="fill:var(--text-3);font:12px var(--font-mono)">${r ? fmt(st.vs - st.vf) + " V" : ""}</text>
      ${glow ? `<circle cx="345" cy="60" r="${16 + glow * 14}" fill="${led.hex}" opacity="${0.25 * glow}"/>` : ""}
      <polygon points="330,42 330,78 360,60" style="fill:${led.hex};stroke:var(--text)" stroke-width="2" stroke-linejoin="round" opacity="${0.45 + glow * 0.55}"/>
      <line x1="360" y1="42" x2="360" y2="78" style="stroke:var(--text)" stroke-width="2.5"/>
      <line x1="300" y1="60" x2="330" y2="60" style="stroke:var(--text)" stroke-width="2.5"/>
      <text x="345" y="100" text-anchor="middle" style="fill:var(--text-2);font:12px var(--font-mono)">LED ${fmt(st.vf)} V</text>
      <polyline points="360,60 430,60 430,120 100,120" fill="none" style="stroke:var(--text)" stroke-width="3"/>
      <text x="470" y="64" style="fill:var(--text-2);font:12px var(--font-sans)">→ GND</text>
      <text x="55" y="140" text-anchor="middle" style="fill:var(--text-3);font:12px var(--font-sans)">GND</text>
    </svg>`;
  }

  update();
  return { destroy() { root.innerHTML = ""; } };
}
