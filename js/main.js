/* Atithi: start-up, the clock, touch controls and saving. */
(function () {
  const HS = window.HS, $ = id => document.getElementById(id), KEY = 'atithi.save.v1', PREF = 'atithi.prefs', TAB = Math.random().toString(36).slice(2);
  const THREE_AT = ['js/lib/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.min.js', 'https://unpkg.com/three@0.159.0/build/three.min.js'];
  const PARTS = ['kit', 'rooms', 'hotel3d', 'people', 'env', 'world'];
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Could not load ' + src)); document.head.appendChild(s); });
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
  const pause = ms => new Promise(r => setTimeout(r, ms));

  // The dream: a grand hotel at dusk behind the title of a first visit
  function dream() {
    const S = HS.newGame({ seed: 21, name: 'Atithi Palace' }), sim = new HS.Sim(S); Object.assign(S, { stars: 5, half: 3, floors: 8, rooms: [], cash: 1e9, m0: 10 }); S.roof = { bar: 1, pool: 1 }; S.ups = { neon: 0, genset: 0, lift2: 0, lift3: 0, sound: 0, linen: 0 }; sim.R.clear();
    const put = (t, f, c, lv) => { if (sim.fits(t, f, c)) sim.placeRoom(t, f, c, 0).lv = lv; }; put('cafe', 0, 2, 3); put('shop', 0, 3, 2); put('kids', 0, -2, 2); put('laundry', 0, -3, 2); put('rest', 1, 1, 3); put('std', 1, 3, 3); put('gym', 1, -2, 3); put('std', 1, -3, 3); put('spa', 2, 1, 3); put('std', 2, 3, 2);
    for (let f = 2; f < 8; f++) for (const s of [-1, 1]) { if ((f + (s > 0)) % 2) put('suite', f, s < 0 ? -3 : 1, 1 + f % 3); else { put('dlx', f, s < 0 ? -2 : 1, 2 + f % 2); put('std', f, s * 3, 1 + f % 3); } } for (const r of ['desk', 'serve', 'serve', 'chef', 'house', 'house', 'fix', 'bell', 'guard', 'spa', 'spa']) sim.addStaff(r); sim.relayout(); S.rating = 4.8; for (const t in S.price) S.price[t] = Math.round(sim.fair(t) * 0.7);
    for (let i = 0; i < 26; i++) { const k = ['cpl', 'fam', 'biz', 'tour'][i % 4], p = sim.addParty(k, { price: 100 }); if (p) sim.settle(p, 'rest'); }
    S.t = HS.phaseAt(18.1) * HS.K.DAY; S.ev.t = 1e12; S.looks = []; sim.clock(); for (let i = 0; i < 60; i++) sim.step(0.1); sim.fx.length = 0; return sim;
  }

  class Game {
    constructor() { this.speed = 1; this.lastSpeed = 1; this.hold = 0; this.playing = false; this.dirty = 0; this.saveT = 0; this.cloudT = 0; this.base = 0; this.sound = new HS.Sound(); this.ui = new HS.UI(this); const p = store.get(PREF) || {}; if (p.music === false) this.sound.music = false; if (p.fx === false) this.sound.fxOn = false; }
    prefs() { store.set(PREF, { music: this.sound.music, fx: this.sound.fxOn }); }

    /* ---- loading ---- */
    async boot() {
      this.ui.init(); this.controls(); const bar = $('bar').firstChild, say = (t, k) => { $('load-t').textContent = t; bar.style.width = Math.round(k * 100) + '%'; };
      try {
        say('Laying the bricks', 0.1); if (!window.THREE) for (const u of THREE_AT) { try { await script(u); } catch (e) { continue; } if (window.THREE) break; }
        if (!window.THREE) throw new Error('offline'); say('Hiring the painters', 0.45); for (let i = 0; i < PARTS.length; i++) { if (!HS[{ kit: 'Geo', rooms: 'BUILD', hotel3d: 'Hotel3D', people: 'People', env: 'Env', world: 'World' }[PARTS[i]]]) await script('js/' + PARTS[i] + '.js'); say('Hiring the painters', 0.45 + (i + 1) * 0.05); }
        say('Making the beds', 0.8); await pause(20); this.world = new HS.World($('view'));
      } catch (e) { return this.fail(e); }
      this.size(); addEventListener('resize', () => this.size()); say('Switching on the sign', 0.92); if (document.fonts && document.fonts.load) await Promise.race([document.fonts.load('40px "Yatra One"').catch(() => 0), pause(1200)]);
      const hot = window.claude && window.claude.hot, kept = await new Promise(r => { if (hot && hot.ready) { hot.ready(d => r(d)); setTimeout(() => r(null), 800); } else r(hot && hot.data || null); });
      const local = store.get(KEY); this.saved = kept && kept.S && (!local || kept.at >= local.at) ? kept : local && local.S ? local : null; this.base = this.saved ? this.saved.at : 0; if (hot && hot.snapshot) hot.snapshot(() => this.playing ? this.pack() : {});
      this.use(this.saved ? new HS.Sim(this.saved.S) : dream()); this.title(); requestAnimationFrame(t => { this.last = t; this.loop(t); }); this.cloud();
      if (kept && kept.S && this.saved === kept) this.begin(); // the page was only refreshed under the player
    }
    fail(e) { const gl = /webgl/i.test(e.message); console.error(e); $('low').innerHTML = `<b style="font-size:19px">${gl ? 'This browser cannot draw the hotel' : 'The hotel did not load'}</b><span class="note">${gl ? 'It needs WebGL 2, which nearly every phone since 2018 has. Try the latest Chrome or Safari.' : 'Check your internet connection and try again.'}</span><button class="btn" data-act="retry">Try again</button>`; }
    use(sim) { this.sim = sim; sim.fx.length = 0; this.world.bind(sim); this.ui.shown = sim.S.cash; }
    title() {
      const s = this.saved, S = s && s.S; if (S) { $('story').textContent = `Welcome back. ${S.name} is ${HS.STAR_NAMES[S.stars].toLowerCase().replace(/^/, 'a ')} with ${HS.sinr(S.cash)} in the bank.`; $('low').innerHTML = `<button class="btn" data-act="start">Carry on</button>`; }
      else $('low').innerHTML = `<label>Name your hotel<input type="text" id="newname" maxlength="22" value="Hotel Atithi" autocomplete="off"></label><button class="btn" data-act="start">Open the doors</button>`;
      this.titlePads(); this.world.home(true); this.world.goal.yaw = this.world.v.yaw = -0.34; this.world.padNow = Object.assign({}, this.world.pad);
    }
    titlePads() { this.world.pad = innerWidth >= 860 ? { t: 26, b: 26, r: 0, l: 450 } : { t: document.querySelector('#title .sky').offsetHeight + 24, b: $('low').offsetHeight + 6, r: 0, l: 0 }; }
    begin() {
      if (this.playing) return; this.sound.start(); const first = !this.saved;
      if (first) { const n = ($('newname') && $('newname').value.trim() || 'Hotel Atithi').slice(0, 22); this.use(new HS.Sim(HS.newGame({ name: n, seed: Math.floor(Math.random() * 1e9) }))); }
      this.playing = true; $('title').classList.add('off'); setTimeout(() => { $('title').hidden = true; $('title').style.display = 'none'; }, 450); this.ui.show(true); this.ui.pads(); const w = this.world; w.home(true); w.padNow = Object.assign({}, w.pad); if (first) { w.v.dist *= 0.52; w.v.ty = 2.4; w.v.yaw = -0.5; } w.home(); this.ui.t = 0;
      if (first) this.ui.simple('Your first morning', 'Four rooms, one receptionist and one housekeeper. Guests start arriving around noon. The flag at the top always shows what to do next, and you can tap anything in the hotel to look closer.', '<button class="btn" data-act="carry"><span>Let’s begin</span></button>');
      else if (this.sim.S.ev.cur) this.ui.evCard(); if (this.sim.S.over) this.ui.overCard(); if (this.sim.S.flags.bright === undefined) this.sim.S.flags.bright = 1; this.dirty = 1;
    }
    fresh() { this.ui.endModal(); this.ui.queue = []; this.ui.close(); this.saved = null; try { localStorage.removeItem(KEY); } catch (e) { /* private mode */ } this.use(new HS.Sim(HS.newGame({ seed: Math.floor(Math.random() * 1e9) }))); this.setSpeed(1); this.dirty = 1; this.save(true); this.ui.pads(); }
    salePrice() { const S = this.sim.S, o = S.flags.offer; return Math.round(o ? o.v : this.sim.value() * 0.97); }
    net() { const S = this.sim.S; return Math.max(0, this.salePrice() + S.cash - S.loan.bal); }
    seed() { return Math.round(Math.min(this.net() * 0.1, 30000 * this.sim.S.stars ** 2) / 1000) * 1000; } // what goes into the next hotel
    sell(city) {
      const S = this.sim.S, net = this.net(), N = HS.newGame({ city, name: S.name, seed: Math.floor(Math.random() * 1e9), bonus: this.seed(), legacy: S.legacy + 1 }); N.past = (S.past || []).concat([{ city: S.city, stars: S.stars, v: net }]); N.best.guests = S.best.guests; N.best.five = S.best.five; N.best.weddings = 0;
      this.ui.endModal(); this.ui.close(); this.use(new HS.Sim(N)); this.setSpeed(1); this.save(true); this.ui.pads(); this.ui.simple(`Hello, ${HS.CITIES[city].n}`, `You walked away with ${HS.sinr(net)}. The new hotel opens with ${HS.sinr(N.cash)}, and the rest is your fortune. ${HS.CITIES[city].blurb}`);
    }

    /* ---- saving: this browser always, your Claude account when available ----
       base is when the hotel being played was last known to be saved. Anything newer in the
       account came from another device, so the player is asked before it is replaced. */
    pack() { return { at: Date.now(), S: this.sim.S }; }
    save(now) { if (!this.playing) return; const p = this.pack(); this.okLocal = store.set(KEY, p); this.dirty = 0; this.saveT = 0; if (now || this.cloudT > 100) this.push(p); }
    async cloud(tries) { // read the account's copy first; nothing is written there until it has answered
      const C = window.claude, again = () => { if ((tries || 0) < 5) setTimeout(() => this.cloud((tries || 0) + 1), 12000); }; if (!C || !C.use) return; this.checked = Date.now(); try {
        const [db, user] = await Promise.all([C.use('db'), C.use('user')]), id = db && user && await user.id(); if (!id) return; const doc = db.doc('data/users/' + id + '/main'), snap = await doc.get(); if (snap.metadata && snap.metadata.fromCache) return again();
        const d = snap.exists ? snap.data() : null; if (!d || !d.s || d.by === TAB || d.at <= this.base + 60000) { this.doc = doc; return; } const s = { at: d.at, S: JSON.parse(d.s) };
        if (!this.playing) { this.saved = s; this.base = d.at; this.doc = doc; this.use(new HS.Sim(s.S)); this.title(); return; }
        this.newer = { s, doc }; this.ui.later(() => this.ui.simple('Another save', `You also played ${this.ui.esc(d.n || 'a hotel')} on another device. Only one hotel is kept.`, `<button class="btn" data-act="newer"><span>Switch to that one</span></button><button class="btn alt" data-act="stay"><span>Keep playing this one</span></button>`));
      } catch (e) { again(); }
    }
    pickSave(other) { const n = this.newer; if (!n) return; this.newer = null; this.doc = n.doc; this.base = n.s.at; if (other) { this.ui.close(); this.use(new HS.Sim(n.s.S)); this.ui.pads(); this.save(); } else { this.pushed = null; this.save(true); } }
    async push(p) { const t = p.S.t; if (!this.doc || this.pushing || t === this.pushed) return; this.pushing = 1; this.cloudT = 0; try { await this.doc.set({ at: p.at, by: TAB, n: p.S.name, s: JSON.stringify(p.S) }); this.base = p.at; this.pushed = t; this.okCloud = 1; } catch (e) { this.okCloud = 0; if (e && /invalid|revoked|granted|disabled|removed/.test(e.code || '')) this.doc = null; } this.pushing = 0; }
    back() { if (this.doc && Date.now() - this.checked > 120000) { this.doc = null; this.cloud(); } } // the page was away: another device may have played on
    saveNote() { return this.okCloud ? 'Saved to your Claude account, so you can carry on from any device.' : this.okLocal === false ? 'This browser is not allowing saves. Your hotel will be lost when you close it.' : 'Saved in this browser as you play.'; }

    /* ---- the clock ---- */
    setSpeed(v) { this.speed = v; if (v) this.lastSpeed = v; }
    size() { this.world.resize(innerWidth, innerHeight, devicePixelRatio || 1); this.ui.pads(); if (!this.playing) this.titlePads(); }
    loop(now) { requestAnimationFrame(t => this.loop(t)); if (document.hidden) { this.last = now; return; } const ms = now - this.last; if (this.still() && ms < 66) return; this.last = now; this.tick(Math.min(0.1, ms / 1000)); if (ms < 200 && !this.still()) this.world.tune(ms); }
    still() { if (!this.playing || (!this.hold && this.speed) || this.world.fling || this.touching) return false; const v = this.world.v, g = this.world.goal; return Math.abs(v.dist - g.dist) < 0.05 && Math.abs(v.tx - g.tx) + Math.abs(v.ty - g.ty) < 0.02 && Math.abs(v.yaw - g.yaw) < 0.001; } // paused and nothing moving: 15 frames a second is plenty
    tick(dt) {
      const sim = this.sim, w = this.world, g = this.playing ? this.hold ? 0 : this.speed : 0.6; let t = dt * g; if (!this.playing && sim.hour > 21.5) t = 0;
      while (t > 1e-6) { const s = Math.min(t, 0.1); sim.step(s); t -= s; if (this.playing && sim.S.ev.cur && !this.hold) break; } if (!this.playing) { sim.fx.length = 0; w.goal.yaw = -0.34 + Math.sin(w.time * 0.12) * 0.22; }
      w.update(dt, dt * (g || 0)); if (this.playing) { this.ui.frame(dt); this.sound.tick(sim, w.env, dt); this.saveT += dt; this.cloudT += dt; if (this.saveT > (this.dirty ? 6 : 20)) this.save(); } w.render();
    }

    /* ---- touch, mouse, keys ---- */
    controls() {
      const c = $('view'), P = new Map(); let moved = 0, t0 = 0, two = null, vx = 0, vy = 0;
      const mid = () => { const [a, b] = [...P.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
      c.addEventListener('pointerdown', e => { if (!this.playing) return; try { c.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } P.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.touching = 1; if (P.size === 1) { moved = 0; t0 = performance.now(); this.world.fling = null; vx = vy = 0; } else { moved = 99; two = mid(); } });
      c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (P.size === 1) { moved += Math.hypot(dx, dy); if (moved > 7) { this.world.drag(dx, dy); vx = vx * 0.6 + dx * 0.4; vy = vy * 0.6 + dy * 0.4; } p.x = e.clientX; p.y = e.clientY; } else if (P.size === 2) { p.x = e.clientX; p.y = e.clientY; const m = mid(); this.world.zoom(two.d / m.d, m.x, m.y); this.world.turn((m.x - two.x) * 0.0042); this.world.goal.ty += (m.y - two.y) * this.world.v.dist * 0.00042; two = m; } });
      const up = e => { if (!P.delete(e.pointerId)) return; this.touching = P.size; if (P.size === 1) { two = null; } else if (!P.size) { if (moved <= 7 && performance.now() - t0 < 450 && e.type === 'pointerup') this.tap(e.clientX, e.clientY); else if (Math.hypot(vx, vy) > 2.5 && moved < 9e9) this.world.fling = { x: vx, y: vy }; } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
      c.addEventListener('wheel', e => { e.preventDefault(); if (this.playing) this.world.zoom(Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0014)), e.clientX, e.clientY); }, { passive: false }); c.addEventListener('contextmenu', e => e.preventDefault());
      addEventListener('keydown', e => { const k = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key]; if (k && this.playing && !/INPUT/.test(e.target.tagName)) { this.world.drag(...k); e.preventDefault(); } });
      document.addEventListener('visibilitychange', () => { this.sound.hush(document.hidden); if (document.hidden) this.save(true); else this.back(); }); addEventListener('pagehide', () => this.save(true));
    }
    tap(x, y) {
      const u = this.ui, w = this.world; if (this.hold) return; const h = w.pick(x, y, !!u.placing); this.sound.start(); if (u.placing) { u.tapPlace(h); return; } if (!h) { u.close(); return; } this.sound.fx('tap');
      if (h.k === 'party') u.open('party', h.id); else if (h.k === 'staff') u.open('person', h.id); else if (h.k === 'room') { const r = this.sim.R.get(h.id); u.open('room', h.id); w.focus(this.sim.mid(r), r.f * HS.K.FH + 1.4); } else if (h.k === 'slot') u.openSlot(h); else if (h.k === 'roof') { u.tab.build = 'bldg'; u.open('build'); } else u.open(h.k);
    }
  }
  const G = HS.game = new Game(); if (!window.__HS_TEST__) G.boot();
})();
