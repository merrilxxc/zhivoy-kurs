// Собирает версию для телефона и браузера (PWA) в папку web/ для GitHub Pages.
// Запуск: node tools/build_web.js   (берёт уроки из course/, их кладёт prepare.js)
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "web"), C = path.join(ROOT, "course");
const VER = require(path.join(ROOT, "package.json")).version;
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, "fonts"), { recursive: true });

const COURSES = [
  { id: "ru", file: "Живой курс Таблиц.html", t: "Google Таблицы и Excel", lg: "RU", d: "20 уроков на русском языке, с озвучкой", go: "Открыть →", ic: "📊" },
  { id: "ua", file: "Живий курс Таблиць.html", t: "Google Таблиці та Excel", lg: "UA", d: "Той самий курс українською: 20 уроків, з озвученням", go: "Відкрити →", ic: "📊" },
  { id: "word", file: "Живой курс Word.html", t: "Word для новичка", lg: "RU", d: "12 уроков: текст, оформление, списки, таблицы, экзамены", go: "Открыть →", ic: "📝" },
  { id: "wordua", file: "Живий курс Word.html", t: "Word для початківців", lg: "UA", d: "Той самий курс Word українською: 12 уроків", go: "Відкрити →", ic: "📝" },
];
const enc = (f) => encodeURIComponent(f);
const files = ["index.html", "manifest.webmanifest", "fonts.css", "icon-192.png", "icon-512.png", "icon-maskable.png"];

for (const f of ["icon-192.png", "icon-512.png", "icon-maskable.png"]) fs.copyFileSync(path.join(ROOT, "build", f), path.join(OUT, f));
fs.copyFileSync(path.join(C, "fonts.css"), path.join(OUT, "fonts.css"));
for (const f of fs.readdirSync(path.join(C, "fonts"))) { fs.copyFileSync(path.join(C, "fonts", f), path.join(OUT, "fonts", f)); files.push("fonts/" + f); }
for (const f of fs.readdirSync(C).filter((f) => /^voice-.*\.js$/.test(f))) { fs.copyFileSync(path.join(C, f), path.join(OUT, f)); files.push(f); }
// режим «По шагам»: скрипт — в офлайн-кэш, картинки грузятся по мере просмотра
fs.copyFileSync(path.join(C, "steps.js"), path.join(OUT, "steps.js")); files.push("steps.js");
fs.copyFileSync(path.join(C, "layout.js"), path.join(OUT, "layout.js")); files.push("layout.js");
if (fs.existsSync(path.join(C, "steps"))) fs.cpSync(path.join(C, "steps"), path.join(OUT, "steps"), { recursive: true });
// видео не кладём в офлайн-кэш: телефоны (особенно iPhone) хотят отдавать видео кусками, кэш это ломает
for (const f of fs.readdirSync(C).filter((f) => /^intro-.*\.mp4$/.test(f))) fs.copyFileSync(path.join(C, f), path.join(OUT, f));

// в каждую страницу курса: манифест, иконка, кнопка «Все курсы», регистрация офлайн-режима
const HEAD = `<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#188038"><link rel="apple-touch-icon" href="icon-192.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">`;
const TAIL = `<a href="./" id="pwa-home" title="Все курсы" style="position:fixed;left:8px;bottom:8px;z-index:9999;background:#188038;color:#fff;border-radius:20px;padding:6px 12px;font:600 14px/1.2 system-ui,sans-serif;text-decoration:none;opacity:.85;box-shadow:0 2px 8px rgba(0,0,0,.25)">☰ Курсы</a>
<script>if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js");if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();</script>`;
for (const c of COURSES) {
  let s = fs.readFileSync(path.join(C, c.file), "utf8");
  s = s.includes("</head>") ? s.replace("</head>", HEAD + "\n</head>") : HEAD + s;
  s = s.includes("</body>") ? s.replace("</body>", TAIL + "\n</body>") : s + TAIL;
  fs.writeFileSync(path.join(OUT, c.file), s); files.push(enc(c.file));
}

