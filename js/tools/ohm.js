// เครื่องมือ: กฎของโอห์ม V = I × R
import { sliderRow, segmented, h, fmt, fmtCurrent, note } from "./common.js";
import { formatOhms } from "../engine/resistor-colors.js";

import { isUno } from "../board.js";

export function mount(root, opts = {}) {
  const st = { solve: opts.solve ?? "I", V: opts.V ?? (isUno ? 5 : 3.3), I: opts.I ?? 0.015, R: opts.R ?? 220 };

  root.innerHTML = "";
  const wrap = h(`<div class="tl">
    <div class="tl-cols">
      <div class="card tl-card tl-controls" data-controls>
        <div><span class="small muted">ต้องการหาค่าอะไร</span></div>
      </div>
      <div class="card tl-card" style="display:flex;flex-direction:column;gap:12px">
        <div class="tl-readout"><span class="lbl" data-lbl></span><span class="big" data-big></span></div>
        <div class="tl-formula" data-formula></div>
        <div class="tl-stats" data-stats></div>
        <div data-warn></div>
      </div>
    </div>
    <div class="tl-cols">
      <div class="card tl-card"><h3>วงจรตัวอย่าง</h3><div data-circuit></div></div>
      <div class="card tl-card"><h3>สามเหลี่ยมกฎของโอห์ม</h3><div data-tri></div>
        <p class="small muted" style="margin:8px 0 0">ปิดตัวที่ต้องการหา แล้วอ่านส่วนที่เหลือ: V อยู่บน → I = V ÷ R, R = V ÷ I, V = I × R</p></div>
    </div>
  </div>`);
  root.appendChild(wrap);
  const $ = (s) => wrap.querySelector(s);

  const seg = segmented({
    label: "ค่าที่ต้องการหา",
    value: st.solve,
    options: [{ value: "I", label: "หา I (กระแส)" }, { value: "V", label: "หา V (แรงดัน)" }, { value: "R", label: "หา R (ความต้านทาน)" }],
    onChange: (v) => { st.solve = v; sync(); },
  });
  const sV = sliderRow({ label: "แรงดัน V", unit: "V", min: 0, max: 12, step: 0.1, value: st.V, onInput: (v) => { st.V = v; update(); } });
  const sI = sliderRow({ label: "กระแส I", unit: "mA", min: 0, max: 100, step: 0.5, value: st.I * 1000, onInput: (v) => { st.I = v / 1000; update(); } });
  const sR = sliderRow({ label: "ความต้านทาน R", unit: "Ω", min: 10, max: 100000, log: true, value: st.R, onInput: (v) => { st.R = v; update(); } });
  const ctr = $("[data-controls]");
  ctr.append(seg.el, sV.el, sI.el, sR.el);

  function sync() {
    sV.setDisabled(st.solve === "V");
    sI.setDisabled(st.solve === "I");
    sR.setDisabled(st.solve === "R");
    update();
  }

  function update() {
    if (st.solve === "I") st.I = st.R > 0 ? st.V / st.R : 0;
    if (st.solve === "V") st.V = st.I * st.R;
    if (st.solve === "R") st.R = st.I > 0 ? st.V / st.I : Infinity;
    if (st.solve !== "I") sI.set(st.I * 1000);
    if (st.solve !== "V") sV.set(st.V);
    if (st.solve !== "R" && Number.isFinite(st.R)) sR.set(st.R);
    if (st.solve === "I") sI.set(st.I * 1000);
    if (st.solve === "V") sV.set(Math.min(12, st.V));
    if (st.solve === "R" && Number.isFinite(st.R)) sR.set(Math.min(100000, Math.max(10, st.R)));

    const P = st.V * st.I;
    const rTxt = Number.isFinite(st.R) ? formatOhms(st.R) : "∞";
    const map = {
      I: ["กระแส I = V ÷ R", fmtCurrent(st.I), `I = ${fmt(st.V)} V ÷ ${rTxt} = ${fmtCurrent(st.I)}`],
      V: ["แรงดัน V = I × R", `${fmt(st.V)} V`, `V = ${fmtCurrent(st.I)} × ${rTxt} = ${fmt(st.V)} V`],
      R: ["ความต้านทาน R = V ÷ I", rTxt, `R = ${fmt(st.V)} V ÷ ${fmtCurrent(st.I)} = ${rTxt}`],
    }[st.solve];
    $("[data-lbl]").textContent = map[0];
    $("[data-big]").textContent = map[1];
    $("[data-formula]").textContent = map[2];
    $("[data-stats]").innerHTML = `
      <div class="tl-stat"><span>แรงดัน</span><b>${fmt(st.V)} V</b></div>
      <div class="tl-stat"><span>กระแส</span><b>${fmtCurrent(st.I)}</b></div>
      <div class="tl-stat"><span>ความต้านทาน</span><b>${rTxt}</b></div>
      <div class="tl-stat"><span>กำลังไฟ P = V × I</span><b>${P >= 1 ? fmt(P) + " W" : fmt(P * 1000) + " mW"}</b></div>`;
    let warn = "";
    if (P > 0.25) warn += note("danger", `กำลังไฟ ${fmt(P)} W เกินพิกัดตัวต้านทานทั่วไป (¼ W = 0.25 W) ตัวต้านทานจะร้อนจนไหม้ได้`);
    if (st.I > 0.04) warn += note("warn", isUno ? "กระแสเกิน 40 mA ซึ่งเป็นค่าสูงสุดที่ขาดิจิทัลของ UNO จ่ายได้ — ห้ามต่อโหลดแบบนี้กับขาโดยตรง" : "กระแสเกิน 40 mA ซึ่งเป็นค่าสูงสุดที่ขา GPIO ของ ESP32 จ่ายได้ — ห้ามต่อโหลดแบบนี้กับขา GPIO โดยตรง");
    else if (st.I > 0 && st.I <= 0.02 && st.V <= (isUno ? 5 : 3.3) && st.V > 0) warn += note("ok", isUno ? "กระแสระดับนี้ปลอดภัยสำหรับขาดิจิทัลของ UNO (แนะนำไม่เกิน 20 mA)" : "กระแสระดับนี้ปลอดภัยสำหรับขา GPIO ของ ESP32");
    $("[data-warn]").innerHTML = warn;
    drawCircuit(P);
    drawTriangle();
  }

  function drawCircuit() {
    const mA = st.I * 1000;
    const dur = mA > 0.05 ? Math.max(0.25, Math.min(8, 30 / mA)) : 0;
    const rTxt = Number.isFinite(st.R) ? formatOhms(st.R) : "∞";
    $("[data-circuit]").innerHTML = `
    <svg class="tl-svg" viewBox="0 0 340 210" role="img" aria-label="วงจรแบตเตอรี่ต่อกับตัวต้านทาน">
      <rect x="40" y="30" width="260" height="150" rx="6" fill="none" style="stroke:var(--text-2)" stroke-width="3"/>
      ${dur ? `<rect x="40" y="30" width="260" height="150" rx="6" fill="none" class="flow-dash" style="--dur:${dur}s"/>` : ""}
      <!-- แบตเตอรี่ -->
      <rect x="22" y="80" width="36" height="50" style="fill:var(--surface)"/>
      <line x1="20" y1="92" x2="60" y2="92" style="stroke:var(--text)" stroke-width="4"/>
      <line x1="30" y1="104" x2="50" y2="104" style="stroke:var(--text)" stroke-width="4"/>
      <line x1="20" y1="116" x2="60" y2="116" style="stroke:var(--text)" stroke-width="4"/>
      <text x="70" y="98" style="fill:var(--danger);font:600 14px var(--font-mono)">+</text>
      <text x="70" y="126" style="fill:var(--info);font:600 14px var(--font-mono)">−</text>
      <text x="92" y="112" style="fill:var(--text);font:600 15px var(--font-mono)">${fmt(st.V)} V</text>
      <!-- ตัวต้านทาน -->
      <rect x="130" y="18" width="80" height="24" rx="5" style="fill:#dcc69c;stroke:var(--text-2)" stroke-width="1.5"/>
      <text x="170" y="64" text-anchor="middle" style="fill:var(--text);font:600 14px var(--font-mono)">R = ${rTxt}</text>
      <!-- แอมมิเตอร์ -->
      <circle cx="300" cy="105" r="20" style="fill:var(--surface);stroke:var(--text-2)" stroke-width="2.5"/>
      <text x="300" y="111" text-anchor="middle" style="fill:var(--text);font:700 15px var(--font-sans)">A</text>
      <text x="252" y="148" text-anchor="end" style="fill:var(--accent);font:600 14px var(--font-mono)">I = ${fmtCurrent(st.I)}</text>
      <text x="170" y="202" text-anchor="middle" style="fill:var(--text-3);font:12px var(--font-sans)">จุดสีเคลื่อนที่ = ทิศทางกระแส (ยิ่งเร็ว กระแสยิ่งมาก)</text>
    </svg>`;
  }

  function drawTriangle() {
    const on = (k) => (st.solve === k ? "var(--accent)" : "var(--surface-2)");
    const tc = (k) => (st.solve === k ? "var(--on-accent)" : "var(--text)");
    $("[data-tri]").innerHTML = `
    <svg class="tl-svg" viewBox="0 0 240 190" style="max-width:280px;margin:0 auto" role="img" aria-label="สามเหลี่ยม V บน I และ R ล่าง">
      <path d="M120 10 L230 180 L10 180 Z" style="fill:var(--surface);stroke:var(--text-2)" stroke-width="2.5"/>
      <line x1="58" y1="106" x2="182" y2="106" style="stroke:var(--text-2)" stroke-width="2.5"/>
      <line x1="120" y1="106" x2="120" y2="180" style="stroke:var(--text-2)" stroke-width="2.5"/>
      <circle cx="120" cy="72" r="24" style="fill:${on("V")}"/>
      <circle cx="78" cy="148" r="24" style="fill:${on("I")}"/>
      <circle cx="162" cy="148" r="24" style="fill:${on("R")}"/>
      <text x="120" y="81" text-anchor="middle" style="fill:${tc("V")};font:700 26px var(--font-mono)">V</text>
      <text x="78" y="157" text-anchor="middle" style="fill:${tc("I")};font:700 26px var(--font-mono)">I</text>
      <text x="162" y="157" text-anchor="middle" style="fill:${tc("R")};font:700 26px var(--font-mono)">R</text>
      <text x="120" y="152" text-anchor="middle" style="fill:var(--text-2);font:700 18px var(--font-mono)">×</text>
    </svg>`;
  }

  sync();
  return { destroy() { root.innerHTML = ""; } };
}
