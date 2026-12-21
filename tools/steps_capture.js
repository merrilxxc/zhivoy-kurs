// Снимает карточки «По шагам»: на каждую подсказку-пузырь демо — кадр окна программы с оранжевой рамкой + итоговый кадр.
// node cap.js <файл.html> <курс-id> <режим g|x> <уроки через запятую|all> <OUT>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [FILE, CID, MODE, ONLY, OUT] = process.argv.slice(2); const SPEED = 2;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1360, height: 900 }, colorScheme: 'light' });
  await p.goto('file://' + FILE); await p.waitForTimeout(400);
  await p.evaluate(m => { window.__kurs.mode(m); window.__kurs.voice(false); }, MODE);
  let LS = await p.evaluate(() => window.__kurs.LESSONS.filter(l => !l.virt).map(l => ({ id: l.id, steps: l.steps.map(s => ({ t: s.t, recap: !!s.recap, run: !!(s.run && s.run.length) })) })));
  if (ONLY !== 'all') LS = LS.filter(l => ONLY.split(',').includes(l.id));
  const dir = path.join(OUT, CID, MODE); fs.mkdirSync(dir, { recursive: true });
  const index = fs.existsSync(path.join(OUT, CID + '.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, CID + '.json'))) : {};
  await p.addStyleTag({ content: '.stcard-frame{position:absolute;z-index:19;border:3px solid #ff8a00;border-radius:7px;box-shadow:0 0 0 3px rgba(255,138,0,.25);pointer-events:none} #sub{visibility:hidden} .bubble{display:none!important}' });
  for (const L of LS) for (let i = 0; i < (process.env.N ? +process.env.N : L.steps.length); i++) { console.log("step", L.id, i);
    const S = L.steps[i]; if (S.recap || !S.run) continue;
    await p.evaluate(([id, i]) => window.__kurs.open(id, i + 1), [L.id, i]); await p.waitForTimeout(150);
    await p.evaluate(s => { window.__kurs.speed(s); window.__ev = []; window.__snap = null; let lb = '';
      const chk = () => { const bb = document.getElementById('bubble'); const tb = bb ? bb.textContent.trim() : '';
        if (tb && tb !== lb) { const prev = lb; lb = tb; window.__ev.push(tb); if (prev && !window.__snap && window.__kurs.playing()) { window.__snap = { c: prev }; document.getElementById('play').click(); } } };
      if (window.__mo) window.__mo.disconnect(); window.__mo = new MutationObserver(chk); window.__mo.observe(document.getElementById('ov'), { subtree: true, childList: true, characterData: true }); }, SPEED);
    await p.evaluate(() => { window.__kurs.play(); });
    const cards = [];
    const shot = async (cap) => {
      const k = cards.length + 1; const f = `${L.id}-${i + 1}-${k}.webp`;
      await p.evaluate(() => { const st = document.getElementById('stage'), c = document.getElementById('cursor'); if (!st || !c) return; const sr = st.getBoundingClientRect(), cr = c.getBoundingClientRect(); const x = cr.left + 5, y = cr.top + 5;
        const els = document.elementsFromPoint(x, y).filter(e => !e.closest('.cursor,.bubble,.keys,.ripple') && st.contains(e));
        let el = null; for (const e of els) { el = e.closest('td,th,button,[data-tool],[data-menu],[data-it],[data-tab],.tab,.dropdown > div,.panel button,.panel label,.panel select,.panel input,#ftext,#addr,li,.chip'); if (el) break; }
        if (!el) return; const r = el.getBoundingClientRect(); if (r.width > sr.width * 0.6 || r.height > sr.height * 0.5) return; const d = document.createElement('div'); d.className = 'stcard-frame'; const z = st.offsetWidth / sr.width;
        d.style.left = ((r.left - sr.left) * z - 5) + 'px'; d.style.top = ((r.top - sr.top) * z - 5) + 'px'; d.style.width = (r.width * z + 4) + 'px'; d.style.height = (r.height * z + 4) + 'px'; document.getElementById('ov').appendChild(d); });
      const png = await (await p.$('#stage')).screenshot({ type: 'png' });
      await p.evaluate(() => document.querySelectorAll('.stcard-frame').forEach(e => e.remove()));
      fs.writeFileSync(path.join(require('os').tmpdir(), 'steps_tmp.png'), png); require('child_process').execFileSync('cwebp', ['-quiet', '-q', '62', '-resize', '1000', '0', path.join(require('os').tmpdir(), 'steps_tmp.png'), '-o', path.join(dir, f)]);
      cards.push({ f, c: cap });
    };
    const t0 = Date.now();
    while (Date.now() - t0 < 90000) {
      const sn = await p.evaluate(() => window.__snap);
      if (sn) { await sleep(500); await shot(sn.c); await p.evaluate(() => { window.__snap = null; document.getElementById('play').click(); }); continue; }
      if (!(await p.evaluate(() => window.__kurs.playing()))) break; await sleep(50);
    }
    await sleep(400); const lastC = await p.evaluate(() => window.__ev[window.__ev.length - 1] || null);
    await shot(lastC);
    index[MODE] = index[MODE] || {}; index[MODE][L.id + '-' + (i + 1)] = cards;
    console.log(MODE, L.id, i + 1, cards.length);
  }
  fs.writeFileSync(path.join(OUT, CID + '.json'), JSON.stringify(index));
  await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
