/* Atithi: the simulation. No drawing here, so it also runs in Node for balance tests.
   S is the whole saved game (plain JSON). Sim moves it forward in small steps and
   pushes things worth showing (money, moods, toasts) into sim.fx for the view to drain. */
(function () {
  const HS = window.HS, K = HS.K, ROOMS = HS.ROOMS;
  const { SW, FH, DAY } = K;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const REV = ['rooms', 'food', 'events', 'other'];
  const COST = ['wages', 'cogs', 'ota', 'power', 'supplies', 'repairs', 'mkt', 'taxes'];
  HS.REV = REV; HS.COST = COST;

  // GST on a hotel room night in India since 22 Sep 2025: 5% up to 7,500, 18% above
  HS.gst = rate => rate > 7500 ? 0.18 : 0.05;

  // Nights pass faster than days: 6:00 to 23:00 takes 84% of the day
  HS.hourAt = p => p < 0.84 ? 6 + p / 0.84 * 17 : (23 + (p - 0.84) / 0.16 * 7) % 24;
  HS.phaseAt = h => h >= 6 && h <= 23 ? (h - 6) / 17 * 0.84 : 0.84 + ((h + 24 - 23) % 24) / 7 * 0.16;

  HS.newGame = function (o) {
    o = o || {};
    const city = HS.CITIES[o.city] ? o.city : 'delhi', C = HS.CITIES[city];
    const S = {
      v: 1, city, name: o.name || 'Hotel Atithi', rng: (o.seed || 7) >>> 0, t: 0, day: 0, m0: C.startMonth,
      cash: C.start + (o.bonus || 0), loan: { bal: 0, emi: 0, left: 0 }, stars: 1, half: 2, floors: 3,
      price: {}, wkend: 0, peak: 0, late: 0, ota: 1, bfast: 0, pay: 1, mkt: {}, ups: {}, roof: { bar: 0, pool: 0 },
      lift: { y: 0, dir: 0, st: 'idle', tm: 0, open: 0, riders: [], wait: [], bad: 0 },
      rooms: [], staff: [], parties: [], q: [], orders: [], reqs: [], looks: [], nid: 1,
      rating: 3.4, rn: 0, reviews: [], touch: 3, touchT: 0, skill: {}, load: {}, mods: [], wed: null, insp: null, conf: 0,
      bk: {}, hist: [], days: [], today: null, best: { occN: 0, weddings: 0, value: 0, five: 0, guests: 0 },
      goal: 0, flags: {}, ev: { t: DAY * 1.55, cd: {}, cur: null }, broke: 0, over: 0, legacy: o.legacy || 0,
      use: { pool: [0, 0, 0, 0], bar: [0, 0, 0, 0] },
    };
    for (const t of HS.GUEST_TYPES) S.price[t] = Math.round(ROOMS[t].ref * C.rate * 0.94 / 50) * 50;
    for (const r of HS.ROLE_KEYS) { S.skill[r] = 1; S.load[r] = 0; }
    const sim = new Sim(S);
    for (const [f, c] of [[1, -2], [1, -1], [1, 1], [2, -1]]) sim.placeRoom('std', f, c, 0);
    S.rooms.forEach((r, i) => { r.cond = [58, 72, 64, 80][i]; r.cl = 84; });
    sim.addStaff('desk'); sim.addStaff('house');
    sim.newDay(true);
    // the house is not empty: one guest asleep upstairs, one at the gate, two more by breakfast
    sim.settle(sim.addParty('biz', { n: 1, nights: 1, price: S.price.std, room: S.rooms[1] }), 'sleep');
    S.looks.unshift([0.8, 'back', 2, 0], [10, 'cpl', 2, 0], [20, 'tour', 2, 0]); S.looks.sort((a, b) => a[0] - b[0]);
    return S;
  };

  class Sim {
    constructor(S) {
      this.S = S; this.fx = []; this.C = HS.CITIES[S.city];
      this.R = new Map(S.rooms.map(r => [r.id, r]));
      this.P = new Map(S.parties.map(p => [p.id, p]));
      this.T = new Map(S.staff.map(s => [s.id, s]));
      if (S.insp) this.T.set(S.insp.a.id, S.insp.a);
      this.clock(); this.relayout();
    }

    /* ---- small tools ---- */
    rnd() { // mulberry32, state lives in the save
      let a = this.S.rng = (this.S.rng + 0x6D2B79F5) | 0;
      a = Math.imul(a ^ a >>> 15, 1 | a); a = a + Math.imul(a ^ a >>> 7, 61 | a) ^ a;
      return ((a ^ a >>> 14) >>> 0) / 4294967296;
    }
    chance(p) { return this.rnd() < p; }
    int(a, b) { return a + Math.floor(this.rnd() * (b - a + 1)); }
    pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
    gauss() { return Math.sqrt(-2 * Math.log(this.rnd() + 1e-9)) * Math.cos(6.2832 * this.rnd()); }
    poisson(l) { let n = 0, p = Math.exp(-l), s = p, u = this.rnd(); while (u > s && n < 200) { n++; p *= l / n; s += p; } return n; }
    weighted(o) { let s = 0; for (const k in o) s += o[k]; let u = this.rnd() * s; for (const k in o) { u -= o[k]; if (u <= 0) return k; } return Object.keys(o)[0]; }
    id() { return this.S.nid++; }
    emit(k, o) { if (this.fx.length < 400) this.fx.push(Object.assign({ k }, o)); }
    toast(t, tone, go) { this.emit('toast', { t, tone, go }); }

    /* ---- clock ---- */
    clock() {
      const S = this.S, p = (S.t % DAY) / DAY;
      this.phase = p; this.hour = HS.hourAt(p);
      this.monthN = Math.floor(S.day / 7); this.month = (S.m0 + this.monthN) % 12; this.dow = S.day % 7;
      this.year = 1 + Math.floor(this.monthN / 12);
      this.cal = HS.CAL[this.month + '-' + this.dow] || null;
      this.sky = this.C.sky[this.month];
      // rain falls on most monsoon days, decided by the day number so a reload agrees
      const w = (S.day * 7919 + 13) % 10;
      this.rainy = this.sky === 'rain' && w < 7;
      this.foggy = this.sky === 'fog' && w < 6;
    }
    get season() { return this.C.season[this.month]; }
    get weekend() { return this.dow === 4 || this.dow === 5; }

    /* ---- building queries ---- */
    rooms(k) { return this.S.rooms.filter(r => k === 'guest' ? ROOMS[r.t].g : k ? r.t === k : 1); }
    count(t) { let n = 0; for (const r of this.S.rooms) if (r.t === t && !r.bl) n++; return n; }
    best(t) { let b = null; for (const r of this.S.rooms) if (r.t === t && !r.bl && (!b || r.lv > b.lv)) b = r; return b; }
    at(f, c) { for (const r of this.S.rooms) if (r.f === f && c >= r.c && c < r.c + r.w) return r; return null; }
    minC(f) { return f === 0 ? 2 : 1; }
    fits(t, f, c) {
      const S = this.S, w = ROOMS[t].w, lo = this.minC(f);
      if (f < 0 || f >= S.floors) return false;
      for (let i = c; i < c + w; i++) if (Math.abs(i) < lo || Math.abs(i) > S.half || Math.sign(i) !== Math.sign(c) || this.at(f, i)) return false;
      return true;
    }
    spots(t) { // every legal place, one per starting column
      const out = [];
      for (let f = 0; f < this.S.floors; f++) for (let c = -this.S.half; c <= this.S.half; c++) if (this.fits(t, f, c)) out.push([f, c]);
      return out;
    }
    roomNo(id) { const r = typeof id === 'object' ? id : this.R.get(id); return r ? r.f * 100 + r.c + 5 : ''; }
    left(r) { return (r.c - 0.5) * SW; }
    mid(r) { return (r.c + (r.w - 1) / 2) * SW; }
    freeRooms(t) { return this.S.rooms.filter(r => r.t === t && !r.bl && !r.br && !r.g && !r.res).length; }
    guestsIn() { let n = 0; for (const p of this.S.parties) if (p.room) n += p.n; return n; }
    staffN(role) { let n = 0; for (const s of this.S.staff) if (s.role === role) n++; return n; }

    relayout() { // noise map, recomputed whenever the building changes
      const S = this.S, src = [];
      const night = { cafe: 0.4, rest: 0.6, laundry: 0.8, kids: 0.35, gym: 0.45, banq: 0, shop: 0.2, conf: 0, spa: 0, staff: 0.5 };
      for (const r of S.rooms) if (!r.bl && ROOMS[r.t].noise) src.push([r.f, r.c, r.c + r.w - 1, ROOMS[r.t].noise * night[r.t]]);
      for (let f = 0; f < S.floors; f++) src.push([f, 0, 0, 1.3]);
      src.push([0, -1, 1, 1.6]);
      if (S.roof.bar) src.push([S.floors, -S.half, -1, 5]);
      if (S.roof.pool) src.push([S.floors, 1, S.half, 0.7]);
      this.wedN = S.wed && S.wed.st === 'live' ? 7 : 0;
      if (this.wedN) for (const r of S.rooms) if (r.t === 'banq') src.push([r.f, r.c, r.c + r.w - 1, 7]);
      this.noise = new Map();
      for (const r of S.rooms) {
        if (!ROOMS[r.t].g) continue;
        let n = 0; const a = r.c, b = r.c + r.w - 1;
        for (const [f, x, y, v] of src) {
          if (f === r.f) { if (y === a - 1 || x === b + 1) n += v; else if (y === a - 2 || x === b + 2) n += v * 0.3; }
          else if (Math.abs(f - r.f) === 1) { if (x <= b && y >= a) n += v * 0.7; else if (y === a - 1 || x === b + 1) n += v * 0.2; }
        }
        this.noise.set(r.id, S.ups.sound !== undefined ? n * 0.5 : n);
      }
    }

    /* ---- money ---- */
    cb(a) { return Math.round(a * this.C.build / 500) * 500; } // building costs in this city
    get starRate() { return HS.STAR_RATE[this.S.stars] * this.C.rate; }
    book(cat, a) { this.S.bk[cat] = (this.S.bk[cat] || 0) + a; }
    earn(a, cat, at) {
      a = Math.round(a); if (!a) return; this.S.cash += a; this.book(cat, a);
      if (REV.includes(cat)) this.S.today[cat] = (this.S.today[cat] || 0) + a;
      if (at) this.emit('money', { a, f: at.f, x: at.x, z: at.z || 0 });
    }
    cost(a, cat) {
      a = Math.round(a); if (!a) return; if (cat === 'food') cat = 'cogs'; if (cat === 'other' || !cat) cat = 'supplies';
      this.S.cash -= a; this.book(cat, a);
    }
    canPay(a) { return this.S.cash >= a; }

    /* ---- price of a night ---- */
    seasonPay() { return 1 + (this.season - 1) * 0.35; }
    modv(k) { let m = 1; for (const x of this.S.mods) if (x.k === k) m *= x.m; return m; }
    modadd(k) { let m = 0; for (const x of this.S.mods) if (x.k === k) m += x.m; return m; }
    peakDay() { return this.season >= 1.12 || !!(this.cal && (this.cal.all || this.cal.pay)); }
    rate(t, late) {
      const S = this.S; let p = S.price[t];
      if (this.weekend) p *= 1 + S.wkend / 100;
      if (this.peakDay()) p *= 1 + S.peak / 100;
      p *= this.modv('rate'); if (t === 'std') p *= this.modv('ratestd');
      if (late) p *= 0.75;
      return Math.round(p / 10) * 10;
    }
    lvAvg(t) { let s = 0, n = 0; for (const r of this.S.rooms) if (r.t === t && !r.bl) { s += [0, 1, 1.15, 1.32][r.lv] * (r.cond < 55 ? 0.93 : 1); n++; } return n ? s / n : 1; }
    // What a typical guest of a segment would pay per night, tax included
    fair(t, seg) {
      const r = ROOMS[t];
      return r.ref * this.starRate * this.lvAvg(t) * this.seasonPay() * (seg ? HS.SEGS[seg].pay : 1.08) * (this.cal && this.cal.pay || 1)
        * (0.9 + (this.S.rating - 3) * 0.1) * this.modv('pay') * 1.1;
    }
    // Share of interested guests who would accept a price: used by the Rates sheet and the revenue manager
    yes(t, price) {
      const tot = price * (1 + HS.gst(price)); let s = 0, n = 0;
      for (const k of HS.SEG_KEYS) {
        const g = HS.SEGS[k], w = g.looks[this.S.stars - 1] * (g.pref[t] || 0) * this.C.seg[k]; if (!w) continue;
        const z = Math.log(this.fair(t, k) / tot) / 0.2;
        s += w * 0.5 * (1 + erf(z / 1.4142)); n += w;
      }
      return n ? s / n : 0;
    }

    /* ---- demand ---- */
    lookRate(k) {
      const S = this.S, g = HS.SEGS[k];
      const dow = { biz: [1.25, 1.3, 1.3, 1.2, 0.8, 0.35, 0.8], cpl: [0.7, 0.7, 0.75, 0.9, 1.4, 1.75, 0.8], fam: [0.8, 0.75, 0.8, 0.9, 1.35, 1.5, 0.9] }[k];
      let l = g.looks[S.stars - 1] * this.C.seg[k] * this.season * (dow ? dow[this.dow] : 1);
      if (k === 'fam' && (this.month === 4 || this.month === 5 || this.month === 11)) l *= 1.35;
      if (k === 'biz') l *= 0.75 + 0.25 / this.season; // business is less seasonal
      if (k === 'biz' && this.count('conf')) l *= 1.18 + 0.06 * this.best('conf').lv;
      if (k === 'fam' && this.count('kids')) l *= 1.15;
      if (S.roof.pool && (k === 'cpl' || k === 'fam')) l *= 1.18;
      if (this.cal) { l *= this.cal.all || 1; l *= this.cal.seg && this.cal.seg[k] || 1; }
      const r = S.rating;
      l *= r < 3 ? 0.35 + (r - 1) * 0.175 : r < 4 ? 0.7 + (r - 3) * 0.36 : 1.06 + (r - 4) * 0.36;
      let m = 1; for (const c in S.mkt) if (S.mkt[c] && HS.MKT[c].up[k]) m += HS.MKT[c].up[k];
      l *= m * this.modv('all') * this.modv(k);
      if (S.ups.neon !== undefined) l *= 1.08;
      if (S.ups.loyal !== undefined) l *= 1.1;
      if (!S.ota) l *= S.ups.loyal !== undefined ? 0.72 : S.ups.web !== undefined ? 0.6 : 0.42;
      return l * (1 + S.legacy * 0.04);
    }
    planLooks() {
      const S = this.S; S.looks = [];
      for (const k of HS.SEG_KEYS) {
        const n = this.poisson(this.lookRate(k));
        for (let i = 0; i < n; i++) { const h = clamp(15.2 + this.gauss() * 2.9, 8, 21.6); S.looks.push([S.day * DAY + HS.phaseAt(h) * DAY, k, 1, 0]); }
        if (S.late) { const m = this.poisson(this.lookRate(k) * 0.3); for (let i = 0; i < m; i++) S.looks.push([S.day * DAY + HS.phaseAt(20.6 + this.rnd() * 2) * DAY, k, 1, 1]); }
      }
      S.looks.sort((a, b) => a[0] - b[0]);
    }
    rush(n, mix, pay) {
      const S = this.S;
      for (let i = 0; i < n; i++) S.looks.push([S.t + 2 + this.rnd() * DAY * 0.22, this.weighted(mix), pay || 1, 0]);
      S.looks.sort((a, b) => a[0] - b[0]);
    }
    otaShare() { const S = this.S; return !S.ota ? 0 : S.ups.loyal !== undefined ? 0.22 : S.ups.web !== undefined ? 0.35 : 0.6; }

    // One party considers booking. Returns the party, or the reason they did not.
    decide(k, payMul, late) {
      const S = this.S, g = HS.SEGS[k], T = S.today; T.looks++;
      const n = this.int(g.size[0], g.size[1]), z = Math.exp(this.gauss() * 0.2) * (payMul || 1);
      const w = {}; let any = 0;
      for (const t of HS.GUEST_TYPES) if (g.pref[t] && ROOMS[t].cap >= n && this.count(t)) { w[t] = g.pref[t]; any = 1; }
      const lose = why => { T.lost[why]++; T.lostSeg[k] = (T.lostSeg[k] || 0) + 1; if (why !== 'type' && this.chance(0.45)) this.emit('pass', { why }); return why; };
      if (!any) return lose('type');
      const first = this.weighted(w), order = [first, ...Object.keys(w).filter(t => t !== first).sort((a, b) => w[b] - w[a])];
      const lim = this.fair(first, k) * z * 1.35; let why = 'full';
      for (const t of order) {
        const cand = S.rooms.filter(r => r.t === t && !r.bl && !r.br && !r.g && !r.res && !r.shut);
        if (!cand.length) continue;
        const p = this.rate(t, late), tot = p * (1 + HS.gst(p)), wtp = Math.min(this.fair(t, k) * z, t === first ? 1e12 : lim);
        if (wtp < tot) { why = 'price'; continue; }
        cand.sort((a, b) => this.score(b, k) - this.score(a, k));
        T.book++;
        return this.addParty(k, { n, price: p, room: cand[0], fair: wtp, ota: this.chance(this.otaShare()) ? 1 : 0 });
      }
      return lose(why);
    }
    score(r, k) { return (r.dirty ? 0 : 4) + r.lv * 2 + r.cond / 40 + r.f * (k === 'cpl' || k === 'tour' ? 0.6 : 0.2) - (this.noise.get(r.id) || 0) * (k === 'back' ? 0.2 : 0.7); }

    addParty(k, o) {
      const S = this.S, g = HS.SEGS[k]; let r = o.room;
      if (!r) { const c = S.rooms.filter(q => (o.type ? q.t === o.type : ROOMS[q.t].g) && !q.bl && !q.br && !q.g && !q.res && !q.shut); if (!c.length) return null; c.sort((a, b) => this.score(b, k) - this.score(a, k)); r = c[0]; }
      const f = this.chance(0.5), x = k === 'tour', N = HS.NAMES;
      const cab = this.chance(k === 'back' ? 0.25 : 0.7) ? 1 : 0;
      const p = {
        id: this.id(), seg: k, n: o.n || this.int(g.size[0], g.size[1]), seed: this.int(1, 1e6),
        name: o.name || this.pick(N[(x ? 'x' : '') + (f ? 'f' : 'm')]) + ' ' + this.pick(N.l) + '.',
        f: 0, x: 0, y: 0, z: 0, lane: 0.3 + this.rnd() * 0.5, sp: 3, path: [], st: 'cab', tm: 0, hid: 1,
        nights: o.nights || this.int(g.nights[0], g.nights[1]), left: 0, price: o.price || 0, ota: o.ota || 0,
        sat: 0, mom: {}, wait: 0, lw: 0, lt: 0, ln: 0, room: 0, rid: r.id, act: '', did: {}, ate: 0, crew: o.crew || 0, vip: o.vip || 0,
        wake: 6.8 + this.rnd() * 1.6, bed: 21.9 + this.rnd() * 1, co: 8 + this.rnd() * 2.6, fair: o.fair || 0, hue: this.rnd(),
      };
      p.left = p.nights; p.sat = 62 - (S.stars - 1) * 3.2; r.res = p.id;
      if (cab) { p.x = this.rnd() * 2 - 1 + (this.chance(0.5) ? 1.6 : -1.6); p.z = 4.3; p.tm = 3.2; this.emit('cab', { x: p.x, id: p.id }); }
      else { p.x = (this.chance(0.5) ? 1 : -1) * 17; p.z = 2.4 + this.rnd() * 0.7; p.tm = 0.1; }
      S.parties.push(p); this.P.set(p.id, p); S.best.guests += p.n;
      return p;
    }
    settle(p, act) { const r = this.R.get(p.rid); r.res = 0; r.g = p.id; Object.assign(p, { room: r.id, st: 'room', act, hid: 0, tm: 2, f: r.f, y: r.f * FH, x: this.mid(r), z: -0.9, bag: 0 }); } // straight into the room, no arrival
    vip(kind, mul, nights) {
      const S = this.S, c = S.rooms.filter(r => ROOMS[r.t].g && !r.bl && !r.br && !r.g && !r.res); if (!c.length) return false;
      c.sort((a, b) => ROOMS[b.t].ref * b.lv - ROOMS[a.t].ref * a.lv);
      const price = Math.round(this.rate(c[0].t) * mul);
      this.addParty('vip', { room: c[0], price, nights, n: 1, vip: kind, ota: 0, fair: price * 1.4 }); return true;
    }

    /* ---- walking, stairs, lift ---- */
    route(a, f, x, z) { // path from where a stands to floor f, x, z
      const P = [], zc = a.lane, out = a.f === 0 && a.z > K.CD, goOut = f === 0 && z > K.CD, ex = clamp(a.x, -0.9, 0.9);
      if (out && goOut) { a.path = [['w', x, z]]; return; }
      if (out) { P.push(['w', ex, 2.1], ['w', ex, zc]); } else if (a.z < 0.05) P.push(['w', a.x, zc]);
      if (a.f !== f) {
        const d = Math.abs(f - a.f), S = this.S;
        // people compare the climb with the crowd at the lift
        const crowd = S.lift.wait.reduce((s, w) => s + w.n, 0), v = this.liftSpeed, climb = 2.1 * d + Math.max(0, d - 2) * 1.8 + (a.bag ? 4.5 : 0), ride = 2.4 + d * FH / v * 1.7 + crowd / this.liftCap * (S.floors * FH * 2 / v + 2.4);
        const stairs = S.lift.bad || climb < ride * (0.75 + this.rnd() * 0.5);
        if (stairs) P.push(['w', K.STAIRX, zc], ['s', f]);
        else P.push(['w', K.LIFTX + (this.rnd() - 0.5) * 1.1, zc], ['l', f], ['w', K.LIFTX, zc]);
      }
      if (goOut) { const e2 = this.rnd() * 1.4 - 0.7; P.push(['w', e2, zc], ['w', e2, 2.1], ['w', x, z]); }
      else { P.push(['w', x, zc]); if (Math.abs(z - zc) > 0.05) P.push(['w', x, z]); }
      a.path = P;
    }
    move(a, dt) { // true when the path is finished
      let d = a.sp * dt; a.mv = 0;
      while (a.path.length) {
        const s = a.path[0];
        if (s[0] === 'w') {
          const dx = s[1] - a.x, dz = s[2] - a.z, l = Math.hypot(dx, dz);
          if (l <= d) { a.x = s[1]; a.z = s[2]; d -= l; a.path.shift(); if (l > 0.01) a.mv = 1; if (d <= 0) return !a.path.length; continue; }
          a.x += dx / l * d; a.z += dz / l * d; a.dir = Math.atan2(dx, dz); a.mv = 1; return false;
        }
        if (s[0] === 's') {
          if (a.su === undefined || a.su === null) a.su = a.f;
          const up = s[1] > a.su ? 1 : -1; a.mv = 1;
          a.su += up * Math.min(Math.abs(s[1] - a.su), d / 6.2);
          this.onStairs(a, up);
          if (a.su === s[1]) { a.f = s[1]; a.y = a.f * FH; a.su = null; a.x = K.STAIRX; a.z = 0.1; a.path.shift(); d = 0; return !a.path.length; }
          return false;
        }
        if (s[0] === 'l') {
          const L = this.S.lift;
          if (a.f === s[1]) { a.path.shift(); continue; }
          if (!a.lw) {
            if (L.bad) { a.path[0] = ['s', s[1]]; a.path.unshift(['w', K.STAIRX, a.lane]); continue; }
            a.lw = 1; L.wait.push({ s: a.role ? 1 : 0, id: a.id, f: a.f, to: s[1], n: a.n || 1, t: this.S.t });
          }
          return false;
        }
      }
      return true;
    }
    onStairs(a, up) {
      const fl = Math.floor(a.su + 1e-9), u = a.su - fl;
      a.y = (fl + u) * FH;
      if (u < 0.45) { a.x = 1.08; a.z = -0.2 - u / 0.45 * 2.4; a.dir = up > 0 ? Math.PI : 0; }
      else if (u < 0.55) { a.x = 1.08 - (u - 0.45) * 10 * 0.68; a.z = -2.85; a.dir = up > 0 ? -Math.PI / 2 : Math.PI / 2; }
      else { a.x = 0.4; a.z = -2.6 + (u - 0.55) / 0.45 * 2.4; a.dir = up > 0 ? 0 : Math.PI; }
    }
    get liftCap() { const u = this.S.ups; return u.lift3 !== undefined ? 20 : u.lift2 !== undefined ? 12 : 8; }
    get liftSpeed() { const u = this.S.ups; return u.lift3 !== undefined ? 14 : u.lift2 !== undefined ? 9 : 5; }
    who(w) { return w.s ? this.T.get(w.id) : this.P.get(w.id); }
    stepLift(dt) {
      const S = this.S, L = S.lift, sp = this.liftSpeed, cap = this.liftCap;
      const load = () => L.riders.reduce((s, r) => s + r.n, 0);
      const board = fl => {
        let got = 0;
        for (let i = 0; i < L.wait.length; i++) {
          const w = L.wait[i]; if (w.f !== fl) continue;
          const a = this.who(w); if (!a) { L.wait.splice(i--, 1); continue; }
          const dr = Math.sign(w.to - fl);
          if (L.riders.length && L.dir && dr !== L.dir) continue;
          if (load() + w.n > cap && L.riders.length) continue;
          if (!L.riders.length) L.dir = dr;
          L.wait.splice(i--, 1); L.riders.push(w); a.lw = 2; got++;
          if (!w.s) { a.lt += S.t - w.t; a.ln++; }
        }
        return got;
      };
      // nobody waits forever: after a while people take the stairs
      for (let i = 0; i < L.wait.length; i++) {
        const w = L.wait[i]; if (S.t - w.t < 7 + Math.abs(w.to - w.f) * 1.4 || this.rnd() > dt * 0.3) continue;
        const a = this.who(w); L.wait.splice(i--, 1); if (!a) continue;
        a.lw = 0; if (!w.s) { a.lt += S.t - w.t; a.ln++; } a.path[0] = ['s', w.to]; a.path.unshift(['w', K.STAIRX, a.lane]);
      }
      if (L.st === 'open') {
        L.open = Math.min(1, L.open + dt * 8); L.tm -= dt;
        const fl = Math.round(L.y / FH);
        if (!L.bad && board(fl)) L.tm = Math.max(L.tm, 0.2);
        if (L.tm <= 0) L.st = 'shut';
        this.ride(L); return;
      }
      if (L.st === 'shut') { L.open -= dt * 8; if (L.open <= 0) { L.open = 0; L.st = 'idle'; } this.ride(L); return; }
      if (L.bad && !L.riders.length) {
        for (const w of L.wait) { const a = this.who(w); if (a) { a.lw = 0; a.path[0] = ['s', w.to]; a.path.unshift(['w', K.STAIRX, a.lane]); } }
        L.wait.length = 0; return;
      }
      const y = L.y / FH, ld = load(), stops = L.riders.map(r => r.to);
      let same = [], opp = []; // only stop for people who can actually fit
      for (const w of L.wait) if (!L.riders.length || ld + w.n <= cap) (Math.sign(w.to - w.f) === (L.dir || 1) ? same : opp).push(w.f);
      if (!stops.length && !same.length && !opp.length) { L.dir = 0; return; }
      if (!L.dir) { const all = [...stops, ...same, ...opp]; const t = all.reduce((b, f) => Math.abs(f - y) < Math.abs(b - y) ? f : b, all[0]); L.dir = Math.sign(t - y) || 1; same = same.concat(opp); opp = same; }
      const ahead = l => l.filter(f => (f - y) * L.dir > -1e-6);
      let go = ahead(stops).concat(ahead(same)), tgt;
      if (go.length) tgt = go.reduce((b, f) => Math.abs(f - y) < Math.abs(b - y) ? f : b, go[0]);
      else { const o = ahead(opp); if (o.length) tgt = o.reduce((b, f) => Math.abs(f - y) > Math.abs(b - y) ? f : b, o[0]); else { L.dir = -L.dir; return; } }
      const dy = tgt * FH - L.y, st = sp * dt;
      if (Math.abs(dy) <= st) {
        L.y = tgt * FH; const off = L.riders.filter(r => r.to === tgt); L.riders = L.riders.filter(r => r.to !== tgt);
        for (const r of off) { const a = this.who(r); if (!a) continue; a.lw = 0; a.f = tgt; a.y = L.y; a.x = K.LIFTX; a.z = -0.5; a.path.shift(); }
        if (!L.riders.length && !L.wait.some(w => Math.sign(w.to - w.f) === L.dir && w.f === tgt)) L.dir = 0;
        L.st = 'open'; L.tm = 0.24 + 0.04 * off.length; if (off.length) this.emit('ding', { f: tgt });
      } else L.y += Math.sign(dy) * st;
      this.ride(L);
    }
    ride(L) { for (const r of L.riders) { const a = this.who(r); if (a) { a.y = L.y; a.x = K.LIFTX; a.z = -0.9; } } }

    /* ---- satisfaction ---- */
    sat(p, key, v) {
      if (!v) return; p.sat = clamp(p.sat + v, 0, 100); p.mom[key] = Math.round(((p.mom[key] || 0) + v) * 10) / 10;
      if (Math.abs(v) >= 3) this.emit('emo', { id: p.id, v, key });
    }
    satAll(key, v) { for (const p of this.S.parties) if (p.room) this.sat(p, key, v); }
    mood(v) { for (const s of this.S.staff) s.mood = clamp(s.mood + v, 0, 100); }
    roleMood(r, v) { for (const s of this.S.staff) if (s.role === r) s.mood = clamp(s.mood + v, 0, 100); }
    avgMood() { const a = this.S.staff; return a.length ? a.reduce((s, x) => s + x.mood, 0) / a.length : 60; }
    rep(v) { this.S.rating = clamp(this.S.rating + v, 1, 5); }
    mod(k, m, days, label) { this.S.mods.push({ k, m, u: this.S.day + days, l: label }); }
    breakRoom(kind) {
      const c = this.S.rooms.filter(r => ROOMS[r.t].g && !r.bl && !r.br); if (!c.length) return;
      this.fail(this.pick(c), kind);
    }
    wear(v, f) { for (const r of this.S.rooms) if (f === undefined || r.f === f) r.cond = Math.max(8, r.cond - v); }

    /* ---- front desk ---- */
    qPos(i) { return i < 9 ? [-3.35 + i * 0.86, 0.24] : [Math.min(6, -1 + (i - 9) * 0.86), 2.5]; }
    joinQ(p, co) { p.st = 'q'; p.isCo = co ? 1 : 0; p.wait = 0; this.S.q.push(p.id); }
    stepDesk(s, i, dt) {
      const S = this.S;
      if (!this.goPost(s, 0, HS.LOBBY.desks[i], HS.LOBBY.postZ, dt)) return 0;
      s.dir = 0;
      if (s.cur) {
        const p = this.P.get(s.cur);
        if (!p) { s.cur = 0; return 0; }
        if (p.st === 'desk' && !p.path.length) {
          p.dir = Math.PI; s.tm -= dt * this.eff(s); s.work = 1;
          if (s.tm <= 0) { s.cur = 0; s.work = 0; p.isCo ? this.goodbye(p) : this.checkIn(p); }
        }
        return 1;
      }
      s.work = 0;
      while (S.q.length) {
        const p = this.P.get(S.q.shift()); if (!p) continue;
        s.cur = p.id; p.st = 'desk'; p.path = [['w', HS.LOBBY.desks[i], -0.75]];
        s.tm = (p.isCo ? 1.7 : 3.1) * (S.ups.cards !== undefined ? 0.6 : 1); return 1;
      }
      return 0;
    }
    checkIn(p) {
      const r = this.R.get(p.rid); if (!r) return this.leave(p);
      const w = p.wait; this.sat(p, 'queue', w < 5 ? 4 : w < 9 ? 1 : w < 14 ? -3 : w < 21 ? -8 : -14);
      this.emit('bell', {});
      p.room = r.id; r.res = 0; r.g = p.id; p.wait = 0;
      if (r.dirty || r.br) { p.st = 'lob'; const k = p.id % 4, s = HS.LOBBY.sofas[k]; p.path = [['w', s[0], p.lane], ['w', s[0], s[1]]]; }
      else this.toRoom(p, 1);
    }
    toRoom(p, first) {
      const r = this.R.get(p.room); if (!r) return this.leave(p);
      if (first) {
        p.bag = 1; p.first = 1;
        const b = this.S.staff.find(s => s.role === 'bell' && !s.task && !s.path.length);
        if (b) { b.task = { k: 'escort', p: p.id }; p.bell = 1; }
      }
      p.st = 'go'; p.then = 'room'; this.route(p, r.f, this.mid(r) + (this.rnd() - 0.5) * 0.6, -0.9);
    }
    arriveRoom(p) {
      const S = this.S, r = this.R.get(p.room); if (!r) return this.leave(p);
      p.st = 'room'; p.act = 'rest'; p.tm = 2.5 + this.rnd() * 5; p.bag = 0;
      if (!p.first) return; p.first = 0;
      const q = ROOMS[r.t].q[r.lv - 1], fairT = p.fair || p.price * 1.2, tot = p.price * (1 + HS.gst(p.price));
      this.sat(p, 'clean', r.cl >= 90 ? 6 : r.cl >= 76 ? 3 : r.cl >= 58 ? -3 : -11);
      this.sat(p, 'room', clamp((q - (43 + S.stars * 6.5)) * 0.34, -9, 9));
      if (r.cond < 62) this.sat(p, 'wear', r.cond < 45 ? -9 : -3);
      this.sat(p, 'value', clamp((fairT / (tot || 1) - 1.12) * 20, -8, 8));
      if (r.f >= 3) this.sat(p, 'view', Math.min(6, (r.f - 2) * 1.1) * (p.seg === 'cpl' || p.seg === 'tour' ? 1.4 : 0.8));
      if (p.bell) { this.sat(p, 'bags', 4); this.earn(this.int(4, 15) * 10 * Math.sqrt(S.stars), 'other', p); }
      if (S.ups.linen !== undefined) this.sat(p, 'linen', 4);
      const wf = S.ups.wifi !== undefined; if (p.seg === 'biz') this.sat(p, 'wifi', wf ? 3 : -7); else if (p.seg === 'tour' && !wf) this.sat(p, 'wifi', -3);
      if (this.cal && this.cal.fest) this.sat(p, 'fest', 4);
    }
    checkout(p) {
      const S = this.S, r = this.R.get(p.room);
      if (r) { r.g = 0; r.dirty = 1; r.cl = Math.min(r.cl, 42); }
      p.room = 0; p.bag = 1; this.dropReq(p);
      // the stay as a whole
      const nights = Math.max(1, p.nights);
      if (!Object.keys(p.did).length && S.stars >= 2 && !p.crew) this.sat(p, 'fun', -2.5 * (S.stars - 1));
      if (p.ln && p.lt / p.ln > 5) this.sat(p, 'lift', -Math.min(9, (p.lt / p.ln - 5) * 0.9));
      const m = this.avgMood(); if (m > 74) this.sat(p, 'staffm', 4); else if (m < 40) this.sat(p, 'staffm', -4);
      if (S.ups.conc !== undefined && !p.crew) this.earn(p.n * nights * this.int(90, 260), 'other');
      p.st = 'go'; p.then = S.ups.cards !== undefined ? 'bye' : 'coq';
      this.route(p, 0, S.ups.cards !== undefined ? 0 : 0.6, p.lane);
    }
    goodbye(p) {
      const S = this.S;
      const V = S.voice = S.voice || {}; for (const k in V) V[k] *= 0.94; for (const k in p.mom) V[k] = (V[k] || 0) + p.mom[k] * 0.06 * 4; // what recent guests felt, by topic
      const v = p.sat, st = v >= 81 ? 5 : v >= 65 ? 4 : v >= 49 ? 3 : v >= 33 ? 2 : 1;
      if (!p.crew && (p.vip || this.chance(0.72))) {
        this.review({ seg: p.seg, name: p.name, stars: st, text: this.words(p, st), n: p.nights });
        if (p.vip) {
          const m = [0, 0.75, 0.82, 0.95, 1.2, 1.35][st];
          this.mod('all', m, 6, st >= 4 ? 'Creator loved it' : 'Creator review');
          this.toast(st >= 4 ? `${p.name} posted a ${st}-star story. Expect a rush.` : `${p.name} posted a ${st}-star story. Bookings will dip.`, st >= 4 ? 'good' : 'bad');
        }
      }
      this.emit('bye', { id: p.id, st });
      this.leave(p);
    }
    leave(p) {
      const r = this.R.get(p.room) || this.R.get(p.rid);
      if (r) { if (r.res === p.id) r.res = 0; if (r.g === p.id) { r.g = 0; r.dirty = 1; } }
      const S = this.S; S.q = S.q.filter(i => i !== p.id); this.freeSeat(p); this.dropReq(p);
      p.room = 0; p.st = 'lv'; this.route(p, 0, (this.chance(0.5) ? 1 : -1) * 18, 2.5 + this.rnd() * 0.6);
    }
    review(v) {
      const S = this.S; v.day = S.day; v.id = this.id(); S.reviews.unshift(v); if (S.reviews.length > 40) S.reviews.length = 40;
      S.rn++; const a = Math.max(0.042, 1 / (S.rn + 7)); S.rating += (v.stars - S.rating) * a;
      if (v.stars === 5) S.best.five++;
      this.emit('review', { v });
    }
    words(p, st) {
      const m = Object.entries(p.mom).filter(([k]) => HS.SAY[k]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
      const good = m.filter(x => x[1] >= 2 && HS.SAY[x[0]].g), bad = m.filter(x => x[1] <= -2 && HS.SAY[x[0]].b);
      const say = (x, s) => this.pick(HS.SAY[x[0]][s]); const out = [];
      if (st >= 4) { if (good[0]) out.push(say(good[0], 'g')); if (st === 4 && bad[0]) out.push(say(bad[0], 'b')); else if (good[1] && this.chance(0.5)) out.push(say(good[1], 'g')); }
      else { if (bad[0]) out.push(say(bad[0], 'b')); if (st === 3 && good[0]) out.push(say(good[0], 'g')); else if (bad[1]) out.push(say(bad[1], 'b')); }
      if (out.length < 2 || this.chance(0.35)) out.push(this.pick(HS.OPEN[st]));
      return out.join(' ');
    }

    /* ---- a party's day ---- */
    stepParty(p, dt) {
      const h = this.hour, S = this.S;
      switch (p.st) {
        case 'cab': p.tm -= dt; if (p.tm <= 0) { p.hid = 0; p.st = 'arr'; p.bag = 1; this.route(p, 0, 1.4, p.lane); } break;
        case 'arr': if (this.move(p, dt)) this.joinQ(p, 0); break;
        case 'q': {
          const [x, z] = this.qPos(S.q.indexOf(p.id)), dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz);
          p.mv = l > 0.05 ? 1 : 0; if (l > 0.02) { const d = Math.min(l, p.sp * dt); p.x += dx / l * d; p.z += dz / l * d; if (l > 0.1) p.dir = Math.atan2(dx, dz); } else p.dir = -Math.PI / 2;
          p.wait += dt;
          if (p.wait > 36) {
            if (p.isCo) { this.goodbye(p); break; }
            S.today.walk++; this.toast(`${p.name} gave up waiting at reception.`, 'bad', 'staff');
            this.review({ seg: p.seg, name: p.name, stars: 1, text: this.pick(HS.SAY.queue.b), n: 0 }); this.leave(p);
          }
          break;
        }
        case 'desk': this.move(p, dt); break;
        case 'lob': {
          this.move(p, dt); p.wait += dt; const r = this.R.get(p.room);
          if (!r) { this.leave(p); break; }
          if (!r.dirty && !r.br) { this.sat(p, 'ready', p.wait < 8 ? 0 : p.wait < 20 ? -4 : -10); this.toRoom(p, 1); }
          else if (p.wait > 55) { S.today.walk++; this.toast(`${p.name} left. Room ${this.roomNo(r)} was never ready.`, 'bad', 'staff'); this.review({ seg: p.seg, name: p.name, stars: 1, text: this.pick(HS.SAY.ready.b), n: 0 }); r.g = 0; p.room = 0; this.leave(p); }
          break;
        }
        case 'go':
          if (!this.move(p, dt)) break;
          if (p.then === 'room') this.arriveRoom(p);
          else if (p.then === 'eat') { p.st = 'eat'; p.sub = 'wait'; p.wait = 0; this.newOrder(p); }
          else if (p.then === 'fun') { p.st = 'fun'; p.tm = 6 + this.rnd() * 5; }
          else if (p.then === 'out') { p.st = 'out'; p.hid = 1; }
          else if (p.then === 'coq') this.joinQ(p, 1);
          else if (p.then === 'bye') this.goodbye(p);
          break;
        case 'room': this.inRoom(p, dt); break;
        case 'eat': this.dining(p, dt); break;
        case 'fun': p.tm -= dt; if (p.tm <= 0 || (p.seat && p.seat.k === 'pool' && this.rainy)) this.funDone(p); break;
        case 'out': if (h >= p.back || h < 5) { p.hid = 0; p.st = 'go'; p.then = 'room'; const r = this.R.get(p.room); if (!r) { this.leave(p); break; } this.route(p, r.f, this.mid(r), -0.9); } break;
        case 'lv': if (this.move(p, dt)) p.gone = 1; break;
      }
    }
    inRoom(p, dt) {
      const h = this.hour, S = this.S; p.tm -= dt;
      if (p.act === 'sleep') {
        if (h >= p.wake && h < 20) {
          p.act = 'rest'; p.tm = 1 + this.rnd() * 4; p.did.day = 0; delete p.did.day; p.ate = 0; p.outd = 0; p.co = clamp(p.co, h + 0.3, 11);
          const n = this.noise.get(p.room) || 0, sens = { biz: 1.25, cpl: 1.15, back: 0.6, wed: 0.3 }[p.seg] || 1;
          if (n > 1.4) this.sat(p, 'noise', -Math.min(9, (n - 1) * 1.7) * sens * (p.mom.noise ? 0.4 : 1)); else if (n < 0.8 && !p.mom.noise) this.sat(p, 'noise', 3);
          const r = this.R.get(p.room); if (r && r.cl < 55) this.sat(p, 'clean', -4);
        }
        return;
      }
      if (!p.rq && !p.crew && this.rnd() < 0.0085 * dt) this.askFor(p, S.rooms.some(r => r.t === 'rest' && !r.bl) && h > 7 && this.chance(0.45) ? 'food' : 'towel');
      if (p.tm > 0) return;
      p.tm = (h > 19 ? 7 : 5) + this.rnd() * 7; p.act = 'rest';
      if (p.left <= 0 && h >= p.co && h < 22) return this.checkout(p);
      if (h >= p.bed || h < 5) { p.act = 'sleep'; return; }
      this.next(p, h, 1);
    }
    next(p, h, inn) { // pick the next thing to do; true if they set off
      const S = this.S, r = this.R.get(p.room), g = HS.SEGS[p.seg], win = h < 11 ? 1 : h >= 12 && h < 15.6 ? 2 : h >= 18.4 && h < 21.8 ? 4 : 0, w = { rest: inn ? 5 + S.floors * 0.5 + (r && r.f > 2 ? S.lift.wait.length * 0.5 : 0) : 2 };
      if (win && !(p.ate & win)) w.eat = win === 2 ? 3 : 6;
      if (!p.outd && h > 9.4 && h < 14.6 && p.left > 0) w.out = { tour: 7, back: 6, biz: this.dow < 5 ? 11 : 3, fam: 3, cpl: 3, wed: 2, vip: 3 }[p.seg];
      if (h < 21.4) for (const k in g.fun) if (!p.did[k] && this.funOpen(k, h)) w['f:' + k] = g.fun[k];
      const c = this.weighted(w);
      if (c === 'eat') { p.ate |= win; if (!this.goEat(p)) { if (win === 4 && !p.mom.nofood && !this.count('rest')) this.sat(p, 'nofood', S.stars > 1 ? -8 : -4); if (win === 4 || win === 1) this.goOut(p, h + 2.4); } }
      else if (c === 'out') { p.outd = 1; this.goOut(p, p.seg === 'biz' ? 17 + this.rnd() * 2.5 : 16 + this.rnd() * 3); }
      else if (c.startsWith('f:')) this.goFun(p, c.slice(2));
      return p.st === 'go';
    }
    after(p) { // from the table or the spa, often straight on to the next thing
      const h = this.hour; if (p.room && h > 7 && h < 20.6 && !(p.left <= 0 && h >= p.co) && this.chance(0.6) && this.next(p, h, 0)) return; this.backToRoom(p);
    }
    goOut(p, back) { p.st = 'go'; p.then = 'out'; p.back = back; this.route(p, 0, (this.chance(0.5) ? 1 : -1) * 14, 2.4 + this.rnd() * 0.7); }

    /* ---- food ---- */
    tables() { // every open table as [place, index]
      const S = this.S, h = this.hour, out = [];
      for (const r of S.rooms) {
        if (r.bl || !ROOMS[r.t].tables) continue;
        if (!r.tb) r.tb = HS.SPOTS[r.t].tables.map(() => 0);
        r.tb.forEach((v, i) => { if (!v) out.push([r, i]); });
      }
      return out;
    }
    goEat(p) {
      const t = this.tables(); if (!t.length || !this.staffN('serve')) return false;
      const rest = t.filter(x => x[0].t === 'rest' && this.staffN('chef')), list = rest.length && (p.seg !== 'back' || this.chance(0.4)) ? rest : t.filter(x => x[0].t === 'cafe').concat(rest);
      if (!list.length) return false;
      const [r, i] = this.pick(list); r.tb[i] = p.id; p.seat = { k: 'tb', r: r.id, i }; p.st = 'go'; p.then = 'eat';
      const s = HS.SPOTS[r.t].tables[i]; this.route(p, r.f, this.left(r) + s[0], s[1] + 0.55); return true;
    }
    newOrder(p) { const s = p.seat; this.S.orders.push({ id: this.id(), p: p.id, r: s.r, i: s.i, st: 'new', t: 0, rs: 0 }); }
    dining(p, dt) {
      p.wait += dt;
      if (p.sub === 'wait') {
        if (p.wait > 24) { this.sat(p, 'food', -9); this.S.orders = this.S.orders.filter(o => o.p !== p.id); this.freeSeat(p); this.backToRoom(p); }
      } else { p.tm -= dt; if (p.tm <= 0) { this.payMeal(p); this.freeSeat(p); this.after(p); } }
    }
    served(o) {
      const p = this.P.get(o.p); if (!p) return;
      if (o.rs) { this.payMeal(p, o); this.closeReq(p.rq, 1); return; }
      if (p.st === 'eat') { p.sub = 'dine'; p.tm = 4.5 + this.rnd() * 2; p.late = p.wait; p.wait = 0; }
    }
    payMeal(p, o) {
      const S = this.S, bar = p.seat && p.seat.k === 'bar', r = bar ? null : this.R.get(o ? o.r : p.seat && p.seat.r);
      const def = bar ? HS.ROOF.bar : r && ROOMS[r.t]; if (!def) return;
      const lv = r ? r.lv : 1, free = !bar && S.bfast && this.hour < 11.5;
      const bill = def.fare[lv - 1] * Math.pow(this.starRate, 0.72) * p.n * (0.85 + this.rnd() * 0.4) * (this.cal && this.cal.food || 1);
      this.cost(bill * 0.32, 'cogs'); if (!free) this.earn(bill, 'food', p);
      const sk = r && r.t === 'rest' ? S.skill.chef : S.skill.serve, late = p.late || 0; p.late = 0;
      const v = (2.4 + lv * 1.4 + (sk - 1) * 0.8 + (free ? 2 : 0) - Math.max(0, late - 9) * 0.6) * (p.mom.food ? 0.35 : 1);
      this.sat(p, bar ? 'fun' : 'food', v); if (bar) p.did.bar = 1;
    }
    freeSeat(p) {
      const s = p.seat; if (!s) return; p.seat = null;
      if (s.k === 'tb') { const r = this.R.get(s.r); if (r && r.tb && r.tb[s.i] === p.id) r.tb[s.i] = 0; }
      else if (s.k === 'pool' || s.k === 'bar') this.S.use[s.k] = this.S.use[s.k].map(v => v === p.id ? 0 : v);
      else { const r = this.R.get(s.r); if (r && r.us) r.us = r.us.map(v => v === p.id ? 0 : v); }
    }
    backToRoom(p) { const r = this.R.get(p.room); if (!r) return this.leave(p); p.st = 'go'; p.then = 'room'; this.route(p, r.f, this.mid(r) + (this.rnd() - 0.5) * 0.8, -0.9); }

    /* ---- leisure ---- */
    funOpen(k, h) {
      const S = this.S;
      if (k === 'pool') return S.roof.pool && !this.rainy && h > 7.5 && h < 19 && S.use.pool.some(v => !v);
      if (k === 'bar') return S.roof.bar && h > 17.8 && h < 23.4 && S.use.bar.some(v => !v) && this.staffN('serve');
      if (k === 'cafe') return this.count('cafe') && h > 8 && h < 21 && this.staffN('serve') && this.tables().some(t => t[0].t === 'cafe');
      const hrs = { gym: [6, 21.5], spa: [9.5, 20.5], kids: [9, 20.5], shop: [9.5, 21] }[k];
      if (!hrs || h < hrs[0] || h > hrs[1] || (k === 'spa' && !this.staffN('spa'))) return false;
      return !!this.funRoom(k);
    }
    funRoom(k) {
      let b = null; const cap = k === 'spa' ? this.staffN('spa') : 9;
      let busy = 0; if (k === 'spa') for (const r of this.S.rooms) if (r.t === 'spa' && r.us) busy += r.us.filter(v => v).length;
      if (busy >= cap) return null;
      for (const r of this.S.rooms) if (r.t === k && !r.bl) { if (!r.us) r.us = HS.SPOTS[k].seats.map(() => 0); if (r.us.some(v => !v) && (!b || r.lv > b.lv)) b = r; }
      return b;
    }
    goFun(p, k) {
      const S = this.S;
      if (k === 'cafe') { const t = this.tables().filter(x => x[0].t === 'cafe'); if (!t.length) return; const [r, i] = this.pick(t); r.tb[i] = p.id; p.seat = { k: 'tb', r: r.id, i }; p.did.cafe = 1; p.st = 'go'; p.then = 'eat'; const s = HS.SPOTS.cafe.tables[i]; this.route(p, r.f, this.left(r) + s[0], s[1] + 0.55); return; }
      if (k === 'pool' || k === 'bar') {
        const i = S.use[k].findIndex(v => !v); if (i < 0) return; S.use[k][i] = p.id; p.seat = { k, i }; const s = HS.roofSpot(k, i, S.half);
        p.st = 'go'; p.then = k === 'bar' ? 'eat' : 'fun'; this.route(p, S.floors, s[0], s[1]); return;
      }
      const r = this.funRoom(k); if (!r) return; const i = r.us.findIndex(v => !v); r.us[i] = p.id;
      p.seat = { k, r: r.id, i }; const s = HS.SPOTS[k].seats[i]; p.st = 'go'; p.then = 'fun'; this.route(p, r.f, this.left(r) + s[0], s[1]);
    }
    funDone(p) {
      const s = p.seat, k = s ? s.k : ''; if (!s) return this.backToRoom(p);
      const r = this.R.get(s.r), lv = r ? r.lv : 2, first = !Object.keys(p.did).length; p.did[k] = 1;
      const like = (HS.SEGS[p.seg].fun[k] || 1) >= 3 ? 1.4 : 1;
      if (!(k === 'pool' && this.rainy)) this.sat(p, 'fun', (3.2 + lv * 1.1) * like * (first ? 1 : 0.6));
      if (k === 'spa') this.earn(ROOMS.spa.fare[lv - 1] * Math.pow(this.starRate, 0.6) * Math.min(2, p.n), 'other', p);
      if (k === 'shop') this.earn((130 + this.rnd() * 420) * lv * Math.pow(this.starRate, 0.5) * (p.seg === 'tour' ? 2 : 1), 'other', p);
      this.freeSeat(p); this.after(p);
    }

    /* ---- requests and breakdowns ---- */
    askFor(p, k) {
      const q = { id: this.id(), k, p: p.id, r: p.room, t: 0, s: 0 }; this.S.reqs.push(q); p.rq = q.id;
      if (k === 'food') this.S.orders.push({ id: this.id(), p: p.id, r: (this.best('rest') || {}).id, i: -1, st: 'new', t: 0, rs: p.room });
      this.emit('req', { q });
    }
    fail(r, kind) {
      if (r.br) return; r.br = kind || this.pick(['ac', 'tap', 'tv', 'geyser']); r.brT = 0;
      const p = this.P.get(r.g); if (p && p.st === 'room' || p && p.room === r.id && p.st !== 'lob') { if (p.rq) this.closeReq(p.rq, 0, 1); this.askFor(p, r.br); }
      else this.emit('broke', { r: r.id });
    }
    closeReq(id, ok, quiet) {
      const S = this.S, i = S.reqs.findIndex(q => q.id === id); if (i < 0) return; const q = S.reqs[i]; S.reqs.splice(i, 1);
      const p = this.P.get(q.p); if (p) { p.rq = 0; if (!quiet) this.sat(p, ok ? 'help' : HS.REQ[q.k].br ? 'broke' : 'help', ok ? (q.t < 16 ? 6 : q.t < 30 ? 2 : -4) : -10); }
      if (q.k === 'food') S.orders = S.orders.filter(o => !(o.rs && o.p === q.p));
    }
    dropReq(p) { if (p.rq) this.closeReq(p.rq, 0, 1); }

    /* The owner's personal touch: a few instant fixes a day */
    useTouch() { const S = this.S; if (S.touch <= 0) return false; S.touch--; return true; }
    touchReq(id) {
      const q = this.S.reqs.find(x => x.id === id); if (!q || !this.useTouch()) return false;
      const p = this.P.get(q.p), r = this.R.get(q.r); if (HS.REQ[q.k].br && r) r.br = 0;
      for (const s of this.S.staff) if (s.task && s.task.q === id) { s.task = null; s.path = s.lw ? s.path : []; s.work = 0; }
      if (q.k === 'food' && p) this.payMeal(p, { r: (this.best('rest') || {}).id });
      q.t = 0; this.closeReq(id, 1); if (p) this.sat(p, 'help', 4); return true;
    }
    touchRoom(id) {
      const r = this.R.get(id); if (!r || (!r.dirty && !r.br) || !this.useTouch()) return false;
      for (const s of this.S.staff) if (s.task && s.task.r === id) { s.task = null; s.work = 0; if (!s.lw) s.path = []; }
      if (r.br) { r.br = 0; const q = this.S.reqs.find(x => x.r === id && HS.REQ[x.k].br); if (q) { q.t = 0; this.closeReq(q.id, 1); } }
      else { r.dirty = 0; r.cl = 96; } r.rv = 0; return true;
    }
    touchQueue() {
      const S = this.S; if (!S.q.length || !this.useTouch()) return false;
      const p = this.P.get(S.q.shift()); if (!p) return true; p.wait = 0; p.isCo ? this.goodbye(p) : this.checkIn(p); return true;
    }

    /* ---- staff ---- */
    eff(s) { const sr = this.best('staff'); return (0.84 + 0.13 * this.S.skill[s.role]) * (0.78 + s.mood / 100 * 0.4) * (sr ? 1.05 + sr.lv * 0.04 : 1); }
    addStaff(role) {
      const f = this.chance(0.5), S = this.S;
      const s = { id: this.id(), role, name: this.pick(HS.NAMES[f ? 'f' : 'm']), fem: f ? 1 : 0, seed: this.int(1, 1e6), mood: 66, f: 0, x: role === 'desk' ? -3.5 : 2.4, y: 0, z: role === 'desk' ? -2.3 : 0.5, lane: 0.55 + this.rnd() * 0.4, sp: 3.5, path: [], task: null, tm: 0, n: 1, dir: 0 };
      S.staff.push(s); this.T.set(s.id, s); return s;
    }
    wageOf(role) { return Math.round(HS.ROLES[role].wage * [0, 1, 1.12, 1.32, 1.8, 2.5, 3.2][this.S.stars] * HS.PAY[this.S.pay].m / 10) * 10; }
    wageBill() { let w = 0; for (const s of this.S.staff) w += this.wageOf(s.role); return w; }
    goPost(s, f, x, z, dt) {
      if (s.path.length) { this.move(s, dt); return false; }
      if (s.f === f && Math.abs(s.x - x) < 0.06 && Math.abs(s.z - z) < 0.06) { s.mv = 0; return true; }
      this.route(s, f, x, z); return false;
    }
    stepStaff(s, dt, i) {
      const S = this.S, h = this.hour; s.work = s.task ? s.work : 0;
      if (s.role === 'desk') return this.stepDesk(s, i, dt);
      if (s.role === 'chef') return this.stepChef(s, i, dt);
      if (s.role === 'guard') { this.goPost(s, 0, HS.LOBBY.guard[0] * (i ? -1 : 1), HS.LOBBY.guard[1], dt); s.dir = s.mv ? s.dir : 0; return 0.3; }
      if (s.role === 'spa') return this.stepSpa(s, i, dt);
      const t = s.task;
      if (!t) {
        if (s.path.length) this.move(s, dt); else s.mv = 0;
        s.think = (s.think || 0) - dt; if (s.think > 0) return 0; s.think = 0.35 + this.rnd() * 0.2;
        this.findTask(s, h); if (s.task) return 1;
        if (s.role === 'bell' && !s.path.length) { const b = HS.LOBBY.bell[i % 3]; this.goPost(s, 0, b[0], b[1], dt); }
        return 0;
      }
      if (t.k === 'escort') {
        const p = this.P.get(t.p); if (!p || (p.st !== 'go' && p.st !== 'cab')) { s.task = null; if (!s.lw) s.path = []; return 0; }
        if (!s.path.length && !s.lw) { const r = this.R.get(p.room); if (!r) { s.task = null; return 0; } if (t.go) { s.task = null; return 0; } t.go = 1; this.route(s, r.f, this.mid(r) + 0.7, 0.8); }
        this.move(s, dt); s.bag = 1; if (!s.path.length) { s.task = null; s.bag = 0; } return 1;
      }
      if (!this.move(s, dt)) return 1;
      if (t.st === 0) { t.st = 1; s.tm = t.dur; s.work = t.pose || 1; }
      s.tm -= dt * this.eff(s);
      if (s.tm <= 0) { s.work = 0; this.finish(s, t); }
      return 1;
    }
    give(s, t, f, x, z) { t.st = 0; s.task = t; this.route(s, f, x, z); }
    findTask(s, h) {
      const S = this.S;
      if (s.role === 'house') {
        let q = S.reqs.find(q => q.k === 'towel' && !q.s);
        if (q) { const r = this.R.get(q.r); q.s = s.id; return this.give(s, { k: 'req', q: q.id, dur: HS.REQ.towel.t }, r.f, this.mid(r), -0.5); }
        if (h < 6.5 || h > 21.8) return;
        let b = null, bs = -1e9;
        for (const r of S.rooms) {
          if (!ROOMS[r.t].g || r.bl || r.rv) continue; let v;
          if (r.dirty) v = (r.g ? 60 : r.res ? 40 : 20) - Math.abs(r.f - s.f) * 2;
          else if (r.g && r.cl < 74 && h > 9.5 && h < 18) { const p = this.P.get(r.g); if (p && p.st === 'room' && p.act === 'sleep') continue; v = 5 - Math.abs(r.f - s.f) * 2 + (p && p.st === 'out' ? 6 : 0); }
          else continue;
          if (v > bs) { bs = v; b = r; }
        }
        if (b) {
          b.rv = s.id; const ld = this.best('laundry');
          this.give(s, { k: b.dirty ? 'clean' : 'fresh', r: b.id, dur: ROOMS[b.t].cl * (b.dirty ? 1 : 0.5) * (ld ? 0.88 - 0.07 * ld.lv : 1), pose: 2 }, b.f, this.mid(b) + (this.rnd() - 0.5) * 0.8, -1.1);
        }
      } else if (s.role === 'fix') {
        if (S.lift.bad && !S.staff.some(x => x.task && x.task.k === 'lift')) return this.give(s, { k: 'lift', dur: 9, pose: 3 }, 0, -0.75, 0.2);
        const q = S.reqs.find(q => HS.REQ[q.k].br && !q.s);
        if (q) { const r = this.R.get(q.r); q.s = s.id; return this.give(s, { k: 'req', q: q.id, r: r.id, dur: HS.REQ[q.k].t, pose: 3 }, r.f, this.mid(r) + 0.4, -1.2); }
        const br = S.rooms.find(r => r.br && !r.rv && !S.reqs.some(q => q.r === r.id)); if (br) { br.rv = s.id; return this.give(s, { k: 'fix', r: br.id, dur: 6, pose: 3 }, br.f, this.mid(br) + 0.4, -1.2); }
        if (h > 8 && h < 21) {
          let b = null; for (const r of S.rooms) if (!r.bl && !r.g && !r.res && !r.rv && r.cond < 88 && (!b || r.cond < b.cond)) b = r;
          if (b) { b.rv = s.id; this.give(s, { k: 'care', r: b.id, dur: 7, pose: 3 }, b.f, this.mid(b), -1.2); }
        }
      } else if (s.role === 'serve') {
        const o = S.orders.find(o => !o.s && (o.st === 'ready' || (o.st === 'new' && this.isCafe(o)))); if (!o) {
          if (!s.path.length) { const c = this.best('rest') || this.best('cafe'); if (c && this.chance(0.3)) { const sp = HS.SPOTS[c.t].pass; if (s.f !== c.f || Math.abs(s.x - this.left(c) - sp[0]) > 1.5) this.route(s, c.f, this.left(c) + sp[0] + this.rnd() * 0.5, sp[1] + 0.5); } } return;
        }
        o.s = s.id; const cafe = this.isCafe(o);
        if (o.r === 'bar') { const c = HS.roofSpot('counter', 0, S.half); return this.give(s, { k: 'pick', o: o.id, dur: 1.4 }, S.floors, c[0], c[1]); }
        const r = this.R.get(o.r); if (!r) { S.orders = S.orders.filter(x => x !== o); return; }
        const sp = HS.SPOTS[r.t].pass; this.give(s, { k: 'pick', o: o.id, dur: cafe ? 1.6 : 0.2 }, r.f, this.left(r) + sp[0], sp[1]);
      }
    }
    isCafe(o) { if (o.r === 'bar') return true; const r = this.R.get(o.r); return !!r && r.t === 'cafe'; }
    finish(s, t) {
      const S = this.S; s.task = null; const r = t.r && this.R.get(t.r); if (r && r.rv === s.id) r.rv = 0;
      if (t.k === 'clean' || t.k === 'fresh') { if (r) { r.dirty = 0; r.cl = clamp(78 + S.skill.house * 4 + (s.mood - 50) * 0.12, 60, 100); if (!r.br) this.emit('clean', { r: r.id }); } }
      else if (t.k === 'req') { const q = S.reqs.find(q => q.id === t.q); if (q) { const m = this.R.get(q.r); if (HS.REQ[q.k].br && m) { m.br = 0; this.cost(120 * S.stars, 'repairs'); } this.closeReq(q.id, 1); } }
      else if (t.k === 'fix') { if (r) { r.br = 0; r.cond = Math.min(100, r.cond + 6); this.cost(140 * S.stars, 'repairs'); } }
      else if (t.k === 'care') { if (r) { r.cond = Math.min(100, r.cond + 9 + S.skill.fix * 1.5); this.cost(60 * S.stars, 'repairs'); } }
      else if (t.k === 'lift') { S.lift.bad = 0; this.toast('The lift is running again.', 'good'); }
      else if (t.k === 'pick') {
        const o = S.orders.find(o => o.id === t.o); if (!o) return; o.st = 'carry'; s.tray = 1;
        if (o.rs) { const m = this.R.get(o.rs); if (!m) return; this.give(s, { k: 'drop', o: o.id, dur: 0.6 }, m.f, this.mid(m), -0.6); }
        else if (o.r === 'bar') { const c = HS.roofSpot('bar', o.i, S.half); this.give(s, { k: 'drop', o: o.id, dur: 0.3 }, S.floors, c[0] + 0.5, c[1] + 0.3); }
        else { const m = this.R.get(o.r); if (!m) return; const c = HS.SPOTS[m.t].tables[o.i]; s.task = { k: 'drop', o: o.id, dur: 0.3, st: 0 }; s.path = [['w', this.left(m) + c[0] - 0.7, c[1] + 0.45]]; }
      } else if (t.k === 'drop') { s.tray = 0; const o = S.orders.find(o => o.id === t.o); if (o) { S.orders = S.orders.filter(x => x !== o); this.served(o); } }
    }
    stepChef(s, i, dt) {
      const S = this.S, rs = this.rooms('rest').filter(r => !r.bl); if (!rs.length) { this.goPost(s, 0, 2.6 + i * 0.5, -0.6, dt); return 0; }
      const k = rs[i % rs.length], sp = i >= rs.length ? HS.SPOTS.rest.post2 : HS.SPOTS.rest.post;
      if (!this.goPost(s, k.f, this.left(k) + sp[0], sp[1], dt)) return 0; s.dir = Math.PI;
      let o = s.cur && S.orders.find(o => o.id === s.cur); if (!o) { s.cur = 0; s.work = 0; }
      if (!o) { o = S.orders.find(o => o.st === 'new' && o.r === k.id); if (!o) return 0; o.st = 'cook'; s.cur = o.id; s.tm = 3.3; }
      s.work = 3; s.tm -= dt * this.eff(s); if (s.tm <= 0) { o.st = 'ready'; s.cur = 0; s.work = 0; } return 1;
    }
    stepSpa(s, i, dt) {
      const rs = this.rooms('spa').filter(r => !r.bl); if (!rs.length) { this.goPost(s, 0, 3 + i * 0.5, -0.8, dt); return 0; }
      const r = rs[Math.floor(i / 2) % rs.length], b = i % 2, sp = HS.SPOTS.spa.post[b];
      if (!this.goPost(s, r.f, this.left(r) + sp[0], sp[1], dt)) return 0; s.dir = Math.PI / 2 * -1;
      const on = r.us && r.us[b]; s.work = on ? 3 : 0; return on ? 1 : 0;
    }

    /* ---- the main step ---- */
    step(dt) {
      const S = this.S; if (S.over) return;
      const before = this.hour; S.t += dt;
      const day = Math.floor(S.t / DAY); if (day !== S.day) { S.day = day; this.clock(); this.newDay(); } else this.clock();
      if (before < 23.5 && this.hour >= 23.5) this.audit();
      while (S.looks.length && S.looks[0][0] <= S.t) { const l = S.looks.shift(); this.decide(l[1], l[2], l[3]); }
      this.stepLift(dt);
      let gone = 0; for (const p of S.parties) { this.stepParty(p, dt); if (p.gone) gone = 1; }
      if (gone) S.parties = S.parties.filter(p => { if (p.gone) this.P.delete(p.id); return !p.gone; });
      const idx = {}, act = this.hour > 6.5 && this.hour < 22, cnt = {}, bs = {};
      for (const s of S.staff) { const i = idx[s.role] = (idx[s.role] === undefined ? -1 : idx[s.role]) + 1; const b = this.stepStaff(s, dt, i); cnt[s.role] = (cnt[s.role] || 0) + 1; bs[s.role] = (bs[s.role] || 0) + b; }
      if (act) for (const k in cnt) S.load[k] += (bs[k] / cnt[k] - S.load[k]) * dt / 55;
      for (const r of S.rooms) if (r.shut && !r.g && !r.res && !r.bl) { const k = r.shut; r.shut = 0; if (!this.doPlan(r.id, k)) this.toast(`Not enough cash to work on room ${this.roomNo(r)}.`, 'bad'); }
      for (const r of S.rooms) if (r.bl) { r.bl -= dt; if (r.bl <= 0) { r.bl = 0; if (r.was) r.was = 0; this.relayout(); this.emit('built', { r: r.id }); } }
      for (let i = S.reqs.length - 1; i >= 0; i--) { const q = S.reqs[i]; q.t += dt; if (q.t > 58) { const r = this.R.get(q.r); for (const s of S.staff) if (s.task && s.task.q === q.id && !s.lw) { s.task = null; s.path = []; s.work = 0; } if (r && r.rv) r.rv = 0; this.closeReq(q.id, 0); } }
      if (S.touch < 3) { S.touchT += dt; if (S.touchT > 26) { S.touchT = 0; S.touch++; } }
      if (S.wed) this.stepWed();
      if (S.insp) this.stepInsp(dt);
      if (S.t >= S.ev.t && !S.ev.cur && this.hour > 7.5 && this.hour < 22) this.drawEvent();
      if (S.goal < HS.GOALS.length && HS.GOALS[S.goal].ok(S, this)) { const g = HS.GOALS[S.goal++]; this.earn(g.r, 'bonus'); this.emit('goal', { t: g.t, r: g.r }); }
    }

    /* ---- night audit: rooms are charged at 23:30 ---- */
    audit() {
      const S = this.S, T = S.today, ld = this.best('laundry'), lf = ld ? 0.6 - ld.lv * 0.07 : 1; let sold = 0, all = 0, rev = 0;
      for (const r of S.rooms) {
        const d = ROOMS[r.t]; if (!d.g) { if (!r.bl) r.cond = Math.max(20, r.cond - 0.5); continue; } if (r.bl) continue; all++;
        const p = this.P.get(r.g || r.res); if (!p) { r.cond = Math.max(10, r.cond - 0.25); continue; }
        sold++; rev += p.price; p.left--;
        this.earn(p.price, 'rooms', { f: r.f, x: this.mid(r) });
        if (p.ota) this.cost(p.price * (0.18 + this.modadd('ota')), 'ota');
        this.cost({ std: 90, dlx: 170, suite: 400, royal: 1100 }[r.t] * [0, 1, 1.25, 1.65, 2.9, 4.8, 6.4][S.stars] * lf, 'supplies');
        r.cond = Math.max(10, r.cond - 1.25); r.cl = Math.max(20, r.cl - 15);
        const risk = 0.02 + Math.pow((100 - r.cond) / 100, 2) * 0.3; if (this.chance(risk)) this.fail(r);
      }
      T.sold = sold; T.avail = all; T.roomRev = rev; S.best.occN = Math.max(S.best.occN, sold);
      this.emit('audit', { sold, all, rev });
    }

    /* ---- every morning at 6 ---- */
    newDay(first) {
      const S = this.S;
      if (!first) {
        this.dailyCosts(); this.closeDay();
        if (S.day % 7 === 0) this.closeMonth();
        this.staffMorning();
      }
      S.mods = S.mods.filter(m => m.u > S.day);
      if (S.flags.offer && S.flags.offer.until <= S.day) delete S.flags.offer;
      S.today = { looks: 0, book: 0, lost: { price: 0, full: 0, type: 0 }, lostSeg: {}, walk: 0, sold: 0, avail: 0, roomRev: 0 };
      if (S.ups.revmgr !== undefined) this.autoRates();
      if (S.ups.opsmgr !== undefined) this.autoOps();
      this.planLooks();
      if (S.wed && S.wed.day === S.day) this.wedMorning();
      this.wedEnquiry();
      S.conf = 0; const cf = this.best('conf');
      if (cf && this.dow < 5 && this.chance(0.34 + cf.lv * 0.12 + (S.mkt.sales ? 0.15 : 0))) { S.conf = 1; this.earn(8200 * this.starRate * (0.7 + cf.lv * 0.5) * (0.8 + this.rnd() * 0.5), 'events', { f: cf.f, x: this.mid(cf) }); }
      const dv = this.modadd('delivery'); if (dv && this.count('rest')) { const a = 1500 * this.starRate * this.best('rest').lv; this.earn(a, 'food'); this.cost(a * 0.4, 'cogs'); }
      const sc = HS.EVENTS.find(e => e.sched === this.month + '-' + this.dow); if (sc && !S.ev.cur) this.fire(sc);
      if (this.cal) this.emit('fest', { n: this.cal.n });
      if (this.dow === 0) this.emit('newmonth', {});
      this.emit('day', {});
    }
    powerBill() {
      const S = this.S; let a = 220 + S.floors * 90; const ac = [0.85, 0.85, 1, 1.25, 1.6, 1.7, 1.4, 1.3, 1.2, 1, 0.85, 0.85][this.month];
      for (const r of S.rooms) { if (r.bl) continue; const d = ROOMS[r.t]; a += d.g ? (r.g ? { std: 85, dlx: 150, suite: 290, royal: 620 }[r.t] * ac : 14) : d.power * (0.7 + 0.3 * r.lv); }
      if (S.roof.bar) a += HS.ROOF.bar.power; if (S.roof.pool) a += HS.ROOF.pool.power;
      return a * (0.65 + 0.35 * S.stars) * (S.ups.solar !== undefined ? 0.67 : 1) * this.modv('power');
    }
    dailyCosts() {
      const S = this.S; this.cost(this.wageBill(), 'wages'); this.cost(this.powerBill(), 'power');
      const T = S.today || {}, day = (T.roomRev || 0) + (T.food || 0) + (T.events || 0) + (T.other || 0);
      // admin, licences and insurance: a fixed part plus a tenth of income
      this.cost((100 + S.rooms.reduce((s, r) => s + ROOMS[r.t].w, 0) * 22 + (S.half - 2) * 300) * [0, 1, 1.4, 2.1, 4.2, 7.5, 10][S.stars] + day * 0.1, 'taxes');
      for (const k in S.mkt) if (S.mkt[k]) this.cost(HS.MKT[k].cost * (0.7 + 0.3 * S.stars), 'mkt');
      for (const k of HS.UP_KEYS) if (S.ups[k] !== undefined && HS.UPS[k].day) this.cost(HS.UPS[k].day, 'wages');
      if (S.cash < 0) { this.cost(-S.cash * 0.004, 'taxes'); S.broke++; if (S.broke === 1) this.toast('Your account is overdrawn. Cut costs or borrow.', 'bad', 'books'); this.ruin(); } else S.broke = 0;
    }
    ruin() {
      const S = this.S, lim = -60000 * S.stars * S.stars; if (S.broke < 6 && S.cash > lim) return;
      if (!S.flags.bail) { S.flags.bail = 1; S.broke = 0; const a = Math.round(50000 * S.stars * S.stars - S.cash); this.earn(a, 'bonus'); this.emit('bail', { a }); return; }
      S.over = 1; this.emit('over', {});
    }
    closeDay() {
      const S = this.S, T = S.today; if (!T) return;
      S.days.push({ d: S.day - 1, sold: T.sold, avail: T.avail, rooms: T.roomRev, food: T.food || 0, ev: (T.events || 0) + (T.other || 0), looks: T.looks, book: T.book, lp: T.lost.price, lf: T.lost.full, lt: T.lost.type, walk: T.walk, cash: S.cash, rating: +S.rating.toFixed(2) });
      if (S.days.length > 42) S.days.shift();
    }
    ebitda(b) { let e = 0; for (const k of REV) e += b[k] || 0; for (const k of COST) e -= b[k] || 0; return e; }
    closeMonth() {
      const S = this.S, b = S.bk, L = S.loan;
      if (L.bal > 0) { const int = L.bal * 0.01, pr = Math.min(L.bal, L.emi - int); S.cash -= int + pr; b.interest = Math.round(int); b.loan = (b.loan || 0) - Math.round(pr); L.bal = Math.max(0, L.bal - pr); L.left--; if (L.left <= 0 || L.bal < 1) { L.bal = 0; L.emi = 0; L.left = 0; } }
      const wk = S.days.slice(-7), sold = wk.reduce((s, d) => s + d.sold, 0), av = wk.reduce((s, d) => s + d.avail, 0), rr = wk.reduce((s, d) => s + d.rooms, 0);
      const mi = (S.m0 + Math.floor(S.day / 7) - 1) % 12, e = Math.round(this.ebitda(b));
      const m = Object.assign({}, b, { m: mi, y: 1 + Math.floor((Math.floor(S.day / 7) - 1) / 12), ebitda: e, net: e - (b.interest || 0), occ: av ? sold / av : 0, adr: sold ? rr / sold : 0, revpar: av ? rr / av : 0, rating: S.rating, cash: S.cash, stars: S.stars });
      for (const k in m) if (typeof m[k] === 'number' && !['occ', 'rating'].includes(k)) m[k] = Math.round(m[k]);
      S.hist.push(m); if (S.hist.length > 60) S.hist.shift(); S.bk = {}; m.value = Math.round(this.value()); S.best.value = Math.max(S.best.value, m.value);
      this.emit('month', { m });
    }
    staffMorning() {
      const S = this.S, sr = this.best('staff'), quit = [];
      for (const s of S.staff) {
        const l = S.load[s.role] || 0, tgt = clamp(60 + HS.PAY[S.pay].mood + (sr ? 7 + sr.lv * 4 : 0) - Math.max(0, l - 0.8) * 130, 4, 100);
        s.mood += (tgt - s.mood) * 0.2; if (s.mood < 24 && this.chance(0.3)) quit.push(s);
      }
      for (const s of quit.slice(0, 2)) { this.removeStaff(s); this.toast(`${s.name} from ${HS.ROLES[s.role].n} quit. The team is worn out.`, 'bad', 'staff'); }
      for (const r of HS.ROLE_KEYS) if (this.staffN(r)) S.skill[r] = Math.min(5, S.skill[r] + 0.012);
    }
    removeStaff(s) {
      const S = this.S; S.staff = S.staff.filter(x => x !== s); this.T.delete(s.id); S.lift.wait = S.lift.wait.filter(w => !(w.s && w.id === s.id)); S.lift.riders = S.lift.riders.filter(w => !(w.s && w.id === s.id));
      for (const r of S.rooms) if (r.rv === s.id) r.rv = 0; for (const q of S.reqs) if (q.s === s.id) q.s = 0;
      for (const o of S.orders) if (o.s === s.id) { o.s = 0; if (o.st === 'carry') o.st = 'ready'; } if (s.role === 'chef' && s.cur) { const o = S.orders.find(o => o.id === s.cur); if (o) o.st = 'new'; }
      if (s.role === 'desk' && s.cur) { const p = this.P.get(s.cur); if (p) { p.st = 'q'; S.q.unshift(p.id); } }
    }
    fireOne(role) { const c = this.S.staff.filter(s => role ? s.role === role : s.role !== 'desk' || this.staffN('desk') > 1); if (c.length) this.removeStaff(this.pick(c)); }

    /* ---- events, weddings, inspection ---- */
    drawEvent() {
      const S = this.S, w = {}, by = {};
      for (const e of HS.EVENTS) if (e.w && (S.ev.cd[e.id] || 0) <= S.day && (!e.when || e.when(S, this))) { w[e.id] = e.w; by[e.id] = e; }
      S.ev.t = S.t + DAY * (1.5 + this.rnd() * 1.5); if (Object.keys(w).length) this.fire(by[this.weighted(w)]);
    }
    fire(e) { const S = this.S; S.ev.cd[e.id] = S.day + (e.cd || 20); S.ev.cur = { id: e.id, d: e.d(this) }; this.emit('event', {}); }
    evOpts() { const c = this.S.ev.cur; if (!c) return []; if (c.id === 'wedq') return this.wedOpts(c); const e = HS.EVENTS.find(e => e.id === c.id); return e.o.map(o => ({ l: o.l, c: o.c ? Math.round(typeof o.c === 'function' ? o.c(this) : o.c) : 0 })); }
    choose(i) {
      const S = this.S, c = S.ev.cur; if (!c) return ''; S.ev.cur = null; if (S.ev.t < S.t + DAY * 0.4) S.ev.t = S.t + DAY * (0.8 + this.rnd());
      if (c.id === 'wedq') return this.wedChoose(c, i);
      const o = HS.EVENTS.find(e => e.id === c.id).o[i], a = o.c ? Math.round(typeof o.c === 'function' ? o.c(this) : o.c) : 0;
      if (a) this.cost(a, o.cat || 'repairs'); return o.fx(this);
    }
    wedEnquiry() {
      const S = this.S, b = this.best('banq'); if (!b || S.wed || S.ev.cur) return;
      const sea = [1.2, 1.3, 0.7, 1, 0.9, 0.35, 0.25, 0.25, 0.4, 0.8, 1.6, 1.5][this.month];
      if (!this.chance(0.17 * sea * this.C.wed * (S.mkt.planners ? HS.MKT.planners.wed : 1))) return;
      const rooms = Math.min(this.int(3, 7), Math.max(2, Math.floor(this.rooms('guest').length * 0.3))), fee = Math.round(105000 * this.starRate * (0.65 + b.lv * 0.45) * (0.8 + this.rnd() * 0.5) / 5000) * 5000, inD = this.int(2, 4);
      const a = this.pick(HS.NAMES.f), z = this.pick(HS.NAMES.m);
      S.ev.cur = { id: 'wedq', d: `${a} and ${z} want your banquet hall in ${inD} days, plus ${rooms} rooms for two nights. A fair price for the hall is about ${HS.sinr(fee)}.`, fee, rooms, inD, who: a + ' and ' + z }; this.emit('event', {});
    }
    wedOpts(c) { return [{ l: `Quote ${HS.sinr(c.fee)}`, c: 0 }, { l: `Quote ${HS.sinr(c.fee * 1.3)}`, c: 0 }, { l: 'Not this time', c: 0 }]; }
    wedChoose(c, i) {
      if (i === 2) return 'They were polite about it. Their planner was not.';
      if (!this.chance(i ? 0.52 : 0.9)) return i ? 'Too much for them. They have booked a farmhouse.' : 'They went with a cousin’s farmhouse.';
      const fee = Math.round(c.fee * (i ? 1.3 : 1)); this.S.wed = { day: this.S.day + c.inD, fee, rooms: c.rooms, who: c.who, st: 'plan' };
      this.earn(fee * 0.25, 'events'); return `Booked. ${HS.sinr(fee * 0.25)} advance received. Keep ${c.rooms} rooms free on ${HS.DOW[(this.S.day + c.inD) % 7]}.`;
    }
    wedMorning() {
      const S = this.S, W = S.wed; W.st = 'today'; let got = 0;
      for (let i = 0; i < W.rooms; i++) S.looks.push([S.t + DAY * (0.32 + i * 0.03), 'wedG', 1, 0]);
      S.looks.sort((a, b) => a[0] - b[0]); this.emit('wedday', { who: W.who });
    }
    stepWed() {
      const S = this.S, W = S.wed, h = this.hour;
      if (W.st === 'today' && h >= 17.6) { W.st = 'live'; this.relayout(); this.emit('baraat', {}); }
      if (W.st === 'live' && (h >= 23.4 || h < 6 || S.day > W.day)) {
        const b = this.best('banq'); this.earn(W.fee * 0.75, 'events', b ? { f: b.f, x: this.mid(b) } : null); this.cost(W.fee * 0.42, 'cogs');
        S.best.weddings++; W.st = 'done'; this.satWed(); this.toast(`Wedding done. ${HS.sinr(W.fee)} for the hall, and a very tired band.`, 'good'); S.wed = null; this.relayout();
      }
    }
    satWed() { for (const p of this.S.parties) if (p.seg === 'wed') this.sat(p, 'party', 12); else if (p.room && (this.noise.get(p.room) || 0) > 3) this.sat(p, 'party', -5); }

    needs(n) { // checklist for star n
      const S = this.S, q = HS.STARS[n]; if (!q) return []; const gr = this.rooms('guest').filter(r => !r.bl).length;
      const L = [{ n: `${q.rooms} guest rooms`, ok: gr >= q.rooms, v: `${gr}` }, { n: `Rating of ${q.rating.toFixed(1)}`, ok: S.rating >= q.rating - 0.005, v: S.rating.toFixed(2) }];
      for (const k in q.need) { const c = k === 'pool' || k === 'bar' ? (S.roof[k] ? 1 : 0) : this.count(k), nm = ROOMS[k] ? ROOMS[k].n : HS.ROOF[k].n; L.push({ n: q.need[k] > 1 ? `${q.need[k]} ${nm}s` : nm, ok: c >= q.need[k], v: `${c}`, one: q.need[k] === 1 }); }
      for (const u of q.ups) L.push({ n: HS.UPS[u].n, ok: S.ups[u] !== undefined, one: 1 }); return L;
    }
    canInspect() { const S = this.S, n = S.stars + 1; return !!HS.STARS[n] && !S.insp && !(S.flags.inspCd > S.day) && this.needs(n).every(x => x.ok); }
    invite() {
      const S = this.S, n = S.stars + 1, fee = HS.STARS[n] ? this.starFee(n) : 0; if (!this.canInspect() || !this.canPay(fee)) return false;
      this.cost(fee, 'taxes'); const stops = this.rooms('').filter(r => !r.bl).sort(() => this.rnd() - 0.5).slice(0, 4).map(r => r.id);
      S.insp = { n, stops, a: { id: this.id(), role: 'insp', f: 0, x: 15, y: 0, z: 2.5, lane: 0.6, sp: 2.7, path: [], n: 1, dir: 0 }, tm: 0, seen: 0, st: 'walk' };
      this.route(S.insp.a, 0, 0.9, 0.6); this.T.set(S.insp.a.id, S.insp.a); this.toast('The inspector is on the way in.', 'info'); return true;
    }
    stepInsp(dt) {
      const S = this.S, I = S.insp, a = I.a; if (!this.T.has(a.id)) this.T.set(a.id, a);
      if (I.tm > 0) { I.tm -= dt; a.mv = 0; a.work = 4; return; } a.work = 0;
      if (!this.move(a, dt)) return;
      if (I.st === 'out') { this.T.delete(a.id); S.insp = null; return; }
      const id = I.stops.shift();
      if (id) { const r = this.R.get(id); if (!r) return; I.tm = I.seen++ ? 2.5 : 1.2; this.route(a, r.f, this.mid(r), -0.7); return; }
      if (I.seen >= 0) { I.seen = -1; I.tm = 2; this.route(a, 0, 1.0, 0.6); return; }
      const g = this.rooms('guest').filter(r => !r.bl), cl = g.reduce((s, r) => s + (r.dirty ? 40 : r.cl), 0) / g.length, br = g.filter(r => r.br).length;
      const bad = !this.needs(I.n).every(x => x.ok) ? 'the checklist slipped while the inspector was here' : cl < 58 ? 'too many rooms were dirty' : br > 2 ? 'too many rooms were broken' : '';
      if (bad) { S.flags.inspCd = S.day + 3; this.emit('inspfail', { why: bad }); }
      else { S.stars = I.n; this.earn(HS.STARS[I.n].bonus, 'bonus'); this.mod('all', 1.2, 5, 'New star'); this.mood(10); this.emit('star', { n: I.n }); }
      I.st = 'out'; this.route(a, 0, 17, 2.6);
    }

    /* ---- managers you can hire ---- */
    autoRates() {
      const S = this.S, d = S.days.slice(-4), sold = d.reduce((s, x) => s + x.sold, 0), av = d.reduce((s, x) => s + x.avail, 0), occ = av ? sold / av : 0.7;
      const aim = clamp(0.62 - (occ - 0.8) * 0.9, 0.34, 0.82); // fuller hotel, pickier price
      for (const t of HS.GUEST_TYPES) {
        const f = this.fair(t); let p = f * 0.6; for (let q = f * 0.55; q < f * 1.3; q += f * 0.02) if (this.yes(t, q) >= aim) p = q;
        if (p > 7500 && p < 8700) p = 7500; const st = p < 3000 ? 50 : p < 10000 ? 100 : 500; S.price[t] = Math.round(p / st) * st;
      }
    }
    autoOps() {
      const S = this.S;
      for (const r of ['desk', 'house', 'fix', 'serve', 'chef', 'spa']) if (S.load[r] > 0.88 && this.staffN(r) && this.staffN(r) < HS.ROLES[r].max && S.cash > 60000) { this.addStaff(r); S.load[r] = 0.6; this.toast(`Your operations manager hired a ${HS.ROLES[r].one.toLowerCase()}.`, 'info', 'staff'); }
      for (const r of S.rooms) if (r.cond < 50 && !r.g && !r.res && !r.bl && S.cash > this.refurbCost(r) * 6) this.refurb(r.id);
    }

    /* ---- things the player does ---- */
    setPrice(t, v) { this.S.price[t] = v; this.S.flags.priced = 1; }
    plan(id, k) { // do it now if empty, otherwise as soon as the guest leaves
      const r = this.R.get(id); if (!r) return ''; if (r.g || r.res) { r.shut = r.shut === k ? 0 : k; return r.shut ? 'later' : 'off'; }
      return this.doPlan(id, k) ? 'now' : '';
    }
    doPlan(id, k) { return k === 'up' ? this.upgrade(id) : k === 'fix' ? this.refurb(id) : this.sellRoom(id); }
    placeRoom(t, f, c, build) {
      const r = { id: this.id(), t, f, c, w: ROOMS[t].w, lv: 1, cond: 100, cl: 100, dirty: 0, br: 0, g: 0, res: 0, rv: 0, bl: build || 0, v: this.int(0, 5) };
      this.S.rooms.push(r); this.R.set(r.id, r); this.relayout(); return r;
    }
    build(t, f, c) {
      const d = ROOMS[t], a = this.cb(d.cost); if (!this.fits(t, f, c) || !this.canPay(a) || d.star > this.S.stars) return null;
      this.cost(a, 'build'); const r = this.placeRoom(t, f, c, d.build); this.emit('hammer', { r: r.id }); return r;
    }
    upCost(r) { return this.cb(ROOMS[r.t].up[r.lv - 1] || 0); }
    upgrade(id) {
      const r = this.R.get(id), a = r && this.upCost(r); if (!r || r.lv >= 3 || !this.canPay(a) || r.bl || r.g || r.res) return false;
      if (r.tb && r.tb.some(v => v) || r.us && r.us.some(v => v)) this.empty(r);
      this.cost(a, 'build'); r.lv++; r.cond = 100; r.cl = 100; r.dirty = 0; r.br = 0; r.bl = ROOMS[r.t].build * 0.7; r.was = 1; this.relayout(); this.emit('hammer', { r: r.id }); return true;
    }
    empty(r) { for (const p of this.S.parties) if (p.seat && p.seat.r === r.id) { this.S.orders = this.S.orders.filter(o => o.p !== p.id); this.freeSeat(p); if (p.st === 'eat' || p.st === 'fun') this.backToRoom(p); else if (p.st === 'go') p.then = 'room', this.backToRoom(p); } }
    refurbCost(r) { return Math.round(this.cb(ROOMS[r.t].cost) * 0.16 * (1 - r.cond / 100) * (0.8 + r.lv * 0.3) / 100) * 100 + 500; }
    refurb(id) { const r = this.R.get(id), a = r && this.refurbCost(r); if (!r || r.g || r.res || r.bl || !this.canPay(a)) return false; this.cost(a, 'repairs'); r.cond = 100; r.br = 0; r.bl = 3; r.was = 1; return true; }
    sellRoom(id) {
      const S = this.S, r = this.R.get(id); if (!r || r.g || r.res) return false; this.empty(r);
      for (const s of S.staff) if (s.task && (s.task.r === id)) { s.task = null; s.work = 0; }
      S.orders = S.orders.filter(o => o.r !== id);
      S.rooms = S.rooms.filter(x => x !== r); this.R.delete(id); this.cost(-this.refund(r), 'build'); this.relayout(); return true;
    }
    refund(r) { let v = ROOMS[r.t].cost; for (let i = 1; i < r.lv; i++) v += ROOMS[r.t].up[i - 1]; return Math.round(this.cb(v) * 0.35); }
    floorCost() { return this.cb(HS.floorCost(this.S.floors)); }
    plotCost() { const p = HS.PLOT[this.S.half + 1]; return p ? this.cb(p.cost) : 0; }
    starFee(n) { return this.cb(HS.STARS[n].fee); }
    addFloor() { const S = this.S, a = this.floorCost(); if (S.floors >= HS.MAX_FLOORS[S.stars] || !this.canPay(a)) return false; this.cost(a, 'build'); S.floors++; this.liftUsers(); this.relayout(); this.emit('floor', {}); return true; }
    liftUsers() { // the roof moved up one floor: anyone on it moves too
      const S = this.S, old = S.floors - 1;
      for (const a of [...S.parties, ...S.staff]) { if (a.f === old && !a.lw && !a.su) { a.f = S.floors; a.y = a.f * FH; } for (const s of a.path) if (s[0] !== 'w' && s[1] === old) s[1] = S.floors; }
      for (const w of [...S.lift.wait, ...S.lift.riders]) { if (w.to === old) w.to = S.floors; if (w.f === old) w.f = S.floors; }
      for (const w of S.lift.wait) { const a = this.who(w); if (a) { a.f = w.f; a.y = w.f * FH; } }
    }
    buyPlot() { const S = this.S, p = HS.PLOT[S.half + 1]; if (!p || p.star > S.stars || !this.canPay(this.plotCost())) return false; this.cost(this.plotCost(), 'build'); S.half++; this.relayout(); this.emit('plot', {}); return true; }
    buyRoof(k) { const S = this.S, d = HS.ROOF[k], a = this.cb(d.cost); if (S.roof[k] || d.star > S.stars || !this.canPay(a)) return false; this.cost(a, 'build'); S.roof[k] = 1; this.relayout(); this.emit('roof', { k }); return true; }
    buyUp(k) { const S = this.S, d = HS.UPS[k]; if (S.ups[k] !== undefined || d.star > S.stars || (d.req && S.ups[d.req] === undefined) || !this.canPay(this.cb(d.cost))) return false; this.cost(this.cb(d.cost), 'build'); S.ups[k] = S.day; this.relayout(); this.emit('up', { up: k }); return true; }
    hire(role) { const S = this.S, d = HS.ROLES[role]; if (this.staffN(role) >= d.max || d.star > S.stars || !this.canPay(500)) return null; this.cost(500, 'wages'); const s = this.addStaff(role); s.x = 12; s.z = 2.6; this.route(s, 0, role === 'desk' ? -3 : 2, 0.6); return s; }
    letGo(role) { const c = this.S.staff.filter(s => s.role === role); if (!c.length) return false; const s = c.find(s => !s.task && !s.cur) || c[c.length - 1]; this.cost(this.wageOf(role) * 2, 'wages'); this.removeStaff(s); this.mood(-3); return true; }
    trainCost(role) { const l = Math.floor(this.S.skill[role]); return l >= 5 ? 0 : Math.round(2400 * Math.pow(l, 1.5) * Math.max(1, Math.sqrt(this.staffN(role))) * (0.8 + 0.2 * this.S.stars) / 100) * 100; }
    train(role) { const a = this.trainCost(role); if (!a || !this.canPay(a)) return false; this.cost(a, 'wages'); this.S.skill[role] = Math.min(5, Math.floor(this.S.skill[role]) + 1); this.roleMood(role, 8); return true; }
    annual() { // yearly operating profit, from the last months played
      const h = this.S.hist.slice(-6); if (!h.length) return 0; return h.reduce((s, m) => s + m.ebitda, 0) / h.length * 12;
    }
    assets() { const S = this.S; let v = 120000; for (const r of S.rooms) { v += ROOMS[r.t].cost; for (let i = 1; i < r.lv; i++) v += ROOMS[r.t].up[i - 1]; } for (let f = 3; f < S.floors; f++) v += HS.floorCost(f); for (let h = 3; h <= S.half; h++) v += HS.PLOT[h].cost; for (const k in S.roof) if (S.roof[k]) v += HS.ROOF[k].cost; for (const k in S.ups) v += HS.UPS[k].cost; return this.cb(v); }
    value() { return Math.max(this.assets() * 0.6, this.annual() * HS.MULT[this.S.stars]); }
    netWorth() { return this.value() + this.S.cash - this.S.loan.bal; }
    loanLimit() { return Math.max(0, Math.round(Math.max(55000 * this.S.stars * this.S.stars, this.annual() * 0.14) / 10000) * 10000 - this.S.loan.bal); }
    borrow(a) { const L = this.S.loan; if (a <= 0 || a > this.loanLimit() + 1) return false; L.bal += a; L.left = 12; L.emi = L.bal * 0.01 / (1 - Math.pow(1.01, -12)); this.S.cash += a; this.book('loan', a); return true; }
    repay(a) { const L = this.S.loan; a = Math.min(a, L.bal, Math.max(0, this.S.cash)); if (a <= 0) return false; L.bal -= a; this.S.cash -= a; this.book('loan', -a); if (L.bal < 1) { L.bal = 0; L.emi = 0; L.left = 0; } else L.emi = L.bal * 0.01 / (1 - Math.pow(1.01, -L.left)); return true; }
  }

  // looks tagged wedG become wedding guests at a block rate
  const decide = Sim.prototype.decide;
  Sim.prototype.decide = function (k, m, l) {
    if (k !== 'wedG') return decide.call(this, k, m, l);
    const S = this.S, c = S.rooms.filter(r => ROOMS[r.t].g && r.t !== 'royal' && !r.bl && !r.br && !r.g && !r.res);
    if (!c.length) { S.today.lost.full++; return 'full'; }
    const r = c.sort((a, b) => ROOMS[b.t].cap - ROOMS[a.t].cap)[0], p = this.rate(r.t); S.today.looks++; S.today.book++;
    return this.addParty('wed', { room: r, n: Math.min(ROOMS[r.t].cap, this.int(2, 4)), nights: 2, price: Math.round(p * 0.9), fair: p * 1.2, ota: 0 });
  };

  // Rooftop positions. side: bar left, pool right. x moves out as the plot widens.
  HS.roofSpot = (k, i, half) => {
    if (k === 'counter') return [-(half + 0.5) * SW + 1.5, -1.5];
    if (k === 'bar') return [[-2.7, -0.75], [-4.6, -0.75], [-3.1, -2.4], [-5.0, -2.4]][i];
    return [[4.0, -1.4], [5.4, -2.2], [2.35, -0.55], [2.35, -2.3]][i]; // two swim, two lounge
  };
  function erf(x) { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; }

  HS.Sim = Sim;
})();
