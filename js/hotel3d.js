/* Atithi: the hotel building in 3D. Shell, roof, sign, rooms, lift, and the lamp
   texture that lights each room. Reads the sim state, never changes it. */
(function () {
  const HS = window.HS, T = THREE, { TX, EM, shade: S, Geo, K } = HS, F = HS.FURN;
  const { SW, FH } = K, BRASS = '#dba53c', STEEL = '#b9c4ca';

  // default colours per star; the player can repaint
  const THEME = [null,
    { wall: '#7cc6bb', trim: '#fdf0d8', acc: '#e0567e' }, { wall: '#f6a585', trim: '#fff5e4', acc: '#0e7c7b' }, { wall: '#ea8d8a', trim: '#fff7ec', acc: '#8c1f3f' },
    { wall: '#efc27e', trim: '#fffbf3', acc: '#0f6a6b' }, { wall: '#d56f66', trim: '#fff5e6', acc: '#dba53c' }, { wall: '#fbf0dd', trim: '#e2b254', acc: '#c2185b' }];
  HS.PAINTS = [null, { n: 'Peacock', wall: '#2c9c97', trim: '#fff3dd', acc: '#f3b02c' }, { n: 'Jaipur pink', wall: '#ee8c80', trim: '#fffaf0', acc: '#8c1f3f' }, { n: 'Marigold', wall: '#f4b13f', trim: '#fffaf0', acc: '#c2185b' }, { n: 'Indigo', wall: '#4a61ad', trim: '#fdf6e8', acc: '#f3b02c' }, { n: 'Mint', wall: '#9ed8c0', trim: '#ffffff', acc: '#e0567e' }, { n: 'White marble', wall: '#fdf8ef', trim: '#e6c98e', acc: '#0f6a6b' }];
  const theme = st => (st.paint && HS.PAINTS[st.paint]) || THEME[st.stars];

  function cusp(x, y, w, h, n) { // cusped Mughal arch opening, as points from left to right
    const p = []; for (let i = 0; i <= n * 6; i++) { const t = i / (n * 6), a = Math.PI * (1 - t); p.push([x + Math.cos(a) * w / 2, y + Math.pow(Math.sin(a), 0.75) * h - Math.abs(Math.sin(t * Math.PI * n)) * 0.055]); } return p;
  }

  /* ---------- shell ---------- */
  function shellGeo(st, low) {
    Geo.low = !!low; const g = new Geo(0), th = theme(st), s = st.stars, X = (st.half + 0.5) * SW, n = st.floors, top = n * FH, W = 2 * X;
    const carpet = ['#c9b99b', '#c9b99b', '#b5553f', '#8c1f3f', '#0f6a6b', '#8c1f3f', '#0f5f66'][s];
    for (let f = 0; f <= n; f++) {
      const y = f * FH, roof = f === n;
      g.box(0, y - 0.2, -1.16, W + 0.1, 0.2, 4.72, roof ? '#c9b79f' : '#e8dcc6', { t: roof ? TX.tile : 0, s: 0.7 });
      if (!roof) g.flat(0, y + 0.014, 0.58, W, 1.2, s < 2 ? TX.tile : TX.weave, carpet, { s: s < 2 ? 1.1 : 3 });
      g.box(0, y - 0.25, 1.24, W + 0.36, 0.3, 0.12, th.trim, { b: 0.03 }); g.box(0, y - 0.31, 1.22, W + 0.3, 0.07, 0.08, th.acc);
      if (f && !roof) { g.box(0, y + 0.4, 1.2, W, 0.045, 0.045, s > 2 ? BRASS : th.acc); for (let x = -X + 0.75; x < X; x += 1.5) g.box(x, y, 1.2, 0.045, 0.42, 0.045, s > 2 ? BRASS : th.acc); }
      if (roof) continue;
      for (let c = -st.half; c <= st.half + 1; c++) { // slim columns between bays
        const x = (c - 0.5) * SW; if (f === 0 && Math.abs(x) < 2) continue;
        if (s < 3) { if (Math.abs(x) > X - 0.1) continue; g.box(x, y, 1.12, 0.1, FH - 0.3, 0.1, th.trim); }
        else { g.cyl(x, y + 0.12, 1.12, 0.06, FH - 1.0, th.trim, { n: 8, r2: 0.05 }); g.box(x, y, 1.12, 0.2, 0.14, 0.2, th.trim, { b: 0.02 }); g.box(x, y + FH - 0.9, 1.12, 0.2, 0.1, 0.2, s > 4 ? BRASS : th.trim, { b: 0.02 }); }
      }
      if (s >= 3) for (let c = -st.half; c <= st.half; c++) { const x = c * SW, y1 = y + FH - 0.26, y0 = y + FH - 0.86; const o = low ? cusp(x, y0, SW - 0.14, 0.5, 2) : cusp(x, y0, SW - 0.14, 0.5, 5); g.poly([[x - SW / 2, y1], [x - SW / 2, y0], ...o, [x + SW / 2, y0], [x + SW / 2, y1]], 1.18, th.trim, { d: 0.06 }); if (s > 4) g.sph(x, y1 - 0.06, 1.2, 0.05, BRASS, { n: 6, m: 4 }); }
      if (s === 2) for (let c = -st.half; c <= st.half; c++) for (let i = 0; i < 6; i++) g.poly([[c * SW - 1.5 + i * 0.5, y + FH - 0.3], [c * SW - 1.0 + i * 0.5, y + FH - 0.3], [c * SW - 1.25 + i * 0.5, y + FH - 0.52]], 1.2, i % 2 ? th.acc : th.trim, {});
    }
    // side walls, dressed on the outside
    for (const sd of [-1, 1]) {
      const x = sd * (X + 0.13); g.box(x, 0, -1.2, 0.26, top + 0.55, 4.86, th.wall, { t: TX.plaster, s: 0.5, k: 200 }); g.box(sd * (X + 0.12), 0, 1.24, 0.36, top + 0.6, 0.16, th.trim, { b: 0.03 });
      for (let f = 0; f < n; f++) {
        const y = f * FH, ox = sd * (X + 0.27); g.box(ox, y - 0.08, -1.2, 0.08, 0.14, 4.9, th.trim);
        for (const z of [-2.55, -0.55]) {
          g.push(ox, y + 0.95, z, sd * Math.PI / 2); g.pic(0, 0, 0.012, 0.86, 1.3, 0, '#4a5a66', { e: EM.city, k: (f * 7 + z * 3 + 40) | 0, u: [0.27, 0.72, 0.73, 0.25] });
          for (const e of [-1, 1]) g.box(e * 0.47, -0.04, 0.03, 0.09, 1.38, 0.08, th.trim); g.box(0, 1.3, 0.03, 1.04, 0.09, 0.1, th.trim); g.box(0, -0.12, 0.08, 1.12, 0.08, 0.2, th.trim);
          if (s >= 3) { g.poly([[-0.62, 1.39], ...cusp(0, 1.39, 1.1, 0.42, 3), [0.62, 1.39]], 0.08, th.trim, { d: 0.05 }); g.box(0, -0.5, 0.26, 1.2, 0.4, 0.5, th.trim, { b: 0.03, t: TX.jaali, s: 1.6 }); for (const e of [-1, 1]) g.cyl(e * 0.52, -0.1, 0.44, 0.035, 1.5, th.trim, { n: 6 }); g.box(0, 1.4, 0.28, 1.3, 0.07, 0.56, th.acc, { b: 0.02 }); g.sph(0, 1.47, 0.28, 0.42, s > 4 ? BRASS : th.trim, { n: 12, m: 6, h: 1, sy: 0.8 }); g.cyl(0, 1.78, 0.28, 0.02, 0.22, BRASS, { n: 5 }); }
          else if ((f + (z > -1 ? 1 : 0)) % 2) { g.box(0.05, -0.62, 0.22, 0.7, 0.42, 0.3, '#e9ebe6', { b: 0.02 }); g.cyl(0.05, -0.41, 0.375, 0.15, 0.01, '#7f8a8f', { n: 10 }); g.box(-0.42, -0.6, 0.06, 0.03, 0.9, 0.03, '#6f777b'); }
          else if (s < 3) g.box(0, -0.14, 0.2, 1.0, 0.05, 0.36, '#9aa5a8');
          g.pop();
        }
      }
      if (s < 3) { g.cyl(sd * (X + 0.34), 0, 0.75, 0.05, top, '#8d6a55', { n: 6 }); g.cyl(sd * (X + 0.34), 0, 0.6, 0.035, top, '#b9c4ca', { n: 6 }); }
    }
    g.box(0, 0, -3.62, W + 0.4, top + 0.5, 0.2, th.wall);
    roofGeo(g, st, th, X, top); frontGeo(g, st, th, X); Geo.low = false;
    return g.done();
  }

  function roofGeo(g, st, th, X, y) {
    const s = st.stars, pr = s > 2 ? TX.jaali : TX.plaster; // parapet
    g.box(0, y, -3.5, 2 * X, 0.72, 0.14, th.wall); for (const sd of [-1, 1]) g.box(sd * (X - 0.02), y, -1.15, 0.14, 0.62, 4.6, th.wall, { t: pr, s: 1.2 }); g.box(0, y + 0.05, 1.18, 2 * X, 0.42, 0.1, th.trim, { t: pr, s: 1.5 }); g.box(0, y + 0.46, 1.18, 2 * X + 0.2, 0.07, 0.18, th.trim, { b: 0.02 });
    // lift house
    g.box(0, y, -2.35, 3.0, 2.5, 2.1, th.wall, { t: TX.plaster, s: 0.5 }); g.box(0, y + 2.5, -2.35, 3.3, 0.14, 2.4, th.trim, { b: 0.03 }); g.box(-0.75, y, -1.28, 1.1, 2.1, 0.06, '#2a3036'); g.box(-0.75, y + 2.1, -1.26, 1.3, 0.14, 0.1, STEEL); g.box(0.75, y, -1.28, 0.95, 2.05, 0.06, '#3a2d25'); g.box(0.75, y + 2.05, -1.26, 1.1, 0.12, 0.1, th.trim); g.box(-0.75, y + 0.05, -1.24, 0.04, 2.0, 0.03, '#7f8a92');
    // sign frame (letters are a separate mesh)
    for (const x of [-1.25, 1.25]) { g.box(x, y + 2.64, -2.1, 0.08, 0.75, 0.08, '#6b747a'); g.push(x, y + 2.9, -2.6, 0, 1, 0.9).box(0, -0.6, 0, 0.05, 1.3, 0.05, '#6b747a').pop(); }
    const L = !st.roof.bar, R = !st.roof.pool;
    if (s < 4) { g.cyl(-X + 1.2, y + 0.5, -2.6, 0.62, 1.15, '#23262b', { n: 16, t: TX.steel }); g.cyl(-X + 1.2, y + 1.65, -2.6, 0.62, 0.2, '#23262b', { r2: 0.25, n: 16 }); for (const [a, b] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) g.box(-X + 1.2 + a, y, -2.6 + b, 0.1, 0.5, 0.1, '#8a8076'); }
    else for (const sd of [-1, 1]) chhatri(g, sd * (X - 0.95), y, -2.6, s > 4 ? 1.15 : 0.95, th, s);
    if (s > 4) for (const sd of [-1, 1]) chhatri(g, sd * (X - 0.55), y, 0.62, 0.62, th, s);
    if (s < 3) { g.cyl(X - 1.0, y, -2.7, 0.03, 1.4, '#777', { n: 5 }); g.push(X - 1.0, y + 1.3, -2.55, 0, 1, 1.0).sph(0, 0, 0, 0.42, '#d5dadd', { n: 12, m: 5, h: 1, sy: 0.35 }).pop(); }
    if (L && s < 3) { for (const [x, z] of [[-X + 2.6, -2.8], [-2.3, -2.8]]) g.box(x, y, z, 0.05, 1.5, 0.05, '#7a5a3c'); const a = -X + 2.6, w = -2.3 - a; g.box(a + w / 2, y + 1.45, -2.8, w, 0.012, 0.012, '#444'); const n = Math.max(2, Math.floor(w / 0.62)); for (let i = 0; i < n; i++) g.box(a + 0.35 + i * 0.62, y + 0.75, -2.8, 0.5, 0.7, 0.02, ['#fff', '#d12a6c', '#f3b02c', '#fff', '#0e7c7b'][i % 5], { e: EM.sway, k: 30, f: '' }); }
    if (st.ups.solar !== undefined) for (let i = 0; i < Math.min(3, st.half); i++) g.push(R ? 2.6 + i * 1.65 : -3.1 - i * 1.6, y + 0.45, -2.75, 0, 1, 0.5).box(0, 0, 0, 1.45, 0.05, 0.95, '#1b2f5e', { t: TX.tile, s: 2.2 }).box(0, -0.35, -0.2, 0.05, 0.4, 0.05, '#889').pop();
    if (R && s < 4) { F.plant(g.push(X - 1.6, y, 0.2), 0, 0, 1.1); g.pop(); F.plastic(g.push(3.0, y, -0.9), 0, 0, 0.4, '#e8e4da'); g.pop(); F.plastic(g.push(4.1, y, -0.6), 0, 0, -0.7, '#c0392f'); g.pop(); }
    if (st.roof.bar) skyBar(g, st, X, y); if (st.roof.pool) pool(g, st, X, y);
  }
  function chhatri(g, x, y, z, k, th, s) { // domed pavilion
    g.push(x, y, z, 0, k); g.box(0, 0, 0, 1.5, 0.3, 1.5, th.trim, { b: 0.04 }); for (const a of [-1, 1]) for (const b of [-1, 1]) g.cyl(a * 0.56, 0.3, b * 0.56, 0.07, 1.15, th.trim, { n: 8 }); g.box(0, 1.45, 0, 1.75, 0.1, 1.75, th.trim, { b: 0.03 }); g.cyl(0, 1.55, 0, 0.62, 0.14, th.trim, { n: 16 });
    g.lathe(0, 1.69, 0, [[0.6, 0], [0.68, 0.18], [0.6, 0.42], [0.36, 0.66], [0.1, 0.8], [0.05, 0.9]], s > 4 ? BRASS : th.wall, { n: 16 }); g.cyl(0, 2.55, 0, 0.025, 0.36, BRASS, { n: 6 }); g.sph(0, 2.68, 0, 0.07, BRASS, { n: 8, m: 6 }); g.pop();
  }
  function skyBar(g, st, X, y) {
    const cx = -X + 1.5; g.box(-X / 2 - 0.7, y + 0.004, -1.1, X - 1.6, 0.03, 4.3, '#8a5a36', { t: TX.wood, s: 0.8 });
    g.box(cx, y, -2.05, 2.0, 1.02, 0.4, '#3b1f4a', { b: 0.03 }); g.box(cx, y + 0.2, -1.84, 1.9, 0.5, 0.02, '#ff4f9a', { e: EM.neon }); g.box(cx, y + 1.02, -2.05, 2.12, 0.06, 0.52, BRASS, { b: 0.02 }); g.box(cx, y, -3.05, 2.1, 2.0, 0.3, '#2a1636', { b: 0.02 }); for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) g.cyl(cx - 0.85 + i * 0.21, y + 0.95 + r * 0.33, -2.88, 0.035, 0.2, ['#3fae7a', '#d9862a', '#c8dbe6', '#a8324a'][(i + r) % 4], { r2: 0.02, n: 6, e: EM.bulb }); for (const s of [-0.7, 0, 0.7]) F.stool(g.push(cx + s, y, -1.45), 0, 0, '#d12a6c', 0.72), g.pop();
    for (let i = 0; i < 4; i++) { const [x, z] = HS.roofSpot('bar', i, st.half); g.push(x, y, z); F.round(g, 0, 0, 0.32, 0.72, '#2a1636', { leg: BRASS }); for (const [a, b, r] of [[-0.55, 0, 1.57], [0.55, 0, -1.57], [0, -0.55, 0]]) F.chair(g, a, b, r, '#d12a6c', BRASS); g.cyl(0, 0.72, 0, 0.05, 0.08, '#ffb84a', { n: 8, e: EM.flame }); g.pop(); }
    strings(g, -X + 0.2, -1.7, y + 2.6, 0.9); strings(g, -X + 0.2, -1.7, y + 2.6, -1.4); for (const x of [-X + 0.15, -1.75]) for (const z of [0.9, -1.4]) g.box(x, y, z, 0.06, 2.65, 0.06, '#3b1f4a'); F.plant(g.push(-1.95, y, 0.6), 0, 0, 1.15, { palm: 1, pot: BRASS }); g.pop();
  }
  function strings(g, a, b, y, z) { const n = Math.round((b - a) / 0.34); for (let i = 0; i <= n; i++) { const t = i / n, x = a + (b - a) * t, d = Math.sin(t * Math.PI * Math.max(1, Math.round((b - a) / 3)) % Math.PI) * 0.28; g.sph(x, y - Math.abs(d), z, 0.045, ['#ffd98a', '#ffb0c4', '#ffe9b8'][i % 3], { n: 5, m: 4, e: EM.bulb }); } }
  function pool(g, st, X, y) {
    g.box(X / 2 + 0.7, y + 0.004, -1.1, X - 1.6, 0.03, 4.3, '#efe2cc', { t: TX.tile, s: 1 }); const x0 = 3.2, x1 = Math.min(X - 0.5, 3.2 + 5.2), w = x1 - x0, cx = (x0 + x1) / 2;
    g.box(cx, y, -1.65, w + 0.5, 0.42, 3.1, '#fffaf0', { b: 0.04, t: TX.marble, s: 0.6 }); g.box(cx, y + 0.425, -1.65, w, 0.01, 2.6, '#1396a6', { t: TX.mosaic, s: 0.8 }); g.flat(cx, y + 0.44, -1.65, w, 2.6, TX.water, '#4fd0de', { s: 0.5, e: EM.water }); g.box(cx, y + 0.42, -1.65 + 1.36, w + 0.1, 0.06, 0.16, '#ffffff', { b: 0.02 });
    for (let i = 0; i < 2; i++) { const z = [-0.35, -2.1][i]; g.push(2.35, y, z, 0); g.box(0, 0.16, -0.35, 0.62, 0.07, 1.6, '#fff', { b: 0.03 }); g.push(0, 0.2, -1.0, 0, 1, 0.75).box(0, 0, -0.1, 0.6, 0.07, 0.6, '#fff', { b: 0.03 }).pop(); for (const a of [-1, 1]) for (const b of [0.3, -0.95]) g.box(a * 0.25, 0, b, 0.05, 0.18, 0.05, '#8a5a36'); g.pop(); }
    umbrella(g, 2.35, y, -1.35, '#d12a6c', '#fff6e8'); F.plant(g.push(X - 0.55, y, 0.55), 0, 0, 1.2, { palm: 1, pot: '#1d6f86' }); g.pop(); g.torus = 0; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.sph(x0 + 0.9 + Math.cos(a) * 0.3, y + 0.48, -2.4 + Math.sin(a) * 0.3, 0.09, i % 4 < 2 ? '#ff6b57' : '#fff', { n: 6, m: 4 }); }
  }
  function umbrella(g, x, y, z, a, b) { g.cyl(x, y, z, 0.03, 2.1, '#8a5a36', { n: 6 }); for (let i = 0; i < 10; i++) { const p = i / 10 * 6.283, q = (i + 1) / 10 * 6.283, c = i % 2 ? a : b, r = 1.05, nx = Math.cos((p + q) / 2) * 0.4, nz = Math.sin((p + q) / 2) * 0.4; g.tri(g.v(x, y + 2.35, z, nx, 0.9, nz, c, 0, 0, {}), g.v(x + Math.cos(p) * r, y + 1.95, z + Math.sin(p) * r, nx, 0.9, nz, c, 0, 0, {}), g.v(x + Math.cos(q) * r, y + 1.95, z + Math.sin(q) * r, nx, 0.9, nz, c, 0, 0, {})); } }

  function frontGeo(g, st, th, X) { // steps, canopy, tariff board, plants by the door
    const s = st.stars; g.box(0, 0, 1.75, 4.4, 0.1, 0.95, '#d9ccb6', { b: 0.02 }); g.box(0, 0, 2.3, 5.0, 0.05, 0.6, '#cbbda5', { b: 0.015 }); if (s > 1) g.box(0, 0.1, 1.85, 1.5, 0.014, 1.2, '#b01f3e', { t: TX.weave, s: 4 });
    if (s === 1) { for (let i = 0; i < 9; i++) g.push(-1.8 + i * 0.45, 2.72, 1.75, 0, 1, 0.32).box(0, 0, 0, 0.45, 0.035, 1.25, i % 2 ? '#e0567e' : '#fff3df').pop(); for (const x of [-1.95, 1.95]) g.cyl(x, 0.1, 2.25, 0.035, 2.45, STEEL, { n: 6 }); }
    else if (s === 2) { for (let i = 0; i < 11; i++) { g.push(-2.0 + i * 0.4, 2.74, 1.8, 0, 1, 0.36).box(0, 0, 0, 0.4, 0.04, 1.3, i % 2 ? th.acc : '#fff6e6').pop(); g.poly([[-2.2 + i * 0.4, 2.52], [-1.8 + i * 0.4, 2.52], [-2.0 + i * 0.4, 2.32]], 2.43, i % 2 ? th.acc : '#fff6e6'); } for (const x of [-2.1, 2.1]) g.cyl(x, 0.1, 2.35, 0.045, 2.4, BRASS, { n: 8 }); }
    else { const w = s > 4 ? 2.75 : 2.35, h = 2.62, z = s > 4 ? 2.75 : 2.45; g.box(0, h, (1.1 + z) / 2 + 0.05, w * 2 + 0.3, 0.2, z - 0.9, th.trim, { b: 0.04 }); g.box(0, h + 0.2, z + 0.05, w * 2 + 0.3, 0.32, 0.1, th.acc, { b: 0.03 }); for (const x of [-w, w]) { g.cyl(x, 0.1, z, 0.12, h - 0.1, th.trim, { r2: 0.1, n: 12 }); g.box(x, 0, z, 0.36, 0.26, 0.36, s > 4 ? BRASS : th.trim, { b: 0.03 }); g.box(x, h - 0.16, z, 0.32, 0.16, 0.32, s > 4 ? BRASS : th.trim, { b: 0.03 }); } for (let i = 0; i < 7; i++) g.sph(-w + 0.3 + i * (w * 2 - 0.6) / 6, h - 0.05, z - 0.3, 0.05, '#ffe6ae', { n: 6, m: 4, e: EM.bulb }); if (s > 4) for (const x of [-w, w]) chhatri(g, x, h + 0.2, z - 0.15, 0.42, th, s); }
    // gold stars over the door
    for (let i = 0; i < s; i++) star(g, (i - (s - 1) / 2) * 0.36, s === 1 ? 2.62 : s === 2 ? 2.66 : 2.99, s === 1 ? 2.42 : s === 2 ? 2.46 : (s > 4 ? 2.86 : 2.56), 0.15);
    g.box(-2.75, 0, 2.2, 0.05, 1.45, 0.05, '#5b3520'); g.box(-2.2, 0, 2.2, 0.05, 1.45, 0.05, '#5b3520'); g.box(-2.475, 0.62, 2.2, 0.72, 0.84, 0.05, '#5b3520'); g.pic(-2.475, 0.65, 2.23, 0.66, 0.78, TX.tariff);
    for (const sd of [-1, 1]) { F.plant(g, sd * 2.55 + (sd < 0 ? 0.62 : 0), 1.72, s > 2 ? 1.35 : 1, { palm: s > 1, pot: s > 3 ? BRASS : '#c4603a' }); }
    if (st.ups.genset !== undefined) { g.box(X + 1.35, 0, -2.4, 1.3, 1.05, 0.85, '#3f7d4d', { b: 0.04 }); g.box(X + 1.35, 0.35, -1.96, 0.9, 0.4, 0.02, '#1f3f28', { t: TX.shutter, s: 1.5 }); g.cyl(X + 1.75, 1.05, -2.4, 0.05, 0.5, '#444', { n: 6 }); }
  }
  function star(g, x, y, z, r) { const p = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i / 10 * 6.283, q = i % 2 ? r * 0.44 : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } g.poly(p, z, '#ffc93d', { d: 0.04, e: EM.bulb }); }
  HS.starShape = star;

  function garlandGeo(st) { // marigolds and fairy lights for festivals and weddings
    const g = new Geo(0), X = (st.half + 0.5) * SW;
    for (let f = 0; f < st.floors; f++) { const y = f * FH + FH - 0.32; for (let c = -st.half; c <= st.half; c++) { const n = 13; for (let i = 0; i < n; i++) { const t = i / n, x = (c - 0.5 + t) * SW, d = Math.sin(t * Math.PI) * 0.34; g.sph(x, y - d, 1.36, 0.075, i % 3 ? '#ff9d1e' : '#ffd23f', { n: 6, m: 4 }); if (i % 2) g.sph(x, y - d - 0.16, 1.38, 0.04, ['#ffe08a', '#ff7aa8', '#8ff0d8'][(i + c + 9) % 3], { n: 5, m: 4, e: EM.fairy, k: (i * 7 + c * 13 + f * 5 + 90) % 250 }); } g.box((c - 0.5) * SW, y - 0.95, 1.36, 0.07, 0.95, 0.07, '#ff9d1e', { t: TX.petals, s: 3 }); } }
    for (const sd of [-1, 1]) for (let y = 0.6; y < st.floors * FH; y += 0.42) g.sph(sd * (X + 0.3), y, 1.36, 0.05, ['#ffe08a', '#ff7aa8', '#8ff0d8'][Math.round(y * 5) % 3], { n: 5, m: 4, e: EM.fairy, k: Math.round(y * 9) % 250 });
    for (let i = 0; i < 40; i++) g.sph(-X + i / 39 * 2 * X, st.floors * FH + 0.62, 1.2, 0.05, '#ffe08a', { n: 5, m: 4, e: EM.fairy, k: i * 6 }); for (let i = 0; i < 14; i++) F.diya(g, -3.2 + i * 0.49, 0.06, 2.42); return g.done();
  }

  function signTex(name, st) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1024; c.height = 224; const draw = () => {
      x.clearRect(0, 0, 1024, 224); let f = 150; x.textAlign = 'center'; x.textBaseline = 'middle'; do { x.font = `400 ${f}px "Yatra One", "Rozha One", Georgia, serif`; f -= 4; } while (x.measureText(name).width > 960 && f > 40);
      const neon = st.ups.neon !== undefined; x.lineJoin = 'round'; if (neon) { x.shadowColor = '#ff2f86'; x.shadowBlur = 34; } x.lineWidth = 16; x.strokeStyle = neon ? '#ff3d8f' : '#7d1238'; x.strokeText(name, 512, 118); x.shadowBlur = 0; x.fillStyle = neon ? '#fff3d6' : '#ffd24a'; x.fillText(name, 512, 118); t.needsUpdate = true;
    }; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; draw(); if (document.fonts && document.fonts.load) document.fonts.load('100px "Yatra One"').then(draw, () => {}); return t;
  }

  function plusTex() { // a free space: soft fill, bright frame, plus sign
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 256; x.fillStyle = 'rgba(255,255,255,.42)'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#fff'; x.lineWidth = 18; x.strokeRect(9, 9, 238, 238); x.lineWidth = 20; x.lineCap = 'round'; x.beginPath(); x.moveTo(128, 88); x.lineTo(128, 168); x.moveTo(88, 128); x.lineTo(168, 128); x.stroke(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  /* ---------- the group that mirrors the sim ---------- */
  class Hotel3D {
    constructor(scene) {
      this.g = new T.Group(); scene.add(this.g); this.mat = HS.mat(); this.rooms = new Map(); this.sites = new Map(); this.siteG = {}; this.shellKey = ''; this.lampLv = new Map();
      const mk = (geo, m) => { const o = new T.Mesh(geo, m || this.mat); o.castShadow = o.receiveShadow = true; this.g.add(o); return o; };
      this.mk = mk; this.shell = mk(new T.BufferGeometry()); this.cores = []; this.emptyPool = []; this.garland = null;
      const cab = new Geo(0); cab.box(0, 0, -0.85, 1.12, 0.06, 1.5, '#8a5a36', { t: TX.wood }); cab.box(0, 0.06, -1.58, 1.12, 2.1, 0.05, '#c98a4a', { t: TX.wood }); for (const s of [-1, 1]) cab.box(s * 0.54, 0.06, -0.85, 0.05, 2.1, 1.5, '#b97a3e', { t: TX.wood }); cab.box(0, 2.16, -0.85, 1.16, 0.08, 1.54, '#dba53c'); cab.box(0, 2.1, -0.85, 0.6, 0.05, 0.6, '#fff0c4', { e: EM.bulb }); cab.box(0, 1.0, -1.54, 1.0, 0.05, 0.05, BRASS); cab.pic(0, 1.1, -1.545, 0.7, 0.8, TX.mirror);
      this.cab = mk(cab.done()); this.cab.position.x = K.LIFTX; this.cab.castShadow = false;
      this.sign = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false })); this.sign.renderOrder = 5; this.g.add(this.sign);
      // slot highlights for building and overlays
      const sg = new T.PlaneGeometry(1, 1); this.slotMat = new T.MeshBasicMaterial({ map: plusTex(), transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }); this.slots = new T.InstancedMesh(sg, this.slotMat, 140); this.slots.count = 0; this.slots.frustumCulled = false; this.slots.renderOrder = 8; this.slots.instanceColor = new T.InstancedBufferAttribute(new Float32Array(140 * 3), 3); this.g.add(this.slots);
      this.sel = new T.Group(); for (let i = 0; i < 8; i++) { const m = new T.Mesh(sg, i < 4 ? new T.MeshBasicMaterial({ color: 0x35102b, toneMapped: false, transparent: true, depthTest: false }) : new T.MeshBasicMaterial({ color: 0xffd34d, toneMapped: false, transparent: true, depthTest: false })); m.renderOrder = i < 4 ? 9 : 10; this.sel.add(m); } this.sel.visible = false; this.g.add(this.sel); // four dark bars with four bright ones on top
    }
    reset() { for (const M of [this.rooms, this.sites]) { for (const m of M.values()) this.g.remove(m); M.clear(); } this.lampLv.clear(); this.select(null); this.showSlots([]); this.ready = 0; } // another hotel: ids start again
    key(st) { return [st.stars, st.half, st.floors, st.roof.bar, st.roof.pool, st.paint || 0, st.ups.solar !== undefined, st.ups.genset !== undefined].join(); }
    sync(sim, low) { // bring meshes in line with the state; cheap when nothing changed
      const st = sim.S, k = this.key(st) + (low ? 'L' : ''); let dirty = false, spare = this.ready ? 1 : 1e9; this.ready = 1; // swap at most one new model a frame
      if (k !== this.shellKey) {
        this.shellKey = k; this.shell.geometry.dispose(); this.shell.geometry = shellGeo(st, low); dirty = true;
        for (const c of this.cores) this.g.remove(c); this.cores = [];
        for (let f = 0; f < st.floors; f++) { const m = this.mk(HS.roomGeo('core', st.stars, 0, low)); m.position.set(-1.5, f * FH, 0); this.cores.push(m); }
        for (const [t, x] of [['lobL', -4.5], ['lobR', 1.5]]) { const m = this.mk(HS.roomGeo(t, st.stars, 0, low)); m.position.set(x, 0, 0); this.cores.push(m); }
        if (this.garland) { this.g.remove(this.garland); this.garland.geometry.dispose(); this.garland = null; }
      }
      const sk = st.name + (st.ups.neon !== undefined) + st.stars; if (sk !== this.signKey) { this.signKey = sk; if (this.sign.material.map) this.sign.material.map.dispose(); this.sign.material.map = signTex(st.name, st); this.sign.material.needsUpdate = true; }
      const sw = Math.min((st.half + 0.5) * 2 * SW * 0.82, 7.5 + st.stars); this.sign.scale.set(sw, sw * 224 / 1024, 1); this.sign.position.set(0, st.floors * FH + 3.35 + sw * 0.07, -1.95);
      // rooms
      const seen = new Set();
      for (const r of st.rooms) {
        seen.add(r.id); let m = this.rooms.get(r.id); const gk = r.t + r.lv + '_' + r.v;
        if (!m) { m = this.mk(HS.roomGeo(r.t, r.lv, r.v, low)); m.position.set((r.c - 0.5) * SW, r.f * FH, 0); m.userData = { k: gk, low, pop: r.bl ? 0 : 1, build: 0 }; this.rooms.set(r.id, m); dirty = true; }
        else if (m.userData.k !== gk) { m.userData.k = gk; m.userData.low = low; m.geometry = HS.roomGeo(r.t, r.lv, r.v, low); m.userData.pop = 0; dirty = true; }
        else if (m.userData.low !== low && (HS.hasGeo(r.t, r.lv, r.v, low) || spare-- > 0)) { m.userData.low = low; m.geometry = HS.roomGeo(r.t, r.lv, r.v, low); }
        const ms = ROOMS_G(r) && r.dirty && !r.bl; if (ms !== !!m.userData.mess) { if (ms) { if (!this.messG) this.messG = {}; const mg = this.messG[r.t] || (this.messG[r.t] = HS.messGeo(r.t)), q = new T.Mesh(mg, this.mat); m.add(q); m.userData.mess = q; } else { m.remove(m.userData.mess); m.userData.mess = null; } }
      }
      for (const [id, m] of this.rooms) if (!seen.has(id)) { this.g.remove(m); this.rooms.delete(id); dirty = true; }
      for (const r of st.rooms) if (r.bl && !this.sites.has(r.id)) { const k = r.w + (r.was ? 'r' : ''), m = this.mk(this.siteG[k] || (this.siteG[k] = HS.siteGeo(r.w, r.was))); m.position.set((r.c - 0.5) * SW, r.f * FH, 0); this.sites.set(r.id, m); dirty = true; }
      for (const [id, m] of this.sites) { const r = sim.R.get(id); if (!r || !r.bl) { this.g.remove(m); this.sites.delete(id); dirty = true; } }
      // bare slots
      let e = 0; for (let f = 0; f < st.floors; f++) for (let c = -st.half; c <= st.half; c++) { if (Math.abs(c) < sim.minC(f) || c === 0) continue; const r = sim.at(f, c); if (r && !(r.bl && !r.was)) continue; let m = this.emptyPool[e++]; const v = (f * 5 + c * 3 + 30) % 3; if (!m) { m = this.mk(HS.roomGeo('empty', 1, v)); this.emptyPool.push(m); } if (m.userData.at !== f * 20 + c) dirty = true; m.geometry = HS.roomGeo('empty', 1, v); m.userData.at = f * 20 + c; m.visible = true; m.position.set((c - 0.5) * SW, f * FH, 0); }
      for (; e < this.emptyPool.length; e++) { if (this.emptyPool[e].visible) dirty = true; this.emptyPool[e].visible = false; }
      const fest = !!(sim.cal && ['diwali', 'lights', 'xmas'].includes(sim.cal.fest)) || !!(st.wed && st.wed.st !== 'plan');
      if (fest && !this.garland) { this.garland = this.mk(garlandGeo(st)); this.garland.castShadow = false; } if (this.garland) this.garland.visible = fest;
      return dirty;
    }
    animate(sim, dt, gdt) {
      const st = sim.S; let moving = false; this.cab.position.y = st.lift.y;
      for (const r of st.rooms) {
        const m = this.rooms.get(r.id); if (!m) continue; const u = m.userData, on = !r.bl || !!r.was;
        m.visible = on; if (!on) { u.pop = 0; continue; }
        if (u.pop < 1) { u.pop = Math.min(1, u.pop + dt * 1.9); const p = u.pop, b = 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2); m.scale.set(1, Math.max(0.01, b), 1); moving = true; } else if (m.scale.y !== 1) m.scale.y = 1;
      }
      return moving;
    }
    lamps(sim, night) { // how bright and what colour each room's lights are
      const st = sim.S, L = HS.lamp, h = sim.hour; HS.U.uFacade.value = [0, 0.05, 0.12, 0.42, 0.55, 0.72, 0.85][st.stars]; const dusk = Math.max(night, 0); L.fill(0);
      const put = (f, c, w, r, g, b, tv) => { for (let i = c; i < c + w; i++) { const k = (f * 16 + i + 4) * 4; L[k] = Math.min(255, r * 255); L[k + 1] = Math.min(255, g * 255); L[k + 2] = Math.min(255, b * 255); L[k + 3] = tv ? 255 : 0; } };
      const power = !(st.flags.dark > st.t);
      for (let f = 0; f < st.floors; f++) { const k = power ? 0.34 + 0.4 * dusk : 0.05; put(f, 0, 1, k, k * 0.84, k * 0.6); } { const k = power ? 0.42 + 0.44 * dusk : 0.06; put(0, -1, 3, k, k * 0.86, k * 0.64, 1); }
      for (const r of st.rooms) {
        if (r.bl) { const k = r.was ? 0.35 : 0.3 * dusk; put(r.f, r.c, r.w, k, k * 0.9, k * 0.7); continue; }
        const d = HS.ROOMS[r.t]; let t = 0, tv = 0, warm = 1;
        if (d.g) { const p = r.g && sim.P.get(r.g), inn = p && p.st === 'room'; if (inn && p.act === 'sleep') { t = 0.27; warm = 1.25; } else if (inn) { t = 0.3 + 0.52 * dusk; tv = 1; } else if (r.rv) t = 0.3 + 0.5 * dusk; else t = r.g ? 0.44 * dusk : 0.07 * dusk; if (!inn && r.g) warm = 1.25; if (r.br === 'tv') tv = 0; if (r.br === 'ac' && inn) t *= 0.9; }
        else { const open = { cafe: h > 6.5 && h < 22.8, rest: h > 6.5 && h < 23, gym: h > 5.5 && h < 22, spa: h > 9 && h < 21, kids: h > 8.5 && h < 21, shop: h > 9 && h < 21.5, conf: st.conf && h > 8 && h < 18, banq: st.wed && st.wed.st === 'live', laundry: h > 6 && h < 22.5, staff: 1 }[r.t]; t = open ? 0.4 + 0.46 * dusk : 0.08 * dusk; tv = open ? 1 : 0; if (r.t === 'banq' && open) t = 0.98; }
        if (!power) { t = 0.03; tv = 0; } let v = this.lampLv.get(r.id); v = v === undefined ? t : v + (t - v) * 0.14; this.lampLv.set(r.id, v); const lx = r.t === 'spa' ? [1, 0.72, 0.45] : r.t === 'gym' || r.t === 'laundry' ? [0.95, 1, 1] : r.lv === 1 && d.g ? [0.96, 0.98, 0.92] : [1, 0.82, 0.55]; put(r.f, r.c, r.w, v * lx[0], v * lx[1] / (warm > 1 ? 1.15 : 1), v * lx[2] / (warm > 1 ? 1.5 : 1), tv);
      }
      const nightWork = dusk * 0.16; for (let f = 0; f < st.floors; f++) for (let c = -st.half; c <= st.half; c++) if (Math.abs(c) >= sim.minC(f) && c !== 0 && !sim.at(f, c)) put(f, c, 1, nightWork, nightWork * 0.75, nightWork * 0.45);
      HS.lampTex.needsUpdate = true;
    }
    showSlots(list) { // [{f, c, w, col, o}] painted across the front of the building
      const m = new T.Matrix4(), c = new T.Color(); let i = 0; for (const s of list) { if (i >= 140) break; const w = s.w * SW - 0.16, h = FH - 0.42; m.compose(new T.Vector3((s.c - 0.5) * SW + s.w * SW / 2, s.f * FH + h / 2 + 0.06, 0.06), new T.Quaternion(), new T.Vector3(w, h, 1)); this.slots.setMatrixAt(i, m); this.slots.setColorAt(i, c.set(s.col)); i++; } this.slots.count = i; this.slots.instanceMatrix.needsUpdate = true; if (this.slots.instanceColor) this.slots.instanceColor.needsUpdate = true;
    }
    select(r) { if (!r) { this.sel.visible = false; return; } this.sel.visible = true; const w = r.w * SW - 0.06, h = FH - 0.26, b = 0.11, e = 0.07, q = this.sel.children; [[0, b / 2, w, b], [0, h - b / 2, w, b], [-w / 2 + b / 2, h / 2, b, h], [w / 2 - b / 2, h / 2, b, h]].forEach(([x, y, sx, sy], i) => { q[i].position.set(x, y, 0); q[i].scale.set(sx + e * 2, sy + e * 2, 1); q[i + 4].position.set(x, y, 0.01); q[i + 4].scale.set(sx, sy, 1); }); this.sel.position.set((r.c - 0.5) * SW + r.w * SW / 2, r.f * FH, 0.08); }
  }
  const ROOMS_G = r => HS.ROOMS[r.t].g;
  HS.Hotel3D = Hotel3D;
})();
