// ---------- small helpers ----------
const $ = id => document.getElementById(id), TAU = Math.PI * 2, { G, dims, fly, dropOffset } = Phys;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapTo = (v, n) => v - n * Math.floor(v / n + .5);
const hs = (x, y, k) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(k, 1103515245)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wr = (i, n) => { const h = n >> 1; i = (i + h) % n; if (i < 0) i += n; return i - h; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;

// ---------- station state ----------
const DMIN = 120, DMAX = 2e6, SPOKES = 6;
const st = { D: 450, x: 1, view: 'foot', night: 0, nightTo: 0, ear: false, still: calm, throwV: 12 };
const me = { S: 0, h: 0, z: 0, vs: 0, vh: 0, vz: 0, air: false, yaw: .1, pitch: .1 };
const orb = { az: 0, el: .42, d: 2.35 };
let R, w, C, dm, K = [], RV = {}, HOME = {}, geoDirty = true, instDirty = true, spin = 0, time = 0;

function setRing() {
  R = st.D / 2; C = TAU * R; w = st.x * Math.sqrt(G / R); dm = dims(R);
  const { W, H } = dm, tgt = [2.2 * W, clamp(.7 * W, 25, 2500), clamp(.2 * W, 12, 400), clamp(.06 * W, 5, 60), 6, .6, clamp(.4 * W, 13, 28), clamp(.12 * W, 4.2, 7), clamp(.25 * W, 14, 160), clamp(.5 * H, 6, 500)];
  K = tgt.map(l => { const N = Math.max(3, Math.round(C / l)); return { N, l: C / N }; });
  RV = { k1: Math.max(1, Math.round(C / (7 * W))), k2: Math.max(2, Math.round(C / (2.6 * W))), a: -Math.PI / 2, b: -.6, rw: clamp(.045 * W, 1.3, 260), po: clamp(.06 * W, 1.8, 8), ph: clamp(.03 * W, .9, 2.2) };
  HOME = { r: 50 + .5 * W, pr: clamp(.13 * W, 3.6, 9), lake: ss(300, 1500, W) };
  HOME.go = dm.rs * 1.5 + 4; HOME.S = HOME.go + clamp(.5 * W, 14, 24); HOME.z = pathZ(HOME.S) + HOME.pr + RV.ph + 1.2;
  geoDirty = instDirty = true; lotCache.clear();
}
// ---------- the land, in step with the shader ----------
const lotCache = new Map();
function vn(k, S, z, sd) {
  const { l, N } = K[k], x = S / l, y = z / l, i = Math.floor(x), j = Math.floor(y), a = wr(i, N), b = wr(i + 1, N), q = k * 7 + sd;
  let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  return mix(mix(hs(a, j, q), hs(b, j, q), f), mix(hs(a, j + 1, q), hs(b, j + 1, q), f), g);
}
const home = S => { const a = wrapTo(S, C) / HOME.r; return Math.exp(-a * a); };
function riverLine(S) { const p = RV.a + RV.k1 * S / R, q = RV.b + RV.k2 * S / R, W = dm.W, m = W * (.2 * Math.cos(p) * RV.k1 + .07 * Math.cos(q) * RV.k2) / R; return { c: W * (.2 * Math.sin(p) + .07 * Math.sin(q)), n: Math.sqrt(1 + m * m), rw: RV.rw * (1 + .3 * Math.sin(q + 1)) }; }
function river(S, z) { const r = riverLine(S); let d = Math.abs(z - r.c) / r.n - r.rw; if (HOME.lake > 0) d = Math.min(d, (vn(0, S, z, 3) + home(S) - .26 * HOME.lake) * K[0].l * .5); return d; }
function pathZ(S, side = 1) { const r = riverLine(S); return r.c + side * (r.rw + RV.po) * r.n; }
const town = (S, z) => vn(1, S, z, 0) * .65 + vn(0, S, z, 0) * .35 + home(S) * .2;
const roofAt = z => dm.Hw + (dm.H - dm.Hw) * Math.pow(Math.max(0, 1 - (2 * z / dm.W) ** 2), .35);
const spokeNear = (S, z, m) => Math.abs(wrapTo(S, C / SPOKES)) < dm.rs + m && Math.abs(z) < dm.rs + m;
function lot(i, j) {
  const l = K[6].l; i = wr(i, K[6].N); const key = i * 8192 + j; if (lotCache.has(key)) return lotCache.get(key);
  const S = (i + .5) * l, z = (j + .5) * l; let o = null;
  if (Math.abs(z) + l * .36 <= dm.W / 2 - .8) {
    const T = town(S, z);
    if (hs(i, j, 61) <= ss(.5, .68, T) - 1e-6 && river(S, z) >= RV.po + RV.ph + l * .36 + .5 && Math.hypot(wrapTo(S - HOME.S, C), z - HOME.z) >= HOME.pr + l * .5 && !spokeNear(S, z, l * .5)) {
      const hx = l * (.22 + .13 * hs(i, j, 62)), hz = l * (.22 + .13 * hs(i, j, 63)), g = hs(i, j, 64), core = ss(.62, .85, T), room = roofAt(Math.abs(z) + hz) - 1;
      const pitched = g < .3 || g > .86, K1 = Math.min(dm.H * .5 / 3.1, 46);
      let fl = 1 + Math.floor(hs(i, j, 65) * (l > 20 ? 3.4 : 2.2) + core * core * hs(i, j, 66) * K1 * (pitched ? .15 : 1)), h = fl * 3.1 + .4, rf = pitched ? hz * .75 : 0;
      while (h + rf > room && h > 4) h -= 3.1; if (h + rf > room) rf = 0;
      if (h < room) o = { S, z, hx, hz, h, rf, g };
    }
  }
  if (lotCache.size > 60000) lotCache.clear(); lotCache.set(key, o); return o;
}
const lotAt = (S, z) => lot(Math.floor(S / K[6].l), Math.floor(z / K[6].l));
const inLot = (S, z, m) => { const o = lotAt(S, z); return o && Math.abs(wrapTo(S - o.S, C)) < o.hx + m && Math.abs(z - o.z) < o.hz + m; };
function woods(S, z) { return ss(.46, .72, vn(2, S, z, 0) * .62 + (1 - vn(1, S, z, 0)) * .38) * (1 - ss(.5, .68, town(S, z)) * .75) + .05; }
function treeAt(i, j) {
  const l = K[7].l; i = wr(i, K[7].N); const h = hs(i, j, 71), S = (i + .5 - (hs(i, j, 72) - .5) * .7) * l, z = (j + .5 - (hs(i, j, 73) - .5) * .7) * l;
  if (h > .95 || Math.abs(z) > dm.W / 2 - 1.6 || h > woods(S, z)) return null;
  const d = river(S, z); if (d < .7 || Math.abs(d - RV.po) < RV.ph + 1.1) return null;
  if (Math.hypot(wrapTo(S - HOME.S, C), z - HOME.z) < HOME.pr + 1.5 || spokeNear(S, z, 2.5) || inLot(S, z, 1.7)) return null;
  const L = K[6].l, u = S / L, v = z / L, hw = L * .085 + 1;
  if (ss(.5, .68, town(S, z)) > .1) { const a = Math.round(u), b = Math.round(v); if (!(a & 1) && Math.abs(u - a) * L < hw || !(b & 1) && Math.abs(v - b) * L < hw) return null; }
  const ht = Math.min(4.2 + 5.6 * hs(i, j, 74), roofAt(Math.abs(z) + 1.5) - .6, dm.H * .55); if (ht < 2) return null;
  return { S, z, h: ht, g: hs(i, j, 75), w: ht * (.27 + .13 * hs(i, j, 76)) };
}

// ---------- WebGL ----------
const cv = $('c'), gl = cv.getContext('webgl2', { antialias: true, stencil: true, alpha: false, powerPreference: 'high-performance' });
if (!gl) { $('nogl').hidden = false; throw new Error('WebGL2 is not available'); }
function prog(vs, fs, attrs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) + '\n' + (s.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n')).slice(0, 200)); gl.attachShader(p, h); }
  attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const q = gl.getActiveUniform(p, i), n = q.name.replace('[0]', ''); u[n] = [gl.getUniformLocation(p, q.name), q.type]; }
  return { p, u };
}
const SET = { [gl.FLOAT]: (l, v) => gl.uniform1f(l, v), [gl.FLOAT_VEC2]: (l, v) => gl.uniform2fv(l, v), [gl.FLOAT_VEC3]: (l, v) => gl.uniform3fv(l, v), [gl.FLOAT_VEC4]: (l, v) => gl.uniform4fv(l, v), [gl.FLOAT_MAT3]: (l, v) => gl.uniformMatrix3fv(l, false, v), [gl.FLOAT_MAT4]: (l, v) => gl.uniformMatrix4fv(l, false, v), [gl.INT_VEC2]: (l, v) => gl.uniform2iv(l, v), [gl.SAMPLER_2D]: (l, v) => gl.uniform1i(l, v) };
let UN = {};
function use(P, extra) { gl.useProgram(P.p); for (const n in P.u) { const v = extra && n in extra ? extra[n] : UN[n]; if (v !== undefined) SET[P.u[n][1]](P.u[n][0], v); } }
// vertex array from [buffer, stride, [[loc,size,offset],...], perInstance]
function vao(parts, idx) { const a = gl.createVertexArray(); gl.bindVertexArray(a); for (const [b, stride, at, inst] of parts) { gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const [l, n, o] of at) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride * 4, o * 4); if (inst) gl.vertexAttribDivisor(l, 1); } } if (idx) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx); gl.bindVertexArray(null); return a; }
const buf = (d, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (d) gl.bufferData(gl.ARRAY_BUFFER, d, u); return b; };
const fill = (b, d) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); };

