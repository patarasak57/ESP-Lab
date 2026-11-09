// เครื่องมือ: ข้อมูลถูกห่อทีละชั้นใน TCP/IP
import { segmented, h, escapeHtml } from "./common.js";

const WIFI_OVERHEAD = 36;   // ค่าประมาณของส่วนหัวและท้ายเฟรม Wi-Fi

const LAYERS = [
  { name: "แอปพลิเคชัน", desc: "โปรแกรมสร้างข้อความ เช่น HTTP, MQTT หรือคำสั่งที่เราออกแบบเอง ชั้นนี้ยังไม่สนใจว่าข้อมูลจะเดินทางอย่างไร" },
  { name: "ขนส่ง (Transport)", desc: "เติมหมายเลขพอร์ตเพื่อบอกว่าข้อมูลเป็นของโปรแกรมใด TCP เพิ่มเลขลำดับและการยืนยัน ส่วน UDP เพิ่มเฉพาะข้อมูลที่จำเป็น" },
  { name: "อินเทอร์เน็ต (IP)", desc: "เติม IP ต้นทางและปลายทาง เพื่อให้เราเตอร์หาทางส่งข้ามเครือข่ายได้" },
  { name: "เชื่อมต่อเครือข่าย (Wi-Fi)", desc: "ห่อเป็นเฟรม Wi-Fi พร้อม MAC address ของอุปกรณ์ในเครือข่ายเดียวกัน แล้วส่งเป็นคลื่นวิทยุ" },
];

export function mount(root, opts = {}) {
  const st = { step: 3, proto: opts.proto ?? "TCP", msg: opts.msg ?? "LED ON" };
  root.innerHTML = "";
  const wrap = h(`<div class="tl"><div class="tl-cols">
    <div class="card tl-card tl-controls" data-controls style="display:flex;flex-direction:column;gap:12px">
      <label><span class="small muted">ข้อความที่จะส่ง</span><br>
        <input data-msg maxlength="40" style="width:100%;height:38px;margin-top:4px;padding:0 10px;border:1px solid var(--border-strong);border-radius:8px;background:var(--surface);color:var(--text);font:14px var(--font-mono)"></label>
    </div>
    <div class="card tl-card"><h3 data-title></h3><p class="small" data-desc style="margin:0"></p><div class="tl-stats" data-stats style="margin-top:12px"></div></div>
  </div><div class="card tl-card"><h3>ภาพแพ็กเก็ต</h3><div data-view></div></div></div>`);
  root.appendChild(wrap);
  const $ = (s) => wrap.querySelector(s);
  const input = $("[data-msg]");
  input.value = st.msg;

  const box = (label, detail, inner, on) => `<div style="border:2px solid ${on ? "var(--accent)" : "var(--border-strong)"};border-radius:10px;padding:8px;margin-top:6px;background:${on ? "var(--accent-soft)" : "var(--surface-2)"}">
    <div class="small"><strong>${label}</strong> <span class="muted" style="font-family:var(--font-mono)">${detail}</span></div>${inner}</div>`;

  function render() {
    const data = new TextEncoder().encode(st.msg).length;
    const hdr = st.proto === "TCP" ? 20 : 8;
    let html = box("ข้อมูล", `${data} ไบต์`, `<div style="font:13px var(--font-mono);margin-top:4px;word-break:break-all">"${escapeHtml(st.msg)}"</div>`, st.step === 0);
    if (st.step >= 1) {
      const d = st.proto === "TCP" ? "พอร์ต 52000 → 3333 · seq · ack" : "พอร์ต 52000 → 4210 · length";
      html = box(`ส่วนหัว ${st.proto}`, `${hdr} ไบต์: ${d}`, html, st.step === 1);
    }
    if (st.step >= 2) html = box("ส่วนหัว IP", "20 ไบต์: 192.168.1.77 → 192.168.1.50", html, st.step === 2);
    if (st.step >= 3) html = box("เฟรม Wi-Fi", `ประมาณ ${WIFI_OVERHEAD} ไบต์: MAC ต้นทาง/ปลายทาง`, html, st.step === 3);
    $("[data-view]").innerHTML = html;
    $("[data-title]").textContent = `ชั้น${LAYERS[st.step].name}`;
    $("[data-desc]").textContent = LAYERS[st.step].desc;
    const total = data + (st.step >= 1 ? hdr : 0) + (st.step >= 2 ? 20 : 0) + (st.step >= 3 ? WIFI_OVERHEAD : 0);
    $("[data-stats]").innerHTML = `<div><span class="muted small">ข้อมูลจริง</span> <b>${data} ไบต์</b></div><div><span class="muted small">ขนาดรวมในชั้นนี้</span> <b>${total} ไบต์</b></div>`;
  }
  const protoSeg = segmented({ label: "โปรโตคอล", options: [{ value: "TCP", label: "TCP" }, { value: "UDP", label: "UDP" }], value: st.proto, onChange: (v) => { st.proto = v; render(); } });
  const stepSeg = segmented({ label: "ชั้นที่แสดง", options: [{ value: 0, label: "แอป" }, { value: 1, label: "ขนส่ง" }, { value: 2, label: "IP" }, { value: 3, label: "Wi-Fi" }], value: st.step, onChange: (v) => { st.step = v; render(); } });
  $("[data-controls]").append(protoSeg.el, stepSeg.el);
  input.addEventListener("input", () => { st.msg = input.value; render(); });
  render();
}
