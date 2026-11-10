// =============================================================
// หน้าเอกสาร: print.html?id=xx — จัดบทเรียนเป็นเอกสาร A4 แล้วให้เบราว์เซอร์ "บันทึกเป็น PDF"
// ใช้การพิมพ์ของเบราว์เซอร์ เพราะวางสระและวรรณยุกต์ไทยถูกต้อง และข้อความใน PDF ค้นหา/คัดลอกได้
// =============================================================
import { escapeHtml } from "../ui.js";
import { SITE } from "../config.js";
import { loadLesson, loadAllLessons, getCategory } from "../engine/lessons.js";
import { blockerOf } from "../engine/access.js";
import { highlightLines } from "../engine/highlight.js";
import { getTool } from "../tools.js";
import { LESSONS } from "../lessons/index.js";

const doc = document.getElementById("doc");
const statusEl = document.getElementById("print-status");
const printBtn = document.getElementById("print-btn");
const backLink = document.getElementById("back-link");
const answerToggle = document.getElementById("answer-toggle");

const CALLOUT_ICON = { tip: "💡", warn: "⚠️", danger: "⛔", ok: "✅", info: "ℹ️" };
const LETTERS = ["ก", "ข", "ค", "ง", "จ", "ฉ"];
const lessonUrl = (id) => new URL(`lesson.html?id=${encodeURIComponent(id)}`, location.href).href;

function callout({ variant = "tip", title = "", html = "" }) {
  return `<div class="callout callout-${variant}">
    <span class="callout-icon" aria-hidden="true">${CALLOUT_ICON[variant] ?? "ℹ️"}</span>
    <div>${title ? `<span class="callout-title">${escapeHtml(title)}</span>` : ""}${html}</div>
  </div>`;
}
const figure = ({ svg, caption }) =>
  `<figure class="figure">${svg}${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ""}</figure>`;

// ---------------- ส่วนต่าง ๆ ของเอกสาร ----------------
function cover(lesson, all) {
  const cat = getCategory(lesson.category);
  const after = (LESSONS.find((l) => l.id === lesson.id)?.after ?? [])
    .map((id) => all.find((l) => l.id === id)).filter(Boolean);
  return `<header class="doc-cover" style="--cat:${cat.color}">
    <div class="doc-brand">${escapeHtml(SITE.name)}${SITE.institution ? ` · ${escapeHtml(SITE.institution)}` : ""}</div>
    <div class="doc-kicker">${escapeHtml(cat.title)} · บทที่ ${Number(lesson.id)}</div>
    <h1>${escapeHtml(lesson.title)}</h1>
    <p class="doc-subtitle">${escapeHtml(lesson.subtitle ?? "")}</p>
    <dl class="doc-facts">
      ${lesson.duration ? `<div><dt>เวลาเรียน</dt><dd>ประมาณ ${lesson.duration} นาที</dd></div>` : ""}
      ${after.length ? `<div><dt>ควรเรียนก่อน</dt><dd>${after.map((l) => `บทที่ ${Number(l.id)} ${escapeHtml(l.title)}`).join(", ")}</dd></div>` : ""}
      <div><dt>บทเรียนออนไลน์</dt><dd class="doc-url">${escapeHtml(lessonUrl(lesson.id))}</dd></div>
    </dl>
    ${lesson.objectives?.length ? `<div class="doc-objectives">
      <h2>เมื่อจบบทนี้ ผู้เรียนจะสามารถ</h2>
      <ul>${lesson.objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}</ul>
    </div>` : ""}
  </header>`;
}

function principle(lesson) {
  if (!lesson.principle?.length) return "";
  const body = lesson.principle.map((b) => {
    switch (b.type) {
      case "html": return b.html;
      case "callout": return callout(b);
      case "figure": return figure(b);
      case "tool": {
        const t = getTool(b.tool);
        if (!t) return "";
        return `<div class="doc-tool">
          <span class="doc-tool-icon">${t.icon}</span>
          <div><b>เครื่องมือโต้ตอบ: ${escapeHtml(t.title)}</b>
            <p>${escapeHtml(b.note ?? t.desc)}</p>
            <p class="doc-url">${escapeHtml(new URL(t.href, location.href).href)}</p></div>
        </div>`;
      }
      default: return "";
    }
  }).join("");
  return section("principle", "1", "เข้าใจหลักการ", `<div class="prose">${body}</div>`);
}

