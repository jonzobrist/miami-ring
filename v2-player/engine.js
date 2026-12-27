// ---------- small helpers ----------
const $ = id => document.getElementById(id), TAU = Math.PI * 2, { G, dims, fly, dropOffset } = Phys;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, fr = v => v - Math.floor(v);
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapTo = (v, n) => v - n * Math.floor(v / n + .5);
const hs = (x, y, k) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(k, 1103515245)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;

// ---------- the map of Miami ----------
// Metres north along the beach (m) and metres inland from the city's seaward edge (d).
const MAP = await (async () => { const s = atob($('map').textContent.trim()), a = Uint8Array.from(s, c => c.charCodeAt(0)); $('map').remove(); return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).json(); })();
const LT = 13800, DT = 6700, HEART = 2920; // HEART: Ocean Drive at 8th Street, where every ring starts
const dec = (a, i) => { const p = []; let x = 0, y = 0; for (; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; p.push([x / 10, y / 10]); } return p; };
const segD = (px, py, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = clamp(((px - a[0]) * x + (py - a[1]) * y) / (x * x + y * y || 1), 0, 1); return Math.hypot(px - a[0] - x * t, py - a[1] - y * t); };
const BLD = MAP.b.map((a, i) => { const p = dec(a, 2), S = p.map(q => q[0]), D = p.map(q => q[1]); return { h: a[0] / 10, st: a[1], p, s0: Math.min(...S), s1: Math.max(...S), d0: Math.min(...D), d1: Math.max(...D), g: hs(i, Math.round(p[0][0]), 3) }; });
const ROAD = MAP.r.map(a => { const p = dec(a, 3), L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { hw: a[0] / 10, fl: a[1], name: MAP.n[a[2]], p, L, len: L[L.length - 1] }; });
const gridKey = (i, j) => (i + 64) * 1024 + j + 64, bGrid = new Map(), rGrid = new Map(), BC = 40, RC = 60;
const put = (g, k, v) => { const a = g.get(k); a ? a.push(v) : g.set(k, [v]); };
BLD.forEach((b, n) => { for (let i = Math.floor((b.s0 - 1) / BC); i <= Math.floor((b.s1 + 1) / BC); i++) for (let j = Math.floor((b.d0 - 1) / BC); j <= Math.floor((b.d1 + 1) / BC); j++) put(bGrid, gridKey(i, j), n); });
ROAD.forEach((r, n) => { for (let k = 0; k < r.p.length - 1; k++) { const [a, b] = [r.p[k], r.p[k + 1]], m = 16; for (let i = Math.floor((Math.min(a[0], b[0]) - m) / RC); i <= Math.floor((Math.max(a[0], b[0]) + m) / RC); i++) for (let j = Math.floor((Math.min(a[1], b[1]) - m) / RC); j <= Math.floor((Math.max(a[1], b[1]) + m) / RC); j++) { const x0 = i * RC, y0 = j * RC; if (segD(x0 + RC / 2, y0 + RC / 2, a, b) < RC * .72 + m) put(rGrid, gridKey(i, j), [n, k]); } } });
const inPoly = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
function bAt(m, d, r) { const l = bGrid.get(gridKey(Math.floor(m / BC), Math.floor(d / BC))); if (l) for (const n of l) { const b = BLD[n]; if (m < b.s0 - r || m > b.s1 + r || d < b.d0 - r || d > b.d1 + r) continue; if (inPoly(b.p, m, d)) return b; if (r > 0) for (let i = 0, j = b.p.length - 1; i < b.p.length; j = i++) if (segD(m, d, b.p[i], b.p[j]) < r) return b; } return null; }
// distance in from the nearest kerb: positive on the road
function roadIn(m, d, not) { let v = -99; const l = rGrid.get(gridKey(Math.floor(m / RC), Math.floor(d / RC))); if (l) for (const [n, k] of l) { if (n === not) continue; const r = ROAD[n], e = r.hw - segD(m, d, r.p[k], r.p[k + 1]); if (e > v) v = e; } return v; }
function roadsNear(m, d) { const o = new Map(); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const l = rGrid.get(gridKey(Math.floor(m / RC) + i, Math.floor(d / RC) + j)); if (l) for (const [n, k] of l) { const r = ROAD[n]; if (!r.name) continue; const e = segD(m, d, r.p[k], r.p[k + 1]); if (!(o.get(r.name) < e)) o.set(r.name, e); } } return [...o].sort((a, b) => a[1] - b[1]); }
const roadAt = (r, l) => { let k = r.k || 0; if (r.L[k] > l) k = 0; while (k < r.L.length - 2 && r.L[k + 1] < l) k++; r.k = k; const a = r.p[k], b = r.p[k + 1], t = (l - r.L[k]) / (r.L[k + 1] - r.L[k] || 1), x = b[0] - a[0], y = b[1] - a[1], n = Math.hypot(x, y) || 1; return [a[0] + x * t, a[1] + y * t, x / n, y / n]; };
// Ocean Drive's centre line, one sample every 10 m, for the cruise and its traffic
const OD = (() => { const o = []; for (let m = 0; m <= LT; m += 10) { let best = null; if (m < MAP.o - 15) for (const r of ROAD) if (r.name === 'Ocean Drive') for (let k = 0; k < r.p.length - 1; k++) { const [a, b] = [r.p[k], r.p[k + 1]]; if ((a[0] - m) * (b[0] - m) <= 0 && a[0] !== b[0]) { const d = a[1] + (b[1] - a[1]) * (m - a[0]) / (b[0] - a[0]); if (best === null || Math.abs(d - 10) < Math.abs(best - 10)) best = d; } } o.push(best); } let last = 10; for (let i = 0; i < o.length; i++) if (o[i] === null) o[i] = last; else last = o[i]; const f = o.findIndex((v, i) => v !== 10); return o.map((_, i) => { let a = 0, n = 0; for (let k = -3; k <= 3; k++) { const v = o[clamp(i + k, 0, o.length - 1)]; a += v; n++; } return a / n; }); })();
const odAt = m => { const x = clamp(m / 10, 0, OD.length - 1.01), i = Math.floor(x); return mix(OD[i], OD[i + 1], x - i); };

// ---------- station state ----------
const DMIN = 120, DMAX = 2e6, SPOKES = 6;
const st = { D: 450, x: 1, view: 'foot', mood: 'sunset', lk: [0, 1, 0], ear: false, still: calm, vhs: false, throwV: 12 };
const me = { S: 0, h: 0, z: 0, vs: 0, vh: 0, vz: 0, air: false, yaw: .1, pitch: .1 };
const car = { v: 0, hd: 0, cruise: true, steer: 0, look: 0, lookP: 0 };
const orb = { az: 0, el: .40, d: 2.6 };
let R, w, C, dm, K = [], P, N, M0, SA, geoDirty = true, instDirty = true, spin = 0, time = 0;
function setRing() {
  R = st.D / 2; C = TAU * R; w = st.x * Math.sqrt(G / R); dm = dims(R);
  K = [clamp(2.2 * dm.W, 60, 14000), clamp(.5 * dm.W, 24, 90), 5, .7].map(l => { const n = Math.max(3, Math.round(C / l)); return { N: n, l: C / n }; });
  // small rings wrap one stretch of the beach; once a ring is longer than the map, the map repeats
  N = Math.max(1, Math.ceil(C / LT - 1e-9)); P = C / N; M0 = N > 1 ? 0 : clamp(HEART - P / 2, 0, LT - P); SA = HEART - M0; geoDirty = instDirty = true;
}
const mapOf = S => { const U = S + SA, c = Math.floor(U / P); return { m: M0 + U - c * P, c }; };
const dOf = z => dm.zB - z, zOf = d => dm.zB - d;
const roofAt = z => dm.Hw + (dm.H - dm.Hw) * Math.pow(Math.max(0, 1 - (2 * z / dm.W) ** 2), .35);
const spokeZ = () => dm.zB + dm.sand * .62;
const spokeNear = (S, z, m) => Math.abs(wrapTo(S, C / SPOKES)) < dm.rs * 1.5 + m && Math.abs(z - spokeZ()) < dm.rs * 1.5 + m;

