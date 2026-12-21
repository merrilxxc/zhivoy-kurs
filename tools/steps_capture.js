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
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1360, height: 900 }, colorScheme: 'light' });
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
    await p.evaluate(([id, i]) => window.__kurs.open(id, i + 1), [L.id, i]); await p.waitForTimeout(150);
    await p.evaluate(s => { window.__kurs.speed(s); window.__ev = []; window.__snap = null; let lb = '';
      const chk = () => { const bb = document.getElementById('bubble'); const tb = bb ? bb.textContent.trim() : '';
        if (tb && tb !== lb) { const prev = lb; lb = tb; window.__ev.push(tb); if (prev && !window.__snap && window.__kurs.playing()) { window.__snap = { c: prev }; document.getElementById('play').click(); } } };
      if (window.__mo) window.__mo.disconnect(); window.__mo = new MutationObserver(chk); window.__mo.observe(document.getElementById('ov'), { subtree: true, childList: true, characterData: true }); }, SPEED);
    await p.evaluate(() => { window.__kurs.play(); });
    const cards = [];
    const shot = async (cap, isLast) => { cap = fixCap(cap);
      const k = cards.length + 1; const f = `${L.id}-${i + 1}-${k}.webp`;
      await p.evaluate(([cap, last]) => {
        const st = document.getElementById('stage'), ov = document.getElementById('ov'), c = document.getElementById('cursor'); if (!st || !ov) return;
        const sr = st.getBoundingClientRect(), z = st.offsetWidth / sr.width; const W = st.offsetWidth, H = st.offsetHeight;
        const add = (cls, r, pad) => { const d = document.createElement('div'); d.className = cls; d.style.left = (r.l * z - pad) + 'px'; d.style.top = (r.t * z - pad) + 'px'; d.style.width = (r.w * z + pad * 2 - 6) + 'px'; d.style.height = (r.h * z + pad * 2 - 6) + 'px'; ov.appendChild(d); return d; };
        const rel = el => { const r = el.getBoundingClientRect(); return { l: r.left - sr.left, t: r.top - sr.top, w: r.width, h: r.height }; };
        const eb = document.getElementById('editbox'); const editing = eb && !eb.hidden;
        let tgt = null, ok = false;
        if (editing) { tgt = rel(eb); ok = true; }
        else if ((last || /Enter|Жм[её]м|Натиска|Tab/.test(cap || '')) && window.__lastEdit) { tgt = window.__lastEdit; ok = true; }
        else if (c) { const cr = c.getBoundingClientRect(); const els = document.elementsFromPoint(cr.left + 5, cr.top + 5).filter(e => !e.closest('.cursor,.bubble,.keys,.ripple') && st.contains(e));
          let el = null; for (const e of els) { el = e.closest('td,th,button,[data-tool],[data-menu],[data-it],[data-tab],.tab,.dropdown > div,.panel button,.panel label,.panel select,.panel input,#ftext,#addr,li,.chip'); if (el) break; }
          if (el) { const r = rel(el); if (r.w < sr.width * 0.6 && r.h < sr.height * 0.5) tgt = r; } }
        if (tgt) add('stcard-frame' + (ok ? ' ok' : ''), tgt, 5);
        // строка формул: подчеркнуть текст формулы и подписать
        const ft = document.getElementById('ftext'); if (ft && ok && ft.textContent.trim().startsWith('=')) { const rg = document.createRange(); rg.selectNodeContents(ft); const rr = rg.getBoundingClientRect();
          if (rr.width > 4) { const r = { l: rr.left - sr.left, t: rr.top - sr.top, w: rr.width, h: rr.height }; const u = document.createElement('div'); u.className = 'stcard-ul'; u.style.left = r.l * z + 'px'; u.style.top = (r.t + r.h) * z + 1 + 'px'; u.style.width = r.w * z + 'px'; ov.appendChild(u);
            const tg = document.createElement('div'); tg.className = 'stcard-tag'; tg.textContent = document.documentElement.lang === 'uk' ? '← формула' : '← это формула'; tg.style.left = (r.l + r.w) * z + 10 + 'px'; tg.style.top = (r.t * z - 2) + 'px'; ov.appendChild(tg); } }
        // подпись у места действия
        if (cap && tgt) { const lb = document.createElement('div'); lb.className = 'stcard-lab'; lb.textContent = cap; ov.appendChild(lb); const bw = lb.offsetWidth, bh = lb.offsetHeight;
          let x = tgt.l * z, y = (tgt.t + tgt.h) * z + 12; if (y + bh > H - 6) y = tgt.t * z - bh - 12; if (y < 4) { y = Math.max(4, tgt.t * z); x = (tgt.l + tgt.w) * z + 14; } if (x + bw > W - 6) x = Math.max(6, W - bw - 6); lb.style.left = x + 'px'; lb.style.top = y + 'px'; }
      }, [cap, !!isLast]);
      const png = await (await p.$('#stage')).screenshot({ type: 'png' });
      await p.evaluate(() => document.querySelectorAll('.stcard-frame,.stcard-ul,.stcard-tag,.stcard-lab').forEach(e => e.remove()));
      fs.writeFileSync(path.join(require('os').tmpdir(), 'steps_' + process.pid + '.png'), png); require('child_process').execFileSync('cwebp', ['-quiet', '-q', '62', '-resize', '1000', '0', path.join(require('os').tmpdir(), 'steps_' + process.pid + '.png'), '-o', path.join(dir, f)]);
      cards.push({ f, c: cap });
    };
    const t0 = Date.now();
    while (Date.now() - t0 < 90000) {
      const sn = await p.evaluate(() => window.__snap);
      if (sn) { await sleep(500); await shot(sn.c); await p.evaluate(() => { window.__snap = null; document.getElementById('play').click(); }); continue; }
      if (!(await p.evaluate(() => window.__kurs.playing()))) break; await sleep(50);
    }
    await sleep(400); const lastC = await p.evaluate(() => window.__ev[window.__ev.length - 1] || null);
    await shot(lastC, true);
    index[MODE] = index[MODE] || {}; index[MODE][L.id + '-' + (i + 1)] = cards;
    console.log(MODE, L.id, i + 1, cards.length);
  }
  fs.writeFileSync(path.join(OUT, CID + '.json'), JSON.stringify(index));
  await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
