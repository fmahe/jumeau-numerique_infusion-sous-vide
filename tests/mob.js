const H = require('./h.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { b, p } = await H.open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
  const log = (...a) => console.log(...a);
  const dims = () => p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sh: document.documentElement.scrollHeight }));
  log('M0 dims', JSON.stringify(await dims()));
  await p.screenshot({ path: 'mob0.png' });
  await p.screenshot({ path: 'mob0_full.png', fullPage: true });
  // small targets
  const small = await p.evaluate(() => Array.from(document.querySelectorAll('button, input, select, a, summary')).filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.width < 32 || r.height < 32); }).map(e => (e.id || e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)).slice(0, 30));
  log('M small targets (<32px):', small.join(', '));
  // horizontal overflow elements
  const over = await p.evaluate(() => Array.from(document.querySelectorAll('body *')).filter(e => { const r = e.getBoundingClientRect(); return r.right > window.innerWidth + 1 && r.width > 0 && getComputedStyle(e).position !== 'fixed'; }).map(e => (e.id || e.className || e.tagName).toString().slice(0, 30) + '→' + Math.round(e.getBoundingClientRect().right)).slice(0, 15));
  log('M overflow:', over.join(', '));
  await p.tap('#stepper .st[data-i="7"]');
  for (let i = 0; i < 300; i++) { await sleep(500); const busy = await p.evaluate(() => { const f = document.getElementById('ffBox'); return f && !f.hidden; }); if (!busy) break; }
  await sleep(3000);
  await p.screenshot({ path: 'mob8.png' });
  await p.screenshot({ path: 'mob8_full.png', fullPage: true });
  log('M8 dims', JSON.stringify(await dims()));
  await p.tap('#btnCfg'); await sleep(500); await p.screenshot({ path: 'mob_par.png' });
  await p.tap('#cfgWin [data-close]'); await p.tap('.tabs button[data-t="mes"]'); await sleep(800); await p.screenshot({ path: 'mob_mes.png' });
  await p.tap('.tabs button[data-t="step"]'); await sleep(500);
  await p.tap('#pane-step button:has-text("Rapport de fabrication")');
  for (let i = 0; i < 120; i++) { await sleep(500); if (await p.evaluate(() => !document.getElementById('repOv').hidden && document.querySelectorAll('#repPages canvas').length > 2)) break; }
  await sleep(2000); await p.screenshot({ path: 'mob_rep.png' });
  await p.setViewportSize({ width: 844, height: 390 }); await sleep(1500); await p.keyboard.press('Escape'); await sleep(500);
  await p.screenshot({ path: 'mob_land.png' });
  log('LOGS:\n' + [...new Set(p.logs.filter(l => !/willReadFrequently|GL Driver|ERR_FAILED/.test(l)))].join('\n'));
  await b.close();
})().catch(e => { console.log('FATAL', e.message.split('\n')[0]); process.exit(1); });