// ---------- WebGL ----------
const cv = $('c'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { $('nogl').hidden = false; $('boot').hidden = true; throw new Error('WebGL2 is not available'); }
function prog(vs, fs, attrs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { const e = gl.getShaderInfoLog(h), n = +(e.match(/0:(\d+)/) || [])[1] || 1; throw new Error(e.slice(0, 400) + '\n' + s.split('\n').slice(n - 1, n).join('\n').slice(0, 300)); } gl.attachShader(p, h); }
  attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const q = gl.getActiveUniform(p, i), n = q.name.replace('[0]', ''); u[n] = [gl.getUniformLocation(p, q.name), q.type]; }
  return { p, u };
}
const SET = { [gl.FLOAT]: (l, v) => gl.uniform1f(l, v), [gl.FLOAT_VEC2]: (l, v) => gl.uniform2fv(l, v), [gl.FLOAT_VEC3]: (l, v) => gl.uniform3fv(l, v), [gl.FLOAT_VEC4]: (l, v) => gl.uniform4fv(l, v), [gl.FLOAT_MAT3]: (l, v) => gl.uniformMatrix3fv(l, false, v), [gl.FLOAT_MAT4]: (l, v) => gl.uniformMatrix4fv(l, false, v), [gl.INT_VEC2]: (l, v) => gl.uniform2iv(l, v), [gl.SAMPLER_2D]: (l, v) => gl.uniform1i(l, v) };
let UN = {};
function use(Q, extra) { gl.useProgram(Q.p); for (const n in Q.u) { const v = extra && n in extra ? extra[n] : UN[n]; if (v !== undefined) SET[Q.u[n][1]](Q.u[n][0], v); } }
function vao(parts, idx, first = 0) { const a = gl.createVertexArray(); gl.bindVertexArray(a); for (const [b, stride, at, inst] of parts) { gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const [l, n, o] of at) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride * 4, (o + (inst ? first * stride : 0)) * 4); if (inst) gl.vertexAttribDivisor(l, 1); } } if (idx) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx); gl.bindVertexArray(null); return a; }
const buf = (d, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (d) gl.bufferData(gl.ARRAY_BUFFER, d, u); return b; };
const fill = (b, d) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); };
// textures live on fixed units: 0 planet, 1-4 map, 5 neon names, 6 ship name, 7 scratch, 8 scratch
function tex(unit, a, b, { levels = 1, min = gl.LINEAR, wrapS = gl.CLAMP_TO_EDGE } = {}) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, a, b); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrapS], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return { t, unit, a, b, levels }; }
const target = (T, level = 0) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.t, level); return f; };
const bind = (unit, T) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, T.t); };

const PA = ['aP', 'aN', 'aC', 'aM', 'iA', 'iB', 'iC'];
const PR = {
  sky: prog(SKY_VS, SKY_FS, ['aP']), ground: prog(SHEET_VS, GROUND_FS, ['aQ', 'aN']), cloud: prog(SHEET_VS, CLOUD_FS, ['aQ', 'aN']), glass: prog(SHEET_VS, GLASS_FS, ['aQ', 'aN']), hull: prog(SHEET_VS, HULL_FS, ['aQ', 'aN']),
  spoke: prog(SPOKE_VS, SPOKE_FS, ['aP', 'iS']), wall: prog(wallVS(0), WALL_FS, ['aP', 'iA', 'iB', 'iC']), wallS: prog(wallVS(1), SHADOW_FS, ['aP', 'iA', 'iB', 'iC']), roof: prog(roofVS(0), ROOF_FS, ['aP', 'iA', 'iB', 'iC']), roofS: prog(roofVS(1), SHADOW_FS, ['aP', 'iA', 'iB', 'iC']),
  palm: prog(palmVS(0), PALM_FS, ['aP', 'aN', 'aU', 'iA', 'iW']), palmS: prog(palmVS(1), SHADOW_FS, ['aP', 'aN', 'aU', 'iA', 'iW']), tree: prog(treeVS(0), TREE_FS, ['aP', 'aN', 'iA', 'iW']), treeS: prog(treeVS(1), SHADOW_FS, ['aP', 'aN', 'iA', 'iW']),
  prop: prog(propVS(0), PROP_FS, PA), propS: prog(propVS(1), SHADOW_FS, PA), sign: prog(SIGN_VS, SIGN_FS, ['aP', 'iA', 'iB']), rib: prog(RIB_VS, RIB_FS, ['aP', 'aC']), dot: prog(DOT_VS, DOT_FS, ['aP']),
  seg: prog(SEG_VS, SEG_FS, ['aP', 'iA', 'iB']), poly: prog(POLY_VS, POLY_FS, ['aP', 'aC']), join: prog(SKY_VS, JOIN_FS, ['aP']), down: prog(SKY_VS, DOWN_FS, ['aP']), up: prog(SKY_VS, UP_FS, ['aP']), film: prog(SKY_VS, FILM_FS, ['aP'])
};
const skyVAO = vao([[buf(new Float32Array([-1, -1, 3, -1, -1, 3])), 2, [[0, 2, 0]]]]), full = () => { gl.bindVertexArray(skyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); };
const quadB = buf(new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1]));
{ // paint the planet once
  const T = tex(0, 2048, 1024, { wrapS: gl.REPEAT }), f = target(T), Q = prog(SKY_VS, PLANET_FS, ['aP']); gl.viewport(0, 0, 2048, 1024); gl.useProgram(Q.p); full(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f);
}

