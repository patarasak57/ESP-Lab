// =============================================================
// หน้าบทเรียน: lesson.html?id=xx — โหลดข้อมูลบทจากทะเบียนแล้ววาด 5 แท็บ
// =============================================================
import { initChrome, toast, escapeHtml } from "../ui.js";
import { SITE, LESSON_TABS } from "../config.js";
import { loadLesson, loadAllLessons, getCategory, neighbors } from "../engine/lessons.js";
import { blockerOf, pendingRecommended } from "../engine/access.js";
import { mountQuiz } from "../engine/quiz.js";
import { highlightLines } from "../engine/highlight.js";
import * as progress from "../engine/progress.js";
import { getTool } from "../tools.js";
import { isUno } from "../board.js";
import { WOKWI_BY_LESSON } from "../wokwi-projects.js";
import { mountLessonSidebar } from "../engine/lesson-sidebar.js";

// ฉบับ UNO: บทที่ยังไม่มีฉากจำลอง 3 มิติ แท็บที่ 4 เป็นการทดลองใน Wokwi
const tabsFor = (lesson) => LESSON_TABS.map((t) => (isUno && t.id === "sim" && !lesson.sim ? { ...t, emoji: "🧪", label: "ทดลองใน Wokwi", short: "ทดลอง" } : t));

initChrome();

let allLessons = []; // ใช้ตรวจการปลดล็อก

const root = document.getElementById("lesson-root");
const CALLOUT_ICON = { tip: "💡", warn: "⚠️", danger: "⛔", ok: "✅", info: "ℹ️" };

// ---------------- helpers ----------------
function callout({ variant = "tip", title = "", html = "" }) {
  return `<div class="callout callout-${variant}">
    <span class="callout-icon" aria-hidden="true">${CALLOUT_ICON[variant] ?? "ℹ️"}</span>
    <div>${title ? `<span class="callout-title">${escapeHtml(title)}</span>` : ""}${html}</div>
  </div>`;
}

function figure({ svg, caption }) {
  return `<figure class="card figure">${svg}${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ""}</figure>`;
}

function placeholder(emoji, title, text) {
  return `<div class="placeholder"><span class="big-emoji" aria-hidden="true">${emoji}</span>
    <h3>${escapeHtml(title)}</h3><p class="muted" style="margin:0">${text}</p></div>`;
}

const draftNotice = (what) =>
  placeholder("🛠️", `${what}ของบทนี้กำลังจัดทำ`, "เนื้อหาจะเพิ่มเข้ามาเร็ว ๆ นี้ ระหว่างนี้ลองเรียนบทอื่นก่อนได้");

