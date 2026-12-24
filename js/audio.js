/* Atithi: sound. Everything is synthesised: plucked strings playing a raga that changes
   with the hour, tabla, street and rain, and the little bells and coins of a hotel. */
(function () {
  const HS = window.HS;
  // scales in semitones from Sa. Morning Bhupali, day Bilawal, evening Yaman, night Durga
  const RAGA = [[0, 2, 4, 7, 9], [0, 2, 4, 5, 7, 9, 11], [0, 2, 4, 6, 7, 9, 11], [0, 2, 5, 7, 9]];
  const SA = 146.8, TAAL = ['dha', 'ge', 'na', 'ti', 'na', 'ka', 'dhi', 'na'];

  class Sound {
    constructor() { this.music = true; this.fxOn = true; this.ctx = null; this.next = 0; this.beat = 0; this.last = {}; }
    start() { // must be called from a tap
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; let c; try { c = this.ctx = new AC(); } catch (e) { return; }
      const comp = c.createDynamicsCompressor(); comp.connect(c.destination); this.out = c.createGain(); this.out.gain.value = 1.8; this.out.connect(comp);
      const len = c.sampleRate * 1.6, ir = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); } this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.3; this.rev.connect(rg); rg.connect(this.out);
      this.mus = c.createGain(); this.mus.gain.value = this.music ? 0.34 : 0; this.mus.connect(this.out); this.mus.connect(this.rev); this.sfx = c.createGain(); this.sfx.gain.value = this.fxOn ? 0.55 : 0; this.sfx.connect(this.out); this.sfx.connect(this.rev);
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const nd = this.noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      this.str = {}; this.loop('rain', 'bandpass', 1900, 0.5); this.loop('street', 'lowpass', 260, 0.7); this.next = c.currentTime + 0.2; if (c.state === 'suspended') c.resume();
    }
    loop(k, type, f, q) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.sfx); s.start(); this[k] = g; }
    set(k, on) { this[k] = on; if (!this.ctx) return; const g = k === 'music' ? this.mus : this.sfx; g.gain.setTargetAtTime(on ? (k === 'music' ? 0.34 : 0.55) : 0, this.ctx.currentTime, 0.1); }
    hush(on) { if (this.ctx) on ? this.ctx.suspend() : this.ctx.resume(); }
    string(semi) { // Karplus-Strong plucked string, one buffer per pitch
      if (this.str[semi]) return this.str[semi]; const c = this.ctx, sr = c.sampleRate, f = SA * Math.pow(2, semi / 12), n = Math.round(sr / f), L = Math.floor(sr * 1.7), b = c.createBuffer(1, L, sr), d = b.getChannelData(0); let p = 0;
      for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; p = p * 0.35 + w * 0.65; d[i] = p; } const dk = 0.9965 - Math.min(0.004, f / 260000); for (let i = n; i < L; i++) d[i] = dk * 0.5 * (d[i - n] + d[i - n + 1 < i ? i - n + 1 : i - n]); for (let i = 0; i < 1200; i++) d[L - 1 - i] *= i / 1200; return this.str[semi] = b;
    }
    pluck(semi, t, v, bus, rate) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.string(semi); if (rate) s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(bus || this.mus); s.start(t); }
    tone(f, t, d, v, o) { o = o || {}; const c = this.ctx, s = c.createOscillator(), g = c.createGain(); s.type = o.w || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.td || d)); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(g); g.connect(o.bus || this.sfx); s.start(t); s.stop(t + d + 0.02); }
    hiss(t, d, v, f, q, bus, type) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type || 'bandpass'; b.frequency.value = f; b.Q.value = q || 1; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(bus || this.sfx); s.start(t, Math.random()); s.stop(t + d + 0.02); }
    flute(semi, t, d, v) { // bansuri: a sine with slow vibrato, a little breath
      const c = this.ctx, f = SA * Math.pow(2, semi / 12), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.1; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.007, t + Math.min(d, 0.5)); l.connect(lg); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.07); g.gain.setValueAtTime(v, t + Math.max(0.08, d - 0.1)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.08); g.connect(this.mus);
      for (const [m, a] of [[1, 1], [2, 0.22], [3, 0.07]]) { const o = c.createOscillator(), q = c.createGain(); o.frequency.setValueAtTime(f * m * 0.985, t); o.frequency.linearRampToValueAtTime(f * m, t + 0.09); lg.connect(o.frequency); q.gain.value = a; o.connect(q); q.connect(g); o.start(t); o.stop(t + d + 0.1); } l.start(t); l.stop(t + d + 0.1); this.hiss(t, Math.min(d, 0.22), 0.02, f * 2.2, 1.5, this.mus);
    }
    compose(n, slow) { // scale steps, counted from the lower Sa; null holds the note before
      const pick = a => a[Math.floor(Math.random() * a.length)], RH = slow ? ['x--x----', 'x---x---', 'x-x---x-', 'x-----x-'] : ['x-xx-xx-', 'x--x--x-', 'x-x-xxx-', 'x-xxx-x-', 'x---x-xx', 'xx-x-x--'];
      const motif = (h, d) => { let was = 0; return [...h].map(c => { if (c !== 'x') return null; const v = d; was = Math.abs(was) > 1 ? -Math.sign(was) : pick([-1, -1, 1, 1, 1, 2, -2]); d += was; return v; }); }, up = (m, k) => m.map(v => v === null ? null : Math.max(n - 3, Math.min(n * 2 + 2, v + k))), home = pick([[2, null, 1, null, 0], [-1, null, 1, null, 0], [1, 2, 1, null, 0]]).map(v => v === null ? null : v + n).concat([null, null, null]);
      const A = motif(pick(RH), n + pick([0, 2, 4])), B = motif(pick(RH), n + pick([2, 4])), C = motif(pick(['x---x---', 'x--x--x-', 'x-----x-']), n + pick([2, 4])), s = (m, f) => ({ n: m, f });
      return [s(A), s(up(A, 1)), s(B), s(home), s(A), s(up(A, 1)), s(up(B, 1)), s(home), s(C, 1), s(up(C, -1), 1), s(up(C, 1), 1), s(home, 1), s(A), s(up(A, 1)), s(B), s(home)];
    }
    tabla(k, t, v) { const b = this.mus; if (k === 'ge' || k === 'dha' || k === 'dhi') this.tone(82, t, 0.36, 0.5 * v, { to: 104, td: 0.2, bus: b }); if (k === 'na' || k === 'dha') { this.tone(392, t, 0.13, 0.17 * v, { bus: b }); this.hiss(t, 0.03, 0.13 * v, 3200, 1, b); } if (k === 'ti' || k === 'dhi') this.tone(294, t, 0.2, 0.15 * v, { bus: b }); if (k === 'ka') this.hiss(t, 0.05, 0.2 * v, 900, 1.2, b); }
    tick(sim, env, dt) { // called every frame, schedules a little ahead
      const c = this.ctx; if (!c || c.state !== 'running') return; const now = c.currentTime, h = sim.hour, night = env.night;
      this.rain.gain.setTargetAtTime((env.wet || 0) * 0.2, now, 0.4); this.street.gain.setTargetAtTime(0.05 + 0.1 * (1 - night), now, 1);
      if (Math.random() < dt * (night > 0.7 ? 0.02 : 0.055)) { const f = 330 + Math.random() * 190; for (const q of [0, 0.17]) this.tone(f, now + q, 0.12, 0.018, { w: 'square', a: 0.01 }); }
      if (night > 0.8 && Math.random() < dt * 0.5) for (let i = 0; i < 5; i++) this.tone(4300 + Math.random() * 200, now + i * 0.055, 0.035, 0.009);
      if (!this.music) { this.next = now + 0.1; return; } if (this.next < now - 0.5) this.next = now + 0.05;
      const party = env.baraat || (sim.S.wed && sim.S.wed.st === 'live'), bpm = party ? 132 : 84 + 10 * (1 - night), sp = 30 / bpm, R = RAGA[h < 10 && h > 5 ? 0 : h < 16.5 && h > 5 ? 1 : h < 21 && h > 5 ? 2 : 3];
      while (this.next < now + 0.35) {
        const t = this.next, b = this.beat++, i = b % 16; if (i % 4 === 0) this.pluck([-5, 0, 0, -12][i / 4], t, 0.2); // tanpura
        if (party) { if (i % 2 === 0) this.tone(74, t, 0.22, 0.6, { to: 96, td: 0.1, bus: this.mus }); if ([3, 6, 7, 11, 14, 15].includes(i)) { this.hiss(t, 0.06, 0.4, 1500, 1, this.mus); this.tone(330, t, 0.08, 0.2, { bus: this.mus }); } } else if (b > 32 && i % 2 === 0) this.tabla(TAAL[i / 2], t, (i === 0 ? 1 : 0.62) * (1 - night * 0.35));
        // the tune: sixteen bars of repeated motifs that come home to Sa, then four bars of rest
        const st = b % 8, bar = Math.floor(b / 8) % 20, n = R.length; if (!this.tune || (bar === 0 && st === 0)) this.tune = this.compose(n, night > 0.6); const P = b > 15 && this.tune[bar], d = P && P.n[st];
        if (d !== undefined && d !== null && d !== false) { const semi = R[((d % n) + n) % n] + 12 * Math.floor(d / n), j = t + Math.random() * 0.01; let len = 1; while (st + len < 8 && P.n[st + len] === null) len++; if (P.f) this.flute(semi, j, len * sp * 0.96, 0.085); else { this.pluck(semi, j, st % 4 === 0 ? 0.46 : 0.34); if (st === 4 && Math.random() < 0.25) this.pluck(semi, t + sp * 0.5, 0.17); } }
        if (b % 32 === 0) for (const k of [0, 2, 4]) this.tone(SA * Math.pow(2, R[k % R.length] / 12), t, sp * 15, 0.035, { a: 0.5, bus: this.mus, w: 'triangle' }); this.next += sp;
      }
    }
    fx(k) { // short sounds, rate-limited so fast speeds stay pleasant
      const c = this.ctx; if (!c || !this.fxOn || c.state !== 'running') return; const t = c.currentTime, gap = { coin: 0.09, bell: 0.5, ding: 0.7, knock: 0.12, boom: 0.16, tap: 0.03 }[k] || 0.05; if (t - (this.last[k] || -9) < gap) return; this.last[k] = t;
      if (k === 'tap') this.tone(540, t, 0.05, 0.12, { to: 380 });
      else if (k === 'coin') { this.tone(1318, t, 0.09, 0.09); this.tone(1976, t + 0.06, 0.28, 0.09); }
      else if (k === 'bell') { this.tone(2093, t, 1.1, 0.13); this.tone(4180, t, 0.5, 0.05); }
      else if (k === 'ding') this.tone(987, t, 0.5, 0.045);
      else if (k === 'knock') { for (const q of [0, 0.15, 0.3]) { this.hiss(t + q, 0.05, 0.4, 1100, 1.4); this.tone(170, t + q, 0.08, 0.3, { to: 90 }); } }
      else if (k === 'done') [0, 4, 7, 12].forEach((s, i) => this.pluck(s, t + i * 0.075, 0.5, this.sfx, 2));
      else if (k === 'bad') { this.tone(262, t, 0.2, 0.18, { w: 'triangle' }); this.tone(196, t + 0.17, 0.35, 0.18, { w: 'triangle' }); }
      else if (k === 'event') { this.pluck(7, t, 0.5, this.sfx, 2); this.pluck(12, t + 0.14, 0.5, this.sfx, 2); }
      else if (k === 'goal') [0, 7, 12, 16].forEach((s, i) => this.pluck(s, t + i * 0.09, 0.55, this.sfx, 2));
      else if (k === 'star') { [0, 4, 7, 12, 7, 12, 16, 19].forEach((s, i) => this.pluck(s, t + i * 0.11, 0.6, this.sfx, 2)); for (let i = 0; i < 8; i++) this.tone(2000 + Math.random() * 2600, t + 0.5 + i * 0.09, 0.4, 0.03); }
      else if (k === 'boom') { this.hiss(t, 0.7, 0.42, 300, 0.7, this.sfx, 'lowpass'); for (let i = 0; i < 6; i++) this.hiss(t + 0.25 + Math.random() * 0.5, 0.05, 0.09, 4200, 2); }
      else if (k === 'bark') for (const q of [0, 0.22]) { this.tone(420, t + q, 0.11, 0.2, { w: 'sawtooth', to: 210 }); this.hiss(t + q, 0.08, 0.2, 900, 1); }
    }
  }
  HS.Sound = Sound;
})();
