// Снимает карточки «По шагам»: на каждую подсказку-пузырь демо — кадр окна программы с оранжевой рамкой + итоговый кадр.
// node cap.js <файл.html> <курс-id> <режим g|x> <уроки через запятую|all> <OUT>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [FILE, CID, MODE, ONLY, OUT] = process.argv.slice(2); const SPEED = 2;
const RUF = { SUM:"СУММ", AVERAGE:"СРЗНАЧ", MAX:"МАКС", MIN:"МИН", COUNT:"СЧЁТ", COUNTA:"СЧЁТЗ", COUNTIF:"СЧЁТЕСЛИ", COUNTIFS:"СЧЁТЕСЛИМН",
  SUMIF:"СУММЕСЛИ", SUMIFS:"СУММЕСЛИМН", AVERAGEIFS:"СРЗНАЧЕСЛИМН", VLOOKUP:"ВПР", IFERROR:"ЕСЛИОШИБКА", IF:"ЕСЛИ",
  IFS:"ЕСЛИМН", LARGE:"НАИБОЛЬШИЙ", INDEX:"ИНДЕКС", MATCH:"ПОИСКПОЗ", XLOOKUP:"ПРОСМОТРX", NETWORKDAYS:"ЧИСТРАБДНИ", WEEKDAY:"ДЕНЬНЕД",
  EOMONTH:"КОНМЕСЯЦА", MONTH:"МЕСЯЦ", YEAR:"ГОД", DATE:"ДАТА", TODAY:"СЕГОДНЯ", DATEDIF:"РАЗНДАТ", TRIM:"СЖПРОБЕЛЫ",
  PROPER:"ПРОПНАЧ", UPPER:"ПРОПИСН", LOWER:"СТРОЧН", LEFT:"ЛЕВСИМВ", MID:"ПСТР", RIGHT:"ПРАВСИМВ", LEN:"ДЛСТР", TEXTJOIN:"ОБЪЕДИНИТЬ",
  CONCATENATE:"СЦЕПИТЬ", MOD:"ОСТАТ", ROUND:"ОКРУГЛ", UNIQUE:"УНИК", FILTER:"ФИЛЬТР", SORT:"СОРТ" };