const PR = {
  sky: prog(SKY_VS, SKY_FS, ['aP']), ground: prog(SHEET_VS, GROUND_FS, ['aQ', 'aN']), cloud: prog(SHEET_VS, CLOUD_FS, ['aQ', 'aN']), glass: prog(SHEET_VS, GLASS_FS, ['aQ', 'aN']), hull: prog(SHEET_VS, HULL_FS, ['aQ', 'aN']),
  spoke: prog(SPOKE_VS, SPOKE_FS, ['aP', 'iS']), bld: prog(bldVS(0), BLD_FS, ['aP', 'iA', 'iB']), bldS: prog(bldVS(1), SHADOW_FS, ['aP', 'iA', 'iB']),
  tree: prog(treeVS(0), TREE_FS, ['aP', 'aN', 'iA', 'iW']), treeS: prog(treeVS(1), SHADOW_FS, ['aP', 'aN', 'iA', 'iW']),
  prop: prog(propVS(0), PROP_FS, ['aP', 'aN', 'aC', 'aM', 'iA', 'iB', 'iC']), propS: prog(propVS(1), SHADOW_FS, ['aP', 'aN', 'aC', 'aM', 'iA', 'iB', 'iC']),
  rib: prog(RIB_VS, RIB_FS, ['aP', 'aC']), dot: prog(DOT_VS, DOT_FS, ['aP'])
};
const skyVAO = vao([[buf(new Float32Array([-1, -1, 3, -1, -1, 3])), 2, [[0, 2, 0]]]]);
{ // paint the planet once
  const t = gl.createTexture(), f = gl.createFramebuffer(), P = prog(SKY_VS, PLANET_FS, ['aP']), A = 2048, B = 1024;
  gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, A, B); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, A, B); gl.useProgram(P.p); gl.bindVertexArray(skyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f);
}