function wiring(lesson, shots) {
  const w = lesson.wiring;
  if (!w) return "";
  const parts = w.parts?.length
    ? `<h3>อุปกรณ์ที่ใช้</h3><ul class="doc-parts">${w.parts.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}</ul>` : "";
  const table = w.table?.length
    ? `<h3>ตารางต่อสาย</h3>
      <table class="data"><thead><tr><th>อุปกรณ์</th><th>ขา</th><th>ต่อไปที่</th></tr></thead>
      <tbody>${w.table.map((r) => `<tr><td>${escapeHtml(r.device)}</td><td>${escapeHtml(r.pin)}</td>
        <td>${r.wire ? `<span class="wire-dot" style="background:${escapeHtml(r.wire)}"></span>` : ""}${escapeHtml(r.to)}</td></tr>`).join("")}</tbody></table>`
    : "";
  const fig = w.figure ? `<h3>ภาพวงจร</h3>${figure(w.figure)}` : "";
  const pics = `<div class="doc-shots" id="doc-shots">${shots}</div>`;
  const warns = w.warnings?.length ? `<h3>ข้อควรระวัง</h3>${w.warnings.map(callout).join("")}` : "";
  return section("wiring", "2", "ต่อวงจร", `${parts}${table}${fig}${pics}${warns}`);
}

function code(lesson) {
  const c = lesson.code;
  if (!c?.source) return "";
  const notes = c.notes ?? {};
  const lines = highlightLines(c.source).map((h, i) =>
    `<span class="ln${notes[i + 1] ? " has-note" : ""}" data-n="${i + 1}">${h || " "}</span>`).join("");
  const nums = Object.keys(notes).map(Number).sort((a, b) => a - b);
  return section("code", "3", "อ่านโค้ด", `
    <div class="doc-code-head">${escapeHtml(c.filename ?? "sketch.ino")}</div>
    <pre class="doc-code"><code>${lines}</code></pre>
    ${nums.length ? `<h3>คำอธิบายรายบรรทัด</h3>
      <ol class="doc-notes">${nums.map((n) => `<li><span class="ln-badge">${n}</span><div>${notes[n]}</div></li>`).join("")}</ol>` : ""}`, true);
}

function simulation(lesson) {
  const s = lesson.sim;
  if (!s) return "";
  const inputs = (s.inputs ?? []).map((i) => {
    const what = { button: "กดค้างเพื่อจำลองการกดปุ่ม", touch: "แตะเพื่อจำลองการสัมผัส", toggle: "สวิตช์เปิด/ปิด",
      slider: `เลื่อนปรับค่า ${i.min ?? 0}–${i.max ?? 100}${i.unit ? ` ${escapeHtml(i.unit)}` : ""}` }[i.type] ?? "";
    return `<li><b>${escapeHtml(i.label ?? i.type)}</b>${what ? ` — ${what}` : ""}</li>`;
  }).join("");
  return section("sim", "4", "ทดลองในโปรแกรมจำลอง", `
    <p>เปิดบทเรียนออนไลน์ที่แท็บ "จำลอง 3 มิติ" แล้วกด ▶ รัน เพื่อดูว่าโค้ดแต่ละบรรทัดทำอะไรกับวงจร
      หรือกด ⏭ ทีละบรรทัด เพื่อไล่ดูช้า ๆ พร้อมข้อความใน Serial Monitor</p>
    ${inputs ? `<h3>สิ่งที่ปรับได้ระหว่างจำลอง</h3><ul>${inputs}</ul>` : ""}
    <p class="doc-url">${escapeHtml(lessonUrl(lesson.id))}#sim</p>`);
}

function quiz(lesson) {
  const qs = lesson.quiz?.questions ?? [];
  if (!qs.length) return "";
  const items = qs.map((q, i) => {
    const opts = q.type === "tf" ? ["ถูก", "ผิด"] : q.choices ?? [];
    return `<li class="doc-q">
      <p>${escapeHtml(q.q)}</p>
      <ul class="doc-choices ${q.type === "tf" ? "tf" : ""}">${opts.map((t, k) =>
        `<li><span class="box"></span>${q.type === "tf" ? "" : `${LETTERS[k]}. `}${escapeHtml(t)}</li>`).join("")}</ul>
    </li>`;
  }).join("");
  const pass = lesson.quiz.passPercent ?? SITE.passPercent;
  return section("quiz", "5", "แบบทดสอบ", `
    <p class="small">เลือกคำตอบที่ถูกที่สุด ${qs.length} ข้อ · เกณฑ์ผ่าน ${pass}% · ทำแบบทดสอบออนไลน์เพื่อบันทึกคะแนน</p>
    <ol class="doc-quiz">${items}</ol>`, true);
}

