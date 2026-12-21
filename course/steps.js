// Режим «По шагам»: вместо показа курсором — 3–4 картинки на шаг с оранжевой рамкой и подписью.
// Картинки и подписи снимаются из того же сценария, что и показ (tools/steps_capture.js).
(function () {
  const me = document.currentScript; const CID = me && me.dataset.cid; if (!CID) return;
  const base = (me.getAttribute("src") || "").replace(/steps\.js.*$/, "") + "steps/";
  const UA = /Живий|uk/.test(document.title + document.documentElement.lang);
  const T = (r, u) => (UA ? u : r);
  const KEY = "steps-mode"; let on = false; try { on = localStorage.getItem(KEY) === "1"; } catch (e) {}
  let DATA = null, cards = [], k = 0, ui = null, sw = null, auto = null;

  const css = `
.stbar{display:flex;align-items:center;gap:10px;margin:0 0 8px;font-size:13px;color:var(--muted,#5b6861)}
.stsw{display:inline-flex;border:1.5px solid var(--line,#cfd8d3);border-radius:9px;overflow:hidden;flex:none}
.stsw button{border:0;background:transparent;padding:4px 11px;font:600 13px inherit;font-family:inherit;color:var(--ink,#18211c);cursor:pointer;white-space:nowrap}
.stsw button[aria-pressed=true]{background:#ffe3c2;color:#6b3300;box-shadow:inset 0 0 0 1.5px #ff8a00}
.stv{position:relative;border:1px solid var(--line,#d5ddd8);border-radius:10px;overflow:hidden;background:var(--card,#fff)}
.stv .im{position:relative;background:#f4f6f5}
.stv img{display:block;width:100%;height:auto}
.stv .im{max-width:calc((100vh - 300px) * 1.78);margin:0 auto}
.stv .nav{position:absolute;top:50%;transform:translateY(-50%);width:46px;height:46px;border-radius:50%;border:0;background:rgba(24,33,28,.72);color:#fff;font-size:24px;cursor:pointer;display:flex;align-items:center;justify-content:center}
.stv .nav:disabled{opacity:.25;cursor:default}
.stv .nav.l{left:10px}.stv .nav.r{right:10px}
.stv .cap{display:flex;gap:12px;align-items:flex-start;padding:12px 16px;border-top:3px solid #ff8a00;background:#fff7ee;color:#2b2116}
.stv .num{flex:none;font:700 14px inherit;font-family:inherit;background:#ffe3c2;color:#6b3300;border:1.5px solid #ff8a00;border-radius:8px;padding:2px 9px}
.stv ol{margin:0;padding-left:18px;font-size:17px;line-height:1.4}
.stv ol li::marker{color:#c06800;font-weight:700}
.stv .dots{display:flex;gap:8px;justify-content:center;align-items:center;padding:10px 0;background:#fff7ee;border-top:3px solid #ff8a00}
.stv .dots .ap{margin:0 10px;border:1.5px solid #ff8a00;background:#fff;color:#c06800;border-radius:8px;padding:3px 10px;font:600 13px inherit;font-family:inherit;cursor:pointer}
.stv .dots b{width:10px;height:10px;border-radius:50%;background:#e3cdb3;cursor:pointer}
.stv .dots b.on{background:#ff8a00;transform:scale(1.25)}
.stv .fr{position:absolute;border:3px solid #ff8a00;border-radius:7px;box-shadow:0 0 0 3px rgba(255,138,0,.25);pointer-events:none;margin:-5px 0 0 -5px;box-sizing:content-box;padding:2px}
.stv .fr.ok{border-color:#1e9e4a;box-shadow:0 0 0 3px rgba(30,158,74,.25)}
.stv .ul{position:absolute;border-bottom:3px solid #ff8a00;pointer-events:none}
.stv .tag,.stv .lab{position:absolute;background:#141c2e;color:#fff;border:2px solid #ff8a00;border-radius:9px;box-shadow:0 5px 14px rgba(0,0,0,.28);pointer-events:none}
.stv .tag{font:700 14px/1.2 system-ui,sans-serif;padding:3px 9px;white-space:nowrap;transform:translateY(-15%)}
.stv .lab{max-width:46%;font:600 16px/1.4 system-ui,sans-serif;padding:8px 13px}
.stv .lab ol{margin:0;padding-left:20px;font-size:16px}.stv .lab ol li::marker{color:#ffb35c}
.stv .lab .fx{margin-top:5px;font:600 14px/1.3 Consolas,monospace;color:#ffcf96}
.stv .lab.one ol{list-style:none;padding:0}
.stv .lab{transition:opacity .2s;pointer-events:auto}.stv .lab:hover{opacity:.12}
.stv .none{padding:40px 20px;text-align:center;color:#5b6861;font-size:17px}
@media (max-width:760px){.stbar .hint{display:none}.stv .nav{width:34px;height:34px;font-size:18px}.stv ol{font-size:15px}.stv .im{max-width:none}.stv .lab{max-width:70%;font-size:13px;padding:5px 8px}.stv .lab ol{font-size:13px}.stv .tag{font-size:11px}}
body.dark .stv .cap,body.dark .stv .dots{background:#2a2219;color:#f3e6d6}`;

  function state() { const m = /^#([a-z]+\d*)-(\d+)/.exec(location.hash); return m ? { id: m[1], s: +m[2] } : null; }
  function mode() { return document.body.classList.contains("mode-x") ? "x" : "g"; }

  function load(cb) { if (DATA) return cb(); const k = "__STEPS_" + CID; if (window[k]) { DATA = window[k]; return cb(); }
    const s = document.createElement("script"); s.src = base + CID + ".js"; s.onload = () => { DATA = window[k] || {}; cb(); }; s.onerror = () => { DATA = {}; cb(); }; document.head.appendChild(s); }

  function paint() {
    if (!ui) return; const st = state(); cards = (st && DATA && DATA[mode()] && DATA[mode()][st.id + "-" + st.s]) || [];
    if (k >= cards.length) k = 0;
    if (!cards.length) { ui.innerHTML = `<div class="none">${T("Для этого шага картинок нет — нажмите «▶ Показ» вверху.", "Для цього кроку картинок немає — натисніть «▶ Показ» угорі.")}</div>`; return; }
    const c = cards[k]; const last = k === cards.length - 1;
    const P = (r) => `left:${r.l}%;top:${r.t}%;width:${r.w}%;height:${r.h}%`;
    let ov = "";
    if (c.b) ov += `<div class="fr${c.ok ? " ok" : ""}" style="${P(c.b)}"></div>`;
    if (c.u) ov += `<div class="ul" style="left:${c.u.l}%;top:${c.u.t + c.u.h}%;width:${c.u.w}%"></div><div class="tag" style="left:calc(${c.u.l + c.u.w}% + 10px);top:${c.u.t}%">${T("← это формула", "← це формула")}</div>`;
    const items = (c.c || []); const fxl = last && c.fx ? `<div class="fx">${T("Формула", "Формула")}: ${c.fx.replace(/</g, "&lt;")}</div>` : "";
    if (items.length || fxl) { const b = c.b || { l: 4, t: 70, w: 0, h: 0 }; const below = b.t + b.h < 76; const right = b.l > 52;
      const pos = (below ? `top:calc(${b.t + b.h}% + 14px);` : `bottom:calc(${100 - b.t}% + 14px);`) + (right ? `right:${Math.max(1, 100 - b.l - b.w)}%;` : `left:${Math.max(1, b.l)}%;`);
      ov += `<div class="lab${items.length < 2 ? " one" : ""}" style="${pos}"><ol>${items.map(t => `<li>${t.replace(/</g, "&lt;")}</li>`).join("")}</ol>${fxl}</div>`; }
    ui.innerHTML = `<div class="im"><img alt="" src="${base + CID + "/" + mode() + "/" + c.f}">${ov}
      <button class="nav l" ${k ? "" : "disabled"} aria-label="${T("Назад", "Назад")}">‹</button>
      <button class="nav r" ${last ? "disabled" : ""} aria-label="${T("Дальше", "Далі")}">›</button></div>
      <div class="dots"><span class="num">${k + 1} / ${cards.length}</span><button class="ap">${auto ? T("⏸ Стоп", "⏸ Стоп") : T("▶ Листать само", "▶ Гортати само")}</button>${cards.map((_, j) => `<b class="${j === k ? "on" : ""}" data-j="${j}"></b>`).join("")}</div>`;
    ui.querySelector(".ap").onclick = () => (auto ? stopAuto() : startAuto());
    ui.querySelector(".nav.l").onclick = () => { stopAuto(); go(-1); }; ui.querySelector(".nav.r").onclick = () => { stopAuto(); go(1); };
    ui.querySelectorAll(".dots b").forEach(b => (b.onclick = () => { k = +b.dataset.j; paint(); }));
    // подгрузить следующую картинку заранее
    if (!last) { const im = new Image(); im.src = base + CID + "/" + mode() + "/" + cards[k + 1].f; }
  }
  function startAuto() { if (k >= cards.length - 1) k = 0; auto = setInterval(() => { if (!on || k >= cards.length - 1) { stopAuto(); return; } k++; paint(); }, 3500); paint(); }
  function stopAuto() { if (auto) clearInterval(auto); auto = null; if (ui) paint(); }
  function go(d) { const n = k + d; if (n < 0 || n >= cards.length) return; k = n; paint(); }

  function has() { const st = state(); if (!st || !DATA) return false; const m = DATA[mode()] || {}; return Object.keys(m).some(x => x.startsWith(st.id + "-")); }
  function apply() {
    const fit = document.getElementById("fit"); if (!fit) return;
    if (!DATA) return load(apply);
    const bar = sw && sw.parentNode; const ok = has(); if (bar) bar.style.display = ok ? "" : "none";
    if (!ok) { fit.style.display = ""; if (ui) ui.style.display = "none"; return; }
    sw && sw.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.v === "1") === on)));
    if (on) {
      if (!ui || !ui.isConnected) { ui = document.createElement("div"); ui.className = "stv"; fit.parentNode.insertBefore(ui, fit); }
      fit.style.display = "none"; ui.style.display = ""; load(paint);
    } else { fit.style.display = ""; if (ui) ui.style.display = "none"; }
  }
  function set(v) { on = v; k = 0; if (auto) { clearInterval(auto); auto = null; } try { localStorage.setItem(KEY, v ? "1" : "0"); } catch (e) {} apply(); }

  function mount() {
    const play = document.getElementById("play"); if (!play || (sw && sw.isConnected)) return;
    const fit = document.getElementById("fit"); if (!fit) return;
    const bar = document.createElement("div"); bar.className = "stbar"; sw = document.createElement("span"); sw.className = "stsw"; bar.appendChild(sw);
    const hint = document.createElement("span"); hint.className = "hint"; hint.textContent = T("Как смотреть урок: показ курсором или картинками по шагам", "Як дивитися урок: показ курсором або картинками по кроках"); bar.appendChild(hint);
    sw.innerHTML = `<button data-v="0">${T("▶ Показ", "▶ Показ")}</button><button data-v="1">🖼 ${T("По шагам", "По кроках")}</button>`;
    sw.querySelectorAll("button").forEach(b => (b.onclick = () => set(b.dataset.v === "1")));
    fit.parentNode.insertBefore(bar, fit);
    // «Показать» и «Попробую сам» возвращают обычный экран
    play.addEventListener("click", () => { if (on) set(false); }, true);
    const sb = document.getElementById("selfb"); if (sb) sb.addEventListener("click", () => { if (on) set(false); }, true);
    apply();
  }

  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  addEventListener("hashchange", () => { k = 0; if (auto) { clearInterval(auto); auto = null; } mount(); apply(); });
  addEventListener("keydown", e => { if (!on || !ui || ui.style.display === "none" || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName)) return;
    if (e.key === "ArrowLeft") { go(-1); e.preventDefault(); } else if (e.key === "ArrowRight") { go(1); e.preventDefault(); } });
  new MutationObserver(() => { mount(); if (on) paint(); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  setInterval(() => { if (document.getElementById("play")) mount(); if (on && ui && !ui.isConnected) apply(); }, 700);
  // кнопка шага на панели меняет hash — перерисовываем
  const sn = () => { const e = document.getElementById("stepn"); if (e && !e.__stw) { e.__stw = 1; new MutationObserver(() => { k = 0; if (on) { apply(); } }).observe(e, { childList: true, characterData: true, subtree: true }); } };
  setInterval(sn, 1000);
})();