// ---------------- tab renderers ----------------
// แต่ละ renderer รับ lesson แล้วคืน HTML (+ ฟังก์ชัน mount ถ้าต้องผูก event)
const RENDERERS = {
  principle(lesson) {
    if (!lesson.principle?.length) return { html: draftNotice("เนื้อหา") };
    const html = lesson.principle.map((b) => {
      switch (b.type) {
        case "html": return b.html;
        case "callout": return callout(b);
        case "figure": return figure(b);
        case "tool": {
          const t = getTool(b.tool);
          if (!t) return "";
          if (t.ready && t.module) {
            return `<section class="card tool-embed" aria-label="เครื่องมือ ${escapeHtml(t.title)}">
              <div class="tool-embed-head"><span class="tool-icon">${t.icon}</span><b>${escapeHtml(t.title)}</b>
                <a class="btn btn-sm" href="${t.href}" target="_blank" rel="noopener">เปิดเต็มหน้า ↗</a></div>
              ${b.note ? `<p class="small" style="margin:0;padding:10px 14px 0">💡 ${escapeHtml(b.note)}</p>` : ""}
              <div class="tool-embed-body" data-tool-mount="${escapeHtml(t.module)}" data-tool-opts='${escapeHtml(JSON.stringify(b.options ?? {}))}'></div>
            </section>`;
          }
          const body = `<span class="tool-icon">${t.icon}</span>
            <div><span class="callout-title">ลองใช้เครื่องมือ: ${escapeHtml(t.title)}</span>
            <p style="margin:0">${escapeHtml(b.note ?? t.desc)}</p>
            ${t.ready ? "" : `<p class="small muted" style="margin:4px 0 0">(เครื่องมือนี้จะเปิดใช้เร็ว ๆ นี้)</p>`}</div>`;
          return t.ready
            ? `<a class="card tool-card" style="flex-direction:row;min-height:0;margin:16px 0" href="${t.href}">${body}</a>`
            : `<div class="card tool-card" style="flex-direction:row;min-height:0;margin:16px 0">${body}</div>`;
        }
        default:
          console.warn("ไม่รู้จัก block type:", b.type);
          return "";
      }
    }).join("");
    return {
      html: `<div class="prose">${html}</div>`,
      // ฝังเครื่องมือโต้ตอบ (โหลดเฉพาะเครื่องมือที่บทนี้ใช้)
      mount: (panel) => panel.querySelectorAll("[data-tool-mount]").forEach(async (el) => {
        try {
          const { mount } = await import(`../tools/${el.dataset.toolMount}.js`);
          mount(el, JSON.parse(el.dataset.toolOpts || "{}"));
        } catch (err) {
          console.error(err);
          el.textContent = "โหลดเครื่องมือไม่สำเร็จ";
        }
      }),
    };
  },

  wiring(lesson) {
    const w = lesson.wiring;
    if (!w) return { html: draftNotice("วงจร") };
    const parts = w.parts?.length
      ? `<h2 style="font-size:1.05rem">อุปกรณ์ที่ใช้</h2>
         <ul class="parts-list">${w.parts.map((p) => `<li class="chip">${escapeHtml(p)}</li>`).join("")}</ul>`
      : "";
    const table = w.table?.length
      ? `<h2 style="font-size:1.05rem">ตารางต่อสาย</h2>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>อุปกรณ์</th><th>ขา</th><th>ต่อไปที่</th></tr></thead>
          <tbody>${w.table.map((r) => `<tr>
            <td>${escapeHtml(r.device)}</td>
            <td>${escapeHtml(r.pin)}</td>
            <td class="pin">${r.wire ? `<span class="wire-dot" style="background:${escapeHtml(r.wire)}"></span>` : ""}${escapeHtml(r.to)}</td>
          </tr>`).join("")}</tbody>
        </table></div>`
      : "";
    const fig = w.figure ? `<h2 style="font-size:1.05rem;margin-top:24px">ภาพวงจร</h2>${figure(w.figure)}` : "";
    const warns = w.warnings?.length
      ? `<h2 style="font-size:1.05rem;margin-top:24px">ข้อควรระวัง</h2>${w.warnings.map(callout).join("")}`
      : "";
    return { html: `<div class="prose" style="max-width:none">${parts}${table}${fig}${warns}</div>` };
  },

  code(lesson) {
    const c = lesson.code;
    if (!c?.source) return { html: draftNotice("โค้ด") };
    const notes = c.notes ?? {};
    const lines = highlightLines(c.source);
    const pre = lines.map((h, i) => {
      const n = i + 1;
      return `<span class="ln${notes[n] ? " has-note" : ""}" data-n="${n}">${h || " "}</span>`;
    }).join("");
    const noteNums = Object.keys(notes).map(Number).sort((a, b) => a - b);
    const html = `
      <div class="code-layout">
        <div class="code-box">
          <div class="code-toolbar">
            <span>${escapeHtml(c.filename ?? "sketch.ino")}</span>
            <span class="spacer"></span>
            <button class="btn btn-sm" type="button" data-copy>📋 คัดลอก</button>
          </div>
          <pre class="code" tabindex="0" aria-label="โค้ด Arduino"><code>${pre}</code></pre>
        </div>
        <div>
          <h2 style="font-size:1.05rem">คำอธิบายรายบรรทัด</h2>
          <p class="small muted">แตะบรรทัดโค้ดหรือคำอธิบายเพื่อจับคู่กัน</p>
          <ol class="explain-list">
            ${noteNums.map((n) => `<li class="explain-item" data-n="${n}" tabindex="0">
              <span class="ln-badge">${n}</span><p>${notes[n]}</p></li>`).join("")}
          </ol>
        </div>
      </div>`;
    const mount = (panel) => {
      const select = (n, scrollTarget) => {
        panel.querySelectorAll(".ln.active, .explain-item.active").forEach((el) => el.classList.remove("active"));
        const ln = panel.querySelector(`.ln[data-n="${n}"]`);
        const item = panel.querySelector(`.explain-item[data-n="${n}"]`);
        ln?.classList.add("active");
        item?.classList.add("active");
        const target = scrollTarget === "item" ? item : ln;
        target?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      };
      panel.querySelector("pre.code").addEventListener("click", (e) => {
        const ln = e.target.closest(".ln");
        if (ln) select(ln.dataset.n, "item");
      });
      panel.querySelectorAll(".explain-item").forEach((it) => {
        const go = () => select(it.dataset.n, "line");
        it.addEventListener("click", go);
        it.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
      });
      panel.querySelector("[data-copy]").addEventListener("click", () => copyText(c.source));
    };
    return { html, mount };
  },

  sim(lesson) {
    if (isUno && !lesson.sim) return { html: placeholder("🧪", "ทดลองโค้ดใน Wokwi",
      "ฉบับ Arduino UNO จะมีวงจรพร้อมโค้ดของบทนี้ให้เปิดใน Wokwi ซึ่งแก้โค้ดแล้วรันได้จริง (กำลังจัดทำ) ระหว่างนี้คัดลอกโค้ดจากแท็บ <strong>อ่านโค้ด</strong> ไปทดลองที่ wokwi.com หรืออัปโหลดลงบอร์ด UNO จริงได้") };
    if (!lesson.sim) return { html: draftNotice("ฉากจำลอง 3 มิติ") };
    return {
      html: `<div class="placeholder" style="padding:60px 20px">กำลังโหลดฉากจำลอง 3 มิติ…</div>`,
      // โหลด three.js และ simulator เฉพาะเมื่อเปิดแท็บนี้ (หน้าเว็บเปิดเร็วขึ้น)
      mount: async (panel) => {
        try {
          const { mountSimPanel } = await import("../engine/sim-panel.js");
          await mountSimPanel(panel, lesson);
        } catch (err) {
          console.error(err);
          panel.innerHTML = placeholder("⚠️", "โหลดฉากจำลองไม่สำเร็จ", escapeHtml(err.message));
        }
      },
    };
  },

  quiz(lesson) {
    const qs = lesson.quiz?.questions ?? [];
    if (!qs.length) return { html: draftNotice("แบบทดสอบ") };
    const { next } = neighbors(lesson.id);
    return {
      html: "",
      mount: (panel) => mountQuiz(panel, lesson, {
        nextHref: next ? `lesson.html?id=${encodeURIComponent(next)}#principle` : null,
      }),
    };
  },
};

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch { /* ignore */ }
    ta.remove();
  }
  toast("คัดลอกโค้ดแล้ว — วางใน Arduino IDE ได้เลย");
}

