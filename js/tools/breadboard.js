// เครื่องมือ: เบรดบอร์ด — ชี้/แตะรูเพื่อดูว่ารูไหนต่อถึงกัน, แตะ 2 รูเพื่อตรวจว่าเชื่อมกันหรือไม่
// ชื่อรูตรงกับเบรดบอร์ด 3 มิติ: a1–j30, รางไฟ "A+:5", "A-:5", "J-:5", "J+:5"
import { h, escapeHtml } from "./common.js";

const ROWS = 30;
const P = 18;
const COLX = { "A+": 0, "A-": 1, a: 3, b: 4, c: 5, d: 6, e: 7, f: 10, g: 11, h: 12, i: 13, j: 14, "J-": 16, "J+": 17 };
const MAIN = "abcdefghij";
const RAILS = ["A+", "A-", "J-", "J+"];
const railHas = (r) => r % 6 !== 3;
const RAIL_NAME = { "A+": "ราง + ฝั่งซ้าย", "A-": "ราง − ฝั่งซ้าย", "J-": "ราง − ฝั่งขวา", "J+": "ราง + ฝั่งขวา" };

function group(id) {
  const rail = id.match(/^([AJ][+-]):(\d+)$/);
  if (rail) {
    const ids = [];
    for (let r = 1; r <= ROWS; r++) if (railHas(r)) ids.push(`${rail[1]}:${r}`);
    return { ids, kind: "rail", name: RAIL_NAME[rail[1]] };
  }
  const m = id.match(/^([a-j])(\d+)$/);
  const half = "abcde".includes(m[1]) ? "abcde" : "fghij";
  return { ids: [...half].map((c) => c + m[2]), kind: "row", name: `แถว ${m[2]} ฝั่ง ${half[0]}–${half[4]}`, row: Number(m[2]), half };
}

