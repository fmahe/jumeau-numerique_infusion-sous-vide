// Contrôle automatique du moteur de calcul : node tests/moteur.js (≈ 30 s, code de sortie 1 si un contrôle échoue).
// Le moteur est lu directement dans src/index.html : aucune extraction préalable.
const { Worker, isMainThread, workerData, parentPort } = require('worker_threads');
const fs = require('fs'), os = require('os'), path = require('path');

function loadEngine() {
  const page = process.env.PAGE || path.resolve(__dirname, '../src/index.html');
  const blocks = [...fs.readFileSync(page, 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  const m = { exports: {} };
  new Function('module', 'window', blocks.find(b => b.includes('global.InfusionSim = api')))(m, undefined);
  return m.exports;
}
const S = loadEngine();

// Procédé complet : infusion, consolidation de 20 min, évent fermé, cuisson.
function run(params, cure) {
  const vol = s => { let v = 0; for (let n = 0; n < s.M; n++) if (s.exists[n]) v += s.Vp[n]; return v; };
  const s0 = new S.Sim(params), s = new S.Sim(Object.assign({ potKg: vol(s0) * s0.res.rho * 1.3 + 0.1 }, params));
  s.openInlet();
  while (s.filledAt == null && s.stalledAt == null && s.t < 14000) s.advance(10, 60);
  let v = 0; for (let n = 0; n < s.M; n++) if (s.exists[n]) v += s.resinVol(n);
  const hoses = s.res.rho * (1e-4 + s.seqLines.filter(l => l.prime >= 45).length * 3e-5);
  const o = { fill: s.filledAt, ff: s.fillFraction(), mass: ((v * s.res.rho + s.massTrap + hoses - s.massIn) / (s.massIn - hoses)) * 100 };
  if (cure) {
    s.closeInlet(); const t0 = s.t; while (s.t < t0 + 1200) s.advance(20, 100);
    s.closeVent(); s.startCure(); while (!s.checkCureEnd() && s.t < 3e5) s.advance(200, 400);
  }
  const r = s.results();
  return Object.assign(o, { Vf: r.Vf * 100, voids: r.voids, alpha: r.alphaMean, Tg: r.Tg, dry: r.dryPct, Tmax: s.TcMax,
    finite: [s.Pn, s.T, s.alpha, s.Vf, s.hp, s.void_].every(a => a.every(Number.isFinite)) });
}

const near = (v, ref, tol) => v != null && Math.abs(v - ref) <= tol;
const full = r => r.fill != null && r.ff > 0.99;
const CASES = [
  ['plaque par défaut', {}, true, r => ({ 'remplie en 910 s ± 5 %': full(r) && near(r.fill, 910, 46), 'Vf 58,2 % ± 1': near(r.Vf, 58.2, 1), 'porosité < 0,8 %': r.voids < 0.8, 'Tg 94 °C ± 2': near(r.Tg, 94, 2), 'aucune zone sèche': r.dry < 0.5 })],
  ['80 °C sans post-cuisson', { cure: { Tc: 80, dwell: 90, post: false } }, true, r => ({ 'Tg 90 °C ± 2 (réponse du quiz)': near(r.Tg, 90, 2) })],
  ['longueur doublée', { L: 1.6 }, false, r => ({ 'environ 4 fois plus long': full(r) && r.fill / 910 > 3.4 && r.fill / 910 < 4.6 })],
  ['sans grille drainante', { dmOn: false }, false, r => ({ 'au moins 3 fois plus long': full(r) && r.fill > 3 * 910 })],
  ['infusion séquentielle', { layout: 'seq', seqAuto: true }, false, r => ({ 'plus rapide que la ligne seule': full(r) && r.fill < 0.75 * 910 })],
  ['point central', { layout: 'center' }, false, r => ({ remplie: full(r) })],
  ['ligne centrale', { layout: 'lateral' }, false, r => ({ remplie: full(r) })],
  ['pyramide', { W: 0.6, pyramid: true }, false, r => ({ remplie: full(r) })],
  ['sandwich', { sandwich: true, plies: 4 }, false, r => ({ remplie: full(r) })],
  ['fuite', { leak: true }, true, r => ({ 'porosité > 0,8 %': r.voids > 0.8 })],
  ['durcisseur sous-dosé de 10 %', { mixRatio: 0.9 }, true, r => ({ 'conversion ≈ 85 % et Tg basse': near(r.alpha, 0.85, 0.01) && r.Tg < 65 })],
  ['effet de bord', { racetrack: true, rtBridge: 0.005 }, false, r => ({ 'zone sèche': r.dry > 5 })],
  ['époxy rapide', { resin: 'epoxy_fast' }, false, r => ({ 'gel avant remplissage': r.ff < 0.9 })]
];

function laws() {
  const R = S.RESINS, out = {};
  Object.values(R).forEach(r => { const T = r.tGelT != null ? r.tGelT : 25, h = r.tGelh != null ? r.tGelh : r.tGel25h; out['temps de gel de ' + r.short] = near(S.timeToAlpha(r, T, r.ag, 1, h * 36000) / 3600, h, 0.03 * h); });
  Object.values(R).forEach(r => { out['Tg finale de ' + r.short] = near(S.tgOf(r, 1), r.TgInf, 0.01); });
  const q = S.layupAngles('qi', 8), n = a => q.filter(x => x === a).length;
  out['quasi-isotrope strict à 8 plis'] = [0, 45, -45, 90].every(a => n(a) === 2);
  for (let k = 1; k <= 24; k++) { const a = S.layupAngles('qi', k); if (a.length !== k || a.some((x, i) => x !== a[k - 1 - i]) || a.filter(x => x === 45).length !== a.filter(x => x === -45).length) out['symétrie et équilibre à ' + k + ' plis'] = false; }
  const w = l => new S.Sim({ layup: l }), flat = w('cross'), bent = w('cross_asym'); flat.Tset = bent.Tset = 80;
  out['empilement symétrique plan'] = Math.abs(flat.warp().defl) < 1e-6; out['empilement non symétrique voilé'] = bent.warp().defl > 1e-3;
  return out;
}

if (!isMainThread) parentPort.postMessage(run(CASES[workerData][1], CASES[workerData][2]));
else {
  let next = 0, ko = 0, total = 0;
  const report = (name, checks, extra) => Object.entries(checks).forEach(([k, ok]) => { total++; if (!ok) ko++; if (!ok || extra) console.log((ok ? 'ok     ' : 'ÉCHEC  ') + name + ' : ' + k + (ok ? '' : '  ' + (extra || ''))); });
  report('lois', laws(), ' ');
  const finish = () => { console.log(ko ? ko + ' contrôle(s) en échec sur ' + total : total + ' contrôles réussis'); process.exit(ko ? 1 : 0); };
  let left = CASES.length;
  const spawn = () => {
    if (next >= CASES.length) return;
    const k = next++, [name, , , check] = CASES[k], w = new Worker(__filename, { workerData: k });
    w.on('message', r => report(name, Object.assign({ 'valeurs finies': r.finite, 'bilan de résine à 4 % près': Math.abs(r.mass) < 4 }, check(r)), JSON.stringify(r)));
    w.on('error', e => report(name, { exécution: false }, e.message));
    w.on('exit', () => { if (--left === 0) finish(); else spawn(); });
  };
  for (let i = 0; i < Math.max(1, Math.min(4, os.cpus().length)); i++) spawn();
}
