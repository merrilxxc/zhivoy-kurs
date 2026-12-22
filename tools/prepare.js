// Берёт свежую сборку уроков и кладёт в course/, а шрифты скачивает внутрь программы,
// чтобы курс выглядел одинаково и без интернета.
// Запуск: node tools/prepare.js "<папка с готовыми HTML и voice-*.js>"
const fs = require("fs"), path = require("path"), https = require("https");
const SRC = process.argv[2]; const OUT = path.join(__dirname, "..", "course");
if (!SRC) { console.error("укажите папку со сборкой"); process.exit(1); }
const FILES = ["Живой курс Таблиц.html", "Живий курс Таблиць.html", "Живой курс Word.html", "Живий курс Word.html", "voice-ru.js", "voice-ua.js", "voice-word.js"];
const get = (u, bin) => new Promise((ok, no) => https.get(u, { headers: { "User-Agent": "Mozilla/5.0 Chrome/120" } }, (r) => {
  if (r.statusCode >= 300 && r.headers.location) return get(r.headers.location, bin).then(ok, no);
  const ch = []; r.on("data", (c) => ch.push(c)); r.on("end", () => ok(bin ? Buffer.concat(ch) : Buffer.concat(ch).toString()));
}).on("error", no));
(async () => {
  fs.mkdirSync(path.join(OUT, "fonts"), { recursive: true });
  for (const f of FILES) { const p = path.join(SRC, f); if (fs.existsSync(p)) fs.copyFileSync(p, path.join(OUT, f)); else console.warn("нет файла", f); }
  const html = FILES.filter((f) => f.endsWith(".html")).map((f) => path.join(OUT, f)).filter(fs.existsSync);
  const links = new Set(); for (const h of html) for (const m of fs.readFileSync(h, "utf8").matchAll(/<link rel="stylesheet" href="(https:\/\/fonts\.googleapis\.com\/[^"]+)">/g)) links.add(m[1].replace(/&amp;/g, "&"));
  let css = "";
  for (const u of links) {
    let c = await get(u); const urls = [...new Set([...c.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]))];
    for (const fu of urls) { const name = fu.split("/").slice(-2).join("_"); const dst = path.join(OUT, "fonts", name); if (!fs.existsSync(dst)) fs.writeFileSync(dst, await get(fu, true)); c = c.split(fu).join("fonts/" + name); }
    css += c + "\n";
  }
  fs.writeFileSync(path.join(OUT, "fonts.css"), css);
  for (const h of html) {
    let s = fs.readFileSync(h, "utf8");
    s = s.replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n?/g, "").replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/[^"]+">/g, '<link rel="stylesheet" href="fonts.css">');
    // режим «По шагам» (картинки): course/steps.js + course/steps/<id>.js — их делает tools/steps_capture.js
    const CID = { "Живой курс Таблиц.html": "ru", "Живий курс Таблиць.html": "ua", "Живой курс Word.html": "word", "Живий курс Word.html": "wordua" }[path.basename(h)];
    if (CID && !s.includes('src="steps.js"')) s = s.replace("</body>", `<script src="steps.js" data-cid="${CID}"></script>\n</body>`);
    if (!s.includes('src="layout.js"')) s = s.replace("</body>", `<script src="layout.js"></script>\n</body>`);
    fs.writeFileSync(h, s);
  }
  console.log("готово:", html.length, "курса,", fs.readdirSync(path.join(OUT, "fonts")).length, "файлов шрифтов");
})().catch((e) => { console.error(e); process.exit(1); });