// ---------- buildings: walls and roofs, grouped into blocks so distant ones can be skipped ----------
const area2 = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a; };
function ears(p) { // cut a footprint into triangles
  const n = p.length, V = [...Array(n).keys()], o = []; if (area2(p) < 0) V.reverse(); const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = n * n; V.length > 3 && guard-- > 0;) { let cut = false; for (let i = 0; i < V.length; i++) { const a = p[V[(i + V.length - 1) % V.length]], b = p[V[i]], c = p[V[(i + 1) % V.length]]; if (cr(a, b, c) <= 1e-9) continue; let ok = true; for (const k of V) { const q = p[k]; if (q === a || q === b || q === c) continue; if (cr(a, b, q) >= 0 && cr(b, c, q) >= 0 && cr(c, a, q) >= 0) { ok = false; break; } } if (!ok) continue; o.push([a, b, c]); V.splice(i, 1); cut = true; break; } if (!cut) V.splice(0, 1); }
  if (V.length === 3) o.push(V.map(k => p[k])); return o;
}
const wallQ = buf(new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1])), roofQ = buf(new Float32Array([0, 1, 2])); let GRP = [], roofPaint;
{
  const by = new Map(); BLD.forEach(b => { const tall = b.h > 40, k = tall ? 'T' + Math.floor(b.s0 / 900) : Math.floor(b.s0 / 200) + '_' + Math.floor(b.d0 / 260); let q = by.get(k); if (!q) by.set(k, q = { tall, b: [], s0: 1e9, s1: -1e9, d0: 1e9, d1: -1e9, h: 0 }); q.b.push(b); q.s0 = Math.min(q.s0, b.s0); q.s1 = Math.max(q.s1, b.s1); q.d0 = Math.min(q.d0, b.d0); q.d1 = Math.max(q.d1, b.d1); q.h = Math.max(q.h, b.h); });
  const Wv = [], Rv = [], Pv = [], rc = (s, g) => { g = fr(g * 17); return s === 3 ? (g < .5 ? [.50, .21, .12] : g < .7 ? [.62, .60, .56] : [.44, .31, .22]) : g < .55 ? [.62, .61, .58] : g < .8 ? [.48, .46, .43] : [.56, .50, .42]; };
  for (const q of by.values()) { q.w0 = Wv.length / 9; q.r0 = Rv.length / 11; for (const b of q.b) { for (let i = 0; i < b.p.length; i++) { const a = b.p[i], c = b.p[(i + 1) % b.p.length]; Wv.push(a[0], a[1], c[0], c[1], b.h, b.st, b.g, b.d0, b.s0); } const col = rc(b.st, b.g); for (const [x, y, z] of ears(b.p)) { Rv.push(...x, ...y, ...z, b.h, b.st, b.g, b.d0, b.s0); for (const v of [x, y, z]) Pv.push(v[0], v[1], ...col, 1); } } q.nw = Wv.length / 9 - q.w0; q.nr = Rv.length / 11 - q.r0; delete q.b; }
  const wb = buf(new Float32Array(Wv)), rb = buf(new Float32Array(Rv));
  for (const q of by.values()) { q.wv = vao([[wallQ, 2, [[0, 2, 0]]], [wb, 9, [[1, 4, 0], [2, 4, 4], [3, 1, 8]], 1]], null, q.w0); q.rv = vao([[roofQ, 1, [[0, 1, 0]]], [rb, 11, [[1, 4, 0], [2, 4, 4], [3, 3, 8]], 1]], null, q.r0); }
  GRP = [...by.values()]; roofPaint = { n: Pv.length / 6, v: vao([[buf(new Float32Array(Pv)), 6, [[0, 2, 0], [1, 4, 2]]]]) };
}

// ---------- painting the map: shore, kerbs, parks and roofs, once for everywhere and again finely round the camera ----------
const LAND = MAP.l.map(a => dec(a, 0)), WATER = MAP.w.map(a => dec(a, 0)), GREEN = MAP.g.map(a => dec(a, 1)), MAPT = {};
{
  const segs = [], rs = []; for (const p of [...LAND, ...WATER]) for (let i = 0, j = p.length - 1; i < p.length; j = i++) segs.push(...p[j], ...p[i], 0, 0); for (const r of ROAD) for (let i = 0; i < r.p.length - 1; i++) rs.push(...r.p[i], ...r.p[i + 1], r.hw, 0);
  const sv = a => ({ n: a.length / 6, v: vao([[quadB, 2, [[0, 2, 0]]], [buf(new Float32Array(a)), 6, [[1, 4, 0], [2, 2, 4]], 1]]) }), fan = L => { const o = []; for (const p of L) { const s = area2(p) < 0 ? p.slice().reverse() : p; for (let i = 1; i < s.length - 1; i++) o.push(...s[0], ...s[i], ...s[i + 1]); } return { n: o.length / 2, v: vao([[buf(new Float32Array(o)), 2, [[0, 2, 0]]]]) }; };
  Object.assign(MAPT, { shore: sv(segs), roads: sv(rs), land: fan(LAND), water: fan(WATER), green: fan(GREEN), big: vao([[buf(new Float32Array([-1e5, -1e5, 3e5, -1e5, -1e5, 3e5])), 2, [[0, 2, 0]]]]) });
}
function mapPair(ud, uc, a, b, rep) { const l = Math.floor(Math.log2(Math.max(a, b))) + 1, o = { levels: l, min: gl.LINEAR_MIPMAP_LINEAR, wrapS: rep ? gl.REPEAT : gl.CLAMP_TO_EDGE }, D = tex(ud, a, b, o), Cc = tex(uc, a, b, o); return { a, b, D, C: Cc, fD: target(D), fC: target(Cc) }; }
function scratch(a, b) { const A = tex(7, a, b, { min: gl.NEAREST }), M = tex(8, a, b, { min: gl.NEAREST }), fA = target(A), fM = target(M), r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, a, b); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, r); return { A, M, fA, fM, free() { gl.deleteFramebuffer(fA); gl.deleteFramebuffer(fM); gl.deleteTexture(A.t); gl.deleteTexture(M.t); gl.deleteRenderbuffer(r); } }; }
function bake(T, X, x, y, ww, hh) {
  const e = { uBox: [x, y, 1 / ww, 1 / hh] }; gl.viewport(0, 0, T.a, T.b); gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST); gl.clearColor(0, 0, 0, 0); gl.depthMask(false);
  gl.bindFramebuffer(gl.FRAMEBUFFER, X.fA); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
  use(PR.seg, { ...e, uPad: 32 }); gl.colorMask(true, false, false, false); gl.bindVertexArray(MAPT.shore.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, MAPT.shore.n); use(PR.seg, { ...e, uPad: 16 }); gl.colorMask(false, true, false, true); gl.bindVertexArray(MAPT.roads.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, MAPT.roads.n); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
  gl.colorMask(true, true, true, true); gl.bindFramebuffer(gl.FRAMEBUFFER, X.fM); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.STENCIL_TEST); use(PR.poly, e); gl.vertexAttrib4f(1, 1, 1, 1, 1); gl.stencilMask(255);
  for (const [k, m] of [['land', [1, 0, 0]], ['water', [0, 1, 0]], ['green', [0, 0, 1]]]) { gl.clearStencil(0); gl.clear(gl.STENCIL_BUFFER_BIT); gl.colorMask(false, false, false, false); gl.stencilFunc(gl.ALWAYS, 0, 255); gl.stencilOpSeparate(gl.FRONT, gl.KEEP, gl.KEEP, gl.INCR_WRAP); gl.stencilOpSeparate(gl.BACK, gl.KEEP, gl.KEEP, gl.DECR_WRAP); gl.bindVertexArray(MAPT[k].v); gl.drawArrays(gl.TRIANGLES, 0, MAPT[k].n); gl.colorMask(...m.map(Boolean), false); gl.stencilFunc(gl.NOTEQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.bindVertexArray(MAPT.big); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.disable(gl.STENCIL_TEST); gl.colorMask(true, true, true, true); gl.bindFramebuffer(gl.FRAMEBUFFER, T.fD); bind(7, X.A); bind(8, X.M); use(PR.join, { uA1: 7, uA2: 8 }); full();
  gl.bindFramebuffer(gl.FRAMEBUFFER, T.fC); gl.clear(gl.COLOR_BUFFER_BIT); use(PR.poly, e); gl.bindVertexArray(roofPaint.v); gl.drawArrays(gl.TRIANGLES, 0, roofPaint.n);
  for (const q of [T.D, T.C]) { bind(q.unit, q); gl.generateMipmap(gl.TEXTURE_2D); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.depthMask(true);
}
const big = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), touch ? 2048 : 4096), farT = mapPair(1, 2, big, big / 2, true), nearT = mapPair(3, 4, touch ? 1536 : 3072, touch ? 768 : 1536), NW = { x: 0, y: 0, w: touch ? 620 : 920, h: touch ? 310 : 460, ok: false }; let landA, LA, LB;
{ const X = scratch(farT.a, farT.b); bake(farT, X, 0, 0, LT, DT); X.free(); const lv = big > 2048 ? 1 : 0, f = target(farT.D, lv); LA = farT.a >> lv; LB = farT.b >> lv; landA = new Uint8Array(LA * LB * 4); gl.readPixels(0, 0, LA, LB, gl.RGBA, gl.UNSIGNED_BYTE, landA); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); }
const nearX = scratch(nearT.a, nearT.b);
function nearMap(m, d) { const y = clamp(d - NW.h * .5, 0, Math.max(0, DT - NW.h)); if (NW.ok && Math.abs(m - NW.x - NW.w / 2) < NW.w * .22 && Math.abs(y - NW.y) < NW.h * .2) return; NW.x = m - NW.w / 2; NW.y = y; NW.ok = true; bake(nearT, nearX, NW.x, NW.y, NW.w, NW.h); }
// metres in from the nearest shore: negative over water
function shore(m, d) { if (d <= 0) return dm.sand + d; if (d >= DT) return 32; const x = clamp(m / LT * LA - .5, 0, LA - 1.01), y = clamp(d / DT * LB - .5, 0, LB - 1.01), i = Math.floor(x), j = Math.floor(y), g = (a, b) => landA[(b * LA + a) * 4], u = x - i, v = y - j; return (mix(mix(g(i, j), g(i + 1, j), u), mix(g(i, j + 1), g(i + 1, j + 1), u), v) / 255 - .5) * 64; }
const dry = (m, d) => shore(m, d) > -.5 || d > 0 && roadIn(m, d) > -2.5;

