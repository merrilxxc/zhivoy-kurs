// Мост между окном урока и программой: прогресс из файла в «Документах» и обратно.
const { contextBridge, ipcRenderer, webFrame } = require("electron");

// 1) до запуска уроков кладём сохранённый прогресс в хранилище окна
let last = "";
try {
  const saved = ipcRenderer.sendSync("kurs:load") || {};
  for (const [k, v] of Object.entries(saved)) {
    if (typeof v === "string" && !k.startsWith("app-")) localStorage.setItem(k, v);
  }
} catch (e) {}

function dump() { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; }
last = JSON.stringify(dump());

// 2) раз в секунду смотрим, изменилось ли что-то, и отправляем в файл
setInterval(() => {
  try { const d = dump(); const t = JSON.stringify(d); if (t !== last) { last = t; ipcRenderer.send("kurs:save", d); } } catch (e) {}
}, 1000);

const info = ipcRenderer.sendSync("kurs:info") || {};
contextBridge.exposeInMainWorld("kursApp", {
  version: info.version, folder: info.folder,
  open: (id) => ipcRenderer.send("kurs:open", id),
  home: () => ipcRenderer.send("kurs:home"),
  saveFile: (name, bytes) => ipcRenderer.invoke("kurs:savefile", String(name || ""), bytes),
});

// 4) скачивания из уроков (<a download> c blob:/data:) — сохраняем сами с правильным именем.
// Браузерный способ в программе теряет имя файла, поэтому перехватываем его в странице.
webFrame.executeJavaScript(`(() => {
  const ok = (a) => a && a.hasAttribute && a.hasAttribute("download") && /^(blob|data):/.test(a.href || "");
  const save = (a) => { const name = a.getAttribute("download") || "файл"; const pr = fetch(a.href);
    pr.then(r => r.arrayBuffer()).then(b => window.kursApp.saveFile(name, new Uint8Array(b))).catch(e => console.error("download", e)); };
  const orig = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (ok(this) && window.kursApp) { save(this); return; } return orig.call(this); };
  document.addEventListener("click", (e) => { const a = e.target && e.target.closest && e.target.closest("a[download]"); if (ok(a)) { e.preventDefault(); save(a); } }, true);
})()`);

// 3) в программе прогресс сохраняется сам: на всякий случай прячем «Сохранить в файл / код» из браузерной версии
window.addEventListener("DOMContentLoaded", () => {
  document.documentElement.classList.add("in-app");
  const st = document.createElement("style");
  st.textContent = ".in-app #bk, .in-app .fsbar { display: none !important; }";
  document.head.appendChild(st);
});
