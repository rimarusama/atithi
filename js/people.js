/* Atithi: everyone you see. One mesh holds every body part of one person, drawn once per
   person by the graphics card, and the walking, sitting, dancing happens in the shader. */
(function () {
  const HS = window.HS, T = THREE, K = HS.K, { SW, FH } = K, MAX = 260;
  // part ids: 0 torso, 1 head, 2/3 legs, 4/5 arms, 6 hair, 7 long hair or bun, 8 turban, 9 chef hat, 10 cap, 11 skirt, 12 bag, 13 backpack, 14 tray, 15 eyes, 16 apron, 17 shoes, 18 garland
  const PT = { torso: 0, head: 1, legL: 2, legR: 3, armL: 4, armR: 5, hair: 6, bun: 7, turban: 8, chef: 9, cap: 10, skirt: 11, bag: 12, pack: 13, tray: 14, eyes: 15, apron: 16, garland: 18 };

  function bodyGeo() {
    const g = new HS.Geo(0), W = '#ffffff', id = []; const part = (p, fn) => { const a = g.P.length / 3; fn(); for (let i = a; i < g.P.length / 3; i++) id.push(p); };
    part(0, () => { g.box(0, 0.62, 0, 0.4, 0.5, 0.25, W, { b: 0.075, f: '' }); g.cyl(0, 1.08, 0, 0.07, 0.1, W, { n: 7 }); });
    part(1, () => { g.sph(0, 1.34, 0, 0.205, W, { n: 12, m: 9, sy: 1.05 }); g.sph(0, 1.31, 0.2, 0.035, W, { n: 5, m: 4 }); });
    part(15, () => { for (const s of [-1, 1]) g.sph(s * 0.075, 1.365, 0.185, 0.024, W, { n: 6, m: 4, sy: 1.25 }); });
    part(6, () => { g.push(0, 1.375, -0.02, 0, 1, -0.28).sph(0, 0, 0, 0.226, W, { n: 12, m: 6, h: 1, sy: 0.98 }).pop(); g.push(0, 1.35, -0.05, 0, 1, -0.95).sph(0, 0, 0, 0.215, W, { n: 10, m: 5, h: 1 }).pop(); });
    part(7, () => { g.box(0, 0.98, -0.17, 0.3, 0.46, 0.1, W, { b: 0.045, f: '' }); g.sph(0, 1.44, -0.22, 0.09, W, { n: 7, m: 5 }); });
    part(8, () => { g.lathe(0, 1.4, 0, [[0.2, 0], [0.25, 0.05], [0.24, 0.14], [0.17, 0.2], [0, 0.22]], W, { n: 12 }); g.sph(0, 1.5, 0.2, 0.045, W, { n: 6, m: 4 }); });
    part(9, () => { g.cyl(0, 1.46, 0, 0.17, 0.16, W, { n: 10, r2: 0.18 }); g.sph(0, 1.66, 0, 0.22, W, { n: 10, m: 6, sy: 0.55 }); });
    part(10, () => { g.cyl(0, 1.45, 0, 0.2, 0.12, W, { n: 12, r2: 0.18 }); g.box(0, 1.45, 0.17, 0.26, 0.025, 0.16, W, { b: 0.01, f: '' }); });
    part(11, () => { g.cyl(0, 0.1, 0, 0.25, 0.62, W, { n: 12, r2: 0.17, cap: 0 }); });
    for (const [p, s] of [[2, -1], [3, 1]]) part(p, () => { g.box(s * 0.1, 0.325, 0, 0.155, 0.33, 0.17, W, { b: 0.04, f: '' }); g.box(s * 0.1, 0.03, 0, 0.145, 0.285, 0.16, W, { b: 0.04, f: '' }); g.box(s * 0.1, 0, 0.035, 0.15, 0.085, 0.25, '#3a2a28', { b: 0.03, f: '' }); });
    for (const [p, s] of [[4, -1], [5, 1]]) part(p, () => { g.box(s * 0.255, 0.8, 0, 0.115, 0.29, 0.125, W, { b: 0.045, f: '' }); g.box(s * 0.255, 0.6, 0, 0.1, 0.24, 0.11, '#fffffe', { b: 0.04, f: '' }); });
    part(12, () => { g.box(0.36, 0.05, -0.28, 0.3, 0.46, 0.18, W, { b: 0.035, f: '' }); g.box(0.36, 0.5, -0.28, 0.03, 0.34, 0.03, '#777777', { f: '' }); });
    part(13, () => { g.box(0, 0.66, -0.22, 0.34, 0.5, 0.2, W, { b: 0.07, f: '' }); });
    part(14, () => { g.cyl(0.2, 0.98, 0.33, 0.19, 0.02, '#c9d2d6', { n: 12 }); g.cyl(0.14, 1.0, 0.33, 0.06, 0.05, '#ffffff', { n: 8, top: '#d9702a' }); g.cyl(0.27, 1.0, 0.36, 0.035, 0.09, '#ffffff', { n: 7, top: '#a8642c' }); });
    part(16, () => { g.box(0, 0.42, 0.13, 0.32, 0.52, 0.03, W, { b: 0.012, f: '' }); });
    part(18, () => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.sph(Math.cos(a) * 0.17, 0.92 + Math.sin(a) * 0.2, 0.135 + Math.abs(Math.sin(a)) * -0.03, 0.045, i % 3 ? '#ff9d1e' : '#ffd23f', { n: 5, m: 4 }); } });
    const b = g.done(); b.setAttribute('aPart', new T.BufferAttribute(new Uint8Array(id), 1, false)); return b;
  }

  const VS_HEAD = `attribute float aPart; attribute vec4 iPos, iAnim; attribute vec3 iTop, iBot, iSkin, iHair; attribute vec4 iAcc; attribute vec4 aCol; attribute vec4 aFx;
    varying vec3 vCol; varying float vLit; varying vec3 vWp; varying vec3 vLampC; uniform sampler2D uLamp;
    mat2 rt(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
    float has(float bits, float b){ return mod(floor(bits / b), 2.); }`;
  // iAnim: x phase, y pose, z motion amount, w scale. iAcc: x bit flags, yzw accessory colour
  const VS_BODY = `
    float P = aPart, ph = iAnim.x, pose = iAnim.y, mo = iAnim.z; vec3 p = position, n = normal; float sw = sin(ph), bits = iAcc.x, show = 1.;
    bool leg = P > 1.5 && P < 3.5, arm = P > 3.5 && P < 5.5; float sd = (P == 2. || P == 4.) ? -1. : 1.;
    if (P == 7.) show = has(bits, 1.); else if (P == 8.) show = has(bits, 2.); else if (P == 9.) show = has(bits, 4.); else if (P == 10.) show = has(bits, 8.); else if (P == 11.) show = has(bits, 16.); else if (P == 12.) show = has(bits, 32.); else if (P == 13.) show = has(bits, 64.); else if (P == 14.) show = has(bits, 128.); else if (P == 16.) show = has(bits, 256.); else if (P == 18.) show = has(bits, 512.); else if (P == 6.) show = 1. - has(bits, 2.);
    float hip = .64, la = 0., aa = 0., az = 0., drop = 0., knee = 0., bob = 0., tilt = 0.;
    if (pose < .5) { aa = sin(ph * .5) * .05; bob = sin(ph * .5) * .006; }                              // stand
    else if (pose < 1.5) { la = sw * sd * .62 * mo; aa = -sw * sd * .6 * mo; bob = abs(cos(ph)) * .035 * mo; } // walk
    else if (pose < 2.5) { knee = 1.; drop = .26; aa = -.55 + sin(ph * .5 + sd) * .06; }                   // sit
    else if (pose < 4.5) { aa = pose < 3.5 ? 0. : .1; }                                                      // lie, sleep
    else if (pose < 5.5) { az = sd * (2.1 + sin(ph * 2. + sd) * .5); bob = abs(sin(ph * 2.)) * .1; la = sin(ph * 2.) * sd * .3; tilt = sin(ph) * .12; } // dance
    else if (pose < 6.5) { aa = -1.15 + sin(ph * 2.4 + sd * 1.2) * .5; bob = sin(ph * 1.2) * .012; tilt = 0.; } // work
    else if (pose < 7.5) { la = sw * sd * .95; aa = -sw * sd * 1.1 - .5; bob = abs(cos(ph)) * .07; }          // run
    else if (pose < 8.5) { aa = -2.7 + sw * sd * .5; la = sw * sd * .35; }                                  // swim
    else { az = sd > 0. ? 2.6 + sin(ph * 3.) * .35 : 0.; aa = 0.; }                                        // wave
    if (has(bits, 128.) > .5 && arm && sd > 0.) aa = -1.25; if (has(bits, 32.) > .5 && arm && sd > 0. && pose < 1.6) aa = .35;
    if (P == 12.) { p.z -= .12 * mo; p.yz = rt(-.35 * mo) * (p.yz - vec2(.05, -.28)) + vec2(.05, -.28); }
    if (leg) { p.y -= hip; if (knee > .5) { if (p.y > -.32) { p = vec3(p.x, p.z, -p.y); n = vec3(n.x, n.z, -n.y); } else p = vec3(p.x, p.y + .32, p.z + .32); } else { p.yz = rt(la) * p.yz; n.yz = rt(la) * n.yz; } p.y += hip; }
    if (P == 11.) { if (knee > .5) { float t = clamp((.72 - p.y) / .62, 0., 1.); p.z += smoothstep(0., .5, t) * .34; p.y += smoothstep(0., .5, t) * .2; } else { float k = (.72 - p.y) * mo; p.z += sw * .1 * k * sign(p.x); p.x *= 1. + abs(sw) * .12 * k; } }
    if (arm) { vec2 pv = vec2(sd * .24, 1.07); p.x -= pv.x; p.y -= pv.y; p.xy = rt(az) * p.xy; n.xy = rt(az) * n.xy; p.yz = rt(aa) * p.yz; n.yz = rt(aa) * n.yz; p.x += pv.x; p.y += pv.y; }
    if (!leg && P != 11. && P != 12.) { p.xy = rt(tilt) * (p.xy - vec2(0., hip)) + vec2(0., hip); }
    p.y += bob - drop; if (P == 12. && knee > .5) show = 0.;
    float big = (P == 1. || P == 15. || P == 6. || P == 7. || P == 8. || P == 9. || P == 10.) ? 1. : 0.; if (iAnim.w < .85 && big > .5) p = vec3(p.xz.x * 1.22, (p.y - 1.14 + drop) * 1.22 + 1.14 - drop, p.z * 1.22);
    p *= show * iAnim.w;
    if (pose > 2.5 && pose < 4.5) { p = vec3(p.x, p.z, -p.y); n = vec3(n.x, n.z, -n.y); if (pose > 3.5) { if (big < .5) { p.y = p.y * .55 - .02; } } p.y += .1; } // on their back, head away from the viewer
    if (pose > 7.5 && pose < 8.5) { p = vec3(p.x, p.z * .8, p.y - .7); n = vec3(n.x, n.z, n.y); p.y += .02 + sin(ph * .7) * .03; }
    float h = iPos.w; mat2 R = mat2(cos(h), -sin(h), sin(h), cos(h)); p.xz = R * p.xz; n.xz = R * n.xz;
    vec3 transformed = p + iPos.xyz; objectNormal = n; vWp = transformed;
    vec3 c = iTop; if (P == 1. || P == 0. && position.y > 1.1) c = iSkin; else if (leg || P == 11.) c = iBot; else if (P == 6. || P == 7.) c = iHair; else if (P == 15.) c = vec3(.02, .015, .02); else if (P == 8. || P == 10. || P == 12. || P == 13. || P == 16.) c = iAcc.yzw; else if (P == 9. || P == 14. || P == 18.) c = vec3(1.);
    if (arm && aCol.b < .9999) c = iSkin; if (leg && aCol.r < .5) c = vec3(.05, .03, .03);
    vec3 k = aCol.rgb; if (P == 14. || P == 18. || P == 12. && k.r < .6) c = k * k; vCol = c;
    int fl = int(floor((iPos.y + .3) / 3.2)); float inB = step(-3.6, iPos.z) * step(iPos.z, 1.3); vLampC = texelFetch(uLamp, ivec2(clamp(int(floor(iPos.x / 3. + .5)) + 4, 0, 15), clamp(fl, 0, 15)), 0).rgb * inB; vLit = inB * smoothstep(1.2, -2.6, iPos.z);`;

  class People {
    constructor(scene) {
      const A = this.A = {}; for (const [n, z] of [['iPos', 4], ['iAnim', 4], ['iTop', 3], ['iBot', 3], ['iSkin', 3], ['iHair', 3], ['iAcc', 4]]) { A[n] = new T.InstancedBufferAttribute(new Float32Array(MAX * z), z); A[n].setUsage(T.DynamicDrawUsage); }
      // two bodies, detailed for close up and plain for far away, sharing the same per-person data
      this.geos = [false, true].map(low => { HS.Geo.low = low; const base = bodyGeo(), g = new T.InstancedBufferGeometry(); HS.Geo.low = false; g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); for (const k in A) g.setAttribute(k, A[k]); g.instanceCount = 0; return g; });
      const m = new T.MeshLambertMaterial({ color: 0xffffff }); m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, HS.U); // the body is posed before the normal is used, so skin and light agree
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VS_HEAD).replace('#include <beginnormal_vertex>', 'vec3 objectNormal;' + VS_BODY).replace('#include <begin_vertex>', '');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          varying vec3 vCol; varying float vLit; varying vec3 vWp; varying vec3 vLampC; uniform float uNight, uCut;`).replace('#include <color_fragment>', 'if (vWp.y > uCut + .4) discard; diffuseColor.rgb *= vCol;')
          .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * (vLampC * vLampC * 1.35 + vec3(.06, .055, .05));').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= 1. - .45 * vLit; reflectedLight.directDiffuse *= 1. - .5 * vLit;').replace('#include <fog_fragment>', '');
      }; m.customProgramCacheKey = () => 'hs-people';
      this.mesh = new T.Mesh(this.geos[0], m); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; scene.add(this.mesh); this.frus = new T.Frustum(); this.ball = new T.Sphere(new T.Vector3(), 1.3); this.pm = new T.Matrix4();
      // soft round shadows under feet
      const sg = new T.InstancedBufferGeometry(), pl = new T.PlaneGeometry(1, 1); pl.rotateX(-Math.PI / 2); sg.index = pl.index; sg.setAttribute('position', pl.attributes.position); sg.setAttribute('uv', pl.attributes.uv); sg.setAttribute('iPos', A.iPos); sg.setAttribute('iAnim', A.iAnim); this.sgeo = sg;
      this.shadow = new T.Mesh(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uCut: HS.U.uCut }, vertexShader: `attribute vec4 iPos, iAnim; varying vec2 vU; varying float vY; void main(){ vU = uv; vY = iPos.y; float k = iAnim.y > 1.5 && iAnim.y < 4.6 || iAnim.y > 7.5 ? 0. : 1.; gl_Position = projectionMatrix * viewMatrix * vec4(position * vec3(.62, 1., .5) * k * iAnim.w + iPos.xyz + vec3(0., .022, 0.), 1.); }`, fragmentShader: `varying vec2 vU; varying float vY; uniform float uCut; void main(){ if (vY > uCut) discard; float d = length(vU - .5) * 2.; gl_FragColor = vec4(.08, .03, .08, smoothstep(1., .1, d) * .42); }`, polygonOffset: true, polygonOffsetFactor: -2 })); this.shadow.frustumCulled = false; this.shadow.renderOrder = 1; scene.add(this.shadow);
      this.M = new Map(); this.extra = []; this.c = new T.Color();
    }
    /* ---- looks ---- */
    look(kind, seed, o) {
      const r = n => { const x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); }, pick = (a, n) => a[Math.floor(r(n) * a.length)];
      const skin = pick(['#8d5a3a', '#a86f48', '#c08a5e', '#7a4a2e', '#b57c50', '#96623f'], 1), fem = o.fem !== undefined ? o.fem : r(2) < 0.5; let L = { skin, hair: pick(['#1a1214', '#241816', '#2f1e18', '#120d10'], 3), top: '#fff', bot: '#333', f: 0, acc: '#fff', s: 0.98 + r(4) * 0.1 };
      const bright = ['#d12a6c', '#f0991c', '#0e7c7b', '#2e5fb0', '#8a3fa0', '#e0563a', '#3f9a5a', '#f3c02c', '#c8325a', '#1f9e89'];
      if (kind === 'biz') { L.top = pick(['#2b3550', '#3a4048', '#50323f', '#e9edf2', '#a9c3e0'], 5); L.bot = pick(['#23293a', '#2c2c33'], 6); L.f |= fem ? 1 : 0; L.acc = '#22242c'; L.bag = '#22242c'; }
      else if (kind === 'back') { L.top = pick(bright, 5); L.bot = pick(['#6a7a4a', '#c2a878', '#4a6080'], 6); L.f |= 64 | (fem ? 1 : 0); L.acc = pick(['#e0563a', '#2e7f6a', '#3f5fa8'], 7); L.nopack = 1; }
      else if (kind === 'tour') { L.skin = pick(['#f2c9a8', '#eab890', '#f6d5b8', '#c98f62', '#8a5638'], 1); L.hair = pick(['#c99a4a', '#8a5a30', '#d9b46a', '#3a2a22', '#a8472a'], 3); L.top = pick(['#fff3d6', '#f7c8c0', '#bfe0e8', '#ffd98a', '#d9efc8'], 5); L.bot = pick(['#c9b48a', '#7d9ac0', '#e8dcc0'], 6); L.f |= fem ? 1 : 8; L.acc = '#e8d3a0'; L.bag = pick(bright, 8); }
      else if (kind === 'vip') { L.top = pick(['#c2185b', '#111522', '#f3b02c'], 5); L.bot = '#15151d'; L.f |= fem ? 17 : 0; if (fem) L.bot = L.top; L.acc = '#f3b02c'; L.bag = '#8c1f3f'; }
      else if (kind === 'wed') { L.top = pick(['#c2185b', '#e08a00', '#7a1f45', '#0f6a6b', '#d9a441', '#5a1f7a'], 5); L.bot = fem ? L.top : '#fdf3dc'; L.f |= fem ? 17 : 2; L.acc = pick(['#e0457b', '#f3b02c', '#c2185b'], 7); L.bag = '#8c1f3f'; }
      else if (kind === 'fam' || kind === 'cpl') { L.top = pick(bright, 5); if (fem) { L.f |= 1; if (r(9) < 0.6) { L.f |= 16; L.bot = r(10) < 0.6 ? L.top : pick(bright, 11); } else L.bot = '#2f3a5a'; } else L.bot = pick(['#3a4258', '#6a5844', '#4a4a50'], 6); L.bag = pick(['#33549b', '#7d1f33', '#2f6f5a', '#d9862a'], 8); if (!fem && r(12) < 0.16) { L.f |= 2; L.acc = pick(['#e0563a', '#f3b02c', '#2e5fb0', '#8c1f3f'], 13); } }
      else if (kind === 'kid') { L.top = pick(bright, 5); L.bot = pick(bright, 6); L.s = 0.62 + r(4) * 0.12; L.f = fem ? 17 : 0; }
      else if (kind === 'walk') { L.top = pick(bright.concat(['#ffffff', '#e8dcc0', '#9fb8c8']), 5); L.bot = fem ? pick(bright, 6) : pick(['#4a4a50', '#e8e0d0', '#3a4258'], 6); L.f |= fem ? 17 : r(8) < 0.2 ? 2 : 0; L.acc = pick(['#e0563a', '#f3b02c', '#8c1f3f'], 7); }
      // staff
      else if (kind === 'desk') { L.top = '#8a1f4d'; L.bot = '#2a1a2a'; if (fem) L.f |= 1; L.acc = '#f3b02c'; }
      else if (kind === 'house') { L.top = '#12918b'; L.bot = '#0b5f5b'; L.f |= 256 | (fem ? 17 : 0); L.acc = '#fffaf0'; }
      else if (kind === 'fix') { L.top = '#e07b1c'; L.bot = '#38445c'; L.f |= 8; L.acc = '#f3c02c'; }
      else if (kind === 'mason') { L.top = pick(['#f4efe2', '#8fb3c9', '#d9793a', '#7fa36a'], 5); L.bot = pick(['#4f6a8a', '#8a5a4a', '#5f6b52'], 6); L.f |= 8; L.acc = '#ffcf1f'; }
      else if (kind === 'chef') { L.top = '#ffffff'; L.bot = '#3a3f4a'; L.f |= 4 | 256; L.acc = '#f4f4f2'; }
      else if (kind === 'serve') { L.top = '#fdfaf2'; L.bot = '#1b2036'; L.f |= 256 | (fem ? 1 : 0); L.acc = '#1b2a4a'; }
      else if (kind === 'bell') { L.top = '#c01f34'; L.bot = '#2a1a22'; L.f |= 8; L.acc = '#c01f34'; }
      else if (kind === 'guard') { L.top = '#8a8450'; L.bot = '#5b5a3a'; L.f |= 2; L.acc = '#c2185b'; }
      else if (kind === 'spa') { L.top = '#a9d6c0'; L.bot = '#f4f1e6'; if (fem) L.f |= 1; }
      else if (kind === 'insp') { L.top = '#4a4038'; L.bot = '#2c2622'; L.f |= 32; L.acc = '#7a4a28'; }
      else if (kind === 'groom') { L.top = '#fff0cf'; L.bot = '#fff6e4'; L.f |= 2 | 512; L.acc = '#c2185b'; }
      else if (kind === 'bride') { L.top = '#c2183c'; L.bot = '#c2183c'; L.f |= 17 | 512; L.hair = '#c2183c'; }
      else if (kind === 'band') { L.top = '#c01f34'; L.bot = '#f6f1e4'; L.f |= 8; L.acc = '#f3b02c'; }
      return L;
    }
    lin(h) { this.c.set(h); return [this.c.r, this.c.g, this.c.b]; }
    get(key, kind, seed, o) {
      let m = this.M.get(key); if (m) { m.seen = this.tick; return m; } if (this.M.size >= 400) return null; const L = this.look(kind, seed, o || {});
      m = { L, top: this.lin(L.top), bot: this.lin(L.bot), skin: this.lin(L.skin), hair: this.lin(L.hair), x: 0, y: 0, z: 0, h: 0, ph: seed % 7, pose: 0, mo: 0, s: L.s, seen: this.tick, fresh: 1, key, kind, seed }; this.M.set(key, m); return m;
    }
    // move a figure toward where it should be, walking if it is far
    put(m, x, y, z, h, pose, dt, o) {
      o = o || {}; if (m.fresh || o.snap) { m.x = x; m.y = y; m.z = z; m.h = h; m.fresh = 0; }
      const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz), far = Math.abs(y - m.y) > 1.4 && !o.ride, sp = (o.sp || 3.4) * dt; let walk = 0;
      if (far || d > 9) { m.x = x; m.z = z; m.y = y; } else if (d > 0.001) { const k = Math.min(1, Math.max(sp, d * (o.tight ? 1 : 0.12)) / d); m.x += dx * k; m.z += dz * k; walk = d > 0.06 ? 1 : 0; }
      m.y += (y - m.y) * Math.min(1, dt * 9 + (o.ride ? 1 : 0)); let th = walk && !o.keep ? Math.atan2(dx, dz) : h; if (o.mv) { walk = 1; th = h; }
      let dh = th - m.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); m.h += dh * Math.min(1, dt * 11); m.pose = walk && d > 0.12 || o.mv ? 1 : pose; m.mo += ((walk ? 1 : 0) - m.mo) * Math.min(1, dt * 9); m.ph += dt * (m.pose === 1 ? 9.5 : m.pose === 7 ? 13 : m.pose === 5 ? 5 : 3.2); m.vis = o.hide ? 0 : 1; m.bits = (m.L.f & ~(o.off || 0)) | (o.on || 0); if (o.acc) m.acc = o.acc;
    }
    begin() { this.tick = (this.tick || 0) + 1; }
    end() { // forget who left, then upload only the people on screen
      const A = this.A, p = A.iPos.array, a = A.iAnim.array, c = A.iAcc.array, F = this.frus, S = this.ball; let n = 0; if (this.cam) F.setFromProjectionMatrix(this.pm.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse));
      for (const [k, m] of this.M) {
        if (m.seen !== this.tick) { this.M.delete(k); continue; } if (!m.vis || n >= MAX) continue; S.center.set(m.x, m.y + 0.8, m.z); if (this.cam && !F.intersectsSphere(S)) continue;
        const i = n * 4, q = n * 3; p[i] = m.x; p[i + 1] = m.y; p[i + 2] = m.z; p[i + 3] = m.h; a[i] = m.ph; a[i + 1] = m.pose; a[i + 2] = m.mo; a[i + 3] = m.s; const ac = m.acc || m.L.acc; if (m._ac !== ac) { m._ac = ac; m.rgb = this.lin(ac); } c[i] = m.bits; c[i + 1] = m.rgb[0]; c[i + 2] = m.rgb[1]; c[i + 3] = m.rgb[2];
        A.iTop.array.set(m.top, q); A.iBot.array.set(m.bot, q); A.iSkin.array.set(m.skin, q); A.iHair.array.set(m.hair, q); n++;
      }
      for (const k in A) A[k].needsUpdate = true; for (const g of this.geos) g.instanceCount = n; this.sgeo.instanceCount = n; this.mesh.geometry = this.geos[this.low ? 1 : 0];
    }

    /* ---- place everyone according to the sim ---- */
    update(sim, dt) {
      const S = sim.S, V = HS.VSPOT, R = HS.ROOMS, h = sim.hour; this.begin(); this.t = (this.t || 0) + dt;
      const seatAt = (t, i, k) => { const s = HS.SPOTS[t], c = s.tables[i], r = s.seat, o = [[-r, 0, 1.57], [r, 0, -1.57], [0, -r, 0], [0, r * 0.95, 3.14]][k % 4]; return [c[0] + o[0], c[1] + o[1], o[2]]; };
      for (const p of S.parties) {
        const lead = [p.x, p.y || p.f * FH, p.z], r = p.room && sim.R.get(p.room), ox = r ? (r.c - 0.5) * SW : 0, oy = r ? r.f * FH : 0; let prev = null; const slot = Math.floor(this.t / 9 + p.seed % 9);
        for (let k = 0; k < p.n; k++) {
          const kid = p.seg === 'fam' && k > 1, fem = kid ? undefined : p.n > 1 ? (k + p.seed) % 2 === 0 : undefined, m = this.get('p' + p.id + '_' + k, kid ? 'kid' : p.vip ? 'vip' : p.seg, p.seed + k * 17, { fem }); if (!m) continue;
          if (p.hid) { this.put(m, lead[0], 0, lead[2], 0, 0, dt, { hide: 1, snap: 1 }); continue; }
          const bag = (p.bag ? (m.L.f & 64 || p.seg === 'back' ? 64 : k === 0 || k === 1 && p.n < 3 ? 32 : 0) : 0), o = { off: 64 | 32, on: p.bell && p.st === 'go' && p.then === 'room' ? bag & 64 : bag, acc: p.seg === 'back' ? m.L.acc : m.L.f & 2 ? m.L.acc : m.L.bag || m.L.acc };
          let x, y, z, d, pose = 0;
          if (p.st === 'room' && r) {
            const v = V[r.t]; y = oy; const pl = (s, q) => { x = ox + s[0]; z = s[1]; d = s[2] || 0; pose = q; };
            if (p.act === 'sleep') { const s = v.sleep[k % v.sleep.length]; x = ox + s[0]; z = s[1]; d = 0; pose = 4; y = oy + (s[0] > 3.6 && r.t === 'dlx' || s[0] < 3.6 && (r.t === 'suite' || r.t === 'royal') ? 0.4 : 0.44); }
            else { const n1 = v.sit.length, q = (slot * 3 + k + p.seed) % (n1 + v.stand.length); if (v.bath && k === 1 && (slot + p.seed) % 3 === 0) { const s = v.bath[0]; x = ox + s[0]; z = s[1]; y = oy + 0.12; d = 0.3; pose = 2; } else if (q < n1) { const s = v.sit[q]; x = ox + s[0]; y = oy + s[1]; z = s[2]; d = s[3]; pose = 2; } else pl(v.stand[q - n1], 0); }
          } else if (p.st === 'eat' && p.seat) {
            if (p.seat.k === 'bar') { const c = HS.roofSpot('bar', p.seat.i, S.half), q = [[-0.55, 0, 1.57], [0.55, 0, -1.57], [0, -0.55, 0], [0.2, 0.6, 3.14]][k % 4]; x = c[0] + q[0]; y = S.floors * FH + 0.04; z = c[1] + q[1]; d = q[2]; pose = 2; }
            else { const m2 = sim.R.get(p.seat.r); if (m2) { const s = seatAt(m2.t, p.seat.i, k); x = (m2.c - 0.5) * SW + s[0]; y = m2.f * FH + (m2.t === 'cafe' && m2.lv === 1 ? 0.03 : 0.02); z = s[1]; d = s[2]; pose = 2; } }
          } else if (p.st === 'fun' && p.seat) {
            const sk = p.seat.k; if (sk === 'pool') { const q = HS.roofSpot('pool', (p.seat.i + (k ? 0 : 0)) % 4, S.half); y = S.floors * FH + 0.42; if (p.seat.i < 2) { x = q[0] + Math.sin(this.t * 0.35 + k * 2 + p.seed) * 0.8 + k * 0.35; z = q[1] + Math.cos(this.t * 0.28 + k) * 0.35; d = this.t * 0.35 + k; pose = 8; } else { x = q[0] + (k ? 0.5 + k * 0.3 : 0); z = q[1] + (k ? 0.5 : 0.1); y = S.floors * FH + (k ? 0 : 0.12); d = 0; pose = k ? 0 : 3; } }
            else { const m2 = sim.R.get(p.seat.r); if (m2) { const s = HS.SPOTS[sk].seats[(p.seat.i + k) % HS.SPOTS[sk].seats.length], free = !m2.us || !m2.us[(p.seat.i + k) % m2.us.length] || k === 0; x = (m2.c - 0.5) * SW + s[0] + (free ? 0 : 0.5); y = m2.f * FH; z = s[1] + (free ? 0 : 0.5); pose = { run: 7, work: 6, lie: 3, dance: 5, stand: 0 }[s[2]]; if (k && sk === 'spa' && !free) pose = 0; d = 0; if (pose === 3) { y += 0.55; z += 0.2; } if (pose === 7) { y += 0.17; z -= 0.02; } } }
          }
          if (x === undefined) { // walking, waiting, riding: followers trail the leader
            const ride = p.lw === 2; if (k === 0) { this.put(m, lead[0] + (ride ? -0.22 : 0), lead[1], lead[2], p.dir || 0, 0, dt, Object.assign(o, { tight: 1, ride, mv: p.mv && !ride ? 1 : 0 })); }
            else if (ride) this.put(m, lead[0] + [0, 0.24, -0.05, 0.3][k], lead[1], lead[2] + [0, -0.12, -0.42, 0.3][k], 0, 0, dt, Object.assign(o, { ride: 1, snap: Math.abs(m.y - lead[1]) > 1.2 || 0 }));
            else { const q = prev, dx = q.x - m.x, dz = q.z - m.z, dd = Math.hypot(dx, dz), gap = 0.52, still = !p.mv; let tx = m.x, tz = m.z; if (dd > gap) { tx = q.x - dx / dd * gap; tz = q.z - dz / dd * gap; } if (still && p.st === 'lob') { tx = lead[0] + k * 0.5 - 0.2; tz = lead[2] + 0.25; } const moved = Math.hypot(tx - m.x, tz - m.z) > 0.01; this.put(m, tx, Math.abs(q.y - m.y) > 0.02 && dd < 1.6 ? q.y : lead[1], tz, moved ? Math.atan2(dx, dz) : p.dir || 0, 0, dt, Object.assign(o, { tight: 1, mv: moved && p.mv ? 1 : 0, snap: dd > 6 })); }
          } else this.put(m, x, y, z, d, pose, dt, Object.assign(o, { on: 0, sp: 2.6 }));
          prev = m;
        }
      }
      for (const s of S.staff.concat(S.insp ? [S.insp.a] : [])) {
        const m = this.get('s' + s.id, s.role, s.seed || 5, { fem: s.fem }); if (!m) continue; const ride = s.lw === 2, busy = s.work && !s.mv; let x = s.x, z = s.z, d = s.dir || 0; if (busy && s.task && (s.task.k === 'clean' || s.task.k === 'fresh')) { x += Math.sin(this.t * 0.9 + s.id) * 0.75; z += Math.cos(this.t * 0.7 + s.id) * 0.5; d = this.t * 0.9; } else if (busy && s.role === 'fix') d = Math.PI;
        this.put(m, x + (ride ? 0.25 : 0), s.y || s.f * FH, z - (ride ? 0.2 : 0), d, busy ? 6 : 0, dt, { tight: 1, ride, mv: s.mv && !ride ? 1 : 0, off: 128 | 32, on: (s.tray ? 128 : 0) | (s.bag ? 32 : 0) | (s.role === 'insp' ? 32 : 0), acc: s.bag ? '#7d1f33' : m.L.acc });
      }
      for (const r of S.rooms) if (r.bl) for (let k = 0; k < Math.min(3, r.w + 1); k++) { // builders
        const m = this.get('m' + r.id + '_' + k, 'mason', r.id * 7 + k * 3), x = (r.c - 0.5) * SW + 0.75 + (k + 0.5) * (r.w * SW - 1.5) / Math.min(3, r.w + 1), up = !r.was && k % 2; if (m) this.put(m, x + Math.sin(this.t * 0.5 + k * 2) * 0.25, r.f * FH + (up ? 1.31 : 0), r.was ? -1.9 : up ? -1.4 : -0.95, Math.PI + Math.sin(this.t * 0.4 + k) * 0.5, 6, dt, { snap: m.fresh, keep: 1 });
      }
      if (S.wed && S.wed.st === 'live') this.wedding(sim, dt);
      if (S.conf && h > 9 && h < 17.5) { const c = sim.best('conf'); if (c) V.conf.sit.forEach((s, i) => { const m = this.get('c' + i, 'biz', 300 + i * 7); if (m) this.put(m, (c.c - 0.5) * SW + s[0], c.f * FH + s[1], s[2], s[3], 2, dt, { snap: m.fresh }); }); }
      for (const e of this.extra) e(sim, dt, this); this.end();
    }
    wedding(sim, dt) {
      const S = sim.S, b = sim.best('banq'); if (!b) return; const ox = (b.c - 0.5) * SW, y = b.f * FH, V = HS.VSPOT.banq;
      V.dance.forEach((s, i) => { const m = this.get('wd' + i, 'wed', 500 + i * 13); if (m) this.put(m, ox + s[0] + Math.sin(this.t * 0.6 + i) * 0.35, y, s[1] + Math.cos(this.t * 0.5 + i * 2) * 0.3, Math.sin(this.t * 0.8 + i) * 2, 5, dt, { snap: m.fresh, keep: 1 }); });
      V.sit.forEach((s, i) => { const m = this.get('ws' + i, 'wed', 700 + i * 11); if (m) this.put(m, ox + s[0], y + s[1], s[2], s[3], 2, dt, { snap: m.fresh }); });
      ['groom', 'bride'].forEach((k, i) => { const s = V.couple[i], m = this.get('w' + k, k, 31 + i, { fem: i }); if (m) this.put(m, ox + s[0], y + s[1] - 0.36, s[2], s[3], 2, dt, { snap: m.fresh }); });
    }
    screenOf(cam, w, hh, fn) { const v = new T.Vector3(); for (const m of this.M.values()) { if (!m.vis) continue; v.set(m.x, m.y + 0.8, m.z).project(cam); fn(m, (v.x + 1) / 2 * w, (1 - v.y) / 2 * hh); } }
  }
  HS.People = People;
})();