// ---------------- page ----------------
function renderError(msg) {
  document.title = `ไม่พบบทเรียน · ${SITE.name}`;
  root.innerHTML = `<div class="container error-state">
    <p style="font-size:3rem;margin:0">🔍</p>
    <h1>ไม่พบบทเรียน</h1>
    <p class="muted">${escapeHtml(msg)}</p>
    <a class="btn btn-primary" href="./">กลับหน้าแรก</a>
  </div>`;
}

async function renderLesson(lesson) {
  const cat = getCategory(lesson.category);
  const nb = neighbors(lesson.id);
  document.title = `บทที่ ${Number(lesson.id)} ${lesson.title} · ${SITE.name}`;

  const visited = new Set(progress.getLesson(lesson.id)?.visitedTabs ?? []);

  root.innerHTML = `
    <div style="--cat:${cat.color}">
      <section class="container lesson-hero">
        <nav class="breadcrumb" aria-label="ตำแหน่ง">
          <a href="lessons.html">บทเรียน${isUno ? " Arduino UNO R3" : " ESP32"}</a><span aria-hidden="true">›</span>
          <span>${escapeHtml(cat.title)}</span><span aria-hidden="true">›</span>
          <span>บทที่ ${Number(lesson.id)}</span>
        </nav>
        <div class="lesson-title-row">
          <span class="lesson-title-icon" aria-hidden="true">${lesson.icon}</span>
          <div>
            <h1>${escapeHtml(lesson.title)}</h1>
            <p class="lesson-subtitle">${escapeHtml(lesson.subtitle)}</p>
          </div>
        </div>
        <div class="lesson-meta">
          <span class="chip chip-cat">${escapeHtml(cat.title)}</span>
          <span class="chip">บทที่ ${nb.index + 1} / ${nb.total}</span>
          ${lesson.duration ? `<span class="chip">⏱ ${lesson.duration} นาที</span>` : ""}
          ${lesson.status === "draft" ? `<span class="chip chip-soon">กำลังจัดทำ</span>` : ""}
          ${lesson.outsideKit ? `<span class="chip chip-extra" title="ไม่มีในชุดคิตของห้องแล็บ">🧰 ต้องหา ${escapeHtml(lesson.outsideKit)} เพิ่ม (นอกชุดคิต)</span>` : ""}
          <span id="status-chip"></span>
          <button class="btn btn-sm sidebar-toggle" type="button" data-sidebar-toggle aria-controls="lesson-sidebar" aria-expanded="false">☰ รายการบท</button>
          <a class="btn btn-sm lesson-pdf" href="print.html?id=${encodeURIComponent(lesson.id)}" target="_blank" rel="noopener">📄 เอกสาร PDF</a>${isUno && WOKWI_BY_LESSON[lesson.id] ? `
          <a class="btn btn-sm" href="wokwi.html#wk-${WOKWI_BY_LESSON[lesson.id]}">🧪 ไฟล์ Wokwi</a>` : ""}
        </div>
        ${recommendBox(lesson)}
        ${lesson.objectives?.length ? `<div class="card objectives">
          <h2>🎯 เมื่อจบบทนี้ ผู้เรียนจะสามารถ</h2>
          <ul>${lesson.objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}</ul>
        </div>` : ""}
      </section>

      <div class="tabbar-wrap">
        <div class="container">
          <div class="tabbar" role="tablist" aria-label="ส่วนของบทเรียน">
            ${tabsFor(lesson).map((t) => `
              <button class="tab" role="tab" type="button" id="tab-${t.id}" data-tab="${t.id}"
                aria-controls="panel-${t.id}" aria-selected="false" tabindex="-1">
                <span class="tab-emoji" aria-hidden="true">${t.emoji}</span>
                <span class="tab-label">${window.innerWidth < 560 ? t.short : t.label}</span>
                <span class="tab-check" data-check="${t.id}" ${visited.has(t.id) ? "" : "hidden"} aria-label="(เปิดดูแล้ว)">✓</span>
              </button>`).join("")}
          </div>
        </div>
      </div>

      <div class="container">
        ${tabsFor(lesson).map((t) => `<section class="tab-panel" role="tabpanel" id="panel-${t.id}"
          aria-labelledby="tab-${t.id}" tabindex="0" hidden></section>`).join("")}

        <nav class="lesson-nav" aria-label="บทก่อนหน้าและถัดไป" id="lesson-nav"></nav>
      </div>
    </div>`;

  // วาดเนื้อหาแท็บแบบ lazy (ครั้งแรกที่เปิด)
  const rendered = new Set();
  const tabs = [...root.querySelectorAll(".tab")];

  function showTab(id, { focus = false, updateHash = true } = {}) {
    if (!LESSON_TABS.some((t) => t.id === id)) id = LESSON_TABS[0].id;
    for (const btn of tabs) {
      const on = btn.dataset.tab === id;
      btn.setAttribute("aria-selected", String(on));
      btn.tabIndex = on ? 0 : -1;
      if (on && focus) btn.focus();
      if (on) btn.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    for (const t of LESSON_TABS) {
      const panel = document.getElementById(`panel-${t.id}`);
      if (t.id !== id && !panel.hidden) panel.dispatchEvent(new Event("tabhide"));
      panel.hidden = t.id !== id;
      if (t.id === id && !rendered.has(id)) {
        const { html, mount } = RENDERERS[id](lesson);
        panel.innerHTML = html;
        mount?.(panel);
        rendered.add(id);
      }
    }
    progress.markTabVisited(lesson.id, id);
    root.querySelector(`[data-check="${id}"]`)?.removeAttribute("hidden");
    if (updateHash && location.hash !== `#${id}`) history.replaceState(null, "", `#${id}`);
  }

  root.querySelector(".tabbar").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab");
    if (!btn) return;
    showTab(btn.dataset.tab);
    // เลื่อนให้หัวแท็บอยู่บนสุดถ้าผู้ใช้เลื่อนลงไปไกลแล้ว
    const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 56;
    const heroBottom = root.querySelector(".lesson-hero").getBoundingClientRect().bottom + window.scrollY;
    const target = heroBottom + 18 - headerH; // 18 = margin-top ของแถบแท็บ
    if (window.scrollY > target) window.scrollTo({ top: target, behavior: "smooth" });
  });
  // คีย์บอร์ด: ลูกศรซ้าย/ขวาเลื่อนแท็บ (มาตรฐาน ARIA tabs)
  root.querySelector(".tabbar").addEventListener("keydown", (e) => {
    const i = tabs.findIndex((b) => b.getAttribute("aria-selected") === "true");
    let j = null;
    if (e.key === "ArrowRight") j = (i + 1) % tabs.length;
    if (e.key === "ArrowLeft") j = (i - 1 + tabs.length) % tabs.length;
    if (e.key === "Home") j = 0;
    if (e.key === "End") j = tabs.length - 1;
    if (j !== null) { e.preventDefault(); showTab(tabs[j].dataset.tab, { focus: true }); }
  });
  window.addEventListener("hashchange", () => showTab(location.hash.slice(1), { updateHash: false }));

  progress.markOpened(lesson.id);
  showTab(location.hash.slice(1) || LESSON_TABS[0].id, { updateHash: false });
  renderStatusChip(lesson.id);
  progress.subscribe(() => { renderStatusChip(lesson.id); renderNav(nb, lesson); });
  renderNav(nb, lesson);
}

