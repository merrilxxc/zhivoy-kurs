// Мост между окном урока и программой: прогресс из файла в «Документах» и обратно.
const { contextBridge, ipcRenderer } = require("electron");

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
});

// 3) в программе прогресс сохраняется сам: прячем «Сохранить в файл / код» из браузерной версии
const RU = /Прогресс хранится в этом браузере\.?/, UA = /Прогрес зберігається в цьому браузері\.?/;
function tidy(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n; while ((n = w.nextNode())) {
    if (RU.test(n.nodeValue) || UA.test(n.nodeValue)) {
      n.nodeValue = n.nodeValue.replace(RU, "Прогресс сохраняется сам — в папке «Документы\\Живой курс».").replace(UA, "Прогрес зберігається сам — у теці «Документи\\Живой курс».");
    }
  }
}
window.addEventListener("DOMContentLoaded", () => {
  document.documentElement.classList.add("in-app");
  const st = document.createElement("style");
  st.textContent = ".in-app #bk, .in-app .fsbar { display: none !important; }";
  document.head.appendChild(st);
  tidy(document.body);
  new MutationObserver((ms) => { for (const m of ms) for (const x of m.addedNodes) if (x.nodeType === 1) tidy(x); }).observe(document.body, { childList: true, subtree: true });
});
