// A reasonable player, headless. node bot.js [days] [seed] [style] [city]
const HS = require('./load.js');
const days = +process.argv[2] || 84, seed = +process.argv[3] || 1, style = process.argv[4] || 'good', city = process.argv[5] || 'delhi', quiet = process.argv[6] === 'q';
function play(days, seed, style, city, quiet) {
  const S = HS.newGame({ city, seed }), sim = new HS.Sim(S), R = HS.ROOMS; const log = [];
  let think = 0, starDay = {}, err = null, evs = 0; const t0 = Date.now();
  const G = () => sim.rooms('guest');
  const reserve = () => (sim.wageBill() + sim.powerBill()) * 2.2 + 4000;
  const can = a => S.cash - a > reserve();
  function build(t) {
    const sp = sim.spots(t); if (!sp.length) return 'space'; if (!can(sim.cb(R[t].cost))) return 'cash';
    // facilities low, rooms high, away from noise
    sp.sort((a, b) => (R[t].g ? b[0] - a[0] : a[0] - b[0]) || Math.abs(b[1]) - Math.abs(a[1])); sim.build(t, ...sp[0]); return 'ok';
  }
  let clr = null; // a wing being emptied for something bigger
  function clearWing(t) {
    const w = R[t].w; let best = null, bv = 1e12; if (S.half < w || clr || !can(sim.cb(R[t].cost))) return false;
    for (let f = 1; f < S.floors; f++) for (const sd of [-1, 1]) {
      const rs = S.rooms.filter(r => r.f === f && Math.sign(r.c) === sd); if (rs.some(r => !['std', 'dlx'].includes(r.t) || r.bl)) continue;
      const v = rs.reduce((s, r) => s + R[r.t].cost * r.lv, 0); if (v < bv) { bv = v; best = { f, sd, t }; }
    }
    if (best) clr = best; return !!best;
  }
  function clearing() {
    if (!clr) return false; const rs = S.rooms.filter(r => r.f === clr.f && Math.sign(r.c) === clr.sd);
    for (const r of rs) if (!r.shut) sim.plan(r.id, 'sell');
    if (!rs.length) { const w = R[clr.t].w, c = clr.sd < 0 ? -w : 1; if (sim.fits(clr.t, clr.f, c) && sim.build(clr.t, clr.f, c)) clr = null; else if (!sim.fits(clr.t, clr.f, c)) clr = null; }
    return true;
  }
  function space() {
    const fc = sim.floorCost(), p = HS.PLOT[S.half + 1];
    if (p && p.star <= S.stars && can(sim.plotCost()) && (S.floors >= HS.MAX_FLOORS[S.stars] || sim.plotCost() < fc * 2.2)) return sim.buyPlot();
    if (S.floors < HS.MAX_FLOORS[S.stars] && can(fc)) return sim.addFloor();
    if (p && p.star <= S.stars && can(sim.plotCost())) return sim.buyPlot();
  }
  function staff() {
    const n = G().length, c = k => sim.count(k), want = { desk: 1 + (n > 13) + (n > 26), house: Math.ceil(n / 5.5), fix: S.day > 2 ? 1 + (n > 14) + (n > 28) : 0, serve: c('cafe') ? 1 + c('rest') + (S.roof.bar ? 1 : 0) + (n > 20) : 0, chef: c('rest') + (n > 18 && c('rest') ? 1 : 0), bell: S.stars >= 2 ? 1 + (n > 25) : 0, guard: S.stars >= 3 ? 1 : 0, spa: c('spa') * 2 };
    for (const r in want) if (sim.staffN(r) < want[r] && HS.ROLES[r].star <= S.stars && S.cash > reserve()) sim.hire(r);
    for (const r of HS.ROLE_KEYS) if (sim.staffN(r) && S.load[r] > 0.9 && sim.staffN(r) < HS.ROLES[r].max && can(5000)) { sim.hire(r); S.load[r] = 0.6; }
    for (const r of HS.ROLE_KEYS) if (sim.staffN(r) && S.skill[r] < 1 + S.stars * 0.75 && can(sim.trainCost(r) * 5)) sim.train(r);
  }
  function prices() {
    const d = S.days.slice(-3), sold = d.reduce((s, x) => s + x.sold, 0), av = d.reduce((s, x) => s + x.avail, 0), occ = av ? sold / av : 0.8;
    if (style === 'lazy') return; const aim = style === 'greedy' ? 0.3 : Math.min(0.82, Math.max(0.35, 0.62 - (occ - 0.8) * 0.9));
    for (const t of HS.GUEST_TYPES) { const f = sim.fair(t); let p = f * 0.6; for (let q = f * 0.5; q < f * 1.4; q += f * 0.02) if (sim.yes(t, q) >= aim) p = q; if (p > 7500 && p < 8700) p = 7500; sim.setPrice(t, Math.round(p / 50) * 50); }
  }
  function grow() {
    if (S.insp) return; if (clearing()) return; if (style === 'good' && S.stars >= 2 && S.stars < 5 && !S.loan.bal && S.day > 10 && S.cash < 200000 * S.stars) sim.borrow(Math.floor(sim.loanLimit() * 0.8)); if (sim.canInspect() && can(sim.starFee(S.stars + 1))) { sim.invite(); return; }
    const n = S.stars + 1, q = HS.STARS[n]; let blocked = '';
    const need = (t) => { const r = build(t); if (r === 'space') { if (!space() && S.floors >= HS.MAX_FLOORS[S.stars] && !(HS.PLOT[S.half + 1] && HS.PLOT[S.half + 1].star <= S.stars)) clearWing(t); } return r; };
    if (q) {
      if (!sim.count('cafe') && !S.rooms.some(r => r.t === 'cafe')) return need('cafe');
      for (const u of q.ups) if (S.ups[u] === undefined && HS.UPS[u].star <= S.stars) { if (can(sim.cb(HS.UPS[u].cost))) { sim.buyUp(u); return; } blocked = 'cash'; }
      for (const k in q.need) { const have = k === 'pool' || k === 'bar' ? S.roof[k] : S.rooms.filter(r => r.t === k).length; if (have < q.need[k]) { if (k === 'pool' || k === 'bar') { if (HS.ROOF[k].star <= S.stars) { if (can(sim.cb(HS.ROOF[k].cost))) return sim.buyRoof(k); blocked = 'cash'; } } else if (R[k].star <= S.stars) { const r = need(k); if (r === 'ok') return; blocked = r; } } }
      const guests = G().length; if (guests < q.rooms && !(blocked === 'cash' && guests > q.rooms * 0.75)) { const d = S.days.slice(-3), full = d.reduce((s, x) => s + x.lf + x.lt, 0); const t = S.stars >= 2 && sim.spots('dlx').length && S.rooms.filter(r => r.t === 'dlx').length < guests * 0.55 ? 'dlx' : 'std'; const r = build(t); if (r === 'ok') return; if (r === 'space' && !space() && S.floors >= HS.MAX_FLOORS[S.stars]) { const x = S.rooms.find(r => r.t === 'dlx' && !r.g && !r.res && !r.bl && S.rooms.filter(q => q.t === 'dlx').length > 4); if (x) { const { f, c } = x; sim.sellRoom(x.id); sim.build('std', f, c); sim.build('std', f, c + 1); } } }
    }
    if (S.day > 10 && S.ups.wifi === undefined && can(HS.UPS.wifi.cost * 2)) return sim.buyUp('wifi');
    for (const u of ['genset', 'web', 'neon', 'cards', 'sound', 'lift2', 'solar', 'linen', 'loyal', 'conc', 'lift3']) if (S.ups[u] === undefined && HS.UPS[u].star <= S.stars && can(sim.cb(HS.UPS[u].cost) * 3)) return sim.buyUp(u);
    for (const t of ['staff', 'laundry', 'spa', 'shop', 'kids', 'gym']) if (R[t].star <= S.stars && !S.rooms.some(r => r.t === t) && can(sim.cb(R[t].cost) * 2.5)) { const r = build(t); if (r === 'ok') return; if (r === 'space' && can(sim.floorCost() * 2)) return space(); }
    if (!S.roof.bar && S.stars >= 3 && can(HS.ROOF.bar.cost * 2)) return sim.buyRoof('bar');
    const lv = S.rooms.filter(r => r.lv < Math.min(3, S.stars) && !r.g && !r.res && !r.bl && can(sim.upCost(r) * 3)); if (lv.length) return sim.upgrade(lv.sort((a, b) => sim.upCost(a) - sim.upCost(b))[0].id);
    const worn = S.rooms.find(r => r.cond < 55 && !r.g && !r.res && !r.bl && can(sim.refurbCost(r) * 3)); if (worn) return sim.refurb(worn.id);
    if (can(sim.floorCost() * 3) && G().length < 44) { const r = build(S.stars >= 3 && sim.spots('suite').length ? 'suite' : 'dlx'); if (r === 'space') space(); }
    if (S.stars >= 5 && can(1500000)) build('royal');
  }
  try {
    while (S.t < days * HS.K.DAY && !S.over) {
      sim.step(0.1); sim.fx.length = 0;
      if (S.ev.cur) { const o = sim.evOpts(); let i = style === 'good' ? 0 : Math.floor(Math.random() * o.length); if (o[i].c > S.cash * 0.5) i = o.length - 1; sim.choose(i); evs++; }
      if (S.t > think) { think = S.t + 6; staff(); grow(); if (style === 'good') { if (S.touch > 1 && S.reqs.length) sim.touchReq(S.reqs[0].id); if (S.stars >= 2) { const d = S.days.slice(-4), oc = d.reduce((s, x) => s + x.sold, 0) / Math.max(1, d.reduce((s, x) => s + x.avail, 0)); for (const k of ['cabs', 'sales', 'reels', 'schools', 'fairs', 'planners']) if (HS.MKT[k].star <= S.stars) S.mkt[k] = oc < 0.8 && can(HS.MKT[k].cost * 20) ? 1 : oc > 0.92 ? 0 : S.mkt[k]; } } }
      if (sim.phase < 0.002) prices();
      if (!starDay[S.stars]) starDay[S.stars] = S.day;
      if (S.day % 7 === 0 && sim.phase < 0.0012 && S.hist.length > log.length) { const m = S.hist[S.hist.length - 1]; log.push(m); if (!quiet) console.log(`${HS.MON3[m.m]} y${m.y} ★${m.stars} rooms ${String(G().length).padStart(2)} F${S.floors} occ ${(m.occ * 100).toFixed(0).padStart(3)}% adr ${String(m.adr).padStart(5)} revpar ${String(m.revpar).padStart(5)} | rev ${HS.short((m.rooms || 0) + (m.food || 0) + (m.events || 0) + (m.other || 0)).padStart(10)} (R ${HS.short(m.rooms || 0)} F ${HS.short(m.food || 0)} E ${HS.short(m.events || 0)} O ${HS.short(m.other || 0)}) ebitda ${HS.short(m.ebitda).padStart(9)} | cash ${HS.short(m.cash).padStart(9)} val ${HS.short(m.value).padStart(9)} | rating ${m.rating.toFixed(2)} staff ${S.staff.length} mood ${sim.avgMood().toFixed(0)} load ${HS.ROLE_KEYS.filter(k => sim.staffN(k)).map(k => k[0] + (S.load[k] * 100).toFixed(0)).join(' ')} g${S.goal}`); }
    }
  } catch (e) { err = e; console.error('CRASH day', S.day, e.stack); }
  return { S, sim, starDay, log, ms: Date.now() - t0, evs, err };
}
module.exports = play;
if (require.main === module) {
  const r = play(days, seed, style, city, quiet), S = r.S;
  console.log('stars by day', r.starDay, 'over', S.over, 'bail', S.flags.bail, 'events', r.evs, 'ms', r.ms, 'save KB', (JSON.stringify(S).length / 1024).toFixed(0));
  const st = {}; for (const p of S.parties) st[p.st + (p.st === 'go' ? ':' + p.then : '')] = (st[p.st + (p.st === 'go' ? ':' + p.then : '')] || 0) + 1; console.log('parties', st, 'orders', S.orders.length, 'reqs', S.reqs.length, 'q', S.q.length);
  const last = S.days.slice(-7); console.log('last week looks/book/price/full/type/walk', last.map(d => [d.looks, d.book, d.lp, d.lf, d.lt, d.walk].join('/')).join('  '));
  const mom = {}; for (const p of S.parties) for (const k in p.mom) { mom[k] = mom[k] || [0, 0]; mom[k][0] += p.mom[k]; mom[k][1]++; } console.log('moments', Object.entries(mom).map(([k, v]) => k + ' ' + (v[0] / v[1]).toFixed(1) + 'x' + v[1]).join(', '));
  console.log(S.reviews.slice(0, 6).map(v => v.stars + '★ ' + v.name + ': ' + v.text).join('\n'));
}
