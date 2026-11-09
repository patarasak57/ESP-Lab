// เครื่องมือ: อุปกรณ์สองเครื่องอยู่เครือข่ายเดียวกันหรือไม่
import { h, note } from "./common.js";

const parse = (s) => {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s.trim());
  if (!m) return null;
  const p = m.slice(1).map(Number);
  if (p.some((x) => x > 255)) return null;
  return ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0;
};
const show = (n) => [24, 16, 8, 0].map((k) => (n >>> k) & 255).join(".");
const PREFIXES = [8, 16, 24, 25, 26, 28];
const PRESETS = [
  { label: "Wi-Fi เดียวกัน", a: "192.168.1.50", b: "192.168.1.77", p: 24 },
  { label: "ใช้เน็ตมือถือ", a: "192.168.1.50", b: "10.20.30.40", p: 24 },
  { label: "ซับเน็ตเล็กลง", a: "192.168.1.50", b: "192.168.1.130", p: 25 },
];

export function mount(root) {
  root.innerHTML = "";
  const field = "width:100%;height:38px;margin-top:4px;padding:0 10px;border:1px solid var(--border-strong);border-radius:8px;background:var(--surface);color:var(--text);font:14px var(--font-mono)";
  const wrap = h(`<div class="tl"><div class="tl-cols">
    <div class="card tl-card tl-controls" style="display:flex;flex-direction:column;gap:10px">
      <div style="display:flex;flex-wrap:wrap;gap:6px" data-presets>${PRESETS.map((x, i) => `<button class="btn btn-sm" type="button" data-p="${i}">${x.label}</button>`).join("")}</div>
      <label><span class="small muted">IP เครื่องที่ 1 (บอร์ด)</span><input data-a inputmode="decimal" style="${field}"></label>
      <label><span class="small muted">IP เครื่องที่ 2 (มือถือ)</span><input data-b inputmode="decimal" style="${field}"></label>
      <label><span class="small muted">Subnet mask</span><select data-m style="${field}">${PREFIXES.map((p) => `<option value="${p}">/${p} (${show((0xffffffff << (32 - p)) >>> 0)})</option>`).join("")}</select></label>
    </div>
    <div class="card tl-card"><h3>ผลการตรวจ</h3><div class="tl-stats" data-stats style="display:grid;gap:6px"></div><div data-out style="margin-top:10px"></div></div>
  </div></div>`);
  root.appendChild(wrap);
  const $ = (s) => wrap.querySelector(s);
  function render() {
    const a = parse($("[data-a]").value), b = parse($("[data-b]").value), p = Number($("[data-m]").value);
    if (a === null || b === null) {
      $("[data-stats]").innerHTML = "";
      $("[data-out]").innerHTML = note("warn", "กรอก IP ให้ครบ 4 ส่วน ส่วนละ 0–255 เช่น 192.168.1.50");
      return;
    }
    const mask = (0xffffffff << (32 - p)) >>> 0;
    const netA = (a & mask) >>> 0, netB = (b & mask) >>> 0;
    const bc = (netA | ~mask) >>> 0;
    const row = (k, v) => `<div style="display:flex;justify-content:space-between;gap:8px"><span class="small muted">${k}</span><b style="font-family:var(--font-mono);font-size:.9rem">${v}</b></div>`;
    $("[data-stats]").innerHTML = row("เครือข่ายของเครื่อง 1", show(netA)) + row("เครือข่ายของเครื่อง 2", show(netB)) + row("Broadcast", show(bc)) + row("จำนวนเครื่องที่ใช้ได้", (2 ** (32 - p) - 2).toLocaleString("th-TH"));
    $("[data-out]").innerHTML = netA === netB
      ? note("ok", "อยู่เครือข่ายเดียวกัน จึงส่งถึงกันได้โดยตรง ถ้าเราเตอร์ไม่ได้กันอุปกรณ์คุยกันเอง")
      : note("warn", "อยู่คนละเครือข่าย ข้อมูลต้องออกผ่าน gateway และ IP ภายในแบบ 192.168.x.x มักเข้าถึงจากนอกเครือข่ายไม่ได้");
  }
  function load(x) { $("[data-a]").value = x.a; $("[data-b]").value = x.b; $("[data-m]").value = String(x.p); render(); }
  wrap.addEventListener("input", render);
  $("[data-presets]").addEventListener("click", (e) => { const i = e.target.closest("[data-p]")?.dataset.p; if (i !== undefined) load(PRESETS[Number(i)]); });
  load(PRESETS[0]);
}