// ---------- meshes ----------
const sheetB = buf(), sheetI = gl.createBuffer(), sheetV = vao([[sheetB, 6, [[0, 3, 0], [1, 3, 3]]]], sheetI); let sheets = {};
function buildSheets() {
  const a = [0]; let t = 0; while (t < Math.PI) { const d = 2 * R * Math.sin(t / 2); t = Math.min(Math.PI, t + Math.min(Math.sqrt(8 * R * (.002 + d * 1.6e-4)) / R, .05)); a.push(t); }
  const ang = [...a.slice(1).reverse().map(v => -v), ...a], n = ang.length, { W, H, Hw, T, rh, Lh } = dm, h2 = W / 2, tk = T * .5, seg = (p, q, m, nh, nz) => { const o = [], L = Math.hypot(p[0] - q[0], p[1] - q[1]); for (let i = 0; i <= m; i++) o.push([mix(p[0], q[0], i / m), mix(p[1], q[1], i / m), L * i / m, nh, nz]); return o; };
  const can = []; let u = 0, ph, pz; for (let i = 0; i <= 28; i++) { const f = Math.PI * i / 28, z = -h2 * Math.cos(f), h = Hw + (H - Hw) * Math.pow(Math.sin(f) + 1e-9, .7); if (i) u += Math.hypot(h - ph, z - pz); can.push([h, z, u, 0, 0]); ph = h; pz = z; }
  can.forEach((p, i) => { const q = can[Math.max(0, i - 1)], r = can[Math.min(28, i + 1)], dh = r[0] - q[0], dz = r[1] - q[1], l = Math.hypot(dh, dz); p[3] = dz / l; p[4] = -dh / l; }); sheets.panel = 6 / u;
  const top = R - rh, e0 = -Lh * 1.9, e1 = -W * 1.45, e2 = -W * 1.75, def = { ground: [seg([0, -h2], [0, h2], 10, 1, 0)], canopy: [can], hull: [seg([0, -h2], [Hw, -h2], 1, 0, 1), seg([Hw, -h2], [Hw, -h2 - tk], 1, 1, 0), seg([Hw, -h2 - tk], [-T, -h2 - tk], 2, 0, -1), seg([-T, -h2 - tk], [-T, h2 + tk], 12, -1, 0), seg([-T, h2 + tk], [Hw, h2 + tk], 2, 0, 1), seg([Hw, h2 + tk], [Hw, h2], 1, 1, 0), seg([Hw, h2], [0, h2], 1, 0, -1), ...[-1, 1].flatMap(s => [seg([top, s * Lh], [R - rh * .38, s * Lh], 1, 0, s), seg([top, s * Lh], [top - rh * .12, s * Lh], 1, 0, s), seg([top - rh * .12, s * Lh], [top - rh * .12, s * Lh * .86], 1, -1, 0), seg([R - rh * .38, s * Lh], [R - rh * .38, s * Lh * 1.9], 3, -1, 0), seg([R - rh * .38, s * Lh * 1.9], [R, s * Lh * 1.9], 1, 0, s)]),
      seg([R - rh * .26, e0], [R - rh * .26, e1], 2, -1, 0), seg([R - rh * .3, e1], [R - rh * .95, e2], 4, -.8, .6), seg([R - rh * .9, e2 * .995], [R, e2 * .97], 1, 0, -1)], hub: [seg([top, -Lh], [top, Lh], 8, -1, 0)] };
  const V = [], I = []; let base = 0;
  for (const k in def) { const start = I.length; for (const L of def[k]) { const m = L.length; for (const g of ang) for (const p of L) V.push(g * R, p[0], p[1], p[2], p[3], p[4]);
      const order = [...Array(n - 1).keys()].sort((x, y) => Math.abs(ang[y] + ang[y + 1]) - Math.abs(ang[x] + ang[x + 1]));
      for (const i of order) for (let j = 0; j < m - 1; j++) { const q = base + i * m + j; I.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); } base += n * m; } sheets[k] = [start, I.length - start]; }
  fill(sheetB, new Float32Array(V)); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sheetI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I), gl.DYNAMIC_DRAW);
}
const spB = [], N1 = 20; for (let i = 0; i < N1; i++) for (const [p, q] of [[0, .24], [.24, .4], [.4, 1]]) { const a = i / N1 * TAU, b = (i + 1) / N1 * TAU; spB.push(a, p, b, p, a, q, b, p, b, q, a, q); }
const spI = buf(), spV = vao([[buf(new Float32Array(spB)), 2, [[0, 2, 0]]], [spI, 4, [[1, 4, 0]], 1]]);
// shade trees
function ico(sub) {
  const t = (1 + Math.sqrt(5)) / 2; let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => v.map(x => x / Math.hypot(1, t))), F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let s = 0; s < sub; s++) { const m = {}, mid = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (!(k in m)) { const p = V[a].map((x, i) => x + V[b][i]), l = Math.hypot(...p); m[k] = V.push(p.map(x => x / l)) - 1; } return m[k]; }; F = F.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); } return { V, F };
}
const blob = (sub, cx, cy, cz, r, bump) => { const { V, F } = ico(sub), Q = V.map((v, i) => { const k = r * (1 + bump * (hs(i, 7, 5) - .5)); return [v[0] * k + cx, v[1] * k + cy, v[2] * k + cz]; }), o = []; for (const f of F) for (const i of f) o.push(...Q[i], 0, ...V[i]); return o; };
const trunk = n => { const o = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = [Math.cos(a), Math.sin(a)], q = [Math.cos(b), Math.sin(b)], v = (c, y) => o.push(c[0], y, c[1], 1, c[0], 0, c[1]); v(p, 0); v(q, 0); v(p, 1); v(q, 0); v(q, 1); v(p, 1); } return o; };
// palms: a ringed trunk and arching fronds, folded along the spine
function palm(sides, rings, fronds, cuts) {
  const o = []; for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) { const a = i / sides * TAU, b = (i + 1) / sides * TAU, y0 = j / rings, y1 = (j + 1) / rings, v = (t, y) => o.push(Math.cos(t), y, Math.sin(t), Math.cos(t), 0, Math.sin(t), y, 0, 1); v(a, y0); v(b, y0); v(a, y1); v(b, y0); v(b, y1); v(a, y1); }
  for (let f = 0; f < fronds; f++) { const a = f * 2.39996, e = 1.15 - 1.55 * (f / fronds) ** .8, L = .82 + .26 * hs(f, 1, 8), c = Math.cos(a), s = Math.sin(a), at = (u, v) => { const r = L * u * (1 - .22 * u * Math.max(e, 0)), y = u * e * .78 - u * u * (.62 + .30 * e), wd = .21 * Math.pow(Math.sin(Math.PI * Math.min(1, u * .93 + .07)), .6) * v, dr = -.55 * Math.abs(wd); return [c * r - s * wd, y + dr, s * r + c * wd]; }, nrm = (u, v) => { const k = -(e * .78 - 2 * u * (.62 + .30 * e)); return [c * k * .8 - s * v * .5, 1, s * k * .8 + c * v * .5]; };
    for (let j = 0; j < cuts; j++) for (const sd of [-1, 1]) { const u0 = j / cuts, u1 = (j + 1) / cuts, v = (u, k) => o.push(...at(u, k), ...nrm(u, k), u, k, 0); v(u0, 0); v(u0, sd); v(u1, 0); v(u0, sd); v(u1, sd); v(u1, 0); } }
  return new Float32Array(o);
}
const plants = (() => { const set = () => { const mk = (m, i, k) => k ? { n: m.length / 9, i, c: 0, kind: 'palm', v: vao([[buf(m), 9, [[0, 3, 0], [1, 3, 3], [2, 3, 6]]], [i, 5, [[3, 4, 0], [4, 1, 4]], 1]]) } : { n: m.length / 7, i, c: 0, kind: 'tree', v: vao([[buf(m), 7, [[0, 4, 0], [1, 3, 4]]], [i, 5, [[2, 4, 0], [3, 1, 4]], 1]]) }; const T = [new Float32Array([...blob(2, 0, .05, 0, .86, .34), ...blob(1, .5, -.35, .25, .52, .3), ...blob(1, -.45, -.25, -.35, .55, .3), ...trunk(6)]), new Float32Array([...blob(1, 0, 0, 0, 1, .3), ...trunk(3)]), new Float32Array(blob(0, 0, 0, 0, 1.06, .16))]; return [mk(palm(8, 6, 18, 5), buf(), 1), mk(palm(5, 3, 12, 3), buf(), 1), mk(palm(3, 1, 8, 2), buf(), 1), mk(T[0], buf()), mk(T[1], buf()), mk(T[2], buf())]; }; return [{ j: 0, s: set() }, { j: 1, s: set() }]; })();