// ---------- meshes ----------
// Sheets: a cross-section swept round the ring. Slices are finest at your feet and coarser as they climb away.
const sheetB = buf(), sheetI = gl.createBuffer(), sheetV = vao([[sheetB, 6, [[0, 3, 0], [1, 3, 3]]]], sheetI); let sheets = {};
function buildSheets() {
  const a = [0]; let t = 0; while (t < Math.PI) { const d = 2 * R * Math.sin(t / 2); t = Math.min(Math.PI, t + Math.min(Math.sqrt(8 * R * (.002 + d * 1.6e-4)) / R, .05)); a.push(t); }
  const ang = [...a.slice(1).reverse().map(v => -v), ...a], n = ang.length, { W, H, Hw, T, rh, Lh } = dm, h2 = W / 2, tk = T * .5, seg = (p, q, m, nh, nz) => { const o = [], L = Math.hypot(p[0] - q[0], p[1] - q[1]); for (let i = 0; i <= m; i++)o.push([mix(p[0], q[0], i / m), mix(p[1], q[1], i / m), L * i / m, nh, nz]); return o; };
  const can = []; let u = 0, ph, pz; for (let i = 0; i <= 28; i++) { const f = Math.PI * i / 28, z = -h2 * Math.cos(f), h = Hw + (H - Hw) * Math.pow(Math.sin(f) + 1e-9, .7); if (i) u += Math.hypot(h - ph, z - pz); can.push([h, z, u, 0, 0]); ph = h; pz = z; }
  can.forEach((p, i) => { const q = can[Math.max(0, i - 1)], r = can[Math.min(28, i + 1)], dh = r[0] - q[0], dz = r[1] - q[1], l = Math.hypot(dh, dz); p[3] = dz / l; p[4] = -dh / l; }); sheets.panel = 6 / u;
  const top = R - rh, def = { ground: [seg([0, -h2], [0, h2], 10, 1, 0)], canopy: [can], hull: [seg([0, -h2], [Hw, -h2], 1, 0, 1), seg([Hw, -h2], [Hw, -h2 - tk], 1, 1, 0), seg([Hw, -h2 - tk], [-T, -h2 - tk], 2, 0, -1), seg([-T, -h2 - tk], [-T, h2 + tk], 6, -1, 0), seg([-T, h2 + tk], [Hw, h2 + tk], 2, 0, 1), seg([Hw, h2 + tk], [Hw, h2], 1, 1, 0), seg([Hw, h2], [0, h2], 1, 0, -1), ...[-1, 1].flatMap(s => [seg([top, s * Lh], [R - rh * .38, s * Lh], 1, 0, s), seg([top, s * Lh], [top - rh * .12, s * Lh], 1, 0, s), seg([top - rh * .12, s * Lh], [top - rh * .12, s * Lh * .86], 1, -1, 0), seg([R - rh * .38, s * Lh], [R - rh * .38, s * Lh * 1.9], 3, -1, 0), seg([R - rh * .38, s * Lh * 1.9], [R, s * Lh * 1.9], 1, 0, s)])], hub: [seg([top, -Lh], [top, Lh], 8, -1, 0)] };
  const V = [], I = []; let base = 0;
  for (const k in def) { const start = I.length; for (const L of def[k]) { const m = L.length; for (const g of ang) for (const p of L) V.push(g * R, p[0], p[1], p[2], p[3], p[4]);
      const order = [...Array(n - 1).keys()].sort((x, y) => Math.abs(ang[y] + ang[y + 1]) - Math.abs(ang[x] + ang[x + 1]));
      for (const i of order) for (let j = 0; j < m - 1; j++) { const q = base + i * m + j; I.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); } base += n * m; } sheets[k] = [start, I.length - start]; }
  fill(sheetB, new Float32Array(V)); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sheetI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I), gl.DYNAMIC_DRAW);
}
// spokes
const spB = [], N1 = 20; for (let i = 0; i < N1; i++) for (const [p, q] of [[0, .24], [.24, .4], [.4, 1]]) { const a = i / N1 * TAU, b = (i + 1) / N1 * TAU; spB.push(a, p, b, p, a, q, b, p, b, q, a, q); }
const spI = buf(), spV = vao([[buf(new Float32Array(spB)), 2, [[0, 2, 0]]], [spI, 1, [[1, 1, 0]], 1]]);
// building: walls, gables and a ridge (y: 0 ground, 1 eaves, 2 ridge)
const bx = (() => { const v = [], q = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d), A = [-1, 0, -1], B = [1, 0, -1], c = [1, 0, 1], D = [-1, 0, 1], up = p => [p[0], 1, p[2]], r0 = [-1, 2, 0], r1 = [1, 2, 0]; q(A, B, up(B), up(A)); q(B, c, up(c), up(B)); q(c, D, up(D), up(c)); q(D, A, up(A), up(D)); q(up(A), up(B), r1, r0); q(up(D), up(c), r1, r0); v.push(...up(A), ...up(D), ...r0, ...up(B), ...up(c), ...r1); return new Float32Array(v); })();
const bldI = buf(), bldV = vao([[buf(bx), 3, [[0, 3, 0]]], [bldI, 8, [[1, 4, 0], [2, 4, 4]], 1]]); let nB = 0;
// trees
function ico(sub) {
  const t = (1 + Math.sqrt(5)) / 2; let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => v.map(x => x / Math.hypot(1, t))), F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let s = 0; s < sub; s++) { const m = {}, mid = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (!(k in m)) { const p = V[a].map((x, i) => x + V[b][i]), l = Math.hypot(...p); m[k] = V.push(p.map(x => x / l)) - 1; } return m[k]; }; F = F.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); } return { V, F };
}
const blob = (sub, cx, cy, cz, r, bump) => { const { V, F } = ico(sub), P = V.map((v, i) => { const k = r * (1 + bump * (hs(i, 7, 5) - .5)); return [v[0] * k + cx, v[1] * k + cy, v[2] * k + cz]; }), o = []; for (const f of F) for (const i of f) o.push(...P[i], 0, ...V[i]); return o; };
const trunk = () => { const o = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = (i + 1) / 6 * TAU, p = [Math.cos(a), Math.sin(a)], q = [Math.cos(b), Math.sin(b)], v = (c, y) => o.push(c[0], y, c[1], 1, c[0], 0, c[1]); v(p, 0); v(q, 0); v(p, 1); v(q, 0); v(q, 1); v(p, 1); } return o; };
const treeN = new Float32Array([...blob(2, 0, .05, 0, .86, .34), ...blob(1, .5, -.35, .25, .52, .3), ...blob(1, -.45, -.25, -.35, .55, .3), ...trunk()]), treeM = new Float32Array([...blob(1, 0, 0, 0, 1, .3), ...trunk().slice(0, 18 * 7)]), treeF = new Float32Array(blob(0, 0, 0, 0, 1.06, .16));
const trNI = buf(), trMI = buf(), trFI = buf(), tv = (m, i) => ({ n: m.length / 7, v: vao([[buf(m), 7, [[0, 4, 0], [1, 3, 4]]], [i, 5, [[2, 4, 0], [3, 1, 4]], 1]]) }), trN = tv(treeN, trNI), trM = tv(treeM, trMI), trF = tv(treeF, trFI), trNS = tv(treeM, trNI); // near trees cast a simpler shadow
let nTN = 0, nTM = 0, nTF = 0;
// props, turned on a lathe: [radius, height] profiles
function lathe(prof, sides, col, { m = [0, 0], at = [0, 0, 0] } = {}) { const o = []; for (let j = 0; j < prof.length - 1; j++) { const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / l, ny = (r0 - r1) / l; for (let i = 0; i < sides; i++) { const a = i / sides * TAU, b = (i + 1) / sides * TAU, v = (r, y, t) => o.push(r * Math.cos(t) + at[0], y + at[1], r * Math.sin(t) + at[2], nr * Math.cos(t), ny, nr * Math.sin(t), ...col, ...m); v(r0, y0, a); v(r0, y0, b); v(r1, y1, a); v(r0, y0, b); v(r1, y1, b); v(r1, y1, a); } } return o; }
const ball = (r, y, n = 7) => Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * i / n; return [r * Math.cos(a), y + r * Math.sin(a)]; });
const skin = [.42, .26, .18], dark = [.06, .07, .10], stone = [.52, .47, .40];
const PM = {
  person: [...[-1, 1].flatMap(s => [...lathe([[.055, 0], [.07, .45], [.085, .88]], 8, dark, { m: [s * .9, 0], at: [0, 0, s * .095] }), ...lathe([[.04, .78], [.05, 1.1], [.06, 1.42]], 7, skin, { m: [-s * 1.42, 1], at: [0, 0, s * .245] })]), ...lathe([[.13, .82], [.155, 1.0], [.185, 1.3], [.15, 1.43], [.06, 1.47], [.055, 1.52]], 10, skin, { m: [0, 1] }), ...lathe(ball(.112, 1.62), 10, skin), ...lathe([[.122, 1.60], [.125, 1.68], [.08, 1.745], [0, 1.755]], 10, [.05, .035, .025])],
  lamp: [...lathe([[.09, 0], [.05, .25], [.04, 3.1]], 8, [.12, .13, .14]), ...lathe(ball(.17, 3.25), 10, [1, 1, 1], { m: [0, 2] })],
  basin: [...lathe([[9.2, 0], [9.2, 1.1], [8.2, 1.1], [8.2, .75]], 40, stone), ...lathe([[8.3, .8], [0, .8]], 40, [.05, .16, .18]), ...lathe([[1.6, .7], [1.1, 1.6], [1.5, 2.1], [0, 2.1]], 16, stone)],
  bench: [...[-.7, .7].flatMap(x => lathe([[.07, 0], [.07, .45]], 6, dark, { at: [x, 0, 0] })), ...[-.75, -.45, -.15, .15, .45, .75].flatMap(x => lathe([[.24, .44], [.24, .5], [0, .5]], 8, [.36, .19, .10], { at: [x, 0, 0] }))],
  ball: lathe(ball(.16, 0, 10), 16, [.75, .03, .05], { m: [0, 0] }),
  tuft: (() => { const o = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .06 + .03 * i, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .16 + .16 * hs(i, 1, 1), c = [Math.cos(a * 1.7) * .018, Math.sin(a * 1.7) * .018], v = (X, Y, Z, k) => o.push(X, Y, Z, 0, 1, 0, .10 * k, .19 * k, .045 * k, 99, 1); v(x - c[0], 0, z - c[1], 1); v(x + c[0], 0, z + c[1], 1); v(x * 1.5, h, z * 1.5, 1); } return o; })()
};
const PV = {}; for (const k in PM) { const i = buf(); PV[k] = { n: PM[k].length / 11, i, c: 0, v: vao([[buf(new Float32Array(PM[k])), 11, [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 2, 9]]], [i, 10, [[4, 4, 0], [5, 3, 4], [6, 3, 7]], 1]]) }; }
const props = (k, list) => { PV[k].c = list.length; if (list.length) fill(PV[k].i, new Float32Array(list.flat())); };
const ribB = buf(), ribV = vao([[ribB, 7, [[0, 3, 0], [1, 4, 3]]]]), dotB = buf(), dotV = vao([[dotB, 3, [[0, 3, 0]]]]);

