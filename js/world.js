/* Atithi: renderer, camera and picking. Ties the hotel, people and city together. */
(function () {
  const HS = window.HS, T = THREE, { SW, FH } = HS.K;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (a, b, k) => a + (b - a) * k;

  class World {
    constructor(canvas) {
      const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      if (!r.capabilities.isWebGL2) throw new Error('webgl2');
      r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.setClearColor(0x9fd2e6);
      HS.U.uTiles.value = HS.makeTiles(); this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(21, 1, 8, 420);
      this.sun = new T.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0012; this.sun.shadow.normalBias = 0.05; this.scene.add(this.sun, this.sun.target); this.hemi = new T.HemisphereLight(0xffffff, 0x888888, 1.5); this.scene.add(this.hemi);
      this.env = new HS.Env(this.scene); this.hotel = new HS.Hotel3D(this.scene); this.people = new HS.People(this.scene); this.people.extra.push((sim, dt, P) => this.env.crowd(sim, dt, P));
      this.v = { yaw: 0.16, pitch: 0.17, dist: 90, tx: 0, ty: 6 }; this.goal = Object.assign({}, this.v); this.pad = { t: 90, b: 80, r: 0, l: 0 }; this.padNow = Object.assign({}, this.pad); this.shadowT = 0; this.dpr = 1; this.maxDpr = 2; this.time = 0; this.frames = []; this.tmp = new T.Vector3(); this.ray = new T.Raycaster(); this.idle = 0;
    }
    bind(sim) { this.sim = sim; this.env.build(sim.S.city); this.env.endBaraat(); this.env.party = 0; this.env.walkers = []; this.people.M.clear(); this.people.cam = this.cam; this.hotel.reset(); this.hotel.sync(sim, false); this.shadowT = 0; this.home(true); }
    resize(w, h, dpr) { this.w = w; this.h = h; this.maxDpr = Math.min(dpr || 1, 2); if (!this.dprSet) { this.dpr = this.maxDpr; } this.apply(); }
    apply() { const d = Math.min(this.dpr, this.maxDpr); this.r.setPixelRatio(d); this.r.setSize(this.w, this.h, false); this.cam.aspect = this.w / this.h; HS.U.uRes.value.set(this.w * d, this.h * d); this.cam.updateProjectionMatrix(); }

    /* ---- camera ---- */
    span() { const S = this.sim.S; return { X: (S.half + 0.5) * SW, top: S.floors * FH + 4.6 }; }
    // distance at which a box of w by h metres fills the free part of the screen
    distFor(w, h) { const t = Math.tan(this.cam.fov / 2 * Math.PI / 180), fw = this.w - this.pad.r - this.pad.l, fh = this.h - this.pad.t - this.pad.b; return Math.max(w / 2 / (t * fw / this.h), h / 2 / (t * fh / this.h)); }
    limits() { const { X, top } = this.span(); return { far: this.distFor(X * 2 + 5, top + 6) * 1.22, near: this.distFor(6.6, 4) }; }
    home(now) { const { X, top } = this.span(), g = this.goal; g.dist = this.distFor(X * 2 + 1.6, Math.min(top + 3.6, 60)); g.tx = 0; g.ty = Math.max(top / 2 - 0.8, 4.6); g.yaw = 0.16; g.pitch = 0.165; if (now) Object.assign(this.v, g); }
    focus(x, y, w) { const g = this.goal; g.tx = x; g.ty = y; g.dist = Math.min(g.dist, this.distFor(w || 11, 6)); g.yaw *= 0.5; }
    drag(dx, dy) { // zoomed out it turns the hotel, zoomed in it slides along it
      const g = this.goal, L = this.limits(), t = Math.tan(this.cam.fov / 2 * Math.PI / 180), m = 2 * g.dist * t / this.h, { X } = this.span(), fit = this.distFor(X * 2 + 1.6, 1), k = clamp((g.dist - L.near) / (fit * 0.92 - L.near), 0, 1); g.ty += dy * m; g.tx -= dx * m * (1 - k * k); g.yaw -= dx * 0.0042 * (0.15 + 0.85 * k * k); this.bound(); this.idle = 0;
    }
    turn(a) { this.goal.yaw -= a; this.bound(); }
    zoom(f, cx, cy) { const g = this.goal, L = this.limits(), t = Math.tan(this.cam.fov / 2 * Math.PI / 180), d0 = g.dist; g.dist = clamp(g.dist * f, L.near, L.far); if (cx !== undefined) { const m = 2 * t / this.h * (d0 - g.dist); g.tx += (cx - (this.w - this.padNow.r + this.padNow.l) / 2) * m; g.ty -= (cy - (this.h + this.padNow.t - this.padNow.b) / 2) * m; } this.bound(); this.idle = 0; }
    bound() { const g = this.goal, { X, top } = this.span(), L = this.limits(); g.yaw = clamp(g.yaw, -0.72, 0.72); g.pitch = clamp(g.pitch, 0.1, 0.3); g.dist = clamp(g.dist, L.near, L.far); g.tx = clamp(g.tx, -X, X); g.ty = clamp(g.ty, 1.6, top); }
    place(dt) {
      const v = this.v, g = this.goal, k = 1 - Math.exp(-dt * 9), p = this.padNow; if (this.fling) { const f = this.fling, q = Math.exp(-dt * 5); this.drag(f.x * dt * 60, f.y * dt * 60); f.x *= q; f.y *= q; if (Math.hypot(f.x, f.y) < 0.4) this.fling = null; } for (const n of ['yaw', 'pitch', 'dist', 'tx', 'ty']) v[n] = ease(v[n], g[n], k); for (const n of ['t', 'b', 'r', 'l']) p[n] = ease(p[n], this.pad[n], 1 - Math.exp(-dt * 8));
      const cp = Math.cos(v.pitch), sp = Math.sin(v.pitch); this.cam.position.set(v.tx + Math.sin(v.yaw) * cp * v.dist, v.ty + sp * v.dist, Math.cos(v.yaw) * cp * v.dist - 1); this.cam.lookAt(v.tx, v.ty, -1);
      this.cam.setViewOffset(this.w, this.h, (p.r - p.l) / 2, (p.b - p.t) / 2, this.w, this.h); this.cam.updateMatrixWorld();
      // where the horizon of the painted sky sits on screen
      const a = this.tmp.set(0, 0, -70).applyMatrix4(this.cam.matrixWorldInverse).applyMatrix4(this.cam.projectionMatrix); HS.U.uHoriz.value = clamp((a.y + 1) / 2 + 0.02, 0.05, 0.8);
    }
    project(x, y, z) { const a = this.tmp.set(x, y, z).project(this.cam); return [(a.x + 1) / 2 * this.w, (1 - a.y) / 2 * this.h, a.z < 1]; }

    /* ---- what is under the finger ---- */
    pick(px, py, slotsOnly) {
      const S = this.sim.S; if (!slotsOnly) { let b = null, bd = 24; this.people.screenOf(this.cam, this.w, this.h, (m, x, y) => { if (!/^[ps]\d/.test(m.key)) return; const d = Math.hypot(x - px, (y - py) * 0.8) - (m.key[0] === 'p' ? 2 : 0); if (d < bd) { bd = d; b = m; } }); const zoomed = this.v.dist < this.distFor(16, 1); if (b && (bd < 13 || zoomed)) return { k: b.key[0] === 'p' ? 'party' : 'staff', id: +b.key.slice(1).split('_')[0] }; }
      this.ray.setFromCamera(new T.Vector2(px / this.w * 2 - 1, 1 - py / this.h * 2), this.cam); const o = this.ray.ray.origin, d = this.ray.ray.direction, at = z => { const t = (z - o.z) / d.z; return [o.x + d.x * t, o.y + d.y * t]; }; const [x, y] = at(-0.7), f = Math.floor(y / FH + 0.02), c = Math.round(x / SW);
      if (y < -0.4 || Math.abs(c) > S.half) return null; if (f >= S.floors) return f === S.floors && Math.abs(x) > 1.4 ? { k: 'roof', side: Math.sign(x) } : null; if (f === 0 && Math.abs(c) < 2) return { k: 'lobby' }; if (c === 0) return { k: 'lift' };
      const r = this.sim.at(f, c); return r ? { k: 'room', id: r.id } : { k: 'slot', f, c };
    }

    /* ---- every frame ---- */
    update(dt, gdt) {
      const sim = this.sim, U = HS.U; this.time += dt; U.uTime.value = this.time; const ppm = this.h / (2 * this.v.dist * Math.tan(this.cam.fov / 2 * Math.PI / 180)); if (ppm < 18.5) this.low = true; else if (ppm > 21) this.low = false; this.people.low = !!this.low; if (this.hotel.sync(sim, !!this.low)) this.touchShadow(); if (this.hotel.animate(sim, dt, gdt)) this.shadowT = Math.min(this.shadowT, 0.05);
      this.place(dt); this.env.update(sim, dt, gdt, this.v); this.hotel.lamps(sim, this.env.night); this.people.update(sim, Math.min(gdt, 0.25)); this.env.sparks.step(dt, this.h * this.dpr / this.v.dist * 0.85);
      const L = this.env.L, w = this.env.wet || 0, f = this.env.fog || 0; this.sun.color.setRGB(...L.sun, T.SRGBColorSpace); this.sun.intensity = L.si * (1 - w * 0.72) * (1 - f * 0.6); this.hemi.color.setRGB(...L.sky, T.SRGBColorSpace); this.hemi.groundColor.setRGB(...L.gr, T.SRGBColorSpace); this.hemi.intensity = L.hi * (1 + w * 0.12);
      this.shadowT -= dt; const sd = this.env.sunDir, moved = !this.lastSun || Math.hypot(sd[0] - this.lastSun[0], sd[1] - this.lastSun[1]) > 1.1;
      if (this.shadowT <= 0 && (moved || !this.shadowOk)) { const { X, top } = this.span(), cy = top / 2, R = Math.max(X + 7, cy + 7), c = this.sun.shadow.camera; this.lastSun = sd; const l = Math.hypot(...sd); this.sun.position.set(sd[0] / l * 90, cy + sd[1] / l * 90, sd[2] / l * 90); this.sun.target.position.set(0, cy, 0); this.sun.target.updateMatrixWorld(); if (c.right !== R) { c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = 20; c.far = 170; c.updateProjectionMatrix(); } if (this.shadows !== false) this.r.shadowMap.needsUpdate = true; this.shadowOk = 1; this.shadowT = 0.12; }
      if (this.shadowT <= 0) this.shadowT = 0; if (this.hotel.dirtyShadow) this.shadowOk = 0;
    }
    touchShadow() { this.shadowOk = 0; this.shadowT = 0; }
    render() { this.r.render(this.scene, this.cam); }
    /* Sharpness follows the phone. When frames are slow, try a much lower resolution once: if that
       does not help, the limit is elsewhere (battery saver, processor), so put it back. If it does,
       climb up again in steps until frames start to slip. */
    tune(ms) {
      const F = this.frames; F.push(ms); if (F.length < 45) return; const a = F.sort((x, y) => x - y)[22], q = this.q || (this.q = { s: 0 }), set = d => { this.dpr = d; this.dprSet = 1; this.apply(); }; this.frames = [];
      if (q.s === 0) { if (a > 24 && this.dpr > 1.05 && !(a < q.cap * 1.25)) { q.ms = a; q.top = this.dpr; set(Math.max(1, this.dpr * 0.6)); q.s = 1; } else if (a > 30 && this.dpr > 0.85 && !q.cap) set(Math.max(0.8, this.dpr - 0.1)); }
      else if (q.s === 1) { if (a > q.ms * 0.88) { set(q.top); q.cap = a; q.s = 0; if (a > 40 && this.shadows !== false) { this.shadows = false; this.sun.castShadow = false; } } else { q.s = a < 17.6 ? 2 : 0; q.lo = this.dpr; } }
      else if (a < 17.6 && this.dpr < q.top - 0.05) { q.lo = this.dpr; set(Math.min(q.top, this.dpr + 0.25)); } else { if (a >= 17.6) set(q.lo); q.s = 0; }
    }
    /* A small picture of a room for menus, drawn in a corner of the canvas and copied out
       before the real frame is painted over it. */
    thumb(k) {
      const [, t, lv] = k.match(/^([a-z]+)(\d)$/), w = HS.ROOMS[t].w, W = 256, H = 202, r = this.r, U = HS.U, d = this.dpr, L = HS.lamp;
      if (!this.stage) { this.stage = new T.Scene(); const s = new T.DirectionalLight(0xfff0d8, 2.7); s.position.set(-6, 60, 14); s.target.position.set(-9, 44, 0); s.castShadow = true; this.stage.add(s, s.target, new T.HemisphereLight(0xe8f2fa, 0xd9c4a8, 1.9)); this.stage.background = new T.Color(0xfbdde8); this.tcam = new T.PerspectiveCamera(20, W / H, 1, 200); }
      const m = new T.Mesh(HS.roomGeo(t, +lv, 1), this.hotel.mat), x0 = -13.5, y0 = 14 * FH, fw = [3.3, 5.6, 7.2, 8.6][w - 1], cx = x0 + (w > 2 ? fw / 2 + (t === 'royal' || t === 'suite' ? 3.2 : 0.4) * (w - 2) / 2 : w * SW / 2); m.position.set(x0, y0, 0); this.stage.add(m); for (let i = 0; i < 4; i++) L.set([205, 176, 128, 255], (14 * 16 + i) * 4); HS.lampTex.needsUpdate = true;
      const keep = [U.uNight.value, U.uWet.value, U.uHaze.value, U.uFacade.value]; U.uNight.value = U.uWet.value = U.uHaze.value = U.uFacade.value = 0; const D = Math.max(fw / 2 / (Math.tan(10 * Math.PI / 180) * W / H), 1.62 / Math.tan(10 * Math.PI / 180)); this.tcam.position.set(cx + D * 0.16, y0 + 1.35 + D * 0.17, D); this.tcam.lookAt(cx, y0 + 1.32, -1.2);
      const c = document.createElement('canvas'); c.width = W; c.height = H; r.setScissorTest(true); r.setViewport(0, 0, W / d, H / d); r.setScissor(0, 0, W / d, H / d); r.render(this.stage, this.tcam); c.getContext('2d').drawImage(r.domElement, 0, r.domElement.height - H, W, H, 0, 0, W, H); r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); this.stage.remove(m); [U.uNight.value, U.uWet.value, U.uHaze.value, U.uFacade.value] = keep; return c.toDataURL('image/jpeg', 0.86);
    }
  }
  HS.World = World;
})();
