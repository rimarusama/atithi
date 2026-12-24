// Runs the bot across seeds and cities and fails on broken invariants
const HS = require('./load.js'); const Sim = HS.Sim, step = Sim.prototype.step; let bad = {}, n = 0;
const flag = (k, x) => { bad[k] = bad[k] || [0, x]; bad[k][0]++; };
Sim.prototype.step = function (dt) {
  step.call(this, dt); if (++n % 50) return; const S = this.S;
  if (!isFinite(S.cash) || !isFinite(S.rating)) flag('nan', S.day);
  for (const p of S.parties) {
    const key = p.st + '|' + (p.then || '') + '|' + p.f + '|' + p.x.toFixed(1) + '|' + p.z.toFixed(1); p._k === key ? p._n += 5 : (p._k = key, p._n = 0);
    if (p._n > 60 && !['room', 'out', 'lob'].includes(p.st)) flag('stuck ' + p.st + ':' + (p.then || ''), { day: S.day, h: this.hour.toFixed(1), lw: p.lw, path: JSON.stringify(p.path.slice(0, 2)), lift: S.lift.st + S.lift.y.toFixed(1) + ' w' + S.lift.wait.length });
    if (p.room && !this.R.has(p.room)) flag('party room gone', S.day);
  }
  for (const r of S.rooms) { if (r.g && !this.P.has(r.g)) flag('ghost guest ' + r.t, S.day); if (r.res && !this.P.has(r.res)) flag('ghost res', S.day); if (r.rv && !(this.T.get(r.rv) || {}).task) { r._v = (r._v || 0) + 5; if (r._v > 20) flag('ghost reserve', { day: S.day, r: r.t }); } else r._v = 0; if (r.g && ![...S.parties].some(p => p.room === r.id && p.id === r.g)) flag('room/party mismatch', S.day); }
  for (const o of S.orders) { if (!this.P.has(o.p)) flag('order no party', S.day); o._n = (o._n || 0) + 5; if (o._n > 90) flag('old order ' + o.st, { day: S.day, rs: o.rs, s: o.s }); }
};
const play = require('./bot.js'); let days = +process.argv[2] || 150, crash = 0;
for (const [c, sd, st] of [['delhi', 1, 'good'], ['delhi', 12, 'lazy'], ['delhi', 13, 'greedy'], ['goa', 4, 'good'], ['udaipur', 5, 'good'], ['delhi', 6, 'good'], ['goa', 7, 'lazy']]) { const r = play(days, sd, st, c, true); if (r.err) crash++; console.log(c, sd, st, JSON.stringify(r.starDay), 'cash', HS.short(r.S.cash), 'rating', r.S.rating.toFixed(2), 'over', r.S.over, 'bail', r.S.flags.bail || 0, 'saveKB', (JSON.stringify(r.S).length / 1024).toFixed(0)); }
console.log(Object.keys(bad).length ? bad : 'invariants hold', 'crashes', crash); process.exitCode = crash || Object.keys(bad).length ? 1 : 0;
