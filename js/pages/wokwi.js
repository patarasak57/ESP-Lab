// หน้าโปรเจกต์ Wokwi: wokwi.html — การ์ดรายบท พร้อมปุ่มเปิด Wokwi เปล่า คัดลอก sketch.ino / diagram.json และดาวน์โหลดไฟล์
// ไฟล์จริงอยู่ในโฟลเดอร์ wokwi/<dir>/ (สร้างจากโค้ดบทเรียน ดู wokwi/README.md) หน้านี้แค่โหลดมาแสดงและคัดลอก
import { initChrome, toast, escapeHtml as esc } from "../ui.js";
import { WOKWI_GROUPS as GROUPS } from "../wokwi-projects.js";

initChrome();

const NEW_UNO = "https://wokwi.com/projects/new/arduino-uno";
const ROOT = new URL("../../wokwi/", import.meta.url);

const fileUrl = (dir, name) => new URL(`${dir}/${name}`, ROOT).href;
const cache = new Map();
async function getFile(dir, name) {
  const key = `${dir}/${name}`;
  if (!cache.has(key)) {
    cache.set(key, fetch(fileUrl(dir, name)).then((r) => {
      if (!r.ok) throw new Error(`โหลด ${key} ไม่ได้ (${r.status})`);
      return r.text();
    }));
  }
  return cache.get(key);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // เบราว์เซอร์เก่าหรือไม่อนุญาต clipboard API
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.append(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
}

function card(p, g) {
  const num = p.id ? Number(p.id) : g.icon || "🔬";
  const title = p.id ? `<a href="lesson.html?board=uno&id=${esc(p.id)}">${esc(p.title)}</a>` : esc(p.title);
  const libs = p.libs?.length
    ? `<p class="wk-libs"><span class="wk-label">ไลบรารี</span>${p.libs.map((l) => `<span class="wk-lib">${esc(l)}</span>`).join("")}</p>`
    : "";
  const tip = p.tip ? `<p class="small muted wk-tip">💡 ${esc(p.tip)}</p>` : "";
  const files = ["sketch.ino", "diagram.json", ...(p.libs?.length ? ["libraries.txt"] : [])];
  return `
    <article class="card wk-card" id="wk-${esc(p.dir)}">
      <header class="wk-head">
        <span class="wk-num" title="${p.id ? `บทที่ ${Number(p.id)}` : g.iconLabel || "ตัวอย่างเซนเซอร์"}">${num}</span>
        <div>
          <h3>${title}</h3>
          <p class="small muted">${esc(p.parts)}</p>
        </div>
      </header>
      ${libs}${tip}
      <div class="wk-actions">
        <a class="btn btn-primary btn-sm" href="${NEW_UNO}" target="_blank" rel="noopener">↗ เปิด Wokwi เปล่า</a>
        <button class="btn btn-sm" type="button" data-copy="sketch.ino" data-dir="${esc(p.dir)}">📋 คัดลอก sketch.ino</button>
        <button class="btn btn-sm" type="button" data-copy="diagram.json" data-dir="${esc(p.dir)}">📋 คัดลอก diagram.json</button>
      </div>
      <details class="wk-more">
        <summary class="small">ดูโค้ด / ดาวน์โหลดไฟล์</summary>
        <p class="small wk-dl">${files.map((f) => `<a href="${fileUrl(p.dir, f)}" download="${esc(f)}">⬇ ${esc(f)}</a>`).join(" · ")}</p>
        <pre class="wk-code" data-dir="${esc(p.dir)}"><code>กำลังโหลด…</code></pre>
      </details>
    </article>`;
}

function render() {
  document.getElementById("wk-groups").innerHTML = GROUPS.map((g) => `
    <section class="wk-group">
      <h2>${esc(g.title)}</h2>
      <p class="small muted">${esc(g.note)}</p>
      <div class="wk-grid">${g.items.map((p) => card(p, g)).join("")}</div>
    </section>`).join("");
}

render();

document.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-copy]");
  if (!btn) return;
  const { dir, copy } = btn.dataset;
  try {
    await copyText(await getFile(dir, copy));
    toast(`คัดลอก ${copy} แล้ว ไปวางในแท็บ ${copy} ของ Wokwi`);
  } catch (err) {
    toast(err.message, 3500);
  }
});

// โหลดโค้ดตอนเปิดดูครั้งแรก
document.addEventListener("toggle", async (e) => {
  const d = e.target;
  if (!(d instanceof HTMLDetailsElement) || !d.open) return;
  const pre = d.querySelector(".wk-code");
  if (!pre || pre.dataset.loaded) return;
  pre.dataset.loaded = "1";
  try {
    pre.firstElementChild.textContent = await getFile(pre.dataset.dir, "sketch.ino");
  } catch (err) {
    pre.firstElementChild.textContent = err.message;
  }
}, true);

// เปิดจากลิงก์ wokwi.html#wk-11-smart-bin → เลื่อนไปที่การ์ดนั้น
const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
if (target) {
  target.classList.add("wk-target");
  // รอฟอนต์โหลดก่อน ไม่งั้นตำแหน่งเลื่อนเพี้ยนเมื่อความสูงหน้าเปลี่ยน
  document.fonts.ready.then(() => requestAnimationFrame(() => target.scrollIntoView({ block: "start" })));
}
