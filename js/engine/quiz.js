// =============================================================
// quiz.js — แบบทดสอบท้ายบท (ปรนัย + ถูก/ผิด)
// • สุ่มลำดับข้อ และสุ่มลำดับตัวเลือกของข้อปรนัยทุกครั้งที่เริ่มทำ
// • ผ่านเมื่อได้ ≥ passPercent (ค่าเริ่มต้นจาก config.js = 70%)
// • แสดงเฉลยพร้อมคำอธิบาย และบันทึกคะแนนสูงสุดผ่าน progress.js
// =============================================================
import { escapeHtml } from "../ui.js";
import { SITE } from "../config.js";
import * as progress from "./progress.js";

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** เตรียมข้อสอบ 1 ชุด: สุ่มข้อ + สุ่มตัวเลือก (เก็บว่าข้อใดถูกไว้กับตัวเลือก) */
export function prepareQuiz(questions) {
  return shuffle(questions).map((q, i) => {
    if (q.type === "tf") {
      return {
        key: `q${i}`, type: "tf", q: q.q, explain: q.explain ?? "",
        options: [{ text: "ถูก", correct: q.answer === true }, { text: "ผิด", correct: q.answer === false }],
      };
    }
    if (!Array.isArray(q.choices) || q.answer < 0 || q.answer >= q.choices.length) {
      console.warn("ข้อสอบรูปแบบไม่ถูกต้อง:", q);
    }
    const opts = q.choices.map((text, idx) => ({ text, correct: idx === q.answer }));
    return { key: `q${i}`, type: "mcq", q: q.q, explain: q.explain ?? "", options: q.shuffleChoices === false ? opts : shuffle(opts) };
  });
}

/** ตรวจคำตอบ: answers = { key: index ของตัวเลือก } */
export function grade(set, answers) {
  const results = set.map((q) => {
    const chosen = answers[q.key];
    return { key: q.key, chosen, correct: chosen !== undefined && q.options[chosen]?.correct === true };
  });
  const correct = results.filter((r) => r.correct).length;
  return { results, correct, total: set.length, percent: set.length ? Math.round((correct / set.length) * 100) : 0 };
}

const LETTERS = ["ก", "ข", "ค", "ง", "จ", "ฉ"];

/**
 * วาดแบบทดสอบลงใน panel
 * @param opts.onFinish(result)  เรียกหลังส่งคำตอบ
 * @param opts.nextHref          ลิงก์บทถัดไป (แสดงเมื่อผ่าน)
 */
