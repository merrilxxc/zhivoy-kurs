const { _electron } = require('playwright-core');
const fs = require('fs');
const W = 1280, H = 720, OUT = '/tmp/vidrec';
fs.rmSync(OUT, { recursive: true, force: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const DUR = JSON.parse(fs.readFileSync('/tmp/piper/durs.json', 'utf8')); const EV = [];
const need = (t, ms) => (t && DUR[t]) ? Math.max(ms, Math.round(DUR[t].dur * 1000) + 700) : ms;
(async () => {
  const app = await _electron.launch({ executablePath: '/home/user/zk/node_modules/electron/dist/electron', args: ['/home/user/zk', '--no-sandbox'], env: Object.assign({}, process.env, { HOME: '/tmp/zkv' }) });
  const p = await app.firstWindow(); await sleep(2500);
  await app.evaluate(({ BrowserWindow }, [w, h]) => { const b = BrowserWindow.getAllWindows()[0]; b.setMinimumSize(400, 300); b.unmaximize(); b.setContentSize(w, h); b.webContents.setZoomLevel(0); }, [W, H]);
  await sleep(1000);
  fs.mkdirSync(OUT, { recursive: true });
  const cdp = await p.context().newCDPSession(p); const frames = []; let fi = 0;
  cdp.on('Page.screencastFrame', (f) => { const n = String(fi++).padStart(5, '0'); fs.writeFileSync(`${OUT}/f${n}.jpg`, Buffer.from(f.data, 'base64')); frames.push([n, f.metadata.timestamp]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  const OV = () => p.evaluate(() => {
    if (document.getElementById('vcur')) return;
    const st = document.createElement('style'); st.textContent = `
#vcur{position:fixed;z-index:100001;left:640px;top:400px;width:26px;height:26px;pointer-events:none;transition:left .9s cubic-bezier(.4,0,.2,1),top .9s cubic-bezier(.4,0,.2,1);filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))}
#vring{position:fixed;z-index:100000;pointer-events:none;border:4px solid #ff8a00;border-radius:12px;box-shadow:0 0 0 9999px rgba(0,0,0,.28);opacity:0;transition:all .5s ease}
#vcap{position:fixed;z-index:100002;left:50%;bottom:22px;transform:translateX(-50%);max-width:1000px;background:rgba(20,24,33,.92);color:#fff;font:600 24px/1.35 Inter,"Segoe UI",sans-serif;padding:14px 26px;border-radius:14px;text-align:center;opacity:0;transition:opacity .35s}
#vcap.on{opacity:1}
#vmenu{position:fixed;z-index:99999;left:0;top:0;right:0;height:30px;background:#fff;border-bottom:1px solid #ccc;display:flex;gap:4px;padding:0 6px;font:15px "Segoe UI",Inter,sans-serif;align-items:center}
#vmenu span{padding:4px 10px;border-radius:4px}#vmenu span.on{background:#dbe8ff}
#vdrop{position:fixed;z-index:99999;top:30px;background:#fff;border:1px solid #bbb;box-shadow:0 6px 18px rgba(0,0,0,.2);font:15px "Segoe UI",Inter,sans-serif;padding:4px 0;min-width:300px;display:none}
#vdrop div{padding:7px 18px}#vdrop div.hr{border-top:1px solid #ddd;padding:0;margin:4px 0}#vdrop div.on{background:#dbe8ff}`;
    document.head.appendChild(st);
    const c = document.createElement('div'); c.id = 'vcur'; c.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M3 2l7.5 19 2.6-7.6L21 11z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    const r = document.createElement('div'); r.id = 'vring'; const k = document.createElement('div'); k.id = 'vcap';
    document.body.append(c, r, k);
    const fix = (root) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.nodeValue.includes('/tmp/zkv/')) n.nodeValue = n.nodeValue.replace(/\/tmp\/zkv\/Живой курс/g, 'C:\\Users\\Мама\\Documents\\Живой курс'); };
    fix(document.body); new MutationObserver(() => fix(document.body)).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  const pos = async (sel) => p.evaluate((s) => { const e = typeof s === 'string' ? document.querySelector(s) : null; if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }, sel);
  const cap = (t) => { if (t) EV.push({ t: Date.now() / 1000 + 0.25, text: t }); return p.evaluate((t) => { const k = document.getElementById('vcap'); if (!t) { k.classList.remove('on'); return; } k.classList.remove('on'); setTimeout(() => { k.textContent = t; k.classList.add('on'); }, 200); }, t); };
  const ring = (b, pad = 6) => p.evaluate(([b, pad]) => { const r = document.getElementById('vring'); if (!b) { r.style.opacity = 0; return; } Object.assign(r.style, { left: (b.x - pad) + 'px', top: (b.y - pad) + 'px', width: (b.w + 2 * pad) + 'px', height: (b.h + 2 * pad) + 'px', opacity: 1 }); }, [b, pad]);
  const cur = (x, y) => p.evaluate(([x, y]) => { const c = document.getElementById('vcur'); c.style.left = x + 'px'; c.style.top = y + 'px'; }, [x, y]);
  const point = async (sel, text, hold = 3200, opt = {}) => { hold = Math.max(2300, Math.round(hold * 0.74)); const b = typeof sel === 'object' ? sel : await pos(sel); if (b) { await p.evaluate((top) => { const k = document.getElementById('vcap'); k.style.bottom = top ? 'auto' : '22px'; k.style.top = top ? '22px' : 'auto'; }, (opt.top || b.y + b.h / 2 > 400) && !opt.bottom); await cur(b.x + Math.min(b.w * 0.5, b.w - 10), b.y + b.h * 0.6); if (!opt.noring) await ring(b); } if (text) await cap(text); await sleep(need(text, hold)); };
  const scrollTo = async (sel, off = 90) => { await p.evaluate(([s, off]) => { const e = document.querySelector(s); const y = e.getBoundingClientRect().top + scrollY - off; window.scrollTo({ top: y, behavior: 'smooth' }); }, [sel, off]); await sleep(1100); };

  // ---------- 1. главная ----------
  await OV(); await sleep(400);
  await cap('«Живой курс» — бесплатные живые уроки. Курсор показывает, вы повторяете, программа проверяет.'); await sleep(need('«Живой курс» — бесплатные живые уроки. Курсор показывает, вы повторяете, программа проверяет.', 3600));
  await point('.card[data-id="ru"]', 'Выберите курс: Google Таблицы и Excel на русском…', 3000);
  await point('.card[data-id="ua"]', '…или тот же курс на украинском…', 2600);
  await point('.card[data-id="word"]', '…или Word для новичка.', 2600);
  await point('.card[data-id="ru"]', 'Нажмите на карточку — и курс откроется.', 2000);
  await ring(null); await cap('');
  await p.evaluate(() => window.kursApp.open('ru')); await sleep(800); await p.waitForFunction(() => /%D0%A2%D0%B0%D0%B1%D0%BB%D0%B8%D1%86|Таблиц/.test(location.href) && document.querySelectorAll('h2').length > 1, null, { timeout: 20000 }); await sleep(1200);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.setZoomLevel(0));
  // ---------- 2. страница курса ----------
  await OV(); await sleep(300);
  await scrollTo('.stage-h, h2', 20).catch(() => {});
  const h2 = await p.evaluate(() => [...document.querySelectorAll('h2')].map(e => e.textContent.trim()));
  const sec = async (i) => p.evaluate((i) => { const e = document.querySelectorAll('h2')[i]; const box = e.closest('.stage-h') || e.parentElement; const b = box.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }, i);
  await point(await sec(0), 'Этап 1 — для новичка: уроки 0–9. Начинайте отсюда.', 3600);
  await point('.lcard', 'Каждый урок разбит на короткие шаги — их видно в карточке урока.', 3600);
  const i2 = h2.findIndex(t => /Этап 2/.test(t)); await p.evaluate((i) => { const e = document.querySelectorAll('h2')[i]; window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 20, behavior: 'smooth' }); }, i2); await sleep(1100);
  await point(await sec(i2), 'Этап 2 — продвинутый: после этапа 1 или если вы уже знаете Excel.', 3800);
  const i3 = h2.findIndex(t => /Проверь/.test(t)); await p.evaluate((i) => { const e = document.querySelectorAll('h2')[i]; window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 20, behavior: 'smooth' }); }, i3); await sleep(1100);
  const chk = await p.evaluate(() => { const e = document.querySelector('.chk-sec .cards') || document.querySelector('.chk-sec'); const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: Math.min(b.height, 420) }; });
  await point(chk, 'В конце — проверьте себя: найдите ошибку, сдайте экзамены и тест горячих клавиш.', 4200);
  await ring(null); await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await sleep(1100);
  await point('.smini', '«Моя статистика» — время занятий, дни подряд и точность.', 3400);
  const srch = await p.evaluate(() => { const e = document.querySelector('input[type=search], input[placeholder*="Поиск"]'); const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
  await point(srch, 'Поиск по всем урокам: напишите SUM, ВПР или «фильтр».', 3200);
  await point('.contbtn', 'Начните с первого урока — кнопка всегда ведёт туда, где вы остановились.', 3200);
  await ring(null); await cap('');
  await p.evaluate(() => { location.hash = '#b1-1'; }); await sleep(1800);
  // ---------- 3. урок ----------
  await OV(); await sleep(300);
  await point('#play', '«Показать» — курсор сам покажет каждое действие.', 2600);
  await p.evaluate(() => window.__kurs && window.__kurs.voice && window.__kurs.voice(false)); await p.click('#play'); await ring(null); await sleep(4200);
  await point('#selfb', '«Попробую сам» — сразу к практике, без показа.', 3200);
  await point('#s-text', 'Справа — объяснение шага…', 2800);
  await p.evaluate(() => document.getElementById('try').scrollIntoView({ block: 'center', behavior: 'smooth' })); await sleep(700); await point('#try', '…и задание. Выполните его — программа сама проверит.', 3600, { top: true });
  await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await sleep(700); await point('#steps', 'Сверху — все шаги урока. Цвет показывает: выполнено, в процессе, была ошибка.', 4200);
  await point('#next', 'Стрелка — следующий шаг. После последнего шага — следующий урок.', 3600);
  await ring(null); await cap('');
  // ---------- 4. меню ----------
  await p.evaluate(() => { const m = document.createElement('div'); m.id = 'vmenu'; m.innerHTML = '<span>Курсы</span><span>Вид</span><span>Справка</span>'; const d = document.createElement('div'); d.id = 'vdrop'; document.body.append(m, d); });
  const menu = async (i, items, hi, text, hold) => { await p.evaluate(([i, items, hi]) => { const sp = document.querySelectorAll('#vmenu span'); sp.forEach((s, k) => s.classList.toggle('on', k === i)); const d = document.getElementById('vdrop'); d.style.left = sp[i].getBoundingClientRect().x + 'px'; d.innerHTML = items.map((t, k) => t === '-' ? '<div class="hr"></div>' : `<div class="${k === hi ? 'on' : ''}">${t}</div>`).join(''); d.style.display = 'block'; }, [i, items, hi]);
    const b = await p.evaluate((hi) => { const e = document.querySelectorAll('#vdrop div')[hi]; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, hi); await point(b, text, hold, { noring: true, bottom: true }); };
  await p.evaluate(() => { const k = document.getElementById('vcap'); k.style.top = 'auto'; k.style.bottom = '22px'; }); await cap('Сверху — меню программы.'); await cur(40, 15); await sleep(need('Сверху — меню программы.', 1800));
  await menu(0, ['Все курсы (главная)', '-', 'Google Таблицы и Excel (рус.)', 'Google Таблиці та Excel (укр.)', 'Word для новичка', '-', 'Выход'], 0, '«Курсы» — вернуться на главную или переключиться на другой курс.', 3800);
  await menu(1, ['Крупнее            Ctrl +', 'Мельче             Ctrl −', 'Обычный размер     Ctrl 0', '-', 'Во весь экран      F11'], 1, '«Вид» — сделать крупнее или мельче, развернуть во весь экран.', 3800);
  await menu(2, ['Проверить обновления', 'Открыть папку с прогрессом', '-', 'О программе'], 0, '«Проверить обновления» — программа обновляется сама, но можно проверить и вручную.', 4200);
  await menu(2, ['Проверить обновления', 'Открыть папку с прогрессом', '-', 'О программе'], 1, 'Папка с прогрессом нужна, только если хотите перенести его на другой компьютер.', 4200);
  await p.evaluate(() => { document.getElementById('vdrop').style.display = 'none'; document.querySelectorAll('#vmenu span').forEach(s => s.classList.remove('on')); });
  await cur(1300, 800);
  await p.evaluate(() => { const k = document.getElementById('vcap'); k.style.top = 'auto'; k.style.bottom = '22px'; }); await cap('Прогресс сохраняется сам. Удачного обучения!'); await sleep(need('Прогресс сохраняется сам. Удачного обучения!', 3200));
  await cdp.send('Page.stopScreencast').catch(() => {});
  let txt = ''; for (let i = 0; i < frames.length; i++) { const d = i + 1 < frames.length ? frames[i + 1][1] - frames[i][1] : 1; txt += `file 'f${frames[i][0]}.jpg'\nduration ${d.toFixed(3)}\n`; }
  txt += `file 'f${frames[frames.length - 1][0]}.jpg'\n`; fs.writeFileSync(OUT + '/list.txt', txt); fs.writeFileSync(OUT + '/events.json', JSON.stringify({ t0: frames[0][1], ev: EV }));
  console.log('frames', frames.length, 'secs', (frames[frames.length - 1][1] - frames[0][1]).toFixed(1));
  await app.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
