/* Atithi: the modelling kit. Everything in the world is built in code from here:
   - TX: pattern and picture layers, painted once on small canvases into one texture array
   - Geo: collects boxes, cylinders, spheres into a single mesh with baked colours
   - HS.mat(): the one material the hotel, street and city share */
(function () {
  const HS = window.HS, T = THREE;

  // stock soft shadows cost 16 lookups a pixel; this tent filter looks the same with 9
  T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace('if ( frustumTest ) {', `if ( frustumTest ) {
    vec2 sp = shadowCoord.xy * shadowMapSize - 1., si = floor(sp), sf = sp - si, st = 1. / shadowMapSize; vec3 wx = vec3(1. - sf.x, 1., sf.x), wy = vec3(1. - sf.y, 1., sf.y); float sm = 0.;
    for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) sm += wx[i] * wy[j] * texture2DCompare(shadowMap, (si + vec2(float(i), float(j)) + .5) * st, shadowCoord.z);
    return sm * .25;`);

  /* ---------- texture layers ---------- */
  const N = 256, paint = [];
  const TX = HS.TX = {}; let nL = 0;
  const layer = (name, fn) => { TX[name] = nL++; paint.push(fn); };
  const g = v => { const k = Math.round(v * 255); return `rgb(${k},${k},${k})`; };
  let sd = 5; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const poly = (c, pts, f) => { c.fillStyle = f; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); };
  const disc = (c, x, y, r, f, ry) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, r, ry || r, 0, 0, 7); c.fill(); };
  const rect = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  const petal = (c, x, y, r, n, f, k = 0.5) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; disc(c, x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, r * 0.42, f); } };

  layer('none', () => {});
  layer('wood', c => { for (let i = 0; i < 4; i++) { rect(c, 0, i * 64, N, 64, g(0.86 + R() * 0.14)); c.globalAlpha = 0.09; for (let k = 0; k < 9; k++) rect(c, 0, i * 64 + R() * 64, N, 1 + R() * 2, '#000'); c.globalAlpha = 1; rect(c, 0, i * 64, N, 2, g(0.62)); rect(c, (i * 97) % N, i * 64, 2, 64, g(0.62)); } });
  layer('tile', c => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) rect(c, x * 128, y * 128, 128, 128, g(0.94 + R() * 0.06)); c.strokeStyle = g(0.76); c.lineWidth = 4; c.strokeRect(0, 0, 128, 128); c.strokeRect(128, 128, 128, 128); c.strokeRect(0, 0, N, N); });
  layer('check', c => { rect(c, 0, 0, 128, 128, g(0.5)); rect(c, 128, 128, 128, 128, g(0.5)); c.globalAlpha = 0.12; for (let i = 0; i < 14; i++) { c.strokeStyle = '#000'; c.beginPath(); c.moveTo(R() * N, R() * N); c.quadraticCurveTo(R() * N, R() * N, R() * N, R() * N); c.stroke(); } c.globalAlpha = 1; });
  layer('booti', c => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 64 + (y % 2 ? 48 : 16), Y = y * 64 + 30; petal(c, X, Y, 13, 5, g(0.78), 0.55); disc(c, X, Y, 4, g(0.62)); c.strokeStyle = g(0.8); c.lineWidth = 3; c.beginPath(); c.moveTo(X, Y + 11); c.quadraticCurveTo(X + 6, Y + 22, X - 3, Y + 28); c.stroke(); } });
  layer('ogee', c => { c.strokeStyle = g(0.82); c.lineWidth = 7; for (let y = -1; y < 3; y++) for (let x = -1; x < 3; x++) { const X = x * 128 + (y % 2 ? 64 : 0), Y = y * 128; c.beginPath(); c.moveTo(X + 64, Y); c.bezierCurveTo(X + 70, Y + 40, X + 128, Y + 60, X + 128, Y + 128); c.bezierCurveTo(X + 128, Y + 190, X + 70, Y + 215, X + 64, Y + 256); c.bezierCurveTo(X + 58, Y + 215, X, Y + 190, X, Y + 128); c.bezierCurveTo(X, Y + 60, X + 58, Y + 40, X + 64, Y); c.stroke(); petal(c, X + 64, Y + 128, 22, 8, g(0.86), 0.6); } });
  layer('stripe', c => { for (let i = 0; i < 4; i++) { rect(c, i * 64, 0, 32, N, g(0.87)); rect(c, i * 64 + 44, 0, 4, N, g(0.9)); } });
  layer('brick', c => { rect(c, 0, 0, N, N, g(1)); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) rect(c, x * 64 + (y % 2 ? 32 : 0) + 3, y * 32 + 3, 58, 26, g(0.7 + R() * 0.16)); });
  layer('plaster', c => { for (let i = 0; i < 700; i++) { c.globalAlpha = 0.022; disc(c, R() * N, R() * N, 2 + R() * 7, R() < 0.5 ? '#000' : '#fff'); } c.globalAlpha = 1; });
  layer('terrazzo', c => { const k = ['#b98', '#89a', '#c77', '#776', '#9b8', '#db8']; for (let i = 0; i < 190; i++) { const x = R() * N, y = R() * N, a = R() * 6, r = 3 + R() * 7; c.globalAlpha = 0.75; poly(c, [0, 1, 2, 3, 4].map(j => [x + Math.cos(a + j * 1.25) * r * (0.6 + R() * 0.6), y + Math.sin(a + j * 1.25) * r * (0.6 + R() * 0.6)]), k[i % 6]); } c.globalAlpha = 1; });
  layer('jaali', c => { rect(c, 0, 0, N, N, g(1)); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 64 + 32, Y = y * 64 + 32; const st = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = i % 2 ? 15 : 23; st.push([X + Math.cos(a) * r, Y + Math.sin(a) * r]); } poly(c, st, g(0.2)); poly(c, [[X + 32, Y + 24], [X + 40, Y + 32], [X + 32, Y + 40], [X + 24, Y + 32]], g(0.2)); } });
  layer('weave', c => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) rect(c, x * 8, y * 8, 8, 8, g((x + y) % 2 ? 1 : 0.88)); });
  layer('dhurrie', c => { const k = ['#c8295f', '#f2a81d', '#0d7a78', '#fbf3e4', '#2c3a86']; rect(c, 0, 0, N, N, k[3]); for (let i = 0; i < 16; i++) { rect(c, 0, i * 16, N, 16, k[[0, 3, 2, 3, 1, 4, 1, 3, 0, 3, 1, 4, 1, 3, 2, 0][i]]); } for (let x = 0; x < 8; x++) for (const y of [88, 168]) poly(c, [[x * 32 + 16, y - 15], [x * 32 + 31, y], [x * 32 + 16, y + 15], [x * 32 + 1, y]], k[x % 2 ? 0 : 3]); rect(c, 0, 0, 7, N, '#fff8ea'); rect(c, N - 7, 0, 7, N, '#fff8ea'); });
  layer('persian', c => { rect(c, 0, 0, N, N, '#7a1730'); rect(c, 14, 14, 228, 228, '#e9b44c'); rect(c, 20, 20, 216, 216, '#5e0f25'); rect(c, 38, 38, 180, 180, '#a92340'); for (let i = 0; i < 12; i++) for (const [x, y] of [[29, 29 + i * 18], [227, 29 + i * 18], [29 + i * 18, 29], [29 + i * 18, 227]]) petal(c, x, y, 7, 5, '#f4d9a6'); c.save(); c.translate(128, 128); for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); disc(c, 0, 42, 13, '#e9b44c', 26); disc(c, 0, 42, 8, '#17325e', 18); } c.restore(); disc(c, 128, 128, 26, '#f4d9a6'); petal(c, 128, 128, 20, 8, '#a92340'); for (const x of [58, 198]) for (const y of [58, 198]) petal(c, x, y, 16, 6, '#e9b44c'); });
  layer('paver', c => { rect(c, 0, 0, N, N, g(0.74)); for (let y = 0; y < 4; y++) for (let x = -1; x < 5; x++) { const X = x * 64 + (y % 2 ? 32 : 0); rect(c, X + 2, y * 64 + 2, 60, 60, g(0.86 + R() * 0.14)); } });
  layer('asphalt', c => { for (let i = 0; i < 2600; i++) { c.globalAlpha = 0.12; rect(c, R() * N, R() * N, 2, 2, R() < 0.6 ? '#000' : '#fff'); } c.globalAlpha = 1; });
  layer('grass', c => { for (let i = 0; i < 1500; i++) { c.globalAlpha = 0.16; rect(c, R() * N, R() * N, 2, 5 + R() * 9, R() < 0.55 ? '#000' : '#fff'); } c.globalAlpha = 1; });
  layer('water', c => { rect(c, 0, 0, N, N, g(0.84)); c.strokeStyle = g(1); c.lineWidth = 4; for (let i = 0; i < 34; i++) { const x = R() * N, y = R() * N, r = 12 + R() * 26; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { c.beginPath(); c.ellipse(x + ox, y + oy, r, r * 0.6, R(), 0, 4.4); c.stroke(); } } });
  // pictures, in full colour
  const frame = (c, k) => { c.strokeStyle = k; c.lineWidth = 16; c.strokeRect(8, 8, 240, 240); };
  layer('artFort', c => { const s = c.createLinearGradient(0, 0, 0, N); s.addColorStop(0, '#f6a34b'); s.addColorStop(0.7, '#fbdc9a'); rect(c, 0, 0, N, N, s); disc(c, 180, 84, 30, '#fff1c4'); poly(c, [[0, 190], [60, 140], [130, 176], [200, 130], [256, 170], [256, 256], [0, 256]], '#c8623e'); rect(c, 54, 104, 96, 50, '#8d3426'); for (let i = 0; i < 6; i++) rect(c, 54 + i * 17, 94, 10, 12, '#8d3426'); for (const x of [58, 142]) { rect(c, x - 9, 84, 20, 70, '#7c2b20'); disc(c, x + 1, 84, 12, '#7c2b20', 15); } rect(c, 0, 206, N, 50, '#3f7f86'); frame(c, '#5a3017'); });
  layer('artPeacock', c => { rect(c, 0, 0, N, N, '#f3e2bd'); for (let r = 3; r > 0; r--) for (let i = 0; i < 9; i++) { const a = Math.PI + (i + 0.5) / 9 * Math.PI, x = 128 + Math.cos(a) * r * 33, y = 178 + Math.sin(a) * r * 40; disc(c, x, y, 17, '#0f7d6c', 22); disc(c, x, y, 9, '#e7a21c', 12); disc(c, x, y, 5, '#1c3a8c', 7); } disc(c, 128, 186, 20, '#1d4aa0', 30); disc(c, 128, 142, 11, '#1d4aa0', 14); poly(c, [[137, 140], [150, 145], [137, 149]], '#e7a21c'); frame(c, '#b98324'); });
  layer('artElephant', c => { rect(c, 0, 0, N, N, '#d2386c'); petal(c, 128, 60, 80, 12, '#e65e8b', 1); disc(c, 118, 140, 60, '#59616f', 46); disc(c, 180, 116, 32, '#59616f', 34); disc(c, 168, 118, 19, '#767f8e', 26); for (const x of [78, 106, 134, 160]) rect(c, x, 164, 19, 54, '#59616f'); c.strokeStyle = '#59616f'; c.lineWidth = 15; c.beginPath(); c.moveTo(203, 124); c.quadraticCurveTo(222, 180, 200, 200); c.stroke(); rect(c, 80, 92, 72, 46, '#f5b32a'); rect(c, 80, 118, 72, 8, '#0f7a77'); disc(c, 192, 108, 4, '#111'); rect(c, 0, 218, N, 38, '#8c1f47'); frame(c, '#f5b32a'); });
  layer('artMandala', c => { rect(c, 0, 0, N, N, '#0e5c63'); for (const [r, n, k] of [[104, 24, '#f3b63a'], [82, 16, '#f7ead0'], [58, 12, '#e0457b'], [34, 8, '#f3b63a']]) petal(c, 128, 128, r, n, k, 0.92); disc(c, 128, 128, 16, '#f7ead0'); frame(c, '#d7a13a'); });
  layer('poster', c => { const s = c.createLinearGradient(0, 0, 0, N); s.addColorStop(0, '#18889b'); s.addColorStop(1, '#f7c873'); rect(c, 0, 0, N, N, s); poly(c, [[0, 170], [70, 90], [120, 150], [170, 70], [256, 170]], '#0f5468'); poly(c, [[150, 100], [170, 70], [192, 98], [172, 92]], '#fff'); rect(c, 0, 168, N, 88, '#e8553d'); c.fillStyle = '#fff6df'; c.font = '700 40px sans-serif'; c.textAlign = 'center'; c.fillText('HILLS', 128, 212); c.font = '600 22px sans-serif'; c.fillText('6 nights, 1 bus', 128, 240); });
  layer('menu', c => { rect(c, 0, 0, N, N, '#23302b'); c.strokeStyle = '#a9733f'; c.lineWidth = 14; c.strokeRect(7, 7, 242, 242); c.fillStyle = '#fdf3d9'; c.textAlign = 'center'; c.font = '700 46px sans-serif'; c.fillText('CHAI', 128, 66); c.font = '600 25px sans-serif'; ['Masala  20', 'Adrak  25', 'Samosa  30', 'Toast  35'].forEach((t, i) => { c.fillStyle = i % 2 ? '#f6c65b' : '#fdf3d9'; c.fillText(t, 128, 108 + i * 36); }); });
  layer('tariff', c => { rect(c, 0, 0, N, N, '#fffaf0'); rect(c, 0, 0, N, 62, '#c51f5d'); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 38px sans-serif'; c.fillText('ROOMS', 128, 45); c.fillStyle = '#3a1836'; c.font = '700 27px sans-serif'; ['AC / Non AC', 'Hot water', 'Family OK'].forEach((t, i) => c.fillText(t, 128, 108 + i * 46)); });
  layer('books', c => { rect(c, 0, 0, N, N, '#3a2418'); const k = ['#b5342c', '#e3a83a', '#1f6f73', '#2f3f86', '#efe3c7', '#7a2149', '#4b7a45']; for (let y = 0; y < 3; y++) { let x = 6; while (x < 244) { const w = 9 + R() * 15, h = 54 + R() * 22; rect(c, x, y * 85 + 80 - h, w, h, k[Math.floor(R() * 7)]); x += w + 1.5; } rect(c, 0, y * 85 + 80, N, 6, '#6b4529'); } });
  layer('tvCricket', c => { rect(c, 0, 0, N, N, '#5fa845'); for (let i = 0; i < 6; i++) rect(c, i * 86 - 20, 0, 43, N, '#69b34d'); rect(c, 106, 40, 44, 180, '#d9b978'); for (const [x, y, k] of [[128, 76, '#1b4fb5'], [118, 180, '#ffd23c'], [60, 120, '#ffd23c'], [206, 90, '#ffd23c'], [190, 190, '#ffd23c'], [40, 60, '#ffd23c']]) { disc(c, x, y, 9, k, 14); disc(c, x, y - 17, 6, '#8b5a3a'); } rect(c, 0, 220, N, 36, '#14213d'); c.fillStyle = '#fff'; c.font = '700 24px sans-serif'; c.fillText('IND 287/4  46.2', 14, 246); });
  layer('tvFilm', c => { const s = c.createLinearGradient(0, 0, N, N); s.addColorStop(0, '#ff8a3c'); s.addColorStop(1, '#8a1d63'); rect(c, 0, 0, N, N, s); disc(c, 176, 84, 44, '#ffd98c'); poly(c, [[0, 256], [0, 190], [90, 150], [170, 196], [256, 164], [256, 256]], '#3b0f38'); for (const x of [104, 134]) { disc(c, x, 126, 13, '#2a0a28'); rect(c, x - 11, 136, 22, 54, '#2a0a28'); } });
  layer('shutter', c => { for (let i = 0; i < 16; i++) { rect(c, 0, i * 16, N, 10, g(0.98)); rect(c, 0, i * 16 + 10, N, 6, g(0.72)); } });
  layer('marble', c => { c.globalAlpha = 0.22; for (let i = 0; i < 20; i++) { c.strokeStyle = g(0.45); c.lineWidth = 0.6 + R() * 2; c.beginPath(); c.moveTo(R() * N, 0); c.bezierCurveTo(R() * N, 80, R() * N, 160, R() * N, N); c.stroke(); } c.globalAlpha = 1; });
  layer('inlay', c => { rect(c, 0, 0, N, N, '#f8f2e6'); for (const [r, n, k] of [[116, 32, '#a3243f'], [98, 24, '#0f6e6b'], [74, 16, '#e3a22c'], [50, 12, '#a3243f'], [26, 8, '#0f6e6b']]) petal(c, 128, 128, r, n, k, 0.95); disc(c, 128, 128, 13, '#e3a22c'); });
  layer('folds', c => { for (let i = 0; i < 8; i++) { const s = c.createLinearGradient(i * 32, 0, i * 32 + 32, 0); s.addColorStop(0, g(0.7)); s.addColorStop(0.5, g(1)); s.addColorStop(1, g(0.7)); rect(c, i * 32, 0, 32, N, s); } });
  layer('mosaic', c => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { rect(c, x * 16, y * 16, 16, 16, g(0.98)); rect(c, x * 16 + 1.5, y * 16 + 1.5, 13, 13, g(0.72 + R() * 0.26)); } });
  layer('razai', c => { rect(c, 0, 0, N, N, g(0.95)); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { petal(c, x * 64 + 32, y * 64 + 32, 22, 8, g(0.74), 0.7); disc(c, x * 64 + 32, y * 64 + 32, 7, g(0.55)); petal(c, x * 64, y * 64, 9, 4, g(0.8)); } });
  layer('chart', c => { rect(c, 0, 0, N, N, '#fdfdff'); rect(c, 0, 0, N, 48, '#22408c'); c.fillStyle = '#fff'; c.font = '700 26px sans-serif'; c.fillText('Q3 Synergy', 14, 34); [70, 104, 88, 132, 160].forEach((h, i) => rect(c, 26 + i * 43, 236 - h, 29, h, i === 4 ? '#e8871e' : '#5b7fd4')); });
  layer('shelf', c => { rect(c, 0, 0, N, N, '#6b4022'); const k = ['#d4356e', '#f2a51f', '#0f7d7a', '#e7d9bd', '#7a3fa0', '#c9862d', '#2f56a6']; for (let y = 0; y < 4; y++) { rect(c, 0, y * 64 + 56, N, 8, '#a06a3b'); for (let x = 0; x < 9; x++) { const w = 14 + R() * 12, h = 16 + R() * 32, X = x * 28 + 5, f = k[Math.floor(R() * 7)]; R() < 0.5 ? disc(c, X + w / 2, y * 64 + 56 - h / 2, w / 2, f, h / 2) : rect(c, X, y * 64 + 56 - h, w, h, f); } } });
  layer('mirror', c => { const s = c.createLinearGradient(0, 0, N, N); s.addColorStop(0, '#dff0f2'); s.addColorStop(0.45, '#9fc4cc'); s.addColorStop(0.5, '#e9f6f7'); s.addColorStop(1, '#a9ccd2'); rect(c, 0, 0, N, N, s); });
  layer('steel', c => { for (let i = 0; i < 130; i++) { c.globalAlpha = 0.07; rect(c, 0, R() * N, N, 1 + R() * 2, R() < 0.5 ? '#000' : '#fff'); } c.globalAlpha = 1; });
  layer('petals', c => { for (let i = 0; i < 260; i++) disc(c, R() * N, R() * N, 5 + R() * 5, ['#ff9d1e', '#ffb733', '#f27a12', '#ffd056'][i % 4], 4 + R() * 4); });

  HS.makeTiles = function () {
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d', { willReadFrequently: true });
    const data = new Uint8Array(N * N * 4 * nL);
    paint.forEach((fn, i) => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; rect(c, 0, 0, N, N, '#fff'); fn(c); data.set(c.getImageData(0, 0, N, N).data, i * N * N * 4); });
    const t = new T.DataArrayTexture(data, N, N, nL);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; // free 10 MB once it is on the GPU
    return t;
  };

  /* ---------- geometry collector ---------- */
  const cc = {}; const rgb = h => cc[h] || (cc[h] = typeof h === 'number' ? [h >> 16 & 255, h >> 8 & 255, h & 255] : (p => [p >> 16 & 255, p >> 8 & 255, p & 255])(parseInt(h.length === 4 ? h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h.slice(1), 16)));
  HS.rgb = rgb;
  HS.shade = (h, k) => { const c = rgb(h); return '#' + c.map(v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))).toString(16).padStart(2, '0')).join(''); };
  // Glow kinds, read by the shader
  const EM = HS.EM = { lamp: 1, tv: 2, sky: 3, neon: 4, water: 5, fairy: 6, fan: 7, city: 8, screen: 9, flame: 10, sway: 11, bulb: 12, fest: 13 };

  class Geo {
    constructor(w) { this.w = w || 0; this.P = []; this.N = []; this.C = []; this.U = []; this.F = []; this.I = []; this.m = new T.Matrix4(); this.st = []; }
    push(x, y, z, ry, s, rx, rz) { this.st.push(this.m.clone()); this.m.multiply(new T.Matrix4().compose(new T.Vector3(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new T.Vector3(1, 1, 1).multiplyScalar(s || 1))); return this; }
    pop() { this.m = this.st.pop(); return this; }
    in(x, y, z, ry, fn, s) { this.push(x, y, z, ry, s); fn(this); return this.pop(); }
    v(x, y, z, a, b, c, col, u, w, o) {
      const e = this.m.elements, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14];
      let nx = e[0] * a + e[4] * b + e[8] * c, ny = e[1] * a + e[5] * b + e[9] * c, nz = e[2] * a + e[6] * b + e[10] * c; const l = Math.hypot(nx, ny, nz) || 1;
      this.P.push(X, Y, Z); this.N.push(nx / l * 127, ny / l * 127, nz / l * 127, 0); const k = rgb(col); this.C.push(k[0], k[1], k[2], 255); this.U.push(u, w);
      this.F.push(o && o.t || 0, o && o.e || 0, this.w, o && o.k || 0); return this.P.length / 3 - 1;
    }
    tri(i, j, k) { // winding is worked out from the normals, so builders need not care
      const P = this.P, Q = this.N, a = i * 3, b = j * 3, c = k * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, i4 = i * 4, j4 = j * 4, k4 = k * 4;
      const d = nx * (Q[i4] + Q[j4] + Q[k4]) + ny * (Q[i4 + 1] + Q[j4 + 1] + Q[k4 + 1]) + nz * (Q[i4 + 2] + Q[j4 + 2] + Q[k4 + 2]);
      d >= 0 ? this.I.push(i, j, k) : this.I.push(i, k, j);
    }
    quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
    /* box: x and z are the centre, y is the bottom. o.b bevel, o.t texture, o.s texture scale, o.f which faces to skip */
    box(x, y, z, w, h, d, col, o) {
      o = o || {}; if (Geo.low && !o.e && Math.max(w, h, d) < 0.17) return this;
      const b = o.b && !Geo.low ? Math.min(o.b, w / 2.01, h / 2.01, d / 2.01) : 0, s = o.s || 1, W = w / 2, D = d / 2, H = h / 2, cy = y + H, skip = o.f === undefined ? 'b' : o.f, id = {};
      const full = o.uv, top = o.top || col;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        const X = sx * W, Y = sy * H, Z = sz * D, Xi = sx * (W - b), Yi = sy * (H - b), Zi = sz * (D - b), u = (sx + 1) / 2, vv = (sy + 1) / 2, q = (sz + 1) / 2;
        id['x' + sx + sy + sz] = this.v(x + X, cy + Yi, z + Zi, sx, 0, 0, col, full ? q : (z + Zi) * s, full ? vv : (y + H + Yi) * s, o);
        id['y' + sx + sy + sz] = this.v(x + Xi, cy + Y, z + Zi, 0, sy, 0, sy > 0 ? top : col, full ? u : (x + Xi) * s, full ? 1 - q : -(z + Zi) * s, o);
        id['z' + sx + sy + sz] = this.v(x + Xi, cy + Yi, z + Z, 0, 0, sz, col, full ? (sz > 0 ? u : 1 - u) : (x + Xi) * s, full ? vv : (y + H + Yi) * s, o);
      }
      const G = (k, a, b2, c) => id[k + a + b2 + c];
      for (const e of [-1, 1]) {
        if (!skip.includes(e < 0 ? 'l' : 'r')) this.quad(G('x', e, -1, -1), G('x', e, -1, 1), G('x', e, 1, 1), G('x', e, 1, -1));
        if (!skip.includes(e < 0 ? 'b' : 't')) this.quad(G('y', -1, e, -1), G('y', 1, e, -1), G('y', 1, e, 1), G('y', -1, e, 1));
        if (!skip.includes(e < 0 ? 'k' : 'f')) this.quad(G('z', -1, -1, e), G('z', 1, -1, e), G('z', 1, 1, e), G('z', -1, 1, e));
      }
      if (b) {
        for (const p of [-1, 1]) for (const q of [-1, 1]) {
          if (q > 0 || !skip.includes('b')) this.quad(G('x', p, q, -1), G('x', p, q, 1), G('y', p, q, 1), G('y', p, q, -1));
          this.quad(G('x', p, -1, q), G('x', p, 1, q), G('z', p, 1, q), G('z', p, -1, q));
          if (q > 0 || !skip.includes('b')) this.quad(G('y', -1, q, p), G('y', 1, q, p), G('z', 1, q, p), G('z', -1, q, p));
          for (const r of [-1, 1]) if (r > 0 || !skip.includes('b')) this.tri(G('x', p, r, q), G('y', p, r, q), G('z', p, r, q));
        }
      }
      return this;
    }
    cyl(x, y, z, r, h, col, o) { // o.r2 top radius, o.n sides, o.cap 0 for none
      o = o || {}; if (Geo.low && !o.e && Math.max(r * 2, h) < 0.17) return this; const n = Geo.low ? Math.min(o.n || 6, r > 0.35 ? 10 : 6) : o.n || 10, r2 = o.r2 === undefined ? r : o.r2, a = [], b = [], sl = (r - r2) / (h || 1);
      for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); a.push(this.v(x + c * r, y, z + s * r, c, sl, s, col, i / n * (o.s || 1), 0, o)); b.push(this.v(x + c * r2, y + h, z + s * r2, c, sl, s, col, i / n * (o.s || 1), h * (o.s || 1), o)); }
      for (let i = 0; i < n; i++) this.quad(a[i], a[i + 1], b[i + 1], b[i]);
      if (o.cap !== 0 && r2 > 0) { const c0 = this.v(x, y + h, z, 0, 1, 0, o.top || col, 0.5, 0.5, o), e = []; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2; e.push(this.v(x + Math.cos(t) * r2, y + h, z + Math.sin(t) * r2, 0, 1, 0, o.top || col, 0.5 + Math.cos(t) / 2, 0.5 + Math.sin(t) / 2, o)); } for (let i = 0; i < n; i++) this.tri(c0, e[i], e[i + 1]); }
      return this;
    }
    sph(x, y, z, r, col, o) { // o.sy squash, o.h only the top half
      o = o || {}; if (Geo.low && !o.e && r < 0.06) return this; const n = Geo.low ? Math.min(o.n || 6, r > 0.3 ? 8 : 6) : o.n || 9, m = Geo.low ? Math.min(o.m || 4, 4) : o.m || 6, sy = o.sy || 1, g = [], hi = o.h ? 0.5 : 1;
      for (let j = 0; j <= m; j++) { const p = j / m * Math.PI * hi, row = []; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, a = Math.sin(p) * Math.cos(t), b = Math.cos(p), c = Math.sin(p) * Math.sin(t); row.push(this.v(x + a * r * (o.sx || 1), y + b * r * sy, z + c * r * (o.sz || 1), a, b / sy, c, col, i / n, j / m, o)); } g.push(row); }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) this.quad(g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]); return this;
    }
    lathe(x, y, z, pr, col, o) { o = o || {}; const n = Geo.low ? Math.min(o.n || 8, 8) : o.n || 12, g = []; for (let j = 0; j < pr.length; j++) { const row = [], p = pr[Math.max(0, j - 1)], q = pr[Math.min(pr.length - 1, j + 1)]; let nr = q[1] - p[1], ny = p[0] - q[0]; const l = Math.hypot(nr, ny) || 1; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2; row.push(this.v(x + Math.cos(t) * pr[j][0], y + pr[j][1], z + Math.sin(t) * pr[j][0], Math.cos(t) * nr / l, ny / l, Math.sin(t) * nr / l, col, i / n, j / pr.length, o)); } g.push(row); } for (let j = 0; j < pr.length - 1; j++) for (let i = 0; i < n; i++) this.quad(g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]); return this; }
    pic(x, y, z, w, h, t, col, o) { // a picture facing +z, bottom centre at x,y
      o = Object.assign({ t }, o); const U = o.u || [0, 0, 1, 1], a = this.v(x - w / 2, y, z, 0, 0, 1, col || '#ffffff', U[0], U[3], o), b = this.v(x + w / 2, y, z, 0, 0, 1, col || '#ffffff', U[2], U[3], o), c = this.v(x + w / 2, y + h, z, 0, 0, 1, col || '#ffffff', U[2], U[1], o), d = this.v(x - w / 2, y + h, z, 0, 0, 1, col || '#ffffff', U[0], U[1], o); this.quad(a, b, c, d); return this;
    }
    flat(x, y, z, w, d, t, col, o) { // a picture lying on the floor
      o = Object.assign({ t }, o); const s = o.s, u = s ? w * s : 1, v = s ? d * s : 1, a = this.v(x - w / 2, y, z + d / 2, 0, 1, 0, col || '#ffffff', 0, 0, o), b = this.v(x + w / 2, y, z + d / 2, 0, 1, 0, col || '#ffffff', u, 0, o), c = this.v(x + w / 2, y, z - d / 2, 0, 1, 0, col || '#ffffff', u, v, o), e = this.v(x - w / 2, y, z - d / 2, 0, 1, 0, col || '#ffffff', 0, v, o); this.quad(a, b, c, e); return this;
    }
    poly(pts, z, col, o) { // flat polygon in the xy plane facing +z, any simple outline (may have holes)
      const sh = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))); if (o && o.holes) sh.holes = o.holes.map(h => new T.Path(h.map(p => new T.Vector2(p[0], p[1]))));
      if (o && o.d) { const e = new T.ExtrudeGeometry(sh, { depth: o.d, bevelEnabled: false, steps: 1 }); return this.push(0, 0, z - o.d).add(e, col, o).pop(); }
      return this.push(0, 0, z).add(new T.ShapeGeometry(sh), col, o).pop();
    }
    add(ge, col, o) { o = o || {}; const p = ge.attributes.position, n = ge.attributes.normal, u = ge.attributes.uv, k = []; for (let i = 0; i < p.count; i++) k.push(this.v(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), col, u ? u.getX(i) * (o.s || 1) : 0, u ? u.getY(i) * (o.s || 1) : 0, o)); if (ge.index) for (let i = 0; i < ge.index.count; i += 3) this.tri(k[ge.index.getX(i)], k[ge.index.getX(i + 1)], k[ge.index.getX(i + 2)]); else for (let i = 0; i < p.count; i += 3) this.tri(k[i], k[i + 1], k[i + 2]); return this; }
    get tris() { return this.I.length / 3; }
    done() {
      const b = new T.BufferGeometry(), A = (n, a, s, z) => b.setAttribute(n, new T.BufferAttribute(a, s, z));
      A('position', new Float32Array(this.P), 3); A('normal', new Int8Array(this.N), 4, true); A('aCol', new Uint8Array(this.C), 4, true); A('uv', new Float32Array(this.U), 2); A('aFx', new Uint8Array(this.F), 4, false);
      b.setIndex(this.P.length / 3 > 65535 ? new T.BufferAttribute(new Uint32Array(this.I), 1) : new T.BufferAttribute(new Uint16Array(this.I), 1)); b.computeBoundingSphere(); this.P = this.N = this.C = this.U = this.F = this.I = null; return b;
    }
  }
  Geo.low = false; HS.Geo = Geo; // low: built plainer, for when the camera is far away

  /* ---------- light and air shared by every material ---------- */
  // lamp texture: one texel per plot cell. rgb = lamp colour x brightness, a = TV on
  const lamp = HS.lamp = new Uint8Array(16 * 16 * 4), lampTex = HS.lampTex = new T.DataTexture(lamp, 16, 16); lampTex.minFilter = lampTex.magFilter = T.LinearFilter; lampTex.needsUpdate = true;
  const U = HS.U = {
    uTiles: { value: null }, uLamp: { value: lampTex }, uTime: { value: 0 }, uNight: { value: 0 }, uFest: { value: 0 }, uWet: { value: 0 }, uHaze: { value: 1 },
    uSkyA: { value: new T.Vector3(0.36, 0.7, 0.85) }, uSkyB: { value: new T.Vector3(0.66, 0.86, 0.92) }, uSkyC: { value: new T.Vector3(0.98, 0.91, 0.79) }, uRes: { value: new T.Vector2(1, 1) }, uHoriz: { value: 0.5 }, uCut: { value: 99 }, uSea: { value: 0 }, uFacade: { value: 0 }, uParty: { value: new T.Vector2(0, 0) },
  };
  HS.GLSL_SKY = `
    uniform vec3 uSkyA, uSkyB, uSkyC; uniform vec2 uRes; uniform float uHoriz, uSea;
    vec3 skyAt(float v){ float t = clamp((v - uHoriz) / (1.02 - uHoriz), 0., 1.); vec3 c = mix(mix(uSkyC, uSkyB, smoothstep(0., .45, t)), uSkyA, smoothstep(.3, 1., t));
      return mix(c, uSkyB * vec3(.36, .8, .86), uSea * smoothstep(uHoriz + .034, uHoriz + .03, v)); }`; // with open water, the sea meets the sky in a clean line
  const HASH = `float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`;

  HS.patch = function (sh, room) { // adds our textures, lamps, contact shade and haze to a stock Lambert material
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aCol; attribute vec4 aFx; uniform float uTime; uniform sampler2D uLamp; uniform float uNight;
      varying vec3 vC, vL, vW, vNw; varying vec2 vT; flat varying vec4 vF; flat varying vec4 vLp;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vC = aCol.rgb; vT = uv; vF = aFx; vL = position;
      if (aFx.y > 6.5 && aFx.y < 7.5) { vec2 q = transformed.xz - vec2(1.5, -1.9); float a = uTime * 7.; transformed.xz = vec2(1.5, -1.9) + mat2(cos(a), sin(a), -sin(a), cos(a)) * q; }
      if (aFx.y > 10.5 && aFx.y < 11.5) { float w = aFx.w / 60.; transformed.x += sin(uTime * 1.3 + position.x * .7 + position.z) * w * .16; transformed.z += cos(uTime * 1.1 + position.x) * w * .1; }
      vec4 wp = vec4(transformed, 1.); vec3 wn = objectNormal;
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp; wn = mat3(instanceMatrix) * wn;
      #endif
      wp = modelMatrix * wp; vW = wp.xyz; vNw = normalize(mat3(modelMatrix) * wn);
      vec3 org = modelMatrix[3].xyz; vLp = vec4(0.);
      if (aFx.z > .5) vLp = texelFetch(uLamp, ivec2(int(floor((org.x + 1.6) / 3.)) + 4, int(floor((org.y + .5) / 3.2))), 0);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uTiles; uniform sampler2D uLamp; uniform float uTime, uNight, uFest, uWet, uHaze, uCut, uFacade; uniform vec2 uParty; ${HS.GLSL_SKY} ${HASH}
      varying vec3 vC, vL, vW, vNw; varying vec2 vT; flat varying vec4 vF; flat varying vec4 vLp;`)
      .replace('#include <color_fragment>', `
      if (vW.y > uCut) discard;
      vec3 nw = normalize(vNw); float kind = vF.y; vec3 albedo = vC * vC * (vC * .305306 + .682171) + vC * .012523;
      vec3 tx = vec3(1.);
      if (vF.x > .5) { vec2 q = vT; if (kind > 4.5 && kind < 5.5) q += vec2(sin(uTime * .6 + vW.x), cos(uTime * .5 + vW.z)) * .05; tx = texture(uTiles, vec3(q, vF.x)).rgb; tx *= tx; }
      albedo *= tx;
      if (kind > 7.5 && kind < 8.5) { vec2 q = fract(vT); float win = step(.24, q.x) * step(q.x, .76) * step(.22, q.y) * step(q.y, .74) * step(abs(nw.y), .5); albedo = mix(albedo, albedo * vec3(.36, .46, .54), win); }
      diffuseColor.rgb *= albedo;
      float ao = 1., deep = 0.;
      if (vF.z > .5) {
        float W = vF.z * 3.; vec3 an = abs(nw);
        float ax = mix(.62 + .38 * smoothstep(0., .95, min(vL.x, W - vL.x)), 1., an.x), ay = mix(.6 + .4 * smoothstep(0., .8, vL.y), 1., an.y), az = mix(.58 + .42 * smoothstep(0., 1.2, vL.z + 3.4), 1., an.z), at = mix(.7 + .3 * smoothstep(0., .9, 3. - vL.y), 1., an.y);
        deep = smoothstep(.4, -3.4, vL.z); ao = ax * ay * az * at * (1. - .34 * deep);
      } else if (vF.w > .5 && kind < .5) ao = vF.w / 200.;`)
      .replace('#include <emissivemap_fragment>', `
      vec3 glow = vec3(0.);
      if (vF.z > .5 && kind < 6.5) {
        float W = vF.z * 3.; vec3 lp = vec3(clamp(vL.x, min(1.2, W * .5), max(W - 1.2, W * .5)), 2.5, -1.7) - vL; float d = length(lp);
        glow += diffuseColor.rgb * vLp.rgb * vLp.rgb * 2.75 * (max(dot(nw, lp / d), 0.) * .72 + .28) / (1. + d * d * .22) * (.45 + .55 * ao);
      } else if (vF.z < .5) { // light spilling out of the rooms on to the gallery in front
        vec3 sp = texture2D(uLamp, vec2((vW.x / 3. + 4.5) / 16., (floor((vW.y + .3) / 3.2) + .5) / 16.)).rgb; float k = smoothstep(1.7, -.2, vW.z) * step(-3.7, vW.z) * step(abs(vW.x), 13.6) * step(.02, vW.y + .3);
        glow += diffuseColor.rgb * sp * sp * k * .95;
        glow += diffuseColor.rgb * vec3(1., .7, .4) * uFacade * uNight * smoothstep(1.0, 1.16, vW.z) * step(vW.z, 1.5) * step(.4, vW.y) * (.45 + .55 * smoothstep(.2, 1., nw.z)); // warm uplights on the front
        if (uNight > .02 && vW.z > 1.2) { // street lamps, the porch, and the lamps of a wedding procession
          float ax = abs(vW.x), dl = min(abs(ax - 19.5), min(abs(ax - 30.), abs(ax - 41.))), up = .5 + .5 * nw.y; vec3 pw = vec3(vW.x, vW.y - 2.6, vW.z - 2.2), bw = vec3(vW.x - uParty.x, vW.y - 2.4, vW.z - 5.6);
          float li = .75 / (1. + .1 * (dl * dl + pow(vW.y - 5., 2.) * .3 + pow(vW.z - 5., 2.))) + (.5 + .7 * uFacade) / (1. + .16 * dot(pw, pw)) + uParty.y * 1.5 / (1. + .06 * dot(bw, bw));
          glow += diffuseColor.rgb * vec3(1., .74, .45) * uNight * li * (.55 + .45 * up);
        }
      }
      if (kind > .5) {
        vec3 lo = vC * vC;
        if (kind < 1.5) glow += lo * (vLp.rgb * vLp.rgb * 2.6 + .05);
        else if (kind < 2.5) { float on = vLp.a; glow = mix(glow + vec3(.004), tx * (.85 + .15 * sin(uTime * 9. + vW.x)) * 1.25, on); diffuseColor.rgb *= 1. - on; }
        else if (kind < 3.5) { vec3 s = skyAt(uHoriz + .1 + vT.y * .55); glow += s * s * mix(1.05, .5, uNight); float city = step(.84, hs(floor(vT * vec2(11., 13.)))) * step(vT.y, .5); glow += vec3(1., .7, .35) * city * uNight * .55; diffuseColor.rgb *= .08; }
        else if (kind < 4.5) glow += lo * tx * mix(.35, 2.1, uNight) * (vF.w > .5 ? .8 + .2 * step(.08, fract(sin(floor(uTime * 11.)) * 91.7)) : 1.);
        else if (kind < 5.5) glow += lo * mix(.12, .75, uNight) * (.7 + .5 * tx.r);
        else if (kind < 6.5) { float b = .55 + .45 * sin(uTime * 2.4 + vF.w * 1.7); glow += lo * b * mix(.25, 2.6, uNight); }
        else if (kind > 7.5 && kind < 8.5) { vec2 c = floor(vT); vec2 q = fract(vT); float win = step(.24, q.x) * step(q.x, .76) * step(.22, q.y) * step(q.y, .74) * step(abs(nw.y), .5); float h = hs(c + vF.w); float up = smoothstep(.2, .74, q.y); glow += win * step(.6, h) * mix(vec3(1., .56, .2), vec3(.62, .8, 1.), step(.95, h)) * uNight * (.25 + .75 * h * h) * (.55 + .6 * up); }
        else if (kind < 9.5) glow += lo * tx * .9;
        else if (kind < 10.5) glow += lo * (1.3 + .5 * sin(uTime * 13. + vW.x * 9.));
        else if (kind > 11.5 && kind < 12.5) glow += lo * mix(.12, 2.4, uNight);
        else if (kind > 12.5) glow += lo * (.5 + .5 * sin(uTime * 3. + vF.w)) * uNight * 2.4;
      }
      totalEmissiveRadiance += glow;`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= ao; reflectedLight.directDiffuse *= mix(1., ao, .35);
      if (uWet > 0. && nw.y > .8 && vW.y < .4 && vF.z < .5) reflectedLight.indirectDiffuse += skyAt(.7) * .12 * uWet;`)
      .replace('#include <fog_fragment>', `
      float hz = min(1., pow(smoothstep(-5., -66., vW.z), .72) * uHaze) * (1. - .45 * uSea * step(.3, vW.y)); hz = max(hz, smoothstep(30., 100., abs(vW.x)) * .8 * step(vW.z, 14.));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, skyAt(gl_FragCoord.y / uRes.y), hz * .97);`);
  };
  HS.mat = function (o) {
    const m = new T.MeshLambertMaterial(Object.assign({ color: 0xffffff }, o)); m.onBeforeCompile = sh => HS.patch(sh); m.customProgramCacheKey = () => 'hs'; return m;
  };
})();