fs.writeFileSync(path.join(OUT, "manifest.webmanifest"), JSON.stringify({
  name: "Живой курс", short_name: "Живой курс", description: "Живые уроки: Google Таблицы, Excel и Word",
  start_url: "./", scope: "./", display: "standalone", background_color: "#f6f8fa", theme_color: "#188038", lang: "ru",
  icons: [{ src: "icon-192.png", sizes: "192x192", type: "image/png" }, { src: "icon-512.png", sizes: "512x512", type: "image/png" }, { src: "icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
}, null, 1));

const cards = COURSES.map((c) => `<a class="card" href="${enc(c.file)}"><span class="ic">${c.ic}</span><span class="t">${c.t} <span class="lg">${c.lg}</span></span><span class="d">${c.d}</span><span class="go">${c.go}</span></a>`).join("\n    ");
fs.writeFileSync(path.join(OUT, "index.html"), `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Живой курс</title>${HEAD}<link rel="icon" href="icon-192.png">
<style>
  :root { --g:#188038; --bg:#f6f8fa; --ink:#1f2328; --mut:#59636e; }
  * { box-sizing: border-box; }
  body { margin:0; font: 16px/1.45 system-ui, "Segoe UI", Inter, Arial, sans-serif; background: var(--bg); color: var(--ink); min-height: 100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; padding: 24px 16px; }
  h1 { font-size: 30px; margin: 0 0 6px; text-align:center; }
  p.sub { color: var(--mut); margin: 0 0 24px; font-size: 17px; text-align:center; }
  .grid { display:grid; grid-template-columns: repeat(2, minmax(260px, 340px)); gap: 16px; width:100%; justify-content:center; }
  a.card { text-decoration:none; color:inherit; background:#fff; border:2px solid #d0d7de; border-radius: 18px; padding: 22px 20px; display:flex; flex-direction:column; gap:8px; }
  a.card:hover, a.card:focus-visible { border-color: var(--g); }
  .ic { font-size: 40px; } .t { font-size: 20px; font-weight: 700; } .d { color: var(--mut); font-size: 15px; } .go { color: var(--g); font-weight: 700; }
  .lg { display:inline-block; margin-left:6px; padding:1px 8px; border-radius:8px; background:#e6f4ea; color:var(--g); font-size:14px; font-weight:700; vertical-align:2px; }
  .inst { margin-top: 22px; max-width: 640px; background:#fff; border:1px dashed #d0d7de; border-radius:14px; padding:14px 18px; color: var(--mut); font-size: 15px; }
  .inst b { color: var(--ink); } #btn-inst { display:none; margin-top:8px; background:var(--g); color:#fff; border:0; border-radius:10px; padding:10px 16px; font-size:16px; font-weight:700; }
  button.intro { cursor: pointer; margin: -8px 0 20px; padding: 10px 20px; border-radius: 999px; background: #fff3e0; color: #b45309; font: 700 16px system-ui, sans-serif; border: 2px solid #fbbf24; }
  button.intro span { font-weight: 500; }
  #vmodal { position: fixed; inset: 0; background: rgba(0,0,0,.8); display: none; align-items: center; justify-content: center; z-index: 50; padding: 12px; }
  #vmodal.on { display: flex; } #vmodal .box { position: relative; width: min(1100px, 100%); }
  #vmodal .vbar { text-align: center; margin-top: 14px; }
  #vmodal .vbar button { cursor: pointer; background: #fff; color: #1f2328; border: 0; border-radius: 999px; padding: 10px 22px; font: 700 16px system-ui, "Segoe UI", sans-serif; }
  #vmodal video { width: 100%; border-radius: 10px; background: #000; display: block; }
  #vmodal .x { position: absolute; top: -42px; right: 0; background: none; border: 0; color: #fff; font-size: 28px; cursor: pointer; }
  footer { margin-top: 18px; color: var(--mut); font-size: 13px; text-align:center; }
  @media (max-width: 900px) { .grid { grid-template-columns: 1fr; max-width: 460px; } }
  @media (display-mode: standalone) { .inst { display:none; } }
</style></head>
<body>
  <h1>Живой курс</h1>
  <p class="sub">Выберите курс. Прогресс сохраняется на этом устройстве сам.</p>
  <button class="intro" id="intro-b">▶ Как пользоваться <span>· 1,5 минуты</span></button>
  <div class="grid">
    ${cards}
  </div>
  <div class="inst" id="inst"><b>Поставить как приложение:</b><br>
    Android (Chrome): меню ⋮ → «Добавить на главный экран» или «Установить приложение».<br>
    iPhone (Safari): кнопка «Поделиться» □↑ → «На экран "Домой"».<br>
    Компьютер с Windows: удобнее <a href="https://github.com/merrilxxc/zhivoy-kurs/releases/latest/download/Zhivoy-kurs-Setup.exe">программа для Windows</a>.
    <br><button id="btn-inst">Установить приложение</button></div>
  <footer>Версия ${VER} · Бесплатно. Автор: Михайло Лижин, CC BY 4.0</footer>
<div id="vmodal"><div class="box"><button class="x" id="vx" aria-label="Закрыть">✕</button><video id="vid" src="intro-ru.mp4" controls playsinline preload="none"></video><div class="vbar"><button id="vclose">✕ Закрыть видео</button></div></div></div>
<script>
  const vm = document.getElementById("vmodal"), vid = document.getElementById("vid");
  const closeV = () => { vid.pause(); vm.classList.remove("on"); };
  document.getElementById("intro-b").onclick = () => { vm.classList.add("on"); vid.currentTime = 0; vid.play().catch(() => {}); };
  document.getElementById("vx").onclick = closeV; document.getElementById("vclose").onclick = closeV; vm.onclick = (e) => { if (e.target === vm) closeV(); }; 
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  let ev = null; const b = document.getElementById("btn-inst");
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ev = e; b.style.display = "inline-block"; });
  b.onclick = async () => { if (!ev) return; ev.prompt(); await ev.userChoice; ev = null; b.style.display = "none"; };
</script>
</body></html>
`);

// офлайн-режим: всё кладётся в кэш при первом открытии; новая версия = новый кэш
fs.writeFileSync(path.join(OUT, "sw.js"), `const V = "kurs-${VER}-${Date.now()}";
const FILES = ${JSON.stringify(["./", ...files])};
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin || /\.mp4$/.test(new URL(e.request.url).pathname)) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
`);
fs.writeFileSync(path.join(OUT, ".nojekyll"), "");
console.log("web/ готово:", files.length + 1, "файлов, версия", VER);
