// แปลงข้อมูลของชิ้นส่วน/ขาที่ถูกแตะ เป็น HTML สำหรับแผงคำอธิบาย (ใช้ซ้ำในหน้าเครื่องมือและฉากจำลองในบทเรียน)
import { escapeHtml } from "../ui.js";
import { PIN_KIND_LABEL } from "./esp32-pins.js";

export const KIND_COLOR = { power: "#d33a2f", gnd: "#2b2f36", ctrl: "#7a4fd1", gpio: "#0b7a80", input: "#1f5fbf" };

export function partInfoHtml(info) {
  if (!info) {
    return `<div class="info-empty"><div style="font-size:2rem">👆</div>
      แตะหรือคลิกที่ขาหรือชิ้นส่วนบนบอร์ด<br>เพื่อดูชื่อและหน้าที่</div>`;
  }
  if (info.type === "pin") {
    const p = info.pin;
    if (p.board === "uno") {
      const code = p.gpio === null ? "" : p.id.startsWith("A") ? `analogRead(${p.id});` : /^D\d/.test(p.id) ? `pinMode(${p.gpio}, OUTPUT);` : "";
      return `
      <div class="info-kicker">ขา · ${escapeHtml(p.header)}</div>
      <h2><span class="pin-tag kind-${p.kind}"><span>${escapeHtml(p.label)}</span></span>
        <span class="chip">${escapeHtml(PIN_KIND_LABEL[p.kind])}</span></h2>
      ${p.funcs.length ? `<ul class="func-list">${p.funcs.map((f) => `<li class="chip">${escapeHtml(f)}</li>`).join("")}</ul>` : ""}
      <p>${escapeHtml(p.note)}</p>
      ${p.warn ? `<div class="callout callout-warn" style="margin:0"><span class="callout-icon">⚠️</span><div><p>${escapeHtml(p.warn)}</p></div></div>` : ""}
      ${code ? `<p class="small muted" style="margin:12px 0 0">ใช้ในโค้ด: <code>${escapeHtml(code)}</code></p>` : ""}`;
    }
    const sideName = p.side === "L" ? "แถวซ้าย" : "แถวขวา";
    return `
      <div class="info-kicker">ขา · ${sideName} ลำดับที่ ${p.index + 1}</div>
      <h2><span class="pin-tag kind-${p.kind}"><span>${escapeHtml(p.label)}</span></span>
        ${p.gpio !== null ? `<span>GPIO ${p.gpio}</span>` : ""}
        <span class="chip">${escapeHtml(PIN_KIND_LABEL[p.kind])}</span></h2>
      <ul class="func-list">${p.funcs.map((f) => `<li class="chip">${escapeHtml(f)}</li>`).join("")}</ul>
      <p>${escapeHtml(p.note)}</p>
      ${p.warn ? `<div class="callout callout-warn" style="margin:0"><span class="callout-icon">⚠️</span><div><p>${escapeHtml(p.warn)}</p></div></div>` : ""}
      ${p.gpio !== null && p.kind !== "input" && p.tags.includes("uart") === false
        ? `<p class="small muted" style="margin:12px 0 0">ใช้ในโค้ด: <code>pinMode(${p.gpio}, OUTPUT);</code></p>` : ""}
      ${p.kind === "input" ? `<p class="small muted" style="margin:12px 0 0">ใช้ในโค้ด: <code>analogRead(${p.gpio});</code></p>` : ""}`;
  }
  return `
    <div class="info-kicker">ชิ้นส่วนบนบอร์ด</div>
    <h2>${escapeHtml(info.title)}</h2>
    <p style="margin:0">${escapeHtml(info.desc)}</p>`;
}
