// =============================================================
// sim-panel.js — แท็บ "จำลอง 3 มิติ" ของหน้าบทเรียน
// ฉาก 3 มิติ + ปุ่มควบคุม + โค้ดที่ไฮไลต์บรรทัดที่กำลังทำงาน + Serial Monitor
// โหลดแบบ lazy เมื่อเปิดแท็บครั้งแรก (three.js จะไม่ถูกโหลดถ้าไม่เปิดแท็บนี้)
// =============================================================
import * as THREE from "three";
import { escapeHtml } from "../ui.js";
import { createScene } from "./scene3d.js";
import { preloadPartFonts } from "./parts.js";
import { buildCircuit } from "./sim-scene.js";
import { createSimulator } from "./simulator.js";
import { unoPinName } from "./uno-pins.js";
import { highlightLines } from "./highlight.js";
import { partInfoHtml } from "./part-info.js";
import { createPhone } from "./phone.js";

const SPEEDS = [0.25, 0.5, 1, 2, 4];

export async function mountSimPanel(panel, lesson) {
  const simDef = lesson.sim;
  const code = lesson.code;
  const notes = code?.notes ?? {};
  const coarse = matchMedia("(pointer: coarse)").matches;

  panel.innerHTML = `
    <div class="sim-layout">
      <div class="sim-main">
        <div class="viewer sim-viewer" data-viewer>
          <div class="viewer-loading" data-loading>กำลังสร้างฉาก 3 มิติ…</div>
          <div class="viewer-toolbar">
            <button class="btn" type="button" data-act="flow" aria-pressed="true" title="แสดงการไหลของกระแส">⚡ กระแส</button>
            <button class="btn" type="button" data-act="labels" aria-pressed="true" title="ป้ายชื่อ">🏷️</button>
            <button class="btn" type="button" data-act="mute" aria-pressed="false" title="ปิด/เปิดเสียง" hidden>🔊</button>
            <button class="btn" type="button" data-act="camera" title="รีเซ็ตมุมกล้อง">⟲<span class="visually-hidden">รีเซ็ตมุมกล้อง</span></button>
          </div>
          <div class="viewer-hint">${coarse ? "ลาก 1 นิ้วหมุน · 2 นิ้วซูม · แตะชิ้นส่วนเพื่อดูข้อมูล" : "ลากเพื่อหมุน · สกรอลล์เพื่อซูม · คลิกชิ้นส่วนเพื่อดูข้อมูล"}</div>
        </div>

        <div class="card sim-controls" role="group" aria-label="ควบคุมการจำลอง">
          <div class="sim-buttons">
            <button class="btn btn-primary sim-run" type="button" data-act="run">▶ รัน</button>
            <button class="btn" type="button" data-act="step" title="ทำทีละบรรทัด">⏭ ทีละบรรทัด</button>
            <button class="btn" type="button" data-act="reset" title="รีเซ็ต">↺ รีเซ็ต</button>
          </div>
          <label class="sim-speed">ความเร็ว
            <select class="input" data-act="speed">
              ${SPEEDS.map((s) => `<option value="${s}" ${s === 1 ? "selected" : ""}>${s}×</option>`).join("")}
            </select>
          </label>
          <div class="sim-inputs" data-inputs hidden></div>
          <div class="sim-status">
            <span class="sim-time" title="เวลาตั้งแต่บอร์ดเริ่มทำงาน (millis)">⏱ <b data-time>0.000</b> s</span>
            <span class="chip" data-net hidden></span>
            <span data-pins></span>
            <span class="chip" data-state>พร้อม</span>
          </div>
        </div>
      </div>

      <div class="sim-side">
        <div class="code-box">
          <div class="code-toolbar">
            <span>${escapeHtml(code?.filename ?? "sketch.ino")}</span>
            <span class="spacer"></span>
            <span data-lineno>—</span>
          </div>
          <pre class="code sim-code" data-code><code>${highlightLines(code?.source ?? "").map((h, i) =>
            `<span class="ln" data-n="${i + 1}">${h || " "}</span>`).join("")}</code></pre>
          <div class="sim-note" data-note>กด ▶ รัน หรือ ⏭ ทีละบรรทัด เพื่อดูว่าโค้ดแต่ละบรรทัดทำอะไรกับวงจร</div>
        </div>
        <div class="serial">
          <div class="serial-head">
            <span>Serial Monitor</span><span class="spacer"></span>
            <span data-baud>—</span>
            <button class="btn btn-sm" type="button" data-act="clear">ล้าง</button>
          </div>
          <pre class="serial-out" data-serial aria-live="polite" aria-label="ข้อความจาก Serial"></pre>
        </div>
        <div class="card info-panel sim-info" data-info aria-live="polite"></div>
      </div>
    </div>`;

  const $ = (sel) => panel.querySelector(sel);
  const viewerEl = $("[data-viewer]");
  const infoEl = $("[data-info]");
  infoEl.innerHTML = partInfoHtml(null);

  // ---------- simulator ----------
  const isUnoBoard = simDef.circuit?.board?.type === "uno";
  const sim = createSimulator({ adcBits: isUnoBoard ? 10 : 12 });
  const pname = (g) => (isUnoBoard ? unoPinName(g) : `GPIO ${g}`);
  const watch = simDef.watch ?? [];

  // ---------- 3D ----------
  await preloadPartFonts();
  let view;
  try {
    view = createScene(viewerEl, {
      camera: simDef.camera ?? { position: [8, 92, 92], target: [4, 0, 2] },
      fitAspect: 1.15,
      onPick: (info, hit) => showInfo(info, hit),
    });
  } catch (e) {
    console.error(e);
    $("[data-loading]").textContent = "⚠️ เบราว์เซอร์นี้ไม่รองรับ WebGL จึงแสดงฉาก 3 มิติไม่ได้ (ยังรันโค้ดและดู Serial Monitor ได้)";
  }
  $("[data-loading]")?.remove();

  let circuit = null;
  const labelObjs = [];
  if (view) {
    circuit = buildCircuit(view, simDef.circuit ?? {});
    // ป้ายชื่อ: ขาของ ESP32 ที่บทนี้ใช้ + ชื่อชิ้นส่วน
    for (const pid of simDef.labels?.pins ?? []) {
      const p = circuit.board.pinById(pid);
      if (!p) continue;
      labelObjs.push(view.addLabel(circuit.board.object, `<span>${escapeHtml(p.data.label)}</span>`, p.label, `pin-tag kind-${p.data.kind}`));
    }
    for (const [id, text] of Object.entries(simDef.labels?.parts ?? {})) {
      const it = circuit.items.get(id);
      if (!it) continue;
      const bbox = new THREE.Box3().setFromObject(it.object);
      const pos = bbox.getCenter(new THREE.Vector3()).setY(bbox.max.y + 3);
      labelObjs.push(view.addLabel(circuit.root, `<span>${escapeHtml(text)}</span>`, pos, "part-tag"));
    }
    viewerEl.classList.add("labels-compact", "labels-all"); // ป้ายขาแนวตั้ง ไม่ซ้อนกันเมื่อขาอยู่ติดกัน
    if (!(simDef.circuit?.flows?.length)) $('[data-act="flow"]').hidden = true;
    if (simDef.sound) $('[data-act="mute"]').hidden = false;
    if (!labelObjs.length) $('[data-act="labels"]').hidden = true;
  }

  function showInfo(info, hit) {
    if (info?.part === "breadboard" && hit && circuit) {
      const bbItem = circuit.items.get(info.id) ?? circuit.breadboard;
      const prefix = circuit.holes.dual ? (info.id === "bb2" ? "2:" : "1:") : "";
      const local = bbItem.object.worldToLocal(hit.point.clone());
      const hole0 = bbItem.nearestHole(local);
      const hole = hole0 && prefix + hole0;
      if (hole) {
        const group = bbItem.connectedHoles(hole0).map((h) => prefix + h);
        const rail = hole0.includes(":");
        infoEl.innerHTML = `
          <div class="info-kicker">เบรดบอร์ด</div>
          <h2>รู <code>${escapeHtml(hole)}</code>${prefix ? ` <span class="chip">แผ่นที่ ${prefix[0]}</span>` : ""}</h2>
          <p style="margin:0">ต่อถึงกันทางไฟฟ้ากับ ${rail ? `ทุกรูในรางไฟ <strong>${escapeHtml(hole0.split(":")[0])}</strong>`
            : `<code>${escapeHtml(group[0])}</code> – <code>${escapeHtml(group[group.length - 1])}</code> (${group.length} รู)`}</p>`;
        return;
      }
    }
    infoEl.innerHTML = partInfoHtml(info);
  }

  // ---------- อินพุต: ปุ่มกด / แตะ (กดค้าง) และ slider (VR, แสง ฯลฯ) ----------
  // รูปแบบใน sim.inputs:
  //   { type: "button", part: "btn1", gpio: 4, label: "ปุ่ม D4" }          ← กด = LOW (activeLow)
  //   { type: "touch",  part: "pad1", gpio: 4, label: "แตะแผ่นโลหะ" }      ← touchRead() ลดลงเมื่อแตะ
  //   { type: "button", ..., activeLow: false, idle: 0 }                 ← โมดูลที่ขับขาเอง: กด = HIGH, ปล่อย = idle
  //   slider + also: [{ gpio: 2, toInput: (v) => ({ digital: v > 40 ? 0 : 1 }) }]  ← ขา DO ที่เปลี่ยนตามค่า AO
  //   { type: "toggle", gpio: 4, label: "ถอดสาย", toInput: (on) => ({ dhtFail: on }) }  ← สวิตช์เปิด/ปิด
  //   { type: "slider", part: "pot1", gpio: 4, label: "หมุน VR", min: 0, max: 100, value: 50, unit: "%",
  //     toAnalog: (v) => ค่า ADC 0–4095, toPart: (v) => 0–1 (หมุนชิ้นส่วน), ambient: (v) => 0–1 (แสงในฉาก) }
  const inputsEl = $("[data-inputs]");
  for (const inp of simDef.inputs ?? []) {
    inputsEl.hidden = false;
    const part = circuit?.items.get(inp.part);
    if (inp.type === "slider") {
      const wrap = document.createElement("label");
      wrap.className = "sim-slider";
      wrap.innerHTML = `<span>${escapeHtml(inp.label)}</span>
        <input type="range" min="${inp.min ?? 0}" max="${inp.max ?? 100}" step="${inp.step ?? 1}" value="${inp.value ?? 50}">
        <b data-v></b>`;
      inputsEl.appendChild(wrap);
      const range = wrap.querySelector("input");
      const out = wrap.querySelector("[data-v]");
      const apply = () => {
        const v = Number(range.value);
        out.textContent = inp.format ? inp.format(v) : `${v}${inp.unit ? " " + inp.unit : ""}`;
        if (inp.toAnalog) sim.setInput(inp.gpio, { analog: inp.toAnalog(v) });
        if (inp.toInput) sim.setInput(inp.gpio, inp.toInput(v));
        // also: ขาอื่นที่เปลี่ยนตามค่าเดียวกัน เช่น ขา DO ของโมดูลที่มีทั้ง AO และ DO
        for (const x of inp.also ?? []) sim.setInput(x.gpio, x.toInput(v));
        if (inp.toNet) sim.setNet(inp.toNet(v));
        if (inp.toPart) part?.setValue?.(inp.toPart(v));
        if (inp.ambient) view?.setAmbient(inp.ambient(v));
        view?.requestRender();
      };
      range.addEventListener("input", apply);
      apply();
      continue;
    }
    // Keypad: แผงปุ่มใต้ฉาก + ปุ่มในฉาก 3 มิติ
    if (inp.type === "keypad") {
      const pad = document.createElement("div");
      pad.className = "sim-keypad";
      pad.setAttribute("role", "group");
      pad.setAttribute("aria-label", inp.label ?? "Keypad");
      const list = part?.keys?.filter((k) => k.active) ?? [];
      pad.innerHTML = list.map((k) => `<button type="button" class="btn" data-key="${escapeHtml(k.ch)}">${escapeHtml(k.ch)}</button>`).join("");
      inputsEl.appendChild(pad);
      const press = (k, down) => {
        k.setDown(down);
        if (down) sim.pushKey(k.ch);
        view?.requestRender();
      };
      for (const k of list) k.info.onPress = (down) => press(k, down);
      pad.addEventListener("click", (e) => {
        const b = e.target.closest("[data-key]");
        if (!b) return;
        const k = list.find((x) => x.ch === b.dataset.key);
        press(k, true);
        setTimeout(() => press(k, false), 150);
      });
      continue;
    }
    // บัตร RFID: ปุ่มแตะบัตร
    if (inp.type === "cards") {
      for (const card of inp.cards) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn sim-card";
        b.innerHTML = `🪪 แตะ${escapeHtml(card.label)} <span class="small">(${escapeHtml(card.uid)})</span>`;
        inputsEl.appendChild(b);
        b.addEventListener("click", () => {
          sim.pushCard(card.uid);
          part?.showCard?.(card.color ?? "#ffffff");
          view?.requestRender();
          setTimeout(() => { part?.hideCard?.(); view?.requestRender(); }, 900);
        });
      }
      continue;
    }
    // สวิตช์เปิด/ปิด เช่น จำลองสายหลุด
    if (inp.type === "toggle") {
      const wrap = document.createElement("label");
      wrap.className = "sim-toggle";
      wrap.innerHTML = `<input type="checkbox"> <span>${escapeHtml(inp.label)}</span>`;
      inputsEl.appendChild(wrap);
      wrap.querySelector("input").addEventListener("change", (e) => {
        if (inp.toNet) sim.setNet(inp.toNet(e.target.checked));
        else sim.setInput(inp.gpio, inp.toInput(e.target.checked));
      });
      continue;
    }
    // ปุ่มกด / แตะ: กดค้าง
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn sim-hold";
    btn.setAttribute("aria-pressed", "false");
    btn.innerHTML = `${inp.icon ?? (inp.type === "touch" ? "👆" : "🔘")} ${escapeHtml(inp.label ?? "ปุ่ม")} <span class="small">(กดค้าง)</span>`;
    inputsEl.appendChild(btn);
    let isDown = false;
    const set = (down) => {
      if (down === isDown) return;
      isDown = down;
      btn.classList.toggle("is-down", down);
      btn.setAttribute("aria-pressed", String(down));
      part?.setPressed?.(down);
      if (inp.type === "touch") sim.setInput(inp.gpio, { touch: down });
      // ปุ่มต่อลง GND (activeLow) → กด = LOW, ปล่อย = ลอย (ใช้ค่าจาก pull-up)
      // idle: ค่าตอนปล่อยของโมดูลที่ขับขาเอง (เช่น เซนเซอร์อินฟราเรดปกติเป็น HIGH)
      else sim.setInput(inp.gpio, { digital: down ? (inp.activeLow === false ? 1 : 0) : (inp.idle ?? null) });
      view?.requestRender();
    };
    if (part?.info) part.info.onPress = set;
    if (inp.type === "touch") sim.setInput(inp.gpio, { touch: false }); // ให้แถบสถานะแสดงค่า touch ตั้งแต่แรก
    if (inp.idle !== undefined) sim.setInput(inp.gpio, { digital: inp.idle });
    btn.addEventListener("pointerdown", (e) => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch { /* ไม่สำคัญ */ } set(true); });
    for (const ev of ["pointerup", "pointercancel"]) btn.addEventListener(ev, () => set(false));
    btn.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); set(true); } });
    btn.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") set(false); });
    btn.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  // ---------- โทรศัพท์จำลอง + สถานะเครือข่าย ----------
  let phone = null;
  const netChip = $("[data-net]");
  if (simDef.phone) {
    const holder = document.createElement("div");
    holder.className = "phone-holder";
    panel.querySelector(".sim-side").prepend(holder);
    const phoneApp = typeof simDef.phone === "object" ? simDef.phone : null;
    phone = createPhone(holder, {
      request: (path, host) => sim.netRequest(path, host),
      publish: (topic, payload) => sim.mqttFromApp(topic, payload),
      app: phoneApp,
      tcp: { connect: (ip, port) => sim.tcpConnect(ip, port), send: (t) => sim.tcpAppSend(t), close: () => sim.tcpAppClose() },
    });
    sim.on("tcp", (ev) => phone.onTcp(ev));
    sim.on("udp", (m) => phone.onUdp(m));
    sim.on("mqtt", (m) => phone.onMqtt(m));
    // คำขอ HTTP จากบอร์ด → แจ้งเตือน หรือแถวในสเปรดชีต
    sim.on("http", (req) => {
      if (phoneApp?.app === "notify") phone.addNotification(req.headers.Title ?? "แจ้งเตือน", req.body);
      if (phoneApp?.app === "sheet") phone.addRow(phoneApp.toRow(req));
    });
    // จอกว้าง: ให้ Serial Monitor อยู่ฝั่งซ้ายใต้ปุ่มควบคุม โค้ดอยู่ใต้โทรศัพท์
    panel.querySelector(".sim-main").appendChild(panel.querySelector(".serial"));
  }
  if (simDef.net) {
    netChip.hidden = false;
    const showNet = (st) => {
      netChip.textContent = !st.routerOn ? "📡 เราเตอร์ปิด" : st.connected ? `📶 ${st.ip}` : st.status === "WL_IDLE" ? "📡 ยังไม่เริ่ม Wi-Fi" : "📡 กำลังเชื่อมต่อ…";
      netChip.className = `chip ${st.connected ? "chip-ok" : ""}`;
      circuit?.applyNet(st);
      phone?.setWifi(st.routerOn);
      if (st.connected) phone?.setAddress(st.ip);
    };
    sim.on("net", showNet);
    sim.on("reset", () => { showNet(sim.netState()); phone?.reset(); });
    sim.on("packet", (dir, lost) => circuit?.applyPacket(dir, lost));
  }

  // ---------- รายการแพ็กเก็ต ----------
  if (simDef.packets) {
    const box = document.createElement("div");
    box.className = "serial pktlog";
    box.innerHTML = `<div class="serial-head"><span>📦 แพ็กเก็ตในเครือข่าย</span><span class="spacer"></span>
      <button class="btn btn-sm" type="button" data-pk-clear>ล้าง</button></div>
      <div class="pktlog-out" data-pk aria-label="รายการแพ็กเก็ต"></div>`;
    panel.querySelector(".serial").after(box);
    const out = box.querySelector("[data-pk]");
    box.querySelector("[data-pk-clear]").addEventListener("click", () => { out.innerHTML = ""; });
    sim.on("pktlog", (p) => {
      const row = document.createElement("div");
      row.className = `pk${p.lost ? " pk-lost" : ""}`;
      row.innerHTML = `<span class="pk-t">${(p.time / 1000).toFixed(2)}</span><span class="pk-d">${escapeHtml(p.from)} → ${escapeHtml(p.to)}</span><b class="pk-p pk-${p.proto.toLowerCase()}">${p.proto}</b><span class="pk-i">${p.retrans ? "↻ ส่งซ้ำ " : ""}${escapeHtml(p.info)}${p.lost ? " ✖ หาย" : ""}</span>`;
      out.appendChild(row);
      while (out.children.length > 80) out.firstChild.remove();
      out.scrollTop = out.scrollHeight;
    });
    sim.on("reset", () => { out.innerHTML = ""; });
  }

  // ---------- โค้ด ----------
  const pre = $("[data-code]");
  let runningEl = null;
  sim.on("line", (n) => {
    runningEl?.classList.remove("running");
    runningEl = n ? pre.querySelector(`.ln[data-n="${n}"]`) : null;
    runningEl?.classList.add("running");
    $("[data-lineno]").textContent = n ? `บรรทัด ${n}` : "—";
    $("[data-note]").innerHTML = n
      ? (notes[n] ? `<b>บรรทัด ${n}:</b> ${notes[n]}` : `<b>บรรทัด ${n}</b>`)
      : "กด ▶ รัน หรือ ⏭ ทีละบรรทัด เพื่อดูว่าโค้ดแต่ละบรรทัดทำอะไรกับวงจร";
    if (runningEl) {
      // เลื่อนเฉพาะในกล่องโค้ด ไม่เลื่อนทั้งหน้า
      const top = runningEl.offsetTop, h = runningEl.offsetHeight;
      if (top < pre.scrollTop + 8 || top + h > pre.scrollTop + pre.clientHeight - 8) {
        pre.scrollTo({ top: top - pre.clientHeight / 2 + h / 2, behavior: "smooth" });
      }
    }
  });

  // ---------- Serial ----------
  const serialEl = $("[data-serial]");
  let atLineStart = true;
  sim.on("serial", (text, meta) => {
    if (text === null) { $("[data-baud]").textContent = `${meta.begin} baud`; return; }
    const stamp = `<span class="serial-ts">${(meta.millis / 1000).toFixed(3)} → </span>`;
    const parts = text.split("\n");
    let html = "";
    parts.forEach((p, i) => {
      if (i > 0) { html += "\n"; atLineStart = true; }
      if (p) { html += (atLineStart ? stamp : "") + escapeHtml(p); atLineStart = false; }
    });
    serialEl.insertAdjacentHTML("beforeend", html);
    // จำกัดความยาว ไม่ให้หน้าเว็บหนัก
    if (serialEl.textContent.length > 20000) serialEl.innerHTML = serialEl.innerHTML.slice(-12000);
    serialEl.scrollTop = serialEl.scrollHeight;
  });

  // ---------- สถานะขา / เวลา ----------
  const pinsEl = $("[data-pins]");
  function renderPins() {
    pinsEl.innerHTML = watch.map((g) => {
      const s = sim.pinState(g);
      const lv = s.level;
      const inp = sim.getInput(g);
      if (inp.temp !== undefined) {
        return `<span class="chip pin-state in">${pname(g)}: ${inp.dhtFail ? "อ่านไม่ได้" : `${inp.temp} °C · ${inp.hum} %`}</span>`;
      }
      const hasInput = inp.touch !== undefined || inp.analog !== undefined || inp.pulseUs !== undefined || (inp.digital !== undefined && inp.digital !== null);
      if (!s.configured && s.mode !== "OUTPUT" && !hasInput && !sim.servoAttached(g) && !toneMap.get(g)) {
        return `<span class="chip pin-state">${pname(g)}: ยังไม่ตั้งค่า</span>`;
      }
      if (sim.servoAttached(g)) return `<span class="chip pin-state on">${pname(g)}: servo ${Math.round(sim.servoAngle(g))}°</span>`;
      if (toneMap.get(g)) return `<span class="chip pin-state on">${pname(g)}: tone ${toneMap.get(g)} Hz</span>`;
      if (s.mode !== "OUTPUT" && inp.pulseUs !== undefined) {
        return `<span class="chip pin-state in">${pname(g)}: echo ${Math.round(inp.pulseUs)} µs</span>`;
      }
      if (s.mode !== "OUTPUT" && inp.touch !== undefined) {
        return `<span class="chip pin-state in">${pname(g)}: touch ≈ ${inp.touch ? 15 : 72}</span>`;
      }
      if (s.mode !== "OUTPUT" && inp.analog !== undefined) {
        return `<span class="chip pin-state in">${pname(g)}: ADC ${sim.analogRead(g)}</span>`;
      }
      if (s.mode !== "OUTPUT") {
        const v = sim.digitalRead(g);
        return `<span class="chip pin-state in ${v ? "" : "low"}">${pname(g)}: ${v ? "HIGH" : "LOW"} (อินพุต)</span>`;
      }
      const txt = s.pwm ? `PWM ${Math.round(lv * 100)}%` : lv ? "HIGH" : "LOW";
      return `<span class="chip pin-state ${lv > 0 ? "on" : ""}">${pname(g)}: ${txt}</span>`;
    }).join(" ");
  }
  sim.on("pin", (g, s) => {
    if (circuit?.applyPin(g, s.level, s)) sim.click(); // รีเลย์เปลี่ยนสถานะ → เสียงคลิก
    if (watch.includes(g)) renderPins();
  });
  sim.on("input", (g) => { if (watch.includes(g)) renderPins(); });
  const toneMap = new Map();
  sim.on("tone", (g, f) => {
    if (g === null) toneMap.clear(); else toneMap.set(g, f);
    circuit?.applyTone(g, f);
    renderPins();
  });
  sim.on("lcd", (st) => circuit?.applyLcd(st));
  sim.on("oled", (ops) => circuit?.applyOled(ops));
  sim.on("servo", (g, a) => { circuit?.applyServo(g, a); if (watch.includes(g)) renderPins(); });
  const timeEl = $("[data-time]");
  sim.on("time", (ms) => { timeEl.textContent = (ms / 1000).toFixed(3); });

  const runBtn = $('[data-act="run"]');
  const stateEl = $("[data-state]");
  sim.on("state", (s) => {
    runBtn.textContent = s === "running" ? "⏸ หยุด" : s === "done" ? "▶ รันใหม่" : "▶ รัน";
    runBtn.setAttribute("aria-pressed", String(s === "running"));
    stateEl.textContent = { running: "กำลังรัน", paused: "หยุดชั่วคราว", idle: "พร้อม", done: "จบโปรแกรม (loop ว่าง)" }[s];
    stateEl.className = `chip ${s === "running" ? "chip-ok" : s === "paused" ? "chip-progress" : ""}`;
  });
  sim.on("reset", () => {
    toneMap.clear();
    circuit?.applyTone(null, 0);
    circuit?.applyLcd({ lines: ["", ""], backlight: false });
    circuit?.applyOled([]);
    serialEl.textContent = "";
    atLineStart = true;
    $("[data-baud]").textContent = "—";
    renderPins();
  });

  // ---------- ปุ่ม ----------
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "run") sim.state === "running" ? sim.pause() : sim.run();
    if (act === "step") sim.step();
    if (act === "reset") sim.reset();
    if (act === "clear") { serialEl.textContent = ""; atLineStart = true; }
    if (act === "camera") view?.resetCamera();
    if (act === "mute") {
      const m = !sim.muted;
      sim.setMuted(m);
      b.setAttribute("aria-pressed", String(m));
      b.textContent = m ? "🔇" : "🔊";
    }
    if (act === "flow") {
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      circuit?.setFlowEnabled(on);
    }
    if (act === "labels") {
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      labelObjs.forEach((l) => (l.visible = on));
      view?.requestRender();
    }
  });
  $('[data-act="speed"]').addEventListener("change", (e) => sim.setSpeed(Number(e.target.value)));

  // หยุดเมื่อออกจากแท็บนี้
  panel.addEventListener("tabhide", () => sim.pause());

  sim.load(simDef.script);
  renderPins();

  // ให้ทดสอบ/ดีบักจาก console ได้
  window.__sim = { sim, view, circuit, phone };
  return { sim, view, circuit };
}