// ---------- props ----------
// each vertex: position, normal, colour, [leg swing or stay-put, finish]. Finish: 0 plain, 1 takes the item's colour, 2 lamp glass, 3 neon, 4 gloss, 5 gloss in the item's colour
const V11 = (o, p, n, c, m) => o.push(...p, ...n, ...c, ...m), sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const quad = (o, a, b, c, d, col, m) => { const u = sub3(b, a), v = sub3(d, a), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, q = n.map(x => x / l); for (const p of [a, b, c, a, c, d]) V11(o, p, q, col, m); };
const box = (x0, y0, z0, x1, y1, z1, col, m = [99, 0], tx = 0, tz = 0) => { const o = [], b = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], t = [[x0 + tx, y1, z0 + tz], [x1 - tx, y1, z0 + tz], [x1 - tx, y1, z1 - tz], [x0 + tx, y1, z1 - tz]]; quad(o, t[3], t[2], t[1], t[0], col, m); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(o, b[i], t[i], t[j], b[j], col, m); } return o; };
// loft: sections along x, each a ring of [y, z] points
const loft = (secs, col, m = [99, 0], caps = true) => { const o = [], pt = (s, i) => [s[0], s[1][i][0], s[1][i][1]]; for (let k = 0; k < secs.length - 1; k++) { const a = secs[k], b = secs[k + 1], n = a[1].length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad(o, pt(a, i), pt(a, j), pt(b, j), pt(b, i), col, m); } } if (caps) for (const [s, f] of [[secs[0], 1], [secs[secs.length - 1], 0]]) for (let i = 1; i < s[1].length - 1; i++) { const q = [pt(s, 0), pt(s, f ? i + 1 : i), pt(s, f ? i : i + 1)]; for (const p of q) V11(o, p, [f ? -1 : 1, 0, 0], col, m); } return o; };
function lathe(prof, sides, col, { m = [99, 0], at = [0, 0, 0], ax = 'y' } = {}) { const o = []; for (let j = 0; j < prof.length - 1; j++) { const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / l, ny = (r0 - r1) / l; for (let i = 0; i < sides; i++) { const a = i / sides * TAU, b = (i + 1) / sides * TAU, v = (r, y, t) => { const p = [r * Math.cos(t), y, r * Math.sin(t)], n = [nr * Math.cos(t), ny, nr * Math.sin(t)]; if (ax === 'z') { p.splice(0, 3, p[0], p[2], p[1]); n.splice(0, 3, n[0], n[2], n[1]); } V11(o, [p[0] + at[0], p[1] + at[1], p[2] + at[2]], n, col, m); }; v(r0, y0, a); v(r0, y0, b); v(r1, y1, a); v(r0, y0, b); v(r1, y1, b); v(r1, y1, a); } } return o; }
const ball = (r, y, n = 7, sq = 1) => Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * i / n; return [r * Math.cos(a), y + r * sq * Math.sin(a)]; });
const skin = [.42, .26, .18], dark = [.05, .05, .07], linen = [.72, .68, .60], chrome = [.62, .62, .64], glassC = [.03, .05, .06], PINK = [1, .10, .48], AQUA = [.05, .95, .88];
const body = S => S.map(([x, yb, ym, yt, hw, tw]) => [x, [[yb, -hw * .93], [ym, -hw], [yt, -tw], [yt, tw], [ym, hw], [yb, hw * .93]]]);
const wheels = (x0, x1, z, r) => [x0, x1].flatMap(x => [-1, 1].flatMap(s => [...lathe([[0, -.11], [r, -.11], [r, .11], [0, .11]], 14, [.03, .03, .035], { ax: 'z', at: [x, r, s * z], m: [99, 0] }), ...lathe([[0, -.115], [r * .62, -.115]], 5, chrome, { ax: 'z', at: [x, r, s * z], m: [99, 4] }), ...lathe([[r * .62, .115], [0, .115]], 5, chrome, { ax: 'z', at: [x, r, s * z], m: [99, 4] })]));
const lights = (xb, xf, y, z) => [...[-1, 1].flatMap(s => box(xf - .03, y - .05, s * z - .16, xf + .01, y + .05, s * z + .16, [1, .88, .66], [99, 3])), ...box(xb - .02, y + .10, -z - .18, xb + .03, y + .20, z + .18, [1, .04, .05], [99, 3])];
const person = (x, y, z, c) => [...lathe([[.17, 0], [.21, .28], [.17, .46], [.06, .50], [.055, .55]], 8, c, { at: [x, y, z], m: [99, 1] }), ...lathe(ball(.115, .64), 8, skin, { at: [x, y, z] }), ...lathe([[.122, .63], [.126, .71], [.08, .775], [0, .785]], 8, [.05, .035, .025], { at: [x, y, z] })];
const PM = {
  person: [...[-1, 1].flatMap(s => [...lathe([[.055, 0], [.075, .45], [.095, .88]], 8, linen, { m: [s * .9, 0], at: [0, 0, s * .095] }), ...lathe([[.045, .78], [.055, 1.1], [.068, 1.42]], 7, skin, { m: [-s * 1.42, 1], at: [0, 0, s * .245] })]), ...lathe([[.15, .80], [.17, 1.0], [.20, 1.3], [.16, 1.43], [.06, 1.47], [.055, 1.52]], 10, skin, { m: [0, 1] }), ...lathe(ball(.112, 1.62), 10, skin, { m: [0, 0] }), ...lathe([[.122, 1.60], [.128, 1.68], [.08, 1.75], [0, 1.76]], 10, [.05, .035, .025], { m: [0, 0] })],
  lamp: [...lathe([[.13, 0], [.08, .35], [.055, 3.7]], 8, [.62, .66, .64]), ...lathe(ball(.23, 3.92), 12, [1, 1, 1], { m: [99, 2] })],
  ride: [...loft(body([[-2.18, .40, .58, .70, .84, .74], [-1.95, .24, .55, .82, .93, .80], [-1.25, .20, .52, .84, .97, .84], [-.55, .20, .50, .78, .95, .82]]), [.80, .79, .76], [99, 4]), ...loft(body([[-.55, .20, .50, .62, .95, .86], [.62, .20, .50, .62, .94, .86]]), [.80, .79, .76], [99, 4]), ...loft(body([[.62, .20, .50, .75, .94, .80], [1.35, .20, .50, .70, .94, .78], [1.95, .24, .46, .60, .90, .72], [2.28, .34, .44, .50, .78, .66]]), [.80, .79, .76], [99, 4]), ...[-1, 1].flatMap(s => box(-1.35, .34, s * .965 - .02, .75, .40, s * .965 + .02, PINK, [99, 3])), ...box(-.5, .60, -.78, .60, .635, .78, [.62, .50, .44]), ...[-1, 1].flatMap(s => [...box(-.46, .5, s * .40 - .27, -.20, 1.02, s * .40 + .27, [.74, .70, .64], [99, 0], .04, .05)]), ...box(-.25, .5, -.70, .30, .72, .70, [.70, .66, .60]), ...loft([[.36, [[.72, -.76], [.75, -.76], [.75, .76], [.72, .76]]], [.10, [[1.10, -.62], [1.13, -.62], [1.13, .62], [1.10, .62]]]], glassC, [99, 4]), ...person(-.12, .55, -.40, [.35, .75, .72]), ...wheels(-1.35, 1.38, .84, .32), ...lights(-2.2, 2.27, .47, .55), ...box(-1.7, .11, -.72, 1.6, .13, .72, PINK, [99, 3])],
  auto: [...loft(body([[-2.25, .38, .56, .74, .82, .74], [-2.0, .26, .55, .86, .90, .80], [-.9, .22, .54, .88, .92, .82], [.8, .22, .54, .86, .92, .82], [2.0, .26, .50, .72, .90, .78], [2.32, .36, .48, .58, .80, .70]]), [.5, .5, .5], [99, 5]), ...loft(body([[-1.55, .84, .86, .88, .78, .74], [-.95, .84, 1.08, 1.30, .74, .62], [.10, .84, 1.08, 1.32, .74, .62], [.95, .84, .85, .87, .78, .74]]), glassC, [99, 4]), ...box(-.92, 1.30, -.60, .08, 1.345, .60, [.5, .5, .5], [99, 5], .06, .06), ...wheels(-1.40, 1.45, .82, .32), ...lights(-2.27, 2.31, .52, .56)],
  far: [...box(-2.2, .3, -.88, 2.2, .85, .88, [.5, .5, .5], [99, 5], .12, .06), ...box(-1.4, .85, -.74, .8, 1.32, .74, glassC, [99, 4], .45, .12), ...lights(-2.2, 2.2, .5, .5)],
  boat: [...loft([[-5.4, [[-.2, -.9], [.9, -1.15], [.9, 1.15], [-.2, .9]]], [-1, [[-.35, -.85], [1.0, -1.2], [1.0, 1.2], [-.35, .85]]], [3.2, [[-.1, -.35], [1.12, -.85], [1.12, .85], [-.1, .35]]], [6.2, [[1.0, -.03], [1.22, -.05], [1.22, .05], [1.0, .03]]]], [.82, .80, .76], [99, 4]), ...[-1, 1].flatMap(s => loft([[-5.35, [[.55, s * 1.08], [.72, s * 1.13], [.72, s * 1.15], [.55, s * 1.10]]], [-1, [[.62, s * 1.11], [.80, s * 1.17], [.80, s * 1.19], [.62, s * 1.13]]], [3.2, [[.80, s * .75], [.96, s * .81], [.96, s * .83], [.80, s * .77]]]], [.85, .10, .38], [99, 5])), ...box(-3.6, .9, -.8, -.6, 1.02, .8, [.10, .10, .13]), ...loft([[-.5, [[1.0, -.75], [1.05, -.75], [1.05, .75], [1.0, .75]]], [-1.0, [[1.45, -.6], [1.48, -.6], [1.48, .6], [1.45, .6]]]], glassC, [99, 4]), ...person(-1.7, .8, -.35, [.8, .4, .5]), ...person(-1.7, .8, .35, [.8, .8, .8]), ...box(-5.5, .15, -.7, -5.42, .25, .7, AQUA, [99, 3])],
  tower: [...[-1, 1].flatMap(x => [-1, 1].flatMap(z => lathe([[.09, 0], [.09, 1.9]], 6, linen, { at: [x * 1.2, 0, z * 1.2] }))), ...box(-1.9, 1.85, -1.8, 1.9, 2.0, 2.4, [.78, .72, .62]), ...box(-1.35, 2.0, -1.35, 1.35, 4.0, 1.35, [.5, .5, .5], [99, 1]), ...box(-.9, 2.7, 1.33, .9, 3.6, 1.38, glassC, [99, 4]), ...box(-1.75, 4.0, -1.75, 1.75, 4.55, 2.1, [.86, .30, .42], [99, 0], .5, .5), ...[0, 1, 2].flatMap(i => box(-1.4, 2.0 + i * .7, 1.36, 1.4, 2.12 + i * .7, 1.40, [.85, .82, .76])), ...box(-1.9, 2.75, 2.36, 1.9, 2.83, 2.42, [.85, .82, .76]), ...loft([[-1.9, [[1.9, -.4], [2.0, -.4], [2.0, .4], [1.9, .4]]], [-4.4, [[.0, -.4], [.1, -.4], [.1, .4], [.0, .4]]]], [.78, .72, .62])],
  shade: [...lathe([[.025, 0], [.025, 2.1]], 5, linen), ...lathe([[1.35, 1.75], [.7, 2.08], [0, 2.22]], 10, [.5, .5, .5], { m: [99, 1] }), ...box(1.0, .18, -.32, 2.8, .26, .32, [.80, .77, .70]), ...loft([[1.0, [[.24, -.32], [.30, -.32], [.30, .32], [.24, .32]]], [.55, [[.72, -.32], [.78, -.32], [.78, .32], [.72, .32]]]], [.80, .77, .70])],
  bird: (() => { const p = [.92, .34, .40], neck = [[.24, 1.0], [.40, 1.12], [.44, 1.28], [.34, 1.42], [.36, 1.54], [.48, 1.58]], o = [...lathe(ball(.17, 0, 6, .8), 10, p, { at: [0, .95, 0] }), ...lathe(ball(.11, 0, 5, .8), 8, [.96, .46, .48], { at: [-.17, .97, 0] }), ...lathe([[.011, 0], [.011, .85]], 4, [.75, .30, .32], { at: [.02, 0, .05] }), ...lathe(ball(.06, 0, 4), 7, p, { at: [.47, 1.58, 0] }), ...loft([[.50, [[1.55, -.02], [1.60, -.02], [1.60, .02], [1.55, .02]]], [.60, [[1.48, -.006], [1.50, -.006], [1.50, .006], [1.48, .006]]]], dark)]; for (let i = 0; i < neck.length - 1; i++) { const [a, b] = [neck[i], neck[i + 1]], r = .034; o.push(...loft([[a[0], [[a[1] - r, -r], [a[1] + r, -r], [a[1] + r, r], [a[1] - r, r]]], [b[0] + .001, [[b[1] - r, -r], [b[1] + r, -r], [b[1] + r, r], [b[1] - r, r]]]], p)); } return o; })(),
  ball: lathe(ball(.16, 0, 10), 16, [.95, .10, .42], { m: [0, 0] }),
  tuft: (() => { const o = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .06 + .03 * i, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .10 + .12 * hs(i, 1, 1), c = [Math.cos(a * 1.7) * .016, Math.sin(a * 1.7) * .016], v = (X, Y, Z) => o.push(X, Y, Z, 0, 1, 0, .10, .19, .045, 99, 1); v(x - c[0], 0, z - c[1]); v(x + c[0], 0, z + c[1]); v(x * 1.5, h, z * 1.5); } return o; })()
};
const PV = {}; for (const k in PM) { const i = buf(); PV[k] = { n: PM[k].length / 11, i, c: 0, v: vao([[buf(new Float32Array(PM[k])), 11, [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 2, 9]]], [i, 10, [[4, 4, 0], [5, 3, 4], [6, 3, 7]], 1]]) }; }
const props = (k, list) => { PV[k].c = list.length; if (list.length) fill(PV[k].i, new Float32Array(list.flat())); };
const ribB = buf(), ribV = vao([[ribB, 7, [[0, 3, 0], [1, 4, 3]]]]), dotB = buf(), dotV = vao([[dotB, 3, [[0, 3, 0]]]]);
const PASTEL = [[.86, .42, .50], [.36, .72, .70], [.82, .78, .70], [.62, .52, .78], [.88, .60, .42], [.44, .64, .82], [.86, .80, .46]], PAINT = [[.72, .70, .66], [.05, .05, .06], [.55, .03, .06], [.10, .34, .42], [.72, .30, .40], [.62, .55, .40], [.12, .16, .36], [.50, .52, .54], [.45, .70, .62]];

