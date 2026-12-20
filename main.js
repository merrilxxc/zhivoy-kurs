// Живой курс — программа для Windows.
// Показывает готовые HTML-уроки из папки course/, сам сохраняет прогресс
// в «Документы\Живой курс\прогресс.json» и сам проверяет обновления на GitHub.
const { app, BrowserWindow, Menu, ipcMain, shell, dialog } = require("electron");
const path = require("path");
const fs = require("fs");

const COURSES = [
  { id: "ru", file: "Живой курс Таблиц.html", title: "Google Таблицы и Excel (рус.)" },
  { id: "ua", file: "Живий курс Таблиць.html", title: "Google Таблиці та Excel (укр.)" },
  { id: "word", file: "Живой курс Word.html", title: "Word для новичка (рус.)" },
  { id: "wordua", file: "Живий курс Word.html", title: "Word для початківців (укр.)" },
];

// ---------- прогресс в «Документах» ----------
const DIR = path.join(app.getPath("documents"), "Живой курс");
const FILE = path.join(DIR, "прогресс.json");
let saved = {};          // что лежит в файле: { ключ localStorage: значение }
let lastText = "";

function loadFile() {
  try {
    const o = JSON.parse(fs.readFileSync(FILE, "utf8"));
    if (o && typeof o.data === "object") saved = o.data;
  } catch (e) {
    // нет файла или он битый — пробуем запасную копию
    try { const o = JSON.parse(fs.readFileSync(FILE + ".bak", "utf8")); if (o && o.data) saved = o.data; } catch (e2) {}
  }
  lastText = JSON.stringify(saved);
}

function writeFile(data) {
  const txt = JSON.stringify(data);
  if (txt === lastText) return;
  try {
    fs.mkdirSync(DIR, { recursive: true });
    const body = JSON.stringify({ programma: "Живой курс", versiya: app.getVersion(), sohraneno: new Date().toLocaleString("ru-RU"), data }, null, 1);
    const tmp = FILE + ".tmp";
    fs.writeFileSync(tmp, body, "utf8");
    if (fs.existsSync(FILE)) { try { fs.copyFileSync(FILE, FILE + ".bak"); } catch (e) {} }
    fs.renameSync(tmp, FILE);
    saved = data; lastText = txt;
  } catch (e) { console.error("save failed", e); }
}

// окно отдаёт сохранённое при старте (до запуска уроков)
ipcMain.on("kurs:load", (e) => { e.returnValue = saved; });
// окно присылает свежий прогресс при каждом изменении
ipcMain.on("kurs:save", (e, data) => { if (data && typeof data === "object") writeFile(Object.assign({}, saved, data)); });
ipcMain.on("kurs:info", (e) => { e.returnValue = { folder: DIR, version: app.getVersion() }; });
ipcMain.on("kurs:open", (e, id) => openCourse(id));
ipcMain.on("kurs:home", () => openHome());

// ---------- скачивания (тренажёр .xlsx, сертификат) — сразу в «Загрузки» ----------
function freePath(name) {
  const dir = app.getPath("downloads");
  name = path.basename(String(name || "файл")).replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").slice(0, 120) || "файл";
  const ext = path.extname(name), base = path.basename(name, ext);
  let p = path.join(dir, name), n = 1;
  while (fs.existsSync(p)) p = path.join(dir, base + " (" + n++ + ")" + ext);
  return p;
}
async function announce(p) {
  if (!win || win.isDestroyed()) return;
  const r = await dialog.showMessageBox(win, { type: "info", buttons: ["Открыть", "Показать в папке", "OK"], defaultId: 0, cancelId: 2, title: "Файл сохранён", message: "Файл сохранён в «Загрузки»", detail: path.basename(p) });
  if (r.response === 0) shell.openPath(p); else if (r.response === 1) shell.showItemInFolder(p);
}
ipcMain.handle("kurs:savefile", (e, name, bytes) => {
  try { fs.mkdirSync(app.getPath("downloads"), { recursive: true }); const p = freePath(name); fs.writeFileSync(p, Buffer.from(bytes)); announce(p); return true; }
  catch (err) { dialog.showMessageBox(win, { type: "warning", message: "Не получилось сохранить файл", detail: String(err && err.message || err) }); return false; }
});

// ---------- окно ----------
let win = null;
const LAST = () => saved["app-last"];

function openCourse(id) {
  const c = COURSES.find((x) => x.id === id);
  if (!c || !win) return;
  win.loadFile(path.join(__dirname, "course", c.file));
  win.setTitle("Живой курс " + app.getVersion() + " — " + c.title);
  writeFile(Object.assign({}, saved, { "app-last": id }));
}
// масштаб: по умолчанию на шаг мельче (так весь урок влезает в экран), выбор запоминается
const ZOOM_DEFAULT = -0.5;
const zoom = () => { const z = parseFloat(saved["app-zoom"]); return isNaN(z) ? ZOOM_DEFAULT : z; };
function setZoom(z) {
  z = Math.max(-3, Math.min(3, z));
  if (win) win.webContents.setZoomLevel(z);
  writeFile(Object.assign({}, saved, { "app-zoom": String(z) }));
}
function openHome() { if (win) { win.loadFile(path.join(__dirname, "launcher.html")); win.setTitle("Живой курс " + app.getVersion()); } }