function renderStatusChip(id) {
  const el = document.getElementById("status-chip");
  if (!el) return;
  const l = progress.getLesson(id);
  el.innerHTML = l?.quiz?.passed ? `<span class="chip chip-ok">✓ ผ่านแล้ว · ${l.quiz.best}%</span>` : "";
}

async function renderNav(nb, lesson) {
  const nav = document.getElementById("lesson-nav");
  const [prev, next] = await Promise.all([
    nb.prev ? loadLesson(nb.prev).catch(() => null) : null,
    nb.next ? loadLesson(nb.next).catch(() => null) : null,
  ]);
  nav.innerHTML = `
    ${prev ? `<a class="btn" href="lesson.html?id=${encodeURIComponent(prev.id)}">
      <span>←</span><span><span class="nav-label">บทก่อนหน้า</span>${escapeHtml(prev.title)}</span></a>`
      : `<a class="btn" href="lessons.html"><span>←</span><span><span class="nav-label">กลับ</span>รายการบทเรียน</span></a>`}
    ${next && blockerOf(next.id, allLessons) ? `<a class="btn next is-locked" href="#quiz">
      <span><span class="nav-label">🔒 บทถัดไป: ${escapeHtml(next.title)}</span>ผ่านแบบทดสอบบทนี้ ≥ ${lesson.quiz?.passPercent ?? SITE.passPercent}% เพื่อปลดล็อก</span><span>📝</span></a>`
    : next ? `<a class="btn btn-primary next" href="lesson.html?id=${encodeURIComponent(next.id)}">
      <span><span class="nav-label">บทถัดไป</span>${escapeHtml(next.title)}</span><span>→</span></a>`
      : `<a class="btn btn-primary next" href="progress.html"><span><span class="nav-label">จบทุกบทแล้ว 🎉</span>ดูความก้าวหน้า</span><span>→</span></a>`}`;
}