// ---------- neon hotel names, and the ship's own name ----------
const SIGN = { n: 0, v: null, b: buf(), at: [1, 1] };
function paintNames() {
  const FO = ['400 62px Yellowtail, "Brush Script MT", cursive', '400 50px Limelight, Futura, sans-serif', '500 52px Jost, Futura, sans-serif'], used = new Set(), L = [];
  for (const [n, m, d] of MAP.h) { let b = bAt(m, d, 6); if (/Marriott|Hilton|Eurostars|Vacation|Prime|Suites|Residence|Hyatt|Courtyard/i.test(n)) continue; if (!b || used.has(b) || L.length > 47) continue; used.add(b); const s = (b.s0 + b.s1) / 2; let f = b.d1; for (let i = 0, j = b.p.length - 1; i < b.p.length; j = i++) { const p = b.p[i], q = b.p[j]; if ((p[0] - s) * (q[0] - s) <= 0 && p[0] !== q[0]) f = Math.min(f, p[1] + (q[1] - p[1]) * (s - p[0]) / (q[0] - p[0])); } L.push({ n: n.replace(/\s*(Miami Beach|South Beach|,.*| - .*)$/i, '').replace(/ (Hotel)?( &| and) .*/i, '$1'), s, d: f, h: b.h, w: b.s1 - b.s0, g: b.g }); }
  const c = document.createElement('canvas'), RH = 84, rows = Math.max(1, L.length); c.width = 1024; c.height = RH * rows; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.textBaseline = 'middle'; x.globalCompositeOperation = 'lighter';
  const I = []; L.forEach((o, r) => { const k = Math.floor(o.g * 97) % 3; x.font = FO[k]; const t = k ? o.n.toUpperCase() : o.n, tw = Math.min(980, x.measureText(t).width), y = r * RH + RH / 2; x.save(); x.beginPath(); x.rect(0, r * RH + 1, 1024, RH - 2); x.clip(); x.fillStyle = '#0c0'; x.shadowColor = '#0f0'; x.shadowBlur = 11; x.fillText(t, 20, y, 980); x.shadowBlur = 0; x.fillStyle = '#f00'; x.fillText(t, 20, y, 980); x.restore(); const as = (tw + 40) / RH, hh = clamp(Math.min(o.w * .8 / as, 1.1 + o.h * .10), 1.0, 7); I.push(o.s, o.d - .35, o.h + .15, hh, as, r, fr(o.g * 3.7 + .41), 0); });
  const up = (unit, cn) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cn); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
  up(5, c); fill(SIGN.b, new Float32Array(I)); SIGN.n = L.length; SIGN.at = [RH / 1024, RH / c.height]; SIGN.v = SIGN.v || vao([[quadB, 2, [[0, 2, 0]]], [SIGN.b, 8, [[1, 4, 0], [2, 4, 4]], 1]]);
  const q = document.createElement('canvas'); q.width = 1024; q.height = 128; const y = q.getContext('2d'); y.fillStyle = '#000'; y.fillRect(0, 0, 1024, 128); y.fillStyle = '#fff'; y.textBaseline = 'middle'; y.font = '400 112px Limelight, Futura, sans-serif'; const tw = Math.min(1000, y.measureText('MAGIC CITY').width); y.fillText('MAGIC CITY', 6, 70, 1000); up(6, q); SIGN.ship = [(tw + 12) / 1024, 1, (tw + 12) / 128];
}