export function mount(root) {
  root.innerHTML = "";
  const X = (c) => 26 + COLX[c] * P;
  const Y = (r) => 26 + (r - 1) * P;
  const W = X("J+") + 26, H = Y(ROWS) + 26;

  // แผ่นโลหะ (strips)
  let strips = "";
  for (let r = 1; r <= ROWS; r++) {
    strips += `<rect class="strip all" data-strip="L${r}" x="${X("a") - 7}" y="${Y(r) - 5}" width="${X("e") - X("a") + 14}" height="10" rx="5"/>`;
    strips += `<rect class="strip all" data-strip="R${r}" x="${X("f") - 7}" y="${Y(r) - 5}" width="${X("j") - X("f") + 14}" height="10" rx="5"/>`;
  }
  for (const rl of RAILS) strips += `<rect class="strip all" data-strip="${rl}" x="${X(rl) - 5}" y="${Y(1) - 7}" width="10" height="${Y(ROWS) - Y(1) + 14}" rx="5"/>`;

  let holes = "";
  for (let r = 1; r <= ROWS; r++) {
    for (const c of MAIN) holes += `<rect class="hole" data-id="${c}${r}" x="${X(c) - 4.5}" y="${Y(r) - 4.5}" width="9" height="9" rx="1.5"><title>${c}${r}</title></rect>`;
    if (railHas(r)) for (const rl of RAILS) holes += `<rect class="hole" data-id="${rl}:${r}" x="${X(rl) - 4.5}" y="${Y(r) - 4.5}" width="9" height="9" rx="1.5"><title>${rl}${r}</title></rect>`;
  }
  let labels = "";
  for (const c of MAIN) labels += `<text class="lbl" x="${X(c)}" y="14" text-anchor="middle">${c}</text><text class="lbl" x="${X(c)}" y="${H - 6}" text-anchor="middle">${c}</text>`;
  for (let r = 1; r <= ROWS; r++) if (r === 1 || r % 5 === 0) {
    labels += `<text class="lbl" x="${X("a") - 13}" y="${Y(r) + 3}" text-anchor="end">${r}</text><text class="lbl" x="${X("j") + 13}" y="${Y(r) + 3}">${r}</text>`;
  }
  const stripe = (x, color) => `<line x1="${x}" y1="${Y(1) - 10}" x2="${x}" y2="${Y(ROWS) + 10}" stroke="${color}" stroke-width="2"/>`;
  const railMarks = stripe(X("A+") - 10, "#d63a2f") + stripe(X("A-") + 10, "#2f6fd6") + stripe(X("J-") - 10, "#2f6fd6") + stripe(X("J+") + 10, "#d63a2f")
    + `<text x="${X("A+")}" y="14" text-anchor="middle" style="fill:#d63a2f;font:700 12px var(--font-mono)">+</text>`
    + `<text x="${X("A-")}" y="14" text-anchor="middle" style="fill:#2f6fd6;font:700 12px var(--font-mono)">−</text>`
    + `<text x="${X("J-")}" y="14" text-anchor="middle" style="fill:#2f6fd6;font:700 12px var(--font-mono)">−</text>`
    + `<text x="${X("J+")}" y="14" text-anchor="middle" style="fill:#d63a2f;font:700 12px var(--font-mono)">+</text>`;

  const wrap = h(`<div class="tl"><div class="tl-cols">
    <div class="card tl-card" style="padding:10px">
      <svg class="bb-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="เบรดบอร์ด 30 แถว แตะรูเพื่อดูการเชื่อมต่อ">
        <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="10" fill="#f1f0ea" stroke="#d4d2c8"/>
        <rect x="${X("e") + 12}" y="${Y(1) - 10}" width="${X("f") - X("e") - 24}" height="${Y(ROWS) - Y(1) + 20}" rx="3" fill="#dcdad1"/>
        <g data-strips>${strips}</g>${railMarks}${labels}<g data-holes>${holes}</g>
      </svg>
    </div>
    <div class="tl-controls">
      <div class="card tl-card" data-info aria-live="polite"></div>
      <label class="card tl-card" style="display:flex;gap:10px;align-items:center;cursor:pointer">
        <input type="checkbox" data-showall style="width:20px;height:20px;accent-color:var(--accent)">
        <span>แสดงแผ่นโลหะใต้เบรดบอร์ดทั้งหมด</span>
      </label>
      <div class="card tl-card small">
        <h3>หลักจำ</h3>
        <ul style="margin:0;padding-left:1.2em">
          <li>รู <b>a–e</b> ในแถวเดียวกันต่อถึงกัน และ <b>f–j</b> ในแถวเดียวกันต่อถึงกัน</li>
          <li><b>ร่องกลาง</b> แยกสองฝั่งออกจากกัน — จึงเสียบไอซีหรือบอร์ด ESP32 คร่อมร่องได้โดยขาไม่ชนกัน</li>
          <li><b>รางไฟ + / −</b> ด้านข้าง ต่อถึงกันตลอดแนวยาว ใช้แจกไฟ 3.3 V และ GND</li>
          <li>รูต่างแถวกัน <b>ไม่</b> ต่อถึงกัน ต้องใช้สายหรือชิ้นส่วนเชื่อม</li>
        </ul>
      </div>
    </div>
  </div></div>`);
  root.appendChild(wrap);
  const svg = wrap.querySelector("svg");
  const info = wrap.querySelector("[data-info]");
  const stripsG = wrap.querySelector("[data-strips]");
  stripsG.style.display = "none";

  let first = null, second = null, hover = null;

  function stripKey(id) {
    const g = group(id);
    return g.kind === "rail" ? id.split(":")[0] : (g.half === "abcde" ? "L" : "R") + g.row;
  }

  function paint() {
    svg.querySelectorAll(".hole.on, .hole.sel").forEach((e) => e.classList.remove("on", "sel"));
    svg.querySelectorAll(".strip:not(.all)").forEach((e) => e.remove());
    const focus = [first, second, !first ? hover : null].filter(Boolean);
    for (const id of focus) {
      group(id).ids.forEach((x) => svg.querySelector(`[data-id="${CSS.escape(x)}"]`)?.classList.add("on"));
      const s = stripsG.querySelector(`[data-strip="${stripKey(id)}"]`).cloneNode();
      s.classList.remove("all");
      svg.insertBefore(s, svg.querySelector("[data-holes]"));
    }
    for (const id of [first, second].filter(Boolean)) svg.querySelector(`[data-id="${CSS.escape(id)}"]`)?.classList.add("sel");
    renderInfo();
  }

  function renderInfo() {
    const id = first ?? hover;
    if (!id) {
      info.innerHTML = `<h3 style="margin-bottom:4px">แตะรูใดก็ได้</h3><p class="muted" style="margin:0">รูที่ต่อถึงกันจะเป็นสีเขียวอมฟ้า แตะรูที่สองเพื่อตรวจว่าทั้งสองรูเชื่อมกันหรือไม่</p>`;
      return;
    }
    const g = group(id);
    let html = `<div class="info-kicker">${first ? "รูที่ 1" : "ชี้อยู่ที่"}</div>
      <h2 style="font-size:1.3rem;margin:0 0 6px"><code>${escapeHtml(id)}</code> · ${escapeHtml(g.name)}</h2>
      <p style="margin:0">ต่อถึงกัน ${g.ids.length} รู: ${g.kind === "rail" ? "ตลอดแนวราง" : g.ids.map((x) => `<code>${x}</code>`).join(" ")}</p>`;
    if (first && second) {
      const same = group(first).ids.includes(second);
      html += `<div class="callout callout-${same ? "ok" : "warn"}" style="margin:12px 0 0"><span class="callout-icon">${same ? "✅" : "✖️"}</span><div>
        <p><code>${escapeHtml(first)}</code> กับ <code>${escapeHtml(second)}</code> ${same ? "<b>ต่อถึงกัน</b> — เสียบขาอุปกรณ์สองรูนี้ เท่ากับต่อสายเข้าหากันแล้ว" : "<b>ไม่ได้ต่อกัน</b> — ต้องใช้สายจัมเปอร์หรือชิ้นส่วนเชื่อมระหว่างสองรูนี้"}</p></div></div>`;
    } else if (first) {
      html += `<p class="small muted" style="margin:10px 0 0">แตะรูที่สองเพื่อตรวจการเชื่อมต่อ</p>`;
    }
    info.innerHTML = html;
  }

  svg.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const id = e.target.closest?.(".hole")?.dataset.id ?? null;
    if (id !== hover) { hover = id; paint(); }
  });
  svg.addEventListener("pointerleave", () => { hover = null; paint(); });
  svg.addEventListener("click", (e) => {
    const id = e.target.closest?.(".hole")?.dataset.id;
    if (!id) { first = second = null; paint(); return; }
    if (!first || second) { first = id; second = null; } else if (id !== first) second = id;
    paint();
  });
  wrap.querySelector("[data-showall]").addEventListener("change", (e) => { stripsG.style.display = e.target.checked ? "" : "none"; });

  paint();
  return { destroy() { root.innerHTML = ""; } };
}