function buildMenu() {
  const tpl = [
    { label: "Курсы", submenu: [
      { label: "Все курсы (главная)", accelerator: "Alt+Home", click: openHome },
      { type: "separator" },
      ...COURSES.map((c) => ({ label: c.title, click: () => openCourse(c.id) })),
      { type: "separator" },
      { label: "Выход", role: "quit" },
    ] },
    { label: "Вид", submenu: [
      { label: "Крупнее", accelerator: "CmdOrCtrl+=", click: () => setZoom(zoom() + 0.5) },
      { label: "Мельче", accelerator: "CmdOrCtrl+-", click: () => setZoom(zoom() - 0.5) },
      { label: "Обычный размер", accelerator: "CmdOrCtrl+0", click: () => setZoom(ZOOM_DEFAULT) },
      { type: "separator" },
      { label: "Во весь экран", accelerator: "F11", role: "togglefullscreen" },
    ] },
    { label: "Справка", submenu: [
      { label: "Как пользоваться (видео, 1,5 минуты)", click: () => { if (win) win.loadFile(path.join(__dirname, "launcher.html"), { search: "intro=1" }); } },
      { type: "separator" },
      { label: "Проверить обновления", click: () => checkUpdates(true) },
      { label: "Открыть папку с прогрессом", click: () => { fs.mkdirSync(DIR, { recursive: true }); shell.openPath(DIR); } },
      { type: "separator" },
      { label: "О программе", click: () => dialog.showMessageBox(win, { type: "info", title: "О программе", message: "Живой курс " + app.getVersion(), detail: "Бесплатные живые уроки. Автор: Михайло Лижин. Лицензия CC BY 4.0.\n\nПрогресс сохраняется сам в папку:\n" + DIR } ) },
    ] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(tpl));
}

function createWindow() {
  win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 900, minHeight: 600, show: false,
    title: "Живой курс " + app.getVersion(), backgroundColor: "#ffffff",
    icon: path.join(__dirname, "build", "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: false },
  });
  win.on("page-title-updated", (e) => e.preventDefault());
  win.webContents.on("did-finish-load", () => win.webContents.setZoomLevel(zoom()));
  // Ctrl + колёсико мыши тоже меняет масштаб и запоминает его
  win.webContents.on("zoom-changed", (e, dir) => setZoom(zoom() + (dir === "in" ? 0.5 : -0.5)));
  win.once("ready-to-show", () => { win.maximize(); win.show(); });
  // при закрытии окна сначала дописываем прогресс в файл
  let flushed = false;
  win.on("close", (e) => { if (flushed) return; e.preventDefault(); flushNow().finally(() => { flushed = true; win.close(); }); });
  // ссылки наружу — в обычный браузер
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (/^https?:/.test(url)) { e.preventDefault(); shell.openExternal(url); } });
  // запасной путь для скачиваний, которые не поймал preload: тоже сразу в «Загрузки»
  win.webContents.session.on("will-download", (e, item) => {
    const p = freePath(item.getFilename());
    item.setSavePath(p);
    item.once("done", (ev, state) => { if (state === "completed") announce(p); });
  });
  // при запуске всегда главная «Живой курс» с выбором курса
  openHome();
}

// ---------- обновления через GitHub Releases ----------
let updater = null;
function checkUpdates(manual) {
  if (!app.isPackaged) { if (manual) dialog.showMessageBox(win, { message: "Проверка обновлений работает только в установленной программе." }); return; }
  try { updater = updater || require("electron-updater").autoUpdater; } catch (e) { return; }
  updater.autoDownload = true;
  updater.autoInstallOnAppQuit = true;
  updater.removeAllListeners();
  updater.on("update-available", (i) => { if (manual) dialog.showMessageBox(win, { message: "Нашлась новая версия " + i.version + ". Скачиваю, это займёт минуту-две." }); });
  updater.on("update-not-available", () => { if (manual) dialog.showMessageBox(win, { message: "У вас самая свежая версия (" + app.getVersion() + ")." }); });
  updater.on("error", (err) => { if (manual) dialog.showMessageBox(win, { type: "warning", message: "Не получилось проверить обновления. Проверьте интернет и попробуйте позже." }); });
  updater.on("update-downloaded", async (i) => {
    const r = await dialog.showMessageBox(win, {
      type: "info", buttons: ["Обновить сейчас", "Позже"], defaultId: 0, cancelId: 1,
      title: "Доступна новая версия", message: "Доступна новая версия курса: " + i.version,
      detail: "Ваш прогресс сохранится. «Обновить сейчас» — программа закроется на несколько секунд и откроется уже новой. «Позже» — обновится сама, когда вы её закроете.",
    });
    if (r.response === 0) { flushNow().then(() => { if (win) win.removeAllListeners("close"); updater.quitAndInstall(true, true); }); }
  });
  updater.checkForUpdates().catch(() => {});
}

// перед выходом забираем последний прогресс прямо из окна
function flushNow() {
  if (!win || win.isDestroyed()) return Promise.resolve();
  return win.webContents.executeJavaScript("JSON.parse(JSON.stringify(Object.assign({}, localStorage)))", true)
    .then((d) => { if (d) writeFile(Object.assign({}, saved, d)); }).catch(() => {});
}

if (!app.requestSingleInstanceLock()) { app.quit(); }
else {
  app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    loadFile();
    buildMenu();
    createWindow();
    setTimeout(() => checkUpdates(false), 8000);
    setInterval(() => checkUpdates(false), 30 * 60 * 1000);
  });
  app.on("window-all-closed", () => app.quit());
}
