// =============================================================
// หน้าคู่มือรวมเล่ม: handbook.html?ids=01,05 — เลือกหลายบท แล้วจัดเป็น PDF เล่มเดียว (ปก + สารบัญ + บทเรียน)
// แต่ละบทใช้ "named page" ของ CSS เพื่อให้ท้ายกระดาษแสดงชื่อบทของหน้านั้น
// =============================================================
import { escapeHtml } from "../ui.js";
import { SITE } from "../config.js";
import { loadAllLessons, getCategories, getCategory } from "../engine/lessons.js";
import { renderLessonDoc, fillShots, answerKey, cssString } from "../engine/lesson-doc.js";
import { isUno } from "../board.js";

const $ = (id) => document.getElementById(id);
const setup = $("setup"), doc = $("doc"), statusEl = $("print-status");
const printBtn = $("print-btn"), editBtn = $("edit-btn"), buildBtn = $("build-btn");
const listEl = $("hb-list"), countEl = $("hb-count");
const answerToggle = $("answer-toggle");
let lessons = [];

const checked = () => [...listEl.querySelectorAll('input[name="lesson"]:checked')].map((c) => c.value);
const updateCount = () => {
  const n = checked().length;
  countEl.textContent = n ? `เลือก ${n} บท` : "ยังไม่ได้เลือกบท";
  buildBtn.disabled = !n;
};

function renderList(selected) {
  listEl.innerHTML = getCategories().map((cat) => {
    const items = lessons.filter((l) => l.category === cat.id);
    if (!items.length) return "";
    return `<fieldset class="hb-cat" style="--cat:${cat.color}">
      <legend><label><input type="checkbox" data-cat="${cat.id}"> ${escapeHtml(cat.title)}</label></legend>
      ${items.map((l) => `<label class="hb-item"><input type="checkbox" name="lesson" value="${l.id}" data-of="${cat.id}"
        ${selected.has(l.id) ? "checked" : ""}> <span>บทที่ ${Number(l.id)} ${escapeHtml(l.title)}</span></label>`).join("")}
    </fieldset>`;
  }).join("");
  syncCats();
  updateCount();
}

// ช่องของหมวด: ติ๊กครบ = checked, ติ๊กบางบท = indeterminate
function syncCats() {
  listEl.querySelectorAll("[data-cat]").forEach((c) => {
    const items = [...listEl.querySelectorAll(`[data-of="${c.dataset.cat}"]`)];
    const n = items.filter((i) => i.checked).length;
    c.checked = n === items.length;
    c.indeterminate = n > 0 && n < items.length;
  });
}

listEl.addEventListener("change", (e) => {
  const cat = e.target.dataset.cat;
  if (cat) listEl.querySelectorAll(`[data-of="${cat}"]`).forEach((i) => (i.checked = e.target.checked));
  syncCats();
  updateCount();
});
setup.querySelectorAll("[data-select]").forEach((b) => b.addEventListener("click", () => {
  listEl.querySelectorAll('input[name="lesson"]').forEach((i) => (i.checked = b.dataset.select === "all"));
  syncCats();
  updateCount();
}));

function bookCover(title, sub, chosen) {
  const date = new Date().toLocaleDateString("th-TH", { year: "numeric", month: "long", day: "numeric" });
  const groups = getCategories().map((cat) => ({ cat, items: chosen.filter((l) => l.category === cat.id) })).filter((g) => g.items.length);
  const minutes = chosen.reduce((n, l) => n + (l.duration ?? 0), 0);
  return `<section class="hb-front">
    <div class="hb-cover">
      <div class="doc-brand">${escapeHtml(SITE.name)}${SITE.institution ? ` · ${escapeHtml(SITE.institution)}` : ""}</div>
      <h1>${escapeHtml(title)}</h1>
      ${sub ? `<p class="hb-sub">${escapeHtml(sub)}</p>` : ""}
      <p class="hb-meta">${chosen.length} บท${minutes ? ` · เวลาเรียนรวมประมาณ ${Math.round(minutes / 60 * 10) / 10} ชั่วโมง` : ""} · พิมพ์เมื่อ ${escapeHtml(date)}</p>
    </div>
    <nav class="hb-toc" aria-label="สารบัญ">
      <h2>สารบัญ</h2>
      ${groups.map((g) => `<h3 style="--cat:${g.cat.color}">${escapeHtml(g.cat.title)}</h3>
        <ol>${g.items.map((l) => `<li><a href="#l${l.id}-cover"><span>บทที่ ${Number(l.id)}</span> ${escapeHtml(l.title)}</a></li>`).join("")}</ol>`).join("")}
    </nav>
  </section>`;
}