// ---------- planting: which trees, lamps, loungers and parked cars are close enough to draw ----------
let gen = { S: 0, d: 0, h: 0, t: 0 }, tuftAt = { S: 1e9, z: 0 }; const TC = 100, tCell = new Map(), kerb = new Map(), PARK = new Map();
for (let n = 0; n < ROAD.length; n++) { const r = ROAD[n], od = r.name === 'Ocean Drive'; if (r.fl & 2 && r.hw > 7.2) continue; const gap = r.hw > 6 ? 15 : 17; for (let l = 8, i = 0; l < r.len - 6; l += gap, i++) for (const sd of [-1, 1]) { const a = roadAt(r, l + 5 * hs(i, n, 5)), o = r.hw + 1.7, m = a[0] - a[3] * o * sd, d = a[1] + a[2] * o * sd; if (!od && hs(i * 2 + (sd > 0), n, 6) < .72) put(kerb, gridKey(Math.floor(m / TC), Math.floor(d / TC)), [m, d, n, d < 420 ? 1 : r.hw > 5 ? .8 : .35]); }
  if (r.hw >= 4 && r.hw < 6.8 && !(r.fl & 1)) for (let l = 9, i = 0; l < r.len - 9; l += 6.4, i++) for (const sd of [-1, 1]) if (hs(i * 2 + (sd > 0), n, 7) < (od ? .42 : .58)) { const a = roadAt(r, l), o = r.hw - 1.05, m = a[0] - a[3] * o * sd, d = a[1] + a[2] * o * sd; put(PARK, gridKey(Math.floor(m / TC), Math.floor(d / TC)), [m, d, Math.atan2(-a[3], a[2]) + (sd < 0 ? Math.PI : 0), n, i]); } }