const RUB = {}; for (const k in RUF) RUB[RUF[k]] = k;
// Подписи: «SUM / СУММ» (только русский курс Таблиц), какая именно скобка
function fixCap(t) { if (!t) return t; let s = t;
  if (CID === 'ru') s = s.replace(/(^|[^A-Za-zА-ЯЁа-яё])([A-Z]{2,}|[А-ЯЁ]{2,}X?)(?![A-Za-zА-ЯЁа-яё])/g, (m, a, w) => { const en = RUF[w] ? w : RUB[w]; if (!en || /\//.test(s.slice(0, 0))) return m; return a + en + ' / ' + RUF[en]; });
  s = s.replace(/открываем скобку/gi, 'открываем круглую скобку «(»').replace(/^Закрываем скобку$/i, 'Закрываем круглую скобку «)»').replace(/закриваємо дужку/gi, m => m + ' «)»').replace(/відкриваємо дужку/gi, m => m + ' «(»');
  return s; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light' });
  await p.goto('file://' + FILE); await p.waitForTimeout(400);
  await p.evaluate(m => { window.__kurs.mode(m); window.__kurs.voice(false); }, MODE);
  let LS = await p.evaluate(() => window.__kurs.LESSONS.filter(l => !l.virt).map(l => ({ id: l.id, steps: l.steps.map(s => ({ t: s.t, recap: !!s.recap, run: !!(s.run && s.run.length) })) })));
  if (ONLY !== 'all') LS = LS.filter(l => ONLY.split(',').includes(l.id));
  const dir = path.join(OUT, CID, MODE); fs.mkdirSync(dir, { recursive: true });
  const index = fs.existsSync(path.join(OUT, CID + '.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, CID + '.json'))) : {};
  await p.addStyleTag({ content: `.stcard-frame{position:absolute;z-index:19;border:3px solid #ff8a00;border-radius:7px;box-shadow:0 0 0 3px rgba(255,138,0,.25);pointer-events:none}
.stcard-frame.ok{border-color:#1e9e4a;box-shadow:0 0 0 3px rgba(30,158,74,.25)}
.stcard-ul{position:absolute;z-index:19;height:0;border-bottom:3px solid #ff8a00;pointer-events:none}
.stcard-tag{position:absolute;z-index:23;background:#ff8a00;color:#fff;font:700 13px/1.2 system-ui,sans-serif;padding:3px 8px;border-radius:6px;white-space:nowrap;pointer-events:none}
.stcard-lab{position:absolute;z-index:23;max-width:330px;background:#141c2e;border:2.5px solid #ff8a00;color:#fff;font:600 16px/1.35 system-ui,sans-serif;padding:8px 12px;border-radius:11px;box-shadow:0 6px 16px rgba(0,0,0,.28);pointer-events:none}
#sub{visibility:hidden} .bubble{display:none!important} table.sh td.tgt{outline:none!important} td.tgt::after,td.tgt::before{display:none!important}` });
  await p.evaluate(() => { setInterval(() => { const e = document.getElementById('editbox'), st = document.getElementById('stage'); if (e && !e.hidden && st) { const r = e.getBoundingClientRect(), sr = st.getBoundingClientRect(); window.__lastEdit = { l: r.left - sr.left, t: r.top - sr.top, w: r.width, h: r.height }; } }, 60); });
  for (const L of LS) for (let i = 0; i < (process.env.N ? +process.env.N : L.steps.length); i++) { console.log("step", L.id, i);
    const S = L.steps[i]; if (S.recap || !S.run) continue;
    try {
    await p.evaluate(([id, i]) => window.__kurs.open(id, i + 1), [L.id, i]); await p.waitForTimeout(150);
    await p.evaluate(s => { window.__kurs.speed(s); window.__ev = []; window.__snap = null; let lb = ''; const capAt = [], done = {};
      const snap = (ix, t) => { if (ix < 0 || done[ix] || window.__snap || !window.__kurs.playing()) return; done[ix] = 1; window.__snap = { c: window.__ev[ix], t }; document.getElementById('play').click(); };
      const CU = () => document.getElementById('cursor'); let lastT = CU() ? CU().style.transform : '', restAt = performance.now();
      const chk = () => { const bb = document.getElementById('bubble'); const tb = bb ? bb.textContent.trim() : '';
        if (tb && tb !== lb) { lb = tb; const k = window.__ev.length; if (k > 0) snap(k - 1, lastT); window.__ev.push(tb); capAt.push(performance.now()); } };
      if (window.__mo) window.__mo.disconnect(); window.__mo = new MutationObserver(chk); window.__mo.observe(document.getElementById('ov'), { subtree: true, childList: true, characterData: true });
      // где курсор стоял до начала следующего движения: на снимке возвращаем его туда (после паузы движок успевает сдвинуть курсор)
      if (window.__ci) clearInterval(window.__ci);
      window.__ci = setInterval(() => { const cur = CU(); if (!cur) return; const t = cur.style.transform; if (t === lastT) return; const now = performance.now(); const k = window.__ev.length - 1;
        lastT = t; restAt = now; }, 15); }, SPEED);
    await p.evaluate(() => { window.__kurs.play(); });
    const cards = [];
    const shot = async (cap, isLast) => { cap = fixCap(cap);
      const k = cards.length + 1; const f = `${L.id}-${i + 1}-${k}.webp`;
      const meta = await p.evaluate(([cap, last]) => {
        const st = document.getElementById('stage'), c = document.getElementById('cursor'); if (!st) return {};
        const sr = st.getBoundingClientRect(); const P = r => ({ l: +(100 * r.l / sr.width).toFixed(2), t: +(100 * r.t / sr.height).toFixed(2), w: +(100 * r.w / sr.width).toFixed(2), h: +(100 * r.h / sr.height).toFixed(2) });
        const rel = el => { const r = el.getBoundingClientRect(); return { l: r.left - sr.left, t: r.top - sr.top, w: r.width, h: r.height }; };
        const eb = document.getElementById('editbox'); const editing = eb && !eb.hidden;
        let tgt = null, ok = false;
        if (editing) { tgt = rel(eb); ok = true; }
        else if ((last || /Enter|Жм[её]м|Натиска|Tab/.test(cap || '')) && window.__lastEdit && !/рядк[уіо]? формул|строк[еау]? формул/i.test(cap || '')) { tgt = window.__lastEdit; ok = true; }
        else {
          // 1) элемент интерфейса под курсором (кнопка, меню, поле адреса, строка формул); 2) ячейка из подписи; 3) ячейка под курсором
          let ui = null, cell = null;
          if (c) { const cr = c.getBoundingClientRect(); const els = document.elementsFromPoint(cr.left + 5, cr.top + 5).filter(e => !e.closest('.cursor,.bubble,.keys,.ripple') && st.contains(e));
            for (const e of els) { const u = e.closest('button,[data-tool],[data-menu],[data-it],[data-tab],.tab,.dropdown > div,.panel button,.panel label,.panel select,.panel input,#ftext,#addr,.addr,li,.chip,th'); if (u) { ui = u; break; } const td = e.closest('td'); if (td) { cell = td; break; } } }
          const okSize = el => { const r = rel(el); return r.h < sr.height * 0.5 && (r.w < sr.width * 0.6 || el.id === 'ftext') ? r : null; };
          const refm = cap ? /(^|[^A-Za-z])([A-Z]{1,2}\d{1,3})(?::([A-Z]{1,2}\d{1,3}))?(?![\w])/.exec(cap.replace(/(жм[её]м|нажм[её]м|натискаємо|тиснемо)\s+[A-Z]\d+/gi, '')) : null;
          const kw = cap || ''; const byId = id => { const e = document.getElementById(id); return e ? rel(e) : null; };
          if (/рядк[уіо]? формул|строк[еау]? формул/i.test(kw)) { const fb = st.querySelector('.fbar'); if (fb) tgt = rel(fb); }
          else if (/^(Это|Це) меню|^(Это|Це) кнопки|кнопки для частых|кнопки для частих/i.test(kw)) tgt = byId(/меню/i.test(kw) ? 'menubar' : 'toolbar');
          else if (/вкладк/i.test(kw) && !ui) tgt = byId('tabs');
          if (!tgt && ui) tgt = okSize(ui);
          if (!tgt && refm) { const a = document.querySelector(`#gridwrap td[data-ref="${refm[2]}"]`), z = refm[3] ? document.querySelector(`#gridwrap td[data-ref="${refm[3]}"]`) : a;
            if (a && z) { const ra = a.getBoundingClientRect(), rz = z.getBoundingClientRect(); const L = Math.min(ra.left, rz.left), T = Math.min(ra.top, rz.top), R = Math.max(ra.right, rz.right), B = Math.max(ra.bottom, rz.bottom); tgt = { l: L - sr.left, t: T - sr.top, w: R - L, h: B - T }; } }
          if (!tgt && cell) tgt = okSize(cell);
        }
        const out = {}; if (tgt) { out.b = P(tgt); if (ok) out.ok = 1;
          // для самопроверки: какая ячейка под рамкой и какая в поле адреса
          const cx = sr.left + tgt.l + tgt.w / 2, cy = sr.top + tgt.t + tgt.h / 2; const td = document.elementsFromPoint(cx, cy).map(e => e.closest && e.closest('td[data-ref]')).find(Boolean); if (td) out.bc = td.dataset.ref;
          const ad = document.getElementById('addr'); if (ad) out.ad = ad.textContent.trim(); }
        const ft = document.getElementById('ftext'); const fxt = ft ? ft.textContent.trim() : '';
        if (ft && ok && fxt.startsWith('=')) { const rg = document.createRange(); rg.selectNodeContents(ft); const rr = rg.getBoundingClientRect(); if (rr.width > 4) { out.u = P({ l: rr.left - sr.left, t: rr.top - sr.top, w: rr.width, h: rr.height }); out.fx = fxt; } }
        return out;
      }, [cap, !!isLast]);
      const png = await (await p.$('#stage')).screenshot({ type: 'png' });
      fs.writeFileSync(path.join(require('os').tmpdir(), 'steps_' + process.pid + '.png'), png); require('child_process').execFileSync('cwebp', ['-quiet', '-q', '80', '-resize', '1600', '0', path.join(require('os').tmpdir(), 'steps_' + process.pid + '.png'), '-o', path.join(dir, f)]);
      cards.push(Object.assign({ f, c: cap }, meta));
    };
    const t0 = Date.now();
    while (Date.now() - t0 < 90000) {
      const sn = await p.evaluate(() => window.__snap);
      if (sn) { await sleep(500); const keep = await p.evaluate(t => { const c = document.getElementById('cursor'); const now = c.style.transform; if (t) { c.style.transitionDuration = '0ms'; c.style.transform = t; } return now; }, sn.t); await sleep(60); await shot(sn.c); await p.evaluate(t => { const c = document.getElementById('cursor'); c.style.transitionDuration = '0ms'; c.style.transform = t; }, keep); await p.evaluate(() => { window.__snap = null; document.getElementById('play').click(); }); continue; }
      if (!(await p.evaluate(() => window.__kurs.playing()))) break; await sleep(50);
    }
    await sleep(400); const lastC = await p.evaluate(() => window.__ev[window.__ev.length - 1] || null);
    await shot(lastC, true);
    index[MODE] = index[MODE] || {}; index[MODE][L.id + '-' + (i + 1)] = cards;
    console.log(MODE, L.id, i + 1, cards.length);
    } catch (e) { console.log('ERRSTEP', L.id, i + 1, e.message.slice(0, 200)); try { await p.goto('file://' + FILE); await p.waitForTimeout(400); await p.evaluate(m => { window.__kurs.mode(m); window.__kurs.voice(false); }, MODE); } catch (e2) {} }
    fs.writeFileSync(path.join(OUT, CID + '.json'), JSON.stringify(index));
  }
  fs.writeFileSync(path.join(OUT, CID + '.json'), JSON.stringify(index));
  await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
