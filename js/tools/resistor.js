// เครื่องมือ: อ่านแถบสีตัวต้านทาน — 3 โหมด: อ่านค่า / ค่า → แถบสี / ฝึกอ่าน (สุ่มโจทย์)
import { segmented, h, note, escapeHtml } from "./common.js";
import {
  DIGIT_COLORS, MULT_COLORS, TOL_COLORS, GOLD, E12,
  resistorBands, bandsValue, formatOhms, resistorSvg,
} from "../engine/resistor-colors.js";

const multLabel = (c) => `×${c.mult >= 1e3 ? formatOhms(c.mult).replace(" Ω", "").replace("Ω", "") : c.mult}`;

export function mount(root, opts = {}) {
  root.innerHTML = "";
  const wrap = h(`<div class="tl"><div data-mode></div><div data-body></div></div>`);
  root.appendChild(wrap);
  const body = wrap.querySelector("[data-body]");
  const modes = { read: renderRead, value: renderValue, quiz: renderQuiz };
  const seg = segmented({
    label: "โหมด", value: opts.mode ?? "read",
    options: [{ value: "read", label: "อ่านแถบสี" }, { value: "value", label: "ค่า → แถบสี" }, { value: "quiz", label: "🎲 ฝึกอ่าน" }],
    onChange: (m) => modes[m](),
  });
  wrap.querySelector("[data-mode]").appendChild(seg.el);

  // ---------- โหมด 1: เลือกสีแล้วอ่านค่า ----------
  const readSt = { n: 4, sel: [DIGIT_COLORS[2], DIGIT_COLORS[2], DIGIT_COLORS[1], GOLD] }; // 220 Ω
  function renderRead() {
    body.innerHTML = "";
    const el = h(`<div class="tl-cols">
      <div class="card tl-card"><div data-n style="margin-bottom:12px"></div><div class="band-picker" data-picker></div></div>
      <div class="card tl-card" style="display:flex;flex-direction:column;gap:12px" data-out></div>
    </div>`);
    body.appendChild(el);
    const nSeg = segmented({
      label: "จำนวนแถบ", value: readSt.n,
      options: [{ value: 4, label: "4 แถบ (±5%)" }, { value: 5, label: "5 แถบ (±1%)" }],
      onChange: (n) => {
        readSt.n = n;
        readSt.sel = n === 5
          ? [DIGIT_COLORS[2], DIGIT_COLORS[2], DIGIT_COLORS[0], DIGIT_COLORS[0], DIGIT_COLORS[1]]
          : [DIGIT_COLORS[2], DIGIT_COLORS[2], DIGIT_COLORS[1], GOLD];
        drawPicker();
      },
    });
    el.querySelector("[data-n]").appendChild(nSeg.el);
    const picker = el.querySelector("[data-picker]");

    function drawPicker() {
      const nd = readSt.n - 2;
      const rows = [
        ...Array.from({ length: nd }, (_, i) => ({ label: `แถบ ${i + 1} — ตัวเลขหลักที่ ${i + 1}`, list: DIGIT_COLORS, txt: (c) => c.digit })),
        { label: `แถบ ${nd + 1} — ตัวคูณ`, list: MULT_COLORS, txt: multLabel },
        { label: `แถบ ${nd + 2} — ความคลาดเคลื่อน`, list: TOL_COLORS, txt: (c) => `±${c.tol}%` },
      ];
      picker.innerHTML = rows.map((r, bi) => `<div class="band-row"><span>${r.label}: <b>${escapeHtml(readSt.sel[bi].name)}</b> (${r.txt(readSt.sel[bi])})</span>
        <div class="swatches" role="radiogroup" aria-label="${r.label}">${r.list.map((c, ci) =>
          `<button type="button" class="swatch" role="radio" data-b="${bi}" data-c="${ci}" title="${c.name} (${r.txt(c)})" aria-label="${c.name}"
            style="background:${c.hex}" aria-checked="${c === readSt.sel[bi]}"></button>`).join("")}</div></div>`).join("");
      picker.onclick = (e) => {
        const b = e.target.closest("[data-b]");
        if (!b) return;
        readSt.sel[Number(b.dataset.b)] = rows[Number(b.dataset.b)].list[Number(b.dataset.c)];
        drawPicker();
      };
      const { ohms, tol } = bandsValue(readSt.sel);
      const lo = ohms * (1 - tol / 100), hi = ohms * (1 + tol / 100);
      const digits = readSt.sel.slice(0, nd).map((c) => c.digit).join("");
      el.querySelector("[data-out]").innerHTML = `
        ${resistorSvg(readSt.sel, { width: 300 })}
        <div class="tl-readout"><span class="lbl">ค่าความต้านทาน</span><span class="big">${formatOhms(ohms)}</span></div>
        <div class="tl-formula">${digits} × ${readSt.sel[nd].mult} = ${formatOhms(ohms)} ±${tol}%</div>
        <div class="tl-stats">
          <div class="tl-stat"><span>ค่าต่ำสุด</span><b>${formatOhms(lo)}</b></div>
          <div class="tl-stat"><span>ค่าสูงสุด</span><b>${formatOhms(hi)}</b></div>
        </div>
        <p class="small muted" style="margin:0">อ่านจากด้านที่แถบชิดปลายตัว แถบทอง/เงินอยู่ท้ายเสมอ — ท่องลำดับสี: ดำ น้ำตาล แดง ส้ม เหลือง เขียว น้ำเงิน ม่วง เทา ขาว (0–9)</p>`;
    }
    drawPicker();
  }

  // ---------- โหมด 2: พิมพ์ค่า → แถบสี ----------
  function renderValue() {
    body.innerHTML = "";
    const el = h(`<div class="tl-cols">
      <div class="card tl-card tl-controls">
        <label class="small muted" for="rv-num">ค่าความต้านทาน</label>
        <div style="display:flex;gap:8px">
          <input class="input" id="rv-num" type="number" inputmode="decimal" min="0.1" step="any" value="4.7" style="font-family:var(--font-mono)">
          <select class="input" data-unit style="width:auto"><option value="1">Ω</option><option value="1000" selected>kΩ</option><option value="1000000">MΩ</option></select>
        </div>
        <div class="small muted">ค่าที่ใช้บ่อย:</div>
        <div class="swatches" data-quick>${["220", "330", "1k", "4.7k", "10k", "100k"].map((v) => `<button type="button" class="btn btn-sm" data-q="${v}">${v}</button>`).join("")}</div>
      </div>
      <div class="card tl-card" style="display:flex;flex-direction:column;gap:12px" data-out></div>
    </div>`);
    body.appendChild(el);
    const num = el.querySelector("#rv-num"), unit = el.querySelector("[data-unit]");
    const out = el.querySelector("[data-out]");
    function upd() {
      const ohms = parseFloat(num.value) * Number(unit.value);
      if (!(ohms >= 0.1) || ohms > 9.9e9) { out.innerHTML = note("warn", "ใส่ค่าระหว่าง 0.1 Ω ถึง 9.9 GΩ"); return; }
      const bands = resistorBands(ohms);
      const real = bandsValue(bands).ohms;
      const e12 = E12.includes(Math.round(real / 10 ** (Math.floor(Math.log10(real)) - 1)));
      out.innerHTML = `
        ${resistorSvg(bands, { width: 300 })}
        <div class="band-names">${bands.map((b) => `<span class="chip"><i style="background:${b.hex}"></i>${escapeHtml(b.name)}</span>`).join("")}</div>
        <div class="tl-readout"><span class="lbl">แถบสีแทนค่า</span><span class="big">${formatOhms(real)} ±5%</span></div>
        ${Math.abs(real - ohms) / ohms > 0.001 ? note("tip", `แบบ 4 แถบแสดงได้ 2 หลัก จึงปัดจาก ${formatOhms(ohms)} เป็น ${formatOhms(real)}`) : ""}
        ${e12 ? "" : note("tip", "ค่านี้ไม่อยู่ในอนุกรมมาตรฐาน E12 อาจหาซื้อยาก ลองใช้ค่าใกล้เคียง")}`;
    }
    num.addEventListener("input", upd);
    unit.addEventListener("change", upd);
    el.querySelector("[data-quick]").addEventListener("click", (e) => {
      const b = e.target.closest("[data-q]");
      if (!b) return;
      const v = b.dataset.q;
      unit.value = v.endsWith("k") ? "1000" : "1";
      num.value = parseFloat(v);
      upd();
    });
    upd();
  }

  // ---------- โหมด 3: สุ่มโจทย์ ----------
  const score = { right: 0, total: 0, streak: 0, best: 0 };
  function randomValue() {
    const b = E12[Math.floor(Math.random() * E12.length)];
    const exp = Math.floor(Math.random() * 5); // 10 Ω – 820 kΩ
    return +(b * 10 ** exp).toPrecision(3);
  }
  function distractors(v) {
    const set = new Set([v]);
    const two = Math.round(v / 10 ** (Math.floor(Math.log10(v)) - 1));
    const swap = Number(String(two).split("").reverse().join("")) * 10 ** (Math.floor(Math.log10(v)) - 1);
    const cands = [v * 10, v / 10, swap, v * 100, v / 100, randomValue()].filter((x) => x >= 1 && x < 1e7);
    for (const c of cands) { if (set.size >= 4) break; set.add(+c.toPrecision(3)); }
    while (set.size < 4) set.add(randomValue());
    return [...set].sort(() => Math.random() - 0.5);
  }
  const scoreHtml = () => `
    <div class="tl-stat"><span>ตอบถูก</span><b>${score.right} / ${score.total}</b></div>
    <div class="tl-stat"><span>ถูกติดกัน</span><b>${score.streak} 🔥</b></div>
    <div class="tl-stat"><span>สถิติสูงสุด</span><b>${score.best}</b></div>`;
  function renderQuiz() {
    body.innerHTML = "";
    const v = randomValue();
    const bands = resistorBands(v);
    const el = h(`<div class="tl-cols">
      <div class="card tl-card" style="display:flex;flex-direction:column;gap:12px">
        <div class="tl-stats" data-score>${scoreHtml()}</div>
        ${resistorSvg(bands, { width: 300, title: "ตัวต้านทานโจทย์" })}
        <p style="margin:0;text-align:center;font-weight:600">ตัวต้านทานนี้มีค่าเท่าไร?</p>
        <div class="quiz-choices" data-choices>${distractors(v).map((c) =>
          `<button type="button" class="btn" data-v="${c}">${formatOhms(c)}</button>`).join("")}</div>
      </div>
      <div class="card tl-card" data-feedback><p class="muted" style="margin:0">เลือกคำตอบด้านซ้าย — ไม่มีผลต่อคะแนนบทเรียน ฝึกได้ไม่จำกัด</p></div>
    </div>`);
    body.appendChild(el);
    el.querySelector("[data-choices]").addEventListener("click", (e) => {
      const b = e.target.closest("[data-v]");
      if (!b || el.dataset.done) return;
      el.dataset.done = "1";
      const ok = Number(b.dataset.v) === v;
      score.total++;
      if (ok) { score.right++; score.streak++; score.best = Math.max(score.best, score.streak); } else score.streak = 0;
      el.querySelector("[data-score]").innerHTML = scoreHtml();
      el.querySelectorAll("[data-v]").forEach((x) => {
        if (Number(x.dataset.v) === v) x.classList.add("right");
        else if (x === b) x.classList.add("wrong");
        x.disabled = true;
      });
      const [b1, b2, m] = bands;
      el.querySelector("[data-feedback]").innerHTML = `
        <h3 style="margin-bottom:6px">${ok ? "✅ ถูกต้อง!" : "❌ ยังไม่ถูก"}</h3>
        <p>${escapeHtml(b1.name)} (${b1.digit}) · ${escapeHtml(b2.name)} (${b2.digit}) · ${escapeHtml(m.name)} (×${m.mult})</p>
        <div class="tl-formula">${b1.digit}${b2.digit} × ${m.mult} = ${formatOhms(v)}</div>
        <p class="small muted">แถบสุดท้ายสีทอง = ความคลาดเคลื่อน ±5%</p>
        <button class="btn btn-primary" type="button" data-next>ข้อต่อไป →</button>`;
      el.querySelector("[data-next]").addEventListener("click", renderQuiz);
    });
  }

  modes[seg.value]();
  return { destroy() { root.innerHTML = ""; } };
}