// ---------- planting: which trees, houses, lamps are close enough to draw as objects ----------
let gen = { S: 0, z: 0, h: 0, t: 0 }, tuftAt = { S: 1e9, z: 0 };
function plant(S0, z0, h0, out) {
  gen = { S: S0, z: z0, h: h0, t: performance.now() };
  const q = touch ? .6 : 1, half = C / 2, B = [], TN = [], TM = [], TF = [], W2 = dm.W / 2, { l } = K[6], rb = Math.min(half, out ? (C * dm.W / l / l < 16000 ? half : 0) : (900 + 900 * ss(200, 2000, dm.W)) * q + h0 * .8), rt = Math.min(half, out ? (C * dm.W / K[7].l ** 2 < 22000 ? half : 0) : h0 > 900 ? 0 : 480 * q);
  const span = (l, N, r) => { const a = Math.floor((S0 - r) / l), n = Math.min(N, Math.ceil(2 * r / l) + 1); return [a, a + n]; }, zspan = (l, r) => [Math.floor(Math.max(-W2, z0 - r) / l), Math.floor(Math.min(W2, z0 + r) / l)];
  if (rb > 0) { const [a, b] = span(l, K[6].N, rb), [c, d] = zspan(l, out ? 1e9 : rb); for (let i = a; i < b; i++)for (let j = c; j <= d; j++) { const o = lot(i, j), s = (i + .5) * l - S0; if (o) B.push(s, o.z, o.hx, o.hz, o.h, o.rf, o.g, 0); else if (l > 20 && Math.max(Math.abs(s), Math.abs((j + .5) * l - z0)) > rt) { const S = (i + .5) * l, z = (j + .5) * l; if (Math.abs(z) < W2 - 12 && woods(S, z) > .42 + .3 * hs(i, j, 91) && river(S, z) > 14) TF.push(s, z + (hs(i, j, 92) - .5) * 9, 9 + 3 * hs(i, j, 93), .3 + .6 * hs(i, j, 94), 13.5); } } }
  if (rt > 0) { const L = K[7].l, [a, b] = span(L, K[7].N, rt), [c, d] = zspan(L, out ? 1e9 : rt), nr = out ? 0 : 60 * q, mr = out ? 0 : 230 * q; for (let i = a; i < b; i++)for (let j = c; j <= d; j++) { const o = treeAt(i, j); if (!o) continue; const s = (i + .5) * L - S0 + wrapTo(o.S - (wr(i, K[7].N) + .5) * L, C); const far = Math.hypot(s, o.z - z0, h0); (far < nr ? TN : far < mr || R < 400 ? TM : TF).push(s, o.z, o.h, o.g, o.w); } }
  nB = B.length / 8; nTN = TN.length / 5; nTM = TM.length / 5; nTF = TF.length / 5; fill(trMI, new Float32Array(TM)); fill(bldI, new Float32Array(B)); fill(trNI, new Float32Array(TN)); fill(trFI, new Float32Array(TF));
  // lamps and benches along both riverside paths
  const lp = C / Math.round(C / 17), la = [], be = [], r = Math.min(half, 330); for (let i = Math.ceil((S0 - r) / lp); i < (S0 + r) / lp; i++) for (const sd of [-1, 1]) { const S = i * lp + 5 * sd, z = pathZ(S, sd) + sd * (RV.ph + .35); if (Math.abs(z) > W2 - .5) continue; if (Math.hypot(wrapTo(S - HOME.S, C), z - HOME.z) > HOME.pr + .3) la.push([S - S0, 0, z, 0, 0, 1, 0, 1, 1, 1]); if (i % 3 === 0) be.push([S + 4 - S0, 0, pathZ(S + 4, sd) + sd * (RV.ph + .5), 0, Math.atan2(pathZ(S + 5, sd) - pathZ(S + 3, sd), 2), 1, 0, 1, 1, 1]); }
  props('lamp', la); props('bench', be); const sc = HOME.pr / 9 * .5; props('basin', [[wrapTo(HOME.S - S0, C), 0, HOME.z, 0, 0, sc, 0, 1, 1, 1]]);
}
function tufts(S0, z0) { tuftAt = { S: S0, z: z0 }; const g = .75, o = [], n = 26; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const I = Math.floor(S0 / g) + i, J = Math.floor(z0 / g) + j, h = hs(I, J, 41), S = (I + h) * g, z = (J + hs(I, J, 42)) * g; if (i * i + j * j > n * n || Math.abs(z) > dm.W / 2 - .4) continue; const d = river(S, z); if (d < .1 || Math.abs(d - RV.po) < RV.ph + .1 || Math.hypot(wrapTo(S - HOME.S, C), z - HOME.z) < HOME.pr || inLot(S, z, 1.2)) continue; const f = hs(I, J, 43); o.push([S - gen.S, 0, z, 0, h * 6, .5 + .75 * hs(I, J, 44), 0, ...(f > .94 ? [.55, .42, .10] : f > .90 ? [.50, .46, .48] : [.058 + .05 * f, .108 + .045 * f, .028])]); } props('tuft', o); }
