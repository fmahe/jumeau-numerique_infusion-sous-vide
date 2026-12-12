const H = require('./h.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { b, p } = await H.open();
  const log = (...a) => console.log(...a);
  await p.evaluate(() => { const c = document.getElementById('optTips'); if (!c.checked) c.click(); });
  // Dose step: invalid inputs
  await p.click('#stepper .st[data-i="4"]'); await sleep(2500);
  for (const v of ['-50', '1e9', '12.5', '', '7']) {
    await p.evaluate(v => { const e = document.getElementById('doseAo'); e.value = v; e.dispatchEvent(new Event('change')); }, v); await sleep(200);
    log('dose A input', JSON.stringify(v), '->', await p.inputValue('#doseAo'), '| info:', (await p.innerText('#doseInfo')).replace(/\n/g, ' '));
  }
  // launch dose with A=0
  const btns = await p.evaluate(() => Array.from(document.querySelectorAll('#acts button')).map(b => b.innerText + (b.disabled ? '[dis]' : '')));
  log('dose acts with A=0:', btns.join(' / '));
  // wrong ratio: A=1000 B=100
  await p.evaluate(() => { for (const [k, v] of [['doseAo', 1000], ['doseBo', 100]]) { const e = document.getElementById(k); e.value = v; e.dispatchEvent(new Event('change')); } }); await sleep(200);
  await p.click('#acts button >> nth=0'); await sleep(500);
  log('dose 1000/100 verdict:', (await p.innerText('#doseInfo')).replace(/\n/g, ' '));
  // layup: + Pli limit
  await p.click('#stepper .st[data-i="1"]'); await sleep(1500);
  for (let i = 0; i < 14; i++) { const d = await p.$eval('#plyAdd', e => e.disabled); if (d) { log('plyAdd disabled after', i, 'clicks'); break; } await p.click('#plyAdd'); await sleep(150); }
  log('plies now', await p.$$eval('.plyrow button', x => x.length));
  for (let i = 0; i < 30; i++) { const d = await p.$eval('#plyDel', e => e.disabled); if (d) { log('plyDel disabled after', i, 'clicks'); break; } await p.click('#plyDel'); await sleep(120); }
  await sleep(800);
  log('at 0 plies, Next disabled?', await p.$eval('#btnNext', e => e.disabled), 'text:', (await p.innerText('#stepCtl')).slice(0, 120).replace(/\n/g, ' '));
  // Challenge
  await p.click('#btnAlea'); await sleep(300);
  await p.click('#chGo'); await sleep(2500);
  log('challenge started, step:', await p.innerText('#pane-step h2'), '| plies reset?', await p.evaluate(() => document.getElementById('p_plies').value));
  await p.click('#stepper .st[data-i="7"]');
  for (let i = 0; i < 600; i++) { await sleep(500); if (!(await p.evaluate(() => { const f = document.getElementById('ffBox'); return f && !f.hidden; }))) break; }
  await sleep(4000);
  const txt = await p.innerText('#pane-step');
  log('challenge demold pane:', txt.match(/(Défi|DÉFI)[\s\S]{0,900}/)?.[0].replace(/\n+/g, ' | '));
  const opts0 = await p.$$('#pane-step .chal button, #pane-step [data-ch]'); const opts = []; for (const o of opts0) if (await o.isVisible()) opts.push(o);
  log('challenge answer buttons', opts.length);
  if (opts.length) { const bb = await opts[0].boundingBox(); log('bb', JSON.stringify(bb), await p.evaluate(b => { const e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return e ? e.outerHTML.slice(0, 200) : null; }, bb), await opts[0].evaluate(e => e.disabled)); await opts[0].click({ timeout: 8000 }); await sleep(800); log('after answer:', (await p.innerText('#pane-step')).match(/(Défi|DÉFI)[\s\S]{0,500}/)?.[0].replace(/\n+/g, ' | ')); }
  await p.screenshot({ path: 'ux2_chal.png' });
  log('LOGS:\n' + [...new Set(p.logs.filter(l => !/willReadFrequently|GL Driver|ERR_FAILED/.test(l)))].join('\n'));
  await b.close();
})().catch(e => { console.log('FATAL', e.message.split('\n')[0]); process.exit(1); });
