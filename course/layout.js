// Раскладка урока «панель сверху»: объяснение шага и задание — компактными блоками над окном программы,
// окно программы — на всю ширину. Переключатель «Панель: сверху / справа» запоминается.
(function () {
  const KEY = "lay-top"; let top = true; try { top = localStorage.getItem(KEY) !== "0"; } catch (e) {}
  const UA = /Живий/.test(document.title) || document.documentElement.lang === "uk";
  const T = (r, u) => (UA ? u : r);
  const css = `
@media (min-width:761px){
html.lay-top main.player{grid-template-columns:minmax(0,1fr)!important}
html.lay-top main.player>.side{grid-column:1!important;grid-row:1!important;position:static!important;flex-direction:row!important;align-items:stretch;gap:12px}
html.lay-top main.player>.screen{grid-row:2!important}
html.lay-top main.player>.side>*{margin:0!important;min-width:0}
html.lay-top main.player>.side>.stepcard{flex:1.25 1 0;max-height:clamp(100px,17vh,150px);overflow:auto;padding:10px 16px!important}
html.lay-top main.player>.side>.try{flex:1 1 0;max-height:clamp(100px,17vh,150px);overflow:auto;padding:10px 14px!important}
html.lay-top main.player>.side>.try[hidden]{display:none}
html.lay-top main.player>.side .stepcard h2{font-size:17px!important;margin:0 0 2px!important}
html.lay-top main.player>.side .stepcard p,html.lay-top main.player>.side #s-text{font-size:14.5px!important;line-height:1.4!important}
html.lay-top main.player>.side .try .tq{font-size:14px!important;line-height:1.4!important}
html.lay-top main.player>.side>.try{display:flex;flex-direction:column;gap:6px}
html.lay-top main.player>.side>.try .tq{flex:1 1 auto;overflow:auto;min-height:0}
html.lay-top main.player>.side>.try>.row{flex:none;flex-wrap:nowrap!important;gap:6px!important}
html.lay-top main.player>.side>.try>.row input{min-width:0;flex:1}
html.lay-top main.player>.side>.try>.row .btn{padding:5px 12px!important;font-size:14px!important}
html.lay-top main.player>.side .stepcard .hintline{display:none}
html.lay-top #split{display:none!important}
/* шапка урока — одной строкой */
html.lay-top .lhead{min-height:0!important;margin-bottom:4px!important;align-items:center}
html.lay-top .lhead .lt{text-align:left;margin-right:auto;margin-left:14px}
html.lay-top .lhead h1{font-size:20px!important;line-height:1.2!important;margin:0!important}
html.lay-top .lhead .eyebrow{display:none!important}
html.lay-top .lhead .back,html.lay-top .lhead .theme{padding:4px 10px!important}
html.lay-top .lhead .mode button{padding:4px 12px!important;font-size:13px!important}
html.lay-top .lhead .ml{display:none!important}
/* цель — одна строка (полностью — по наведению), шаги — одной лентой */
html.lay-top .lstrip{padding:4px 10px!important;margin-bottom:6px!important}
html.lay-top main.player{gap:8px!important}
html.lay-top .lstrip .srow{gap:10px!important;align-items:center}
html.lay-top .lstrip p.goal{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0!important;font-size:14px!important;flex:1 1 0;min-width:0;cursor:help}
html.lay-top .lstrip p.goal:hover{white-space:normal}
html.lay-top .lstrip .legend span{display:none!important}
html.lay-top .lstrip .legend{padding:0!important;border:0!important}
html.lay-top .lstrip #xl-btn{padding:2px 10px!important;font-size:13px!important}
html.lay-top nav.steps.strip{padding:4px 6px!important;margin-top:4px!important}
html.lay-top nav.steps ol{flex-wrap:nowrap!important;overflow-x:auto;gap:6px!important;padding-bottom:2px}
html.lay-top nav.steps li{flex:none}
html.lay-top nav.steps button{font-size:13px!important;padding:3px 10px 3px 4px!important;white-space:nowrap}
}
.laysw{margin-left:auto;border:1.5px solid var(--line,#cfd8d3);background:transparent;border-radius:9px;padding:3px 10px;font:600 13px inherit;font-family:inherit;color:var(--ink,#18211c);cursor:pointer}
@media (max-width:760px){.laysw{display:none}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  function apply() { document.documentElement.classList.toggle("lay-top", top); const b = document.querySelector(".laysw"); if (b) b.textContent = top ? T("⇥ Панель справа", "⇥ Панель праворуч") : T("⇡ Панель сверху", "⇡ Панель зверху");
    setTimeout(() => dispatchEvent(new Event("resize")), 30); }
  function mount() { const bar = document.querySelector(".stbar") || document.querySelector(".sbar"); if (!bar || bar.querySelector(".laysw")) return;
    const b = document.createElement("button"); b.className = "laysw"; b.type = "button"; b.onclick = () => { top = !top; try { localStorage.setItem(KEY, top ? "1" : "0"); } catch (e) {} apply(); };
    bar.appendChild(b); apply(); }
  apply(); setInterval(mount, 700);
})();
