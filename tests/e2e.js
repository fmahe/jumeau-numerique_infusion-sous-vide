const H = require('./h.js');
const name = process.argv[2] || 'def';
const setup = process.argv[3] ? JSON.parse(process.argv[3]) : {};
(async () => {
  const { b, p } = await H.open(setup.ctx || {});
  const T0 = Date.now();
  if (!setup.noTips) await p.evaluate(() => { const c = document.getElementById('optTips'); if (!c.checked) c.click(); });
  // set params through param pane
  if (setup.params) {
    await p.click('#btnCfg'); await p.waitForTimeout(300);
    for (const [k, v] of Object.entries(setup.params)) {
      const ok = await p.evaluate(([k, v]) => { const el = document.getElementById('p_' + k.replace('.', '_')); if (!el) return 'missing ' + k;
        if (el.type === 'checkbox') el.checked = v; else el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); return 'ok ' + k + '=' + (el.type==='checkbox'?el.checked:el.value); }, [k, v]);
      console.log(ok);
    }
    await p.waitForTimeout(1500);
    await p.evaluate(() => { document.querySelectorAll('.win:not([hidden]) [data-close]').forEach(b => b.click()); document.querySelector('.tabs button[data-t="step"]').click(); });
  }
  for (let ph = 0; ph < 8; ph++) {
    const t = Date.now();
    await p.click('#btnSkip');
    // wait for ff box to vanish
    for (let i = 0; i < 600; i++) { await p.waitForTimeout(500); const busy = await p.evaluate(() => { const f = document.getElementById('ffBox'); return f && !f.hidden ? f.innerText : null; }); if (!busy) break; if (i % 20 == 0) console.log('  ..', busy.replace(/\n/g,' ')); }
    await p.waitForTimeout(800);
    const st = await p.evaluate(() => ({ step: document.querySelector('#pane-step h2')?.innerText, clock: document.getElementById('clock')?.innerText, alerts: Array.from(document.querySelectorAll('#alerts > *, #alertBar > *')).map(a => a.innerText.replace(/\s+/g,' ').slice(0,160)), nextDis: document.getElementById('btnNext').disabled, next: document.getElementById('btnNext').innerText }));
    console.log(`phase ${ph} skip ${Date.now() - t}ms`, JSON.stringify(st));
    await p.screenshot({ path: `${name}_ph${ph}.png` });
    if (ph < 7) { if (await p.$eval('#btnNext', e => e.disabled)) { console.log('  NEXT BLOCKED:', await p.$eval('#btnNext', e => e.title)); await p.click('#pane-step button:has-text("Rouvrir")'); await p.waitForTimeout(3000); }
    await p.click('#btnNext'); await p.waitForTimeout(1500); }
  }
  const rep = await p.evaluate(() => document.getElementById('pane-step').innerText);
  console.log('REPORT:\n' + rep.slice(0, 6000));
  console.log('total', Date.now() - T0, 'ms');
  console.log('LOGS:\n' + [...new Set(p.logs.filter(l => !/willReadFrequently|GL Driver|ERR_FAILED/.test(l)))].join('\n'));
  await b.close();
})();
