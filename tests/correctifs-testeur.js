const H = require('./h.js'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const waitFF = async p => { for (let i = 0; i < 600; i++) { await sleep(500); if (!(await p.evaluate(() => { const f = document.getElementById('ffBox'); return f && !f.hidden; }))) return; } };
const setP = async (p, o) => { await p.click('#btnCfg'); await sleep(300); for (const [k, v] of Object.entries(o)) await p.evaluate(([k, v]) => { const el = document.getElementById('p_' + k.replace('.', '_')); if (el.type === 'checkbox') el.checked = v; else el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, [k, v]); await sleep(1500); await p.evaluate(() => { document.querySelectorAll('.win:not([hidden]) [data-close]').forEach(b => b.click()); document.querySelector('.tabs button[data-t="step"]').click(); }); await sleep(300); };
const alerts = p => p.evaluate(() => Array.from(document.querySelectorAll('#alerts > *')).map(a => a.innerText.replace(/\s+/g, ' ').slice(0, 200)));
const which = process.argv[2];
(async () => { const { b, p } = await H.open(); const log = console.log;
 if (which === 'fast') { for (const r of ['epoxy_fast', 'vinylester']) {
   await setP(p, { resin: r }); await p.click('#stepper .st[data-i="4"]'); await sleep(2500);
   await p.click('#btnSkip'); await sleep(2500); log(r, 'step5 alerts (tips off):', JSON.stringify(await alerts(p)));
   await p.click('#btnNext'); await sleep(2500); log(r, 'step6 alerts:', JSON.stringify(await alerts(p)));
   await p.click('#stepper .st[data-i="0"]').catch(()=>{}); await sleep(800); const c = await p.$('#pane-step button:has-text("Revenir et effacer"), .dlg button:has-text("Revenir")'); if (c) await c.click(); await sleep(1500); } }
 if (which === 'dose') { await p.click('#stepper .st[data-i="4"]'); await sleep(2500);
   await p.evaluate(() => { const e = document.getElementById('doseAo'); e.value = '12.5'; e.dispatchEvent(new Event('change')); }); await sleep(300);
   log('dose info:', (await p.innerText('#doseInfo')).replace(/\n/g, ' ')); }
 if (which === 'noply') { await setP(p, { plies: 0 }); await p.click('#stepper .st[data-i="7"]'); await waitFF(p); await sleep(4000);
   const t = await p.innerText('#pane-step'); const i = t.search(/PIÈCE|Pièce (conforme|à rebuter|acceptable)/i); log('noply verdict:', t.slice(i, i + 700).replace(/\n+/g, ' | ')); }
 if (which === 'chal') { await p.click('#btnAlea'); await sleep(300); await p.click('#chGo'); await sleep(2500); await p.evaluate(() => { document.querySelectorAll('.win:not([hidden]) [data-close]').forEach(b => b.click()); document.querySelector('.tabs button[data-t="step"]').click(); });
   await p.click('#stepper .st[data-i="7"]'); await waitFF(p);
   for (let k = 0; k < 40; k++) { await sleep(1000); const s = await p.evaluate(() => ({ n: document.querySelectorAll('[data-ch]').length, prog: (document.getElementById('pane-step').innerText.match(/Avancement\s*(\d+ %)/) || [])[1] })); log('chal t+' + k + 's', JSON.stringify(s)); if (s.n) break; } }
 log('LOGS', p.logs.filter(l => !/willRead|GL Driver/.test(l)).join('\n')); await b.close(); })().catch(e => { console.log('FATAL', e.message.split('\n')[0]); });