function pageStyles(title, chosen) {
  // ท้ายกระดาษ: ปก/สารบัญแสดงชื่อเล่ม, หน้าของแต่ละบทแสดงชื่อบท
  const rules = [`@page front { @bottom-left { content: ${cssString(`${SITE.name} · ${title}`)}; } }`];
  for (const l of chosen) rules.push(`@page l${l.id} { @bottom-left { content: ${cssString(`บทที่ ${Number(l.id)} ${l.title}`)}; } }`);
  let style = $("hb-pages");
  if (!style) { style = document.createElement("style"); style.id = "hb-pages"; document.head.appendChild(style); }
  style.textContent = rules.join("\n");
}

async function build() {
  const ids = checked();
  if (!ids.length) return;
  const chosen = lessons.filter((l) => ids.includes(l.id));
  const title = $("hb-title").value.trim() || "คู่มือปฏิบัติการ ESP32";
  const sub = $("hb-sub").value.trim();
  const withAnswers = !answerToggle.hidden && answerToggle.querySelector("input").checked;

  const url = new URL(location.href);
  url.searchParams.set("ids", ids.join(","));
  history.replaceState(null, "", url);
  document.title = `${title} - ${SITE.name}`;
  pageStyles(title, chosen);

  doc.innerHTML = bookCover(title, sub, chosen) + chosen.map((l) =>
    `<article class="hb-lesson" style="page:l${l.id}">${renderLessonDoc(l, lessons, `l${l.id}-`)}${withAnswers ? answerKey(l, `l${l.id}-`) : ""}</article>`).join("");
  setup.hidden = true;
  doc.hidden = false;
  editBtn.hidden = false;
  printBtn.disabled = true;
  delete document.body.dataset.ready;
  scrollTo(0, 0);

  // สร้างภาพวงจรทีละบท (ใช้ WebGL ครั้งละหนึ่งฉาก)
  const withSim = chosen.filter((l) => l.sim?.circuit);
  for (let i = 0; i < withSim.length; i++) {
    statusEl.textContent = `กำลังสร้างภาพวงจร ${i + 1}/${withSim.length}…`;
    await fillShots(withSim[i], `l${withSim[i].id}-`);
  }
  await document.fonts.ready;
  statusEl.textContent = `พร้อมแล้ว · ${chosen.length} บท`;
  printBtn.disabled = false;
  document.body.dataset.ready = "1";
}

buildBtn.addEventListener("click", build);
editBtn.addEventListener("click", () => {
  doc.hidden = true;
  setup.hidden = false;
  editBtn.hidden = true;
  printBtn.disabled = true;
  statusEl.textContent = "เลือกบทที่ต้องการ แล้วกดสร้างเอกสาร";
});
printBtn.addEventListener("click", () => window.print());

async function main() {
  try {
    lessons = await loadAllLessons();
  } catch (err) {
    console.error(err);
    listEl.textContent = "โหลดรายการบทเรียนไม่สำเร็จ";
    return;
  }
  if (SITE.printAnswerKey) answerToggle.hidden = false;
  if (isUno && $("hb-title").value === "คู่มือปฏิบัติการ ESP32 และ IoT") $("hb-title").value = "คู่มือปฏิบัติการ Arduino UNO";
  const fromUrl = (new URLSearchParams(location.search).get("ids") ?? "").split(",").filter(Boolean);
  renderList(new Set(fromUrl.length ? fromUrl : lessons.map((l) => l.id)));
  if (fromUrl.length && new URLSearchParams(location.search).has("build")) build();
}

main();
