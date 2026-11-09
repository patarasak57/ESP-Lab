// =============================================================
// phone.js — หน้าจอโทรศัพท์จำลองข้างฉาก 3 มิติ
// • เบราว์เซอร์: เปิดหน้าเว็บที่ ESP32 (จำลอง) ส่งมา แสดงใน Shadow DOM เพื่อไม่ให้ CSS ปนกับเว็บหลัก
//   แตะลิงก์ที่ขึ้นต้นด้วย / แล้วส่งคำขอกลับไปหาบอร์ด รองรับ <meta http-equiv="refresh">
// • แจ้งเตือน: notify(title, body) แสดงแถบเด้งด้านบนเหมือนมือถือจริง
// ไม่มีการเชื่อมต่อเครือข่ายจริงใด ๆ ทั้งสิ้น
// =============================================================
import { escapeHtml } from "../ui.js";

/**
 * @param host  element ที่จะวางโทรศัพท์
 * @param opts.request(path) => Promise<{ code, type, body }>  ส่งคำขอไปยังบอร์ดจำลอง
 */
export function createPhone(host, opts = {}) {
  host.innerHTML = `
    <div class="phone" role="group" aria-label="โทรศัพท์จำลอง">
      <div class="phone-status">
        <span data-clock>--:--</span>
        <span class="phone-notch" aria-hidden="true"></span>
        <span data-wifi title="สถานะ Wi-Fi ของโทรศัพท์">📶</span>
      </div>
      <div class="phone-notifs" data-notifs aria-live="polite"></div>
      <form class="phone-bar" data-bar>
        <button type="button" class="phone-btn" data-reload aria-label="โหลดหน้าใหม่">⟳</button>
        <input class="phone-url" data-url type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false"
          placeholder="พิมพ์ IP จาก Serial Monitor" aria-label="ที่อยู่เว็บ">
        <button type="submit" class="phone-btn phone-go" aria-label="ไป">➜</button>
      </form>
      <div class="phone-screen" data-screen></div>
      <div class="phone-home" aria-hidden="true"></div>
    </div>`;
  const $ = (s) => host.querySelector(s);
  const screen = $("[data-screen]");
  const shadow = screen.attachShadow({ mode: "open" });
  const urlEl = $("[data-url]");
  const notifs = $("[data-notifs]");
  let host0 = "", path = "/", refreshTimer = null, seq = 0;

  function message(emoji, title, text) {
    shadow.innerHTML = `<style>
      :host{all:initial}
      .m{font:15px/1.6 system-ui,sans-serif;color:#667;text-align:center;padding:48px 20px}
      .e{font-size:40px;display:block;margin-bottom:8px} b{color:#223;display:block;margin-bottom:4px}
      @keyframes s{to{transform:rotate(360deg)}} .sp{display:inline-block;animation:s 1s linear infinite}
    </style><div class="m"><span class="e ${emoji === "⏳" ? "sp" : ""}">${emoji}</span><b>${escapeHtml(title)}</b>${escapeHtml(text)}</div>`;
  }

  function render(res) {
    if (res.type?.startsWith("text/html")) {
      shadow.innerHTML = `<style>:host{all:initial;display:block;font:16px/1.5 system-ui,sans-serif;color:#111;background:#fff;min-height:100%}</style>${res.body}`;
      // meta refresh ต้องจัดการเอง เพราะ innerHTML ไม่ประมวลผล
      const meta = shadow.querySelector('meta[http-equiv="refresh" i]');
      if (meta) {
        const sec = parseFloat(meta.getAttribute("content"));
        if (sec > 0) refreshTimer = setTimeout(() => go(path), sec * 1000);
      }
    } else {
      shadow.innerHTML = `<pre style="margin:0;padding:12px;font:13px/1.5 ui-monospace,monospace;white-space:pre-wrap;word-break:break-word;color:#111;background:#fff">${escapeHtml(res.body ?? "")}</pre>`;
    }
  }

  async function go(p) {
    clearTimeout(refreshTimer);
    const mine = ++seq;
    path = p;
    urlEl.value = host0 ? `http://${host0}${p === "/" ? "" : p}` : urlEl.value;
    message("⏳", "กำลังโหลด…", urlEl.value);
    try {
      const res = await opts.request(p, host0);
      if (mine === seq) render(res);
    } catch (err) {
      if (mine === seq) message("🚫", "เชื่อมต่อไม่ได้", err.message);
    }
  }

  // แตะลิงก์ในหน้าเว็บ
  shadow.addEventListener("click", (e) => {
    const a = e.composedPath().find((n) => n.tagName === "A");
    if (!a) return;
    e.preventDefault();
    const href = a.getAttribute("href") ?? "";
    if (href.startsWith("/")) go(href);
    else message("🌐", "ลิงก์ภายนอก", "การจำลองนี้เปิดได้เฉพาะหน้าเว็บจาก ESP32");
  });

  $("[data-bar]").addEventListener("submit", (e) => {
    e.preventDefault();
    const raw = urlEl.value.trim();
    if (!raw) return;
    const m = /^(?:https?:\/\/)?([^/]+)(\/.*)?$/.exec(raw);
    if (!m) return message("⚠️", "ที่อยู่ไม่ถูกต้อง", "ตัวอย่าง: http://192.168.1.50");
    host0 = m[1];
    go(m[2] || "/");
  });
  $("[data-reload]").addEventListener("click", () => { if (host0) go(path); });

  // นาฬิกาบนแถบสถานะ
  const clockEl = $("[data-clock]");
  const tick = () => { clockEl.textContent = new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", hour12: false }); };
  tick();
  const clockTimer = setInterval(tick, 20000);

  message("📱", "โทรศัพท์จำลอง", "ต่อ Wi-Fi เดียวกับบอร์ดแล้ว พิมพ์ IP ที่บอร์ดแจ้งใน Serial Monitor แล้วกด ➜");

  // ---------------- แอปบนโทรศัพท์ ----------------
  // { app: "dashboard", title, widgets: [{ type: "gauge" | "switch", topic, label, unit, min, max, on, off }] }
  // { app: "notify", title }   รายการแจ้งเตือน
  // { app: "sheet", title, columns: ["เวลา", …] }   สเปรดชีต
  const spec = opts.app ?? null;
  const BASE = `<style>
    :host{all:initial;display:block;font:14px/1.45 system-ui,sans-serif;color:#17202a;background:#f4f6f8;min-height:100%}
    .top{position:sticky;top:0;background:#0b7a80;color:#fff;padding:10px 12px;font-weight:600;font-size:15px}
    .w{background:#fff;border-radius:12px;margin:10px;padding:10px 12px;box-shadow:0 1px 3px rgba(0,0,0,.12)}
    .lbl{font-size:12px;color:#5b6977}.val{font:600 26px ui-monospace,monospace}.u{font-size:13px;color:#5b6977;margin-left:4px}
    .bar{height:8px;background:#e3e8ed;border-radius:4px;overflow:hidden;margin-top:6px}.bar i{display:block;height:100%;background:#0b7a80;width:0}
    svg{display:block;width:100%;height:34px;margin-top:6px}
    .sw{display:flex;align-items:center;justify-content:space-between}
    button.t{width:56px;height:30px;border-radius:15px;border:0;background:#c5ccd3;position:relative;cursor:pointer}
    button.t::after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:left .15s}
    button.t[aria-pressed="true"]{background:#1d7f43}button.t[aria-pressed="true"]::after{left:29px}
    .tp{font:10px ui-monospace,monospace;color:#8a97a3;margin-top:4px;word-break:break-all}
    .cmp{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px}.cmp .w{margin:0;padding:8px 10px;min-width:0}.cmp .wide{grid-column:1/-1}
    .cmp .val{font-size:20px}.cmp svg,.cmp .tp{display:none}
    .err{color:#b42318;font-size:12px;margin:8px 10px}
    .n{display:flex;gap:8px;background:#fff;border-radius:12px;margin:10px;padding:10px;box-shadow:0 1px 3px rgba(0,0,0,.12)}
    .n b{display:block}.n small{color:#8a97a3}
    .empty{color:#8a97a3;text-align:center;padding:40px 16px}
    table{border-collapse:collapse;width:100%;background:#fff;font-size:12px}
    th,td{border:1px solid #d8dee5;padding:4px 6px;text-align:left;white-space:nowrap}th{background:#e7f3ec;position:sticky;top:41px}
    td.r,th.r{background:#f1f3f5;color:#5b6977;width:18px;text-align:center}
  </style>`;
  const TERM_CSS = `<style>
    :host{color:#d7e0e8}
    .thead{position:sticky;top:0;z-index:1}
    .tc{display:flex;gap:4px;padding:8px;background:#1a232c}
    .tc input,.ts input{min-width:0;height:32px;border:1px solid #3a4754;border-radius:8px;background:#0b1015;color:#e6edf3;font:12px ui-monospace,monospace;padding:0 8px}
    .tc [data-ip]{flex:1}.tc [data-port]{width:54px;flex:none}
    .tb{height:32px;border:0;border-radius:8px;background:#0b7a80;color:#fff;font:600 12px system-ui,sans-serif;padding:0 10px;cursor:pointer;white-space:nowrap}
    .tb.q{background:#2a3743;font:12px ui-monospace,monospace}.tb:disabled{opacity:.45;cursor:default}
    .st{padding:4px 10px;font-size:12px;background:#1a232c;color:#9fb0bf;border-top:1px solid #2a3743}
    .log{font:12px/1.5 ui-monospace,monospace;padding:8px 10px;min-height:190px;word-break:break-word}
    .log .me{color:#7dd3fc}.log .rx{color:#a7f3a0}.log .sys{color:#8a97a3;font-style:italic}
    .ts{display:flex;gap:4px;padding:8px;background:#1a232c}.ts input{flex:1}
    .qk{display:flex;flex-wrap:wrap;gap:4px;padding:0 8px 8px;background:#1a232c}
    .stats{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px;background:#1a232c}
    .stat{background:#0b1015;border-radius:8px;padding:6px 8px;font-size:11px;color:#9fb0bf}.stat b{display:block;font:600 18px ui-monospace,monospace;color:#e6edf3}
  </style>`;
  const stats = { TCP: new Set(), UDP: new Set() };
  const q = (s) => shadow.querySelector(s);
  function termLine(cls, text) {
    const log = q("[data-log]");
    if (!log) return;
    const d = document.createElement("div");
    d.className = cls;
    d.textContent = text;
    log.appendChild(d);
    while (log.children.length > 60) log.firstChild.remove();
    screen.scrollTop = screen.scrollHeight;
  }
  function termState(st, msg) {
    if (spec?.app !== "terminal") return;
    q("[data-st]").textContent = msg;
    const b = q("[data-conn]");
    b.textContent = st === "closed" ? "เชื่อมต่อ" : st === "connecting" ? "กำลังต่อ…" : "ตัด";
    b.disabled = st === "connecting";
    b.dataset.state = st;
    for (const el of shadow.querySelectorAll("[data-needs-open]")) el.disabled = st !== "open";
  }
  function showStats() {
    if (!spec?.stats) return;
    for (const p of ["TCP", "UDP"]) {
      const set = stats[p], el = q(`[data-stat="${p}"]`);
      const nums = [...set];
      const span = nums.length ? Math.max(...nums) - Math.min(...nums) + 1 : 0;
      el.innerHTML = `${p} ได้รับ<b>${set.size} / ${span}</b>หาย ${span - set.size}`;
    }
  }
  const hist = new Map();
  function buildApp() {
    if (!spec) return;
    $("[data-bar]").hidden = true;
    if (spec.app === "dashboard") {
      shadow.innerHTML = `${BASE}<div class="top">${escapeHtml(spec.title ?? "IoT Dashboard")}</div><div class="err" data-err hidden></div><div class="${spec.compact ? "cmp" : ""}">` +
        spec.widgets.map((w, i) => w.type === "switch"
          ? `<div class="w wide"><div class="sw"><span>${escapeHtml(w.label)}</span><button class="t" data-sw="${i}" aria-pressed="${!!w.checked}" aria-label="${escapeHtml(w.label)}"></button></div><div class="tp">${escapeHtml(w.topic)}</div></div>`
          : w.type === "status"
          ? `<div class="w wide" data-g="${i}"><div class="sw"><span class="lbl">${escapeHtml(w.label)}</span><span class="val" data-v>--</span></div></div>`
          : `<div class="w" data-g="${i}"><div class="lbl">${escapeHtml(w.label)}</div><span class="val" data-v>--</span><span class="u">${escapeHtml(w.unit ?? "")}</span><div class="bar"><i data-b></i></div><svg viewBox="0 0 100 30" preserveAspectRatio="none"><polyline data-l fill="none" stroke="#0b7a80" stroke-width="1.5"/></svg><div class="tp">${escapeHtml(w.topic)}</div></div>`).join("") + "</div>";
    } else if (spec.app === "notify") {
      shadow.innerHTML = `${BASE}<div class="top">🔔 ${escapeHtml(spec.title ?? "การแจ้งเตือน")}</div><div data-list><div class="empty">ยังไม่มีการแจ้งเตือน</div></div>`;
    } else if (spec.app === "sheet") {
      shadow.innerHTML = `${BASE}<div class="top">📊 ${escapeHtml(spec.title ?? "สเปรดชีต")}</div><table><thead><tr><th class="r"></th>${spec.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr></thead><tbody data-rows></tbody></table><div class="empty" data-empty>รอข้อมูลจากบอร์ด…</div>`;
    } else if (spec.app === "terminal") {
      screen.style.background = "#10161c";   // .phone-screen ด้านนอกมีผลเหนือ :host
      shadow.innerHTML = `${BASE}${TERM_CSS}<div class="thead"><div class="top">⌨️ ${escapeHtml(spec.title ?? "TCP Terminal")}</div>
        <form class="tc" data-cform><input data-ip aria-label="IP ปลายทาง" placeholder="IP บอร์ด" autocomplete="off" spellcheck="false"><input data-port aria-label="พอร์ต" inputmode="numeric" value="${spec.port ?? 3333}"><button class="tb" data-conn type="submit">เชื่อมต่อ</button></form>
        <div class="st" data-st role="status"></div>
        ${spec.stats ? `<div class="stats"><div class="stat" data-stat="TCP"></div><div class="stat" data-stat="UDP"></div></div>` : ""}</div>
        <div class="log" data-log aria-live="polite"></div>
        ${spec.send === false ? "" : `<form class="ts" data-sform><input data-msg aria-label="ข้อความที่จะส่ง" placeholder="พิมพ์คำสั่ง" autocomplete="off" spellcheck="false" data-needs-open><button class="tb" type="submit" data-needs-open>ส่ง</button></form>
        <div class="qk">${(spec.quick ?? []).map((t) => `<button class="tb q" type="button" data-quick="${escapeHtml(t)}" data-needs-open>${escapeHtml(t)}</button>`).join("")}</div>`}`;
      stats.TCP.clear(); stats.UDP.clear();
      termState("closed", "ยังไม่ได้เชื่อมต่อ");
      showStats();
    }
    hist.clear();
  }
  // แอปเทอร์มินัล
  shadow.addEventListener("submit", (e) => {
    if (spec?.app !== "terminal") return;
    e.preventDefault();
    if (e.target.matches("[data-cform]")) {
      if (q("[data-conn]").dataset.state === "open") return opts.tcp?.close();
      const ip = q("[data-ip]").value.trim(), port = Number(q("[data-port]").value);
      if (!ip || !port) return termState("closed", "กรอก IP และพอร์ตก่อน");
      opts.tcp?.connect(ip, port);
    } else {
      const inp = q("[data-msg]"), t = inp.value.trim();
      if (t && opts.tcp?.send(`${t}\n`)) { termLine("me", `> ${t}`); inp.value = ""; }
    }
  });
  shadow.addEventListener("click", (e) => {
    const qb = e.composedPath().find((n) => n.dataset?.quick !== undefined);
    if (qb) {
      if (opts.tcp?.send(`${qb.dataset.quick}\n`)) termLine("me", `> ${qb.dataset.quick}`);
      return;
    }
    const b = e.composedPath().find((n) => n.dataset?.sw !== undefined);
    if (!b) return;
    const w = spec.widgets[Number(b.dataset.sw)];
    const on = b.getAttribute("aria-pressed") !== "true";
    const ok = opts.publish?.(w.topic, on ? (w.on ?? "ON") : (w.off ?? "OFF"));
    const err = shadow.querySelector("[data-err]");
    if (ok) { b.setAttribute("aria-pressed", String(on)); err.hidden = true; }
    else { err.hidden = false; err.textContent = "ส่งไม่ได้: บอร์ดยังไม่ได้เชื่อมต่อ MQTT หรือเครือข่ายหลุด"; }
  });
  buildApp();

  return {
    /** เหตุการณ์ TCP ถึงแอปเทอร์มินัล */
    onTcp(ev) {
      if (spec?.app !== "terminal") return;
      if (ev.type === "connecting") { termState("connecting", "กำลังจับมือ 3 ทาง…"); }
      if (ev.type === "open") { termState("open", "เชื่อมต่อแล้ว"); termLine("sys", "เชื่อมต่อสำเร็จ"); }
      if (ev.type === "close") { termState("closed", ev.reason); termLine("sys", ev.reason); }
      if (ev.type === "data") {
        const text = ev.text.trim();
        termLine("rx", text);
        const m = /^TCP #(\d+)/.exec(text);
        if (m && spec.stats) { stats.TCP.add(Number(m[1])); showStats(); }
      }
    },
    /** ข้อความ UDP ถึงแอปเทอร์มินัล */
    onUdp({ port, text }) {
      if (spec?.app !== "terminal" || !spec.udpPort || port !== spec.udpPort) return;
      termLine("rx", text.trim());
      const m = /^UDP #(\d+)/.exec(text);
      if (m && spec.stats) { stats.UDP.add(Number(m[1])); showStats(); }
    },
    /** ข้อความ MQTT ถึงแอปแดชบอร์ด */
    onMqtt({ topic, payload }) {
      if (spec?.app !== "dashboard") return;
      spec.widgets.forEach((w, i) => {
        if (w.topic !== topic || w.type === "switch") return;
        const el = shadow.querySelector(`[data-g="${i}"]`);
        const v = parseFloat(payload);
        el.querySelector("[data-v]").textContent = payload;
        if (w.type === "status") return;
        const pct = Math.max(0, Math.min(100, ((v - (w.min ?? 0)) / ((w.max ?? 100) - (w.min ?? 0))) * 100));
        el.querySelector("[data-b]").style.width = `${pct}%`;
        const h = hist.get(i) ?? [];
        h.push(pct);
        if (h.length > 20) h.shift();
        hist.set(i, h);
        el.querySelector("[data-l]").setAttribute("points", h.map((y, k) => `${(k / 19) * 100},${30 - y * 0.28 - 1}`).join(" "));
      });
    },
    /** เพิ่มรายการในแอปแจ้งเตือน + แถบเด้ง */
    addNotification(title, body) {
      this.notify(title, body);
      if (spec?.app !== "notify") return;
      const list = shadow.querySelector("[data-list]");
      list.querySelector(".empty")?.remove();
      const time = new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
      list.insertAdjacentHTML("afterbegin", `<div class="n"><span>🔔</span><div><b>${escapeHtml(title)}</b>${escapeHtml(body)}<br><small>${time}</small></div></div>`);
    },
    /** เพิ่มแถวในแอปสเปรดชีต */
    addRow(cells) {
      if (spec?.app !== "sheet") return;
      shadow.querySelector("[data-empty]")?.remove();
      const rows = shadow.querySelector("[data-rows]");
      rows.insertAdjacentHTML("beforeend", `<tr><td class="r">${rows.children.length + 1}</td>${cells.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`);
      screen.scrollTop = screen.scrollHeight;
    },
    /** เติมที่อยู่ในช่อง URL (ไม่โหลด) */
    setAddress(ip) {
      if (spec?.app === "terminal") { const el = q("[data-ip]"); if (el && !el.value) el.value = ip; return; }
      if (!host0) urlEl.value = `http://${ip}`;
    },
    /** โหลดหน้าโดยตรง (ใช้ทดสอบ) */
    open(ip, p = "/") { host0 = ip; go(p); },
    /** สถานะ Wi-Fi ของโทรศัพท์ */
    setWifi(on) { $("[data-wifi]").textContent = on ? "📶" : "🚫"; },
    /** แถบแจ้งเตือนเด้งบนจอ */
    notify(title, body, icon = "🔔") {
      const n = document.createElement("div");
      n.className = "phone-notif";
      n.innerHTML = `<span class="pn-icon" aria-hidden="true">${icon}</span><div><b>${escapeHtml(title)}</b><div>${escapeHtml(body)}</div></div>`;
      notifs.prepend(n);
      setTimeout(() => n.classList.add("hide"), 5000);
      setTimeout(() => n.remove(), 5400);
    },
    reset() {
      clearTimeout(refreshTimer);
      seq++;
      host0 = ""; path = "/"; urlEl.value = "";
      notifs.innerHTML = "";
      if (spec) return buildApp();
      message("📱", "โทรศัพท์จำลอง", "ต่อ Wi-Fi เดียวกับบอร์ดแล้ว พิมพ์ IP ที่บอร์ดแจ้งใน Serial Monitor แล้วกด ➜");
    },
    get shadow() { return shadow; },
    destroy() { clearInterval(clockTimer); clearTimeout(refreshTimer); },
  };
}