export function mountQuiz(panel, lesson, opts = {}) {
  const questions = lesson.quiz?.questions ?? [];
  const passPercent = lesson.quiz?.passPercent ?? SITE.passPercent;
  let set, answers, submitted;

  function summaryHtml() {
    const q = progress.getLesson(lesson.id)?.quiz;
    return `<div class="card quiz-summary">
      <div><span class="muted small">จำนวนข้อ</span><b>${questions.length}</b></div>
      <div><span class="muted small">เกณฑ์ผ่าน</span><b>${passPercent}%</b></div>
      <div><span class="muted small">คะแนนสูงสุด</span><b>${q ? `${q.best}%` : "—"}</b></div>
      <div><span class="muted small">ทำไปแล้ว</span><b>${q?.attempts ?? 0} ครั้ง</b></div>
      ${q?.passed ? `<span class="chip chip-ok">✓ ผ่านแล้ว</span>` : ""}
    </div>`;
  }

  function start() {
    set = prepareQuiz(questions);
    answers = {};
    submitted = null;
    render();
  }

  function questionHtml(q, idx) {
    const res = submitted?.results.find((r) => r.key === q.key);
    const state = res ? (res.correct ? "is-correct" : "is-wrong") : "";
    return `<fieldset class="card quiz-q ${state}" data-key="${q.key}">
      <legend class="quiz-q-head">
        <span class="quiz-num">ข้อ ${idx + 1}</span>
        <span class="chip">${q.type === "tf" ? "ถูก / ผิด" : "ปรนัย"}</span>
        ${res ? `<span class="quiz-mark">${res.correct ? "✓ ถูก" : "✗ ผิด"}</span>` : ""}
      </legend>
      <p class="quiz-text">${escapeHtml(q.q)}</p>
      <div class="quiz-options ${q.type === "tf" ? "tf" : ""}">
        ${q.options.map((o, i) => {
          const checked = answers[q.key] === i;
          let cls = "";
          if (submitted) {
            if (o.correct) cls = "opt-correct";
            else if (checked) cls = "opt-wrong";
          }
          return `<label class="quiz-opt ${cls}">
            <input type="radio" name="${q.key}" value="${i}" ${checked ? "checked" : ""} ${submitted ? "disabled" : ""}>
            <span class="opt-letter">${q.type === "tf" ? (i === 0 ? "✓" : "✗") : LETTERS[i]}</span>
            <span class="opt-text">${escapeHtml(o.text)}</span>
          </label>`;
        }).join("")}
      </div>
      ${submitted ? `<div class="quiz-explain"><b>${res.correct ? "เฉลย" : "คำตอบที่ถูก: " + escapeHtml(q.options.find((o) => o.correct)?.text ?? "")}</b>
        ${q.explain ? `<p>${escapeHtml(q.explain)}</p>` : ""}</div>` : ""}
    </fieldset>`;
  }

  function resultHtml() {
    if (!submitted) return "";
    const pass = submitted.percent >= passPercent;
    const best = progress.getLesson(lesson.id)?.quiz?.best ?? submitted.percent;
    return `<div class="card quiz-result ${pass ? "pass" : "fail"}" tabindex="-1" data-result>
      <div class="quiz-score"><b>${submitted.percent}%</b><span>${submitted.correct} / ${submitted.total} ข้อ</span></div>
      <div class="quiz-result-text">
        <h3>${pass ? "🎉 ผ่านแล้ว!" : "ยังไม่ผ่าน ลองอีกครั้งนะ"}</h3>
        <p>${pass
          ? `ทำได้ดีมาก บันทึกผลแล้ว${submitted.isNewBest ? " (คะแนนสูงสุดใหม่!)" : ""}${opts.nextHref ? " — ปลดล็อกบทถัดไปแล้ว" : ""}`
          : `ต้องได้อย่างน้อย ${passPercent}% อ่านเฉลยด้านล่าง แล้วกด "ทำใหม่" (ข้อและตัวเลือกจะสลับลำดับใหม่)`}
          <br><span class="small muted">คะแนนสูงสุดของบทนี้: ${best}%</span></p>
        <div class="quiz-actions">
          <button class="btn" type="button" data-retry>↺ ทำใหม่</button>
          ${pass && opts.nextHref ? `<a class="btn btn-primary" href="${opts.nextHref}">บทถัดไป →</a>` : ""}
          ${pass && !opts.nextHref ? `<a class="btn btn-primary" href="./">กลับหน้าแรก</a>` : ""}
        </div>
      </div>
    </div>`;
  }

  function render() {
    const answered = Object.keys(answers).length;
    panel.innerHTML = `
      <div class="quiz">
        ${summaryHtml()}
        ${resultHtml()}
        <form class="quiz-form" novalidate>
          ${set.map(questionHtml).join("")}
          ${submitted ? "" : `
          <div class="quiz-submit-bar">
            <span class="quiz-count" aria-live="polite">ตอบแล้ว <b>${answered}</b> / ${set.length} ข้อ</span>
            <button class="btn btn-primary" type="submit" ${answered < set.length ? "disabled" : ""}>ส่งคำตอบ</button>
          </div>`}
        </form>
      </div>`;
  }

  // ---------- events (ผูกครั้งเดียวที่ panel) ----------
  panel.addEventListener("change", (e) => {
    const input = e.target.closest('.quiz-form input[type="radio"]');
    if (!input || submitted) return;
    answers[input.name] = Number(input.value);
    const answered = Object.keys(answers).length;
    panel.querySelector(".quiz-count").innerHTML = `ตอบแล้ว <b>${answered}</b> / ${set.length} ข้อ`;
    panel.querySelector('.quiz-submit-bar [type="submit"]').disabled = answered < set.length;
  });

  panel.addEventListener("submit", (e) => {
    e.preventDefault();
    if (submitted || Object.keys(answers).length < set.length) return;
    const g = grade(set, answers);
    const saved = progress.recordQuiz(lesson.id, g.percent, passPercent);
    submitted = { ...g, isNewBest: saved.isNewBest };
    render();
    const box = panel.querySelector("[data-result]");
    box?.scrollIntoView({ behavior: "smooth", block: "start" });
    box?.focus({ preventScroll: true });
    opts.onFinish?.({ ...g, passed: g.percent >= passPercent, best: saved.best });
  });

  panel.addEventListener("click", (e) => {
    if (e.target.closest("[data-retry]")) {
      start();
      panel.querySelector(".quiz")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  start();
}