function treesOf(i, j) {
  const k = gridKey(i, j); if (tCell.has(k)) return tCell.get(k); const o = [], ok = (m, d, r, n) => d > .6 && !bAt(m, d, r) && roadIn(m, d, n) < -.7 && (d > 350 || roadIn(m, d) < -.7 && Math.abs(d - odAt(m)) > 8.5) && shore(m, d) > 1.5;
  for (const [m, d, n, pc] of kerb.get(k) || []) if (ok(m, d, 1.3, n)) { const g = hs(Math.round(m * 9), Math.round(d * 9), 1), p = hs(Math.round(m * 7), Math.round(d * 7), 2) < pc; o.push(p ? [m, d, 7 + 7.5 * g, g, 2.3 + g, 1] : [m, d, 5 + 4 * g, g, 2.1 + 1.6 * g, 0]); }
  for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) { const I = i * 7 + a, J = j * 7 + b, m = (I + hs(I, J, 11)) * TC / 7, d = (J + hs(I, J, 12)) * TC / 7, q = hs(I, J, 13); if (q > .12 + .40 * ss(60, 500, d) || !ok(m, d, 1.6)) continue; const g = hs(I, J, 14), p = hs(I, J, 15) < (d < 420 ? 1 : .28); o.push(p ? [m, d, 6 + 8 * g, g, 2.2 + g, 1] : [m, d, 4.5 + 5 * g, g, 2 + 2.2 * g, 0]); }
  tCell.set(k, o); return o;
}
// the lap [M0, M0+P) seen from map metre m: pieces within reach r, as [from, to, copy]
function reach(m, r) { if (2 * r >= P) return N === 1 ? [[M0, M0 + P, 0]] : [[M0, M0 + P, 0], [M0, M0 + P, m > M0 + P / 2 ? 1 : -1]]; const a = m - r, b = m + r, o = [[Math.max(a, M0), Math.min(b, M0 + P), 0]]; if (a < M0) o.push([a + P, M0 + P, -1]); if (b > M0 + P) o.push([M0, b - P, 1]); if (N === 1) o.forEach(p => p[2] = 0); return o; }
function plant(S0, z0, h0, out) {
  const { m: mc, c } = mapOf(S0), dc = dOf(z0); gen = { S: S0, d: dc, h: h0, t: performance.now(), m: mc, out };
  const q = touch ? .6 : 1, rt = out ? (C < 7000 ? C : 0) : h0 > 900 ? 0 : (380 + 120 * ss(100, 700, dm.W)) * q, dMax = dm.W - dm.sea - 1.5, L = [0, 1].map(() => [[], [], [], [], [], []]); let j1 = 1;
  const rel = (m, j) => { let x = m - mc + j * P; return N === 1 ? wrapTo(x, C) : x; }, lod = (x, y) => { const l = Math.hypot(x, y, h0); return out ? 2 : l < 48 * q ? 0 : l < 170 * q ? 1 : 2; };
  const ranges = rt ? reach(mc, rt) : []; for (const [a, b, j] of ranges) { if (j) j1 = j; const T = L[j ? 1 : 0];
    for (let i = Math.floor(a / TC); i <= Math.floor(b / TC); i++) for (let k = Math.max(0, Math.floor((dc - rt) / TC)); k <= Math.floor(Math.min(dMax, dc + rt) / TC); k++) for (const t of treesOf(i, k)) { if (t[0] < a || t[0] >= b || t[1] > dMax) continue; T[lod(rel(t[0], j), t[1] - dc) + (t[5] ? 0 : 3)].push(t[0], t[1], t[2], t[3], t[4]); }
    // the palms of the beach park, and a row along the seaward pavement
    const pk = dm.sand * .30; for (let i = Math.floor(a / 5.5); i <= b / 5.5; i++) { const g = hs(i, 1, 21), m = i * 5.5 + 2, near = m >= a && m < b; if (near && i % 2 === 0) T[lod(rel(m, j), 0 - dc)].push(m, .1, 8.5 + 4 * g, g, 2.4 + .6 * g); for (let k = 0; k < pk / 6.5; k++) { if (hs(i, k, 22) > .40) continue; const d = -(k + .25 + .6 * hs(i, k, 23)) * 6.5, mm = i * 5.5 + 5 * hs(i, k, 24), e = hs(i, k, 25); if (-d > pk || -d < .8 || mm < a || mm >= b) continue; T[lod(rel(mm, j), d - dc)].push(mm, d, 8 + 8 * e, e, 2.3 + e); } }
  }
  plants.forEach((s, i) => { s.j = i ? j1 : 0; s.s.forEach((p, k) => { p.c = L[i][k].length / 5; if (p.c) fill(p.i, new Float32Array(L[i][k])); }); });
  // things standing still, placed relative to the point planted from
  const la = [], um = [], to = [], bi = [], pa = [], pf = [], W2 = dm.W / 2, rl = out ? (C < 3000 ? C : 0) : 330 * q, wide = dm.sand > 18; if (rl) for (const [a, b, j] of reach(mc, rl)) {
    const at = (m, d, y, yaw, s, col) => [rel(m, j), y, zOf(d), 0, yaw, s, 0, ...col], one = [1, 1, 1];
    for (let i = Math.ceil(a / 11); i * 11 < b; i++) { const m = i * 11, d = i & 1 ? 1.2 : 19.6; if (d < dMax - .5 && !bAt(m, d, .4) && roadIn(m, d) < 0) la.push(at(m, d, 0, 0, 1, one)); }
    if (dm.sand > 5) { const p = wide ? 5.2 : 4.6; for (let i = Math.ceil(a / p); i * p < b; i++) for (let k = 0; k < (wide ? 4 : 1); k++) { if (hs(i, k, 31) > .46) continue; const m = i * p + hs(i, k, 32) * 1.5, d = -dm.sand * (wide ? .52 : .62) - k * 6 - hs(i, k, 33) * 1.5; if (-d < dm.sand - 2) um.push(at(m, d, 0, -Math.PI / 2 + .3 * (hs(i, k, 34) - .5), 1, PASTEL[Math.floor(hs(i, k, 35) * 7)])); } }
    if (dm.sand > 13) for (let i = Math.ceil((a - 60) / 170); i * 170 + 60 < b; i++) to.push(at(i * 170 + 60, -dm.sand * .80, 0, 0, 1, PASTEL[((i % 7) + 7) % 7]));
    for (let i = Math.ceil(a / 47); i * 47 < b; i++) for (let k = 0; k < 7; k++) bi.push(at(i * 47 + 5 * hs(i, k, 36), -dm.sand - .5 + 3.2 * hs(i, k, 37), -.25 * hs(i, k, 38), hs(i, k, 39) * 6.3, .85 + .3 * hs(i, k, 40), one));
    for (let i = Math.floor(a / TC); i <= Math.floor(b / TC); i++) for (let k = Math.max(0, Math.floor((dc - rl) / TC)); k <= Math.floor(Math.min(dMax, dc + rl) / TC); k++) for (const [m, d, y, n, e] of PARK.get(gridKey(i, k)) || []) { if (m < a || m >= b || d > dMax - 1 || roadIn(m, d, n) > -1 || bAt(m, d, 1)) continue; const x = rel(m, j); (Math.hypot(x, d - dc, h0) < 60 ? pa : pf).push(at(m, d, 0, y, 1, PAINT[Math.floor(hs(n, e, 8) * 9)])); }
  }
  props('lamp', la); props('shade', um); props('tower', to); props('bird', bi); gen.pa = pa; gen.pf = pf; tuftAt.S = 1e9;
}
function tufts(S0, z0) { tuftAt = { S: S0, z: z0 }; const g = .62, o = [], n = 28, pk = dm.sand * .27, sp = dm.sand * .34; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const I = Math.floor(S0 / g) + i, J = Math.floor(z0 / g) + j, S = (I + hs(I, J, 41)) * g, z = (J + hs(I, J, 42)) * g, d = -dOf(z); if (i * i + j * j > n * n || d < .3 || d > pk || Math.abs(d - sp) < 1.8 || spokeNear(S, z, .2)) continue; const f = hs(I, J, 43); o.push([S - gen.S, 0, z, 0, f * 60, .5 + .75 * hs(I, J, 44), 0, .058 + .05 * f, .108 + .045 * f, .028]); } props('tuft', o); }