function answerKey(lesson) {
  const qs = lesson.quiz?.questions ?? [];
  if (!qs.length) return "";
  return `<section class="doc-section doc-answers page-break" id="answers">
    <h2>เฉลยแบบทดสอบ</h2>
    <ol>${qs.map((q) => {
      const a = q.type === "tf" ? (q.answer ? "ถูก" : "ผิด") : `${LETTERS[q.answer]}. ${escapeHtml(q.choices[q.answer])}`;
      return `<li><b>${a}</b>${q.explain ? ` — ${escapeHtml(q.explain)}` : ""}</li>`;
    }).join("")}</ol>
  </section>`;
}

function section(id, num, title, body, breakBefore = false) {
  return `<section class="doc-section${breakBefore ? " page-break" : ""}" id="sec-${id}">
    <h2><span class="doc-num">${num}</span>${escapeHtml(title)}</h2>${body}</section>`;
}

// ---------------- หน้า ----------------
function setPageFooter(lesson) {
  const q = (s) => `"${String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, " ")}"`;
  const style = document.createElement("style");
  style.textContent = `@page { @bottom-left { content: ${q(`${SITE.name} · บทที่ ${Number(lesson.id)} ${lesson.title}`)}; } }`;
  document.head.appendChild(style);
}

function showError(msg) {
  doc.innerHTML = `<div class="doc-error"><h1>สร้างเอกสารไม่ได้</h1><p>${escapeHtml(msg)}</p>
    <p><a class="btn btn-primary" href="./">กลับหน้าแรก</a></p></div>`;
  statusEl.textContent = "";
}

async function main() {
  const id = new URLSearchParams(location.search).get("id");
  if (!id) return showError("ลิงก์ไม่มีรหัสบทเรียน (ต้องเป็นรูปแบบ print.html?id=05)");
  let lesson, all;
  try {
    lesson = await loadLesson(id);
    all = await loadAllLessons();
  } catch (err) {
    console.error(err);
    return showError(err.message);
  }
  backLink.href = lessonUrl(lesson.id);
  const blocker = blockerOf(lesson.id, all);
  if (blocker) return showError(`บทนี้ยังล็อกอยู่ ต้องผ่านแบบทดสอบบทที่ ${Number(blocker.id)} ${blocker.title} ก่อน`);

  document.title = `บทที่ ${lesson.id} ${lesson.title} - ${SITE.name}`;
  setPageFooter(lesson);

  const hasSim = !!lesson.sim?.circuit;
  const waiting = hasSim ? `<p class="doc-shots-wait">กำลังสร้างภาพวงจร…</p>` : "";
  doc.innerHTML = cover(lesson, all) + principle(lesson) + wiring(lesson, waiting) + code(lesson)
    + simulation(lesson) + quiz(lesson) + `<div id="answer-slot"></div>`;

  // เฉลย: แสดงตัวเลือกเฉพาะเมื่ออาจารย์เปิดไว้ใน config (เอกสารสำหรับงานอบรม)
  const slot = document.getElementById("answer-slot");
  if (SITE.printAnswerKey && lesson.quiz?.questions?.length) {
    answerToggle.hidden = false;
    const cb = answerToggle.querySelector("input");
    const apply = () => { slot.innerHTML = cb.checked ? answerKey(lesson) : ""; };
    cb.addEventListener("change", apply);
    apply();
  }

  if (hasSim) {
    statusEl.textContent = "กำลังสร้างภาพวงจร 3 มิติ…";
    const box = document.getElementById("doc-shots");
    try {
      const { snapshotCircuit } = await import("../engine/circuit-snapshot.js");
      const shots = await snapshotCircuit(lesson.sim);
      box.innerHTML = `<h3>ภาพวงจรจากโมเดล 3 มิติ</h3><div class="doc-shot-grid">` + shots.map((s) =>
        `<figure class="figure doc-shot"><img src="${s.src}" alt="${escapeHtml(s.title)} บทที่ ${Number(lesson.id)}">
          <figcaption>${escapeHtml(s.title)}</figcaption></figure>`).join("") + `</div>`;
      await Promise.all([...box.querySelectorAll("img")].map((img) => img.decode().catch(() => {})));
    } catch (err) {
      console.error(err);
      box.innerHTML = `<p class="small muted">สร้างภาพวงจร 3 มิติไม่ได้ในเบราว์เซอร์นี้ ดูภาพได้ในบทเรียนออนไลน์</p>`;
    }
  }
  await document.fonts.ready;
  statusEl.textContent = "พร้อมแล้ว";
  printBtn.disabled = false;
  document.body.dataset.ready = "1";
}

printBtn.addEventListener("click", () => window.print());
main();
