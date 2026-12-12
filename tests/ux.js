const H = require('./h.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { b, ctx, p } = await H.open();
  await p.evaluate(() => { const c = document.getElementById('optTips'); if (!c.checked) c.click(); });
  const st = () => p.evaluate(() => ({ step: document.querySelector('#pane-step h2')?.innerText, clock: document.getElementById('clock')?.innerText, ff: (f => f && !f.hidden ? f.innerText.replace(/\n/g, ' ') : null)(document.getElementById('ffBox')), next: document.getElementById('btnNext').disabled }));
  const waitFF = async (max = 600) => { for (let i = 0; i < max; i++) { await sleep(500); const s = await st(); if (!s.ff) return i * 0.5; } return -1; };
  const log = (...a) => console.log(...a);
  // A. direct jump 1 -> 8
  let t = Date.now();
  await p.click('#stepper .st[data-i="7"]');
  await sleep(300); log('A jump->8 immediately', JSON.stringify(await st()));
  // B: during FF, click step 3 then 8 again (race)
  await sleep(2000); await p.click('#stepper .st[data-i="2"]'); await sleep(200); await p.click('#stepper .st[data-i="7"]');
  const w = await waitFF(); log('A done after', (Date.now() - t) / 1000, 's', JSON.stringify(await st()));
  await sleep(4000);
  await p.screenshot({ path: 'ux_A.png' });
  const indic = await p.evaluate(() => document.getElementById('pane-step').innerText.match(/PIÈCE[\s\S]{0,600}/)?.[0]);
  log('A verdict:', indic && indic.replace(/\n+/g, ' | ').slice(0, 500));
  // C: report
  t = Date.now();
  await p.waitForSelector('#pane-step button:has-text("Rapport de fabrication"):not([disabled])',{timeout:240000}); await p.click('#pane-step button:has-text("Rapport de fabrication")');
  for (let i = 0; i < 120; i++) { await sleep(500); const ok = await p.evaluate(() => !document.getElementById('repOv').hidden && document.querySelectorAll('#repPages canvas').length); if (ok) { await sleep(3000); break; } }
  log('C report preview', (Date.now() - t) / 1000, 's', await p.evaluate(() => document.getElementById('repRef').innerText));
  await p.screenshot({ path: 'ux_C_report.png' });
  const dlP = p.waitForEvent('download', { timeout: 15000 }).catch(e => null);
  await p.click('#repPdf'); const dl = await dlP;
  if (dl) { const path = (process.env.OUT||'.')+'/rapport.pdf'; await dl.saveAs(path); log('C PDF downloaded', dl.suggestedFilename(), require('fs').statSync(path).size, 'bytes'); } else log('C PDF: no download event');
  await p.keyboard.press('Escape'); await sleep(500);
  log('C overlay hidden after Esc:', await p.evaluate(() => document.getElementById('repOv').hidden));
  log('C next/terminé state', JSON.stringify(await st()));
  // D: screenshot button
  const dl2P = p.waitForEvent('download', { timeout: 8000 }).catch(e => null);
  await p.click('#btnShot'); const dl2 = await dl2P; await sleep(800);
  log('D shot: download=', dl2 && dl2.suggestedFilename(), 'shotBox visible=', await p.evaluate(() => !document.getElementById('shotBox').hidden));
  await p.keyboard.press('Escape');
  // E: scenarios
  for (let i = 0; i < 4; i++) { if (await p.$('#scSave')) { await p.click('#scSave'); await sleep(600); } else log('E no #scSave at', i); }
  log('E scen stored', await p.evaluate(() => JSON.parse(localStorage.getItem('ji-scen') || '[]').length));
  log('E compare table:', (await p.evaluate(() => document.getElementById('pane-step').innerText.match(/COMPARER[\s\S]{0,700}/)?.[0] || '')).replace(/\n+/g, ' | ').slice(0, 700));
  // F: back to step 2 -> sim reset?
  await p.click('#stepper .st[data-i="1"]'); await sleep(500);
  log('F confirm dialog:', await p.evaluate(() => { const d = document.getElementById('cfm'); return d ? d.innerText.replace(/\n/g, ' | ') : null; }));
  await p.click('#cfmOk').catch(() => log('F no confirm')); await sleep(1500);
  log('F back to 2:', JSON.stringify(await st()));
  // G: change param while at step 6 after fill
  await p.click('#stepper .st[data-i="5"]'); await waitFF(); await sleep(1000);
  log('G at 6 after jump:', JSON.stringify(await st()));
  await p.click('#pane-step button:has-text("Recommencer")').catch(()=>log('G no Recommencer'));
  await sleep(1000); log('G after Recommencer:', JSON.stringify(await st()));
  // open inlet manually and run at x100
  const acts = await p.evaluate(() => Array.from(document.querySelectorAll('#acts button')).map(b => b.innerText + (b.disabled ? '[dis]' : '')));
  log('G actions at 6:', acts.join(' / '));
  await p.click('#acts button >> nth=0'); await sleep(300);
  await p.click('#warp button:has-text("100")').catch(()=>log('no x100'));
  await sleep(8000); log('G after 8s x100:', JSON.stringify(await st()));
  // change param mid-infusion
  await p.click('#btnCfg'); await sleep(300);
  await p.evaluate(() => { const el = document.getElementById('p_Tmold'); el.value = 30; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await sleep(1500); await p.evaluate(() => { document.querySelectorAll('.win:not([hidden]) [data-close]').forEach(b => b.click()); document.querySelector('.tabs button[data-t="step"]').click(); });
  log('G after Tmold change mid-infusion:', JSON.stringify(await st()), (await p.evaluate(() => Array.from(document.querySelectorAll('#acts button')).map(b => b.innerText).join(' / '))));
  // reverse playback
  await p.click('#btnRev').catch(e => log('rev click fail')); await sleep(3000); log('H after reverse 3s:', JSON.stringify(await st()));
  await p.click('#btnPlay'); await sleep(3000); log('H after play 3s:', JSON.stringify(await st()));
  // I: reload persistence
  await p.reload(); await sleep(5000);
  log('I after reload:', JSON.stringify(await st()), 'scen', await p.evaluate(() => localStorage.getItem('ji-scen')?.length));
  log('LOGS:\n' + [...new Set(p.logs.filter(l => !/willReadFrequently|GL Driver|ERR_FAILED/.test(l)))].join('\n'));
  await b.close();
})().catch(e => { console.log('FATAL', e.message.split('\n')[0]); process.exit(1); });