// บทที่แนะนำให้เรียนก่อนแต่ยังไม่ผ่าน: เป็นคำแนะนำ เปิดเรียนบทนี้ต่อได้ตามปกติ
function recommendBox(lesson) {
  const pending = pendingRecommended(lesson.id, allLessons);
  if (!pending.length) return "";
  return `<div class="callout callout-tip recommend-box">
    <span class="callout-icon" aria-hidden="true">🧭</span>
    <div>
      <span class="callout-title">แนะนำให้เรียนบทเหล่านี้ก่อน</span>
      <p>บทนี้ใช้ความรู้จากบทต่อไปนี้ ถ้ายังไม่ได้เรียนก็อ่านบทนี้ต่อได้เลย</p>
      <ul class="recommend-list">${pending.map((p) => `<li>
        <a href="lesson.html?id=${encodeURIComponent(p.id)}">บทที่ ${Number(p.id)} ${escapeHtml(p.title)}</a>
        ${progress.lessonStatus(p.id) === "started" ? `<span class="chip chip-progress">กำลังเรียน</span>` : ""}
      </li>`).join("")}</ul>
    </div>
  </div>`;
}

function renderLocked(lesson, blocker) {
  document.title = `บทที่ ${Number(lesson.id)} (ล็อกอยู่) · ${SITE.name}`;
  root.innerHTML = `<div class="container error-state">
    <p style="font-size:3rem;margin:0">🔒</p>
    <h1>บทที่ ${Number(lesson.id)} ${escapeHtml(lesson.title)} ยังล็อกอยู่</h1>
    <p class="muted">ต้องผ่านแบบทดสอบ <strong>บทที่ ${Number(blocker.id)} ${escapeHtml(blocker.title)}</strong>
      ให้ได้อย่างน้อย ${blocker.quiz?.passPercent ?? SITE.passPercent}% ก่อน</p>
    <p style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
      <a class="btn btn-primary" href="lesson.html?id=${encodeURIComponent(blocker.id)}#quiz">ไปทำแบบทดสอบบทที่ ${Number(blocker.id)}</a>
      <a class="btn" href="lessons.html">กลับรายการบทเรียน</a>
    </p>
  </div>`;
}

async function main() {
  const id = new URLSearchParams(location.search).get("id");
  if (!id) return renderError("ลิงก์ไม่มีรหัสบทเรียน (ต้องเป็นรูปแบบ lesson.html?id=05)");
  try {
    const lesson = await loadLesson(id);
    allLessons = await loadAllLessons();
    mountLessonSidebar({
      aside: document.getElementById("lesson-sidebar"),
      backdrop: document.getElementById("sidebar-backdrop"),
      lessons: allLessons,
      currentId: lesson.id,
    });
    const blocker = blockerOf(lesson.id, allLessons);
    if (blocker) return renderLocked(lesson, blocker);
    await renderLesson(lesson);
  } catch (err) {
    console.error(err);
    renderError(err.message);
  }
}

main();
