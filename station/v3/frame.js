// ---------- frames: storage for light, shadows, reflections and the film chain ----------
const DFMT = REV ? [gl.DEPTH_COMPONENT32F, gl.FLOAT] : [gl.DEPTH_COMPONENT24, gl.UNSIGNED_INT], CFMT = HDR ? gl.RGBA16F : gl.RGBA8, BFMT = HDR && gl.getExtension('EXT_color_buffer_float') ? gl.R11F_G11F_B10F : CFMT;
// 2 everything, 1 without contact shading and sun shafts, 0 without sun shadows. It steps down by itself if frames stay slow
const TOP = touch || !HDR ? 1 : 2; const NEAR = [.55, .8, 1]; let level = TOP, again = 2, poolN = 0; const gfx = () => level, SMAT = new Float32Array(48), plV = {}, RIDE = { roll: 0 }, poolI = buf(), poolB = buf(new Float32Array(Array.from({ length: 12 }, (_, i) => [i, 0, i + 1, 0, i, 1, i + 1, 0, i + 1, 1, i, 1].map((v, j) => j % 2 ? v : v / 12)).flat()));
function store(unit, fmt, a, b, min = gl.LINEAR) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, a, b); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, min], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return { t, unit, a, b }; }
const SH = (() => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, DFMT[0], SMN, SMN, 3); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
  const f = [0, 1, 2].map(i => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, t, 0, i); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return f; }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f, was: [], tick: 0 }; })();
const ENVN = 128, SIDES = [[[0, 0, -1], [0, -1, 0], [1, 0, 0]], [[0, 0, 1], [0, -1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, -1]]];
const ENV = { side: 0, now: 0, ok: false, S: 1e9, z: 0, h: 0, D: 0, c: [0, 1].map(() => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 8, CFMT, ENVN, ENVN); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_CUBE_MAP, k, v);
  return { t, f: SIDES.map((_, i) => { const f = gl.createFramebuffer(), r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, DFMT[0], ENVN, ENVN); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); return f; }) }; }) };
gl.bindFramebuffer(gl.FRAMEBUFFER, null);
function screens(a, b) {
  if (FB) { for (const f of FB.f) gl.deleteFramebuffer(f); for (const r of FB.r) gl.deleteRenderbuffer(r); for (const t of FB.t) gl.deleteTexture(t); }
  const n = Math.min(a > view.clientWidth * 1.15 ? 2 : 4, ...[BFMT, DFMT[0]].map(f => gl.getInternalformatParameter(gl.RENDERBUFFER, f, gl.SAMPLES)[0] || 0)), rb = (fmt, at) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, fmt, a, b); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); return r; };
  const ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); const r = [rb(BFMT, gl.COLOR_ATTACHMENT0), rb(DFMT[0], gl.DEPTH_ATTACHMENT)];
  const T = [store(9, BFMT, a, b)], Z = store(13, DFMT[0], a, b, gl.NEAREST), F = [target(T[0])]; gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, Z.t, 0); let x = a >> 1, y = b >> 1; const A = [0, 1].map(() => store(14, gl.R8, Math.max(1, x), Math.max(1, y))), Y = store(15, gl.R8, Math.max(1, x >> 1), Math.max(1, y >> 1));
  const rw = Math.max(2, a >> 1), rh = Math.max(2, b >> 1), Rf = gl.createTexture(); gl.activeTexture(gl.TEXTURE17); gl.bindTexture(gl.TEXTURE_2D, Rf); gl.texStorage2D(gl.TEXTURE_2D, 6, CFMT, rw, rh); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fR = target({ t: Rf }), Rz = store(18, DFMT[0], rw, rh, gl.NEAREST).t; gl.bindFramebuffer(gl.FRAMEBUFFER, fR); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, Rz, 0); // what still water would show
  for (let i = 1; i < 7; i++) { const t = store(9, BFMT, Math.max(1, x), Math.max(1, y)); T.push(t); F.push(target(t)); x >>= 1; y >>= 1; } const fA = A.map(q => target(q)), fY = target(Y);
  FB = { ms, T, F, Z, A, Y, fA, fY, fR, Rf, Rz, rw, rh, f: [ms, ...F, ...fA, fY, fR], r, t: [...[...T, ...A, Y, Z].map(q => q.t), Rf, Rz] }; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
const roofD = () => dm.W - dm.sea;
function draw(dt) {
  const cam = camera(dt), orbv = st.view === 'out', dk = DOCK.on(), out = orbv || dk, now = performance.now(), Lk = look(), hi = gfx();
  const thC = orbv ? orb.az : 0, Sc = orbv ? wrapTo((thC - spin) * R, C) : cam.S, A = orbv ? thC : cam.S / R + spin, here = mapOf(Sc), mc = here.m, dc = clamp(dOf(out ? 0 : cam.z), -dm.sea, DT + 3000);
  if (geoDirty) { buildSheets(); geoDirty = false; }
  const mv = Math.hypot(wrapTo(Sc - gen.S, C), dOf(cam.z) - gen.d); if (instDirty || gen.out !== out || (!out && (mv > 20 + cam.h * .15 + (BOAT.here() ? 45 : 0) || Math.abs(cam.h - gen.h) > 30 + gen.h * .3) && now - gen.t > 120)) { plant(Sc, out ? 0 : cam.z, out ? 0 : Math.max(0, cam.h - 2), out); instDirty = false; }
  if (!out && cam.h < 25 && dm.sand > 3 && Math.hypot(wrapTo(Sc - tuftAt.S, C), cam.z - tuftAt.z) > 3) tufts(Sc, cam.z); if (out || cam.h >= 25) PV.tuft.c = 0;
  if (!out || C < 4000) nearMap(N === 1 && P < NW.w ? M0 + P / 2 : clamp(mc, M0, M0 + P), out ? 60 : Math.max(dc, 0));
  const as = cv.width / cv.height, ty = Math.tan(cam.fov * Math.PI / 360) * (as < 1 ? 1.12 : 1), tx = ty * as, [r, u, b] = cam.B;
  const VP = new Float32Array([r[0] / tx, u[0] / ty, 0, -b[0], r[1] / tx, u[1] / ty, 0, -b[1], r[2] / tx, u[2] / ty, 0, -b[2], 0, 0, 0, 0]), ey = [0, cam.h, cam.z], Ls = norm([.5, -.2, .84]), ca = Math.cos(A), sa = Math.sin(A);
  const oi = new Int32Array(8), of = new Float32Array(8); K.forEach((k, i) => { const x = Sc / k.l, f = Math.floor(x); oi[i * 2] = f; oi[i * 2 + 1] = k.N; of[i * 2] = x - f; of[i * 2 + 1] = 1 / k.l; });
  const ribL = C / Math.max(6, Math.round(C / clamp(.55 * dm.H, 7, 500))), wet = !out && cam.h < 60 ? Lk.uWet * ss(60, 25, cam.h) : 0, bR = out ? (C < 9000 ? 1e6 : 0) : ((touch ? 700 : 1400) + cam.h * 1.5) * ss(9000, 5000, cam.h);
  if (dk) DOCK.expo(Lk); const vac = out ? 0 : ss(0, 1.6, cam.h - roofAt(cam.z)); Lk.ray = Lk.ray.map(v => v * (1 - vac)); // above the roof glass there is no air to glow
  UN = { ...Lk, uVac: vac, uVP: VP, uEye: ey, uLo: [Ls[0] * ca + Ls[1] * sa, -Ls[0] * sa + Ls[1] * ca, Ls[2]], uLs: Ls, uR: R, uW: dm.W, uH: dm.H, uHw: dm.Hw, uDS: 0, uT: time % 3600, uOut: out ? 1 : 0, uMir: 0, uOff: 0, uOi: oi, uOf: of, uCl: sunny ? mix(ss(200, 700, dm.H) * (1 - .35 * st.lk[1]), Lk.uCl, sunny.k) : ss(200, 700, dm.H) * (1 - .35 * st.lk[1]), uMap: [mc, M0, P, dm.zB], uSea: [dm.sand, LT, DT, out ? 0 : dc], uFD: 1, uFC: 2, uND: 3, uNC: 4, uNW: [NW.x, NW.y, 1 / NW.w, 1 / NW.h], uBR: Math.max(bR, 1), uWet: wet,
    uB: new Float32Array([...r, ...u, ...b]), uTan: [tx, ty], uA: A, uPix: 2 * ty / cv.height, uPx: cv.height / (2 * ty), uLift: 0, uPan: sheets.panel, uHub: 0, uPl: 0, uRad: out ? 1.4 * Math.sqrt(R / 60) : dm.rs, uTop: R - dm.rh, uRib: [(Sc / ribL) % 256, 1 / ribL], uSpin: Sc, uEng: 1, uTx: 6, uName: [...SIGN.ship, Math.max(3, Math.round(C / (dm.W * .40 * SIGN.ship[2] * 2.2)))], uAt: SIGN.at,
    uSh: 11, uEnv: 12, uRf: 17, uRz: 18, uRfK: 0, uRoadMirror: 0, uScr: [1 / cv.width, 1 / cv.height, FB.rh], uTl: [1, 0, 0, 0, 1, 0, 0, 0, 1], uLm: [mc, dm.zB - cam.z], uEnvK: 0, uShK: [0, 0, 0, 0], uSM: SMAT };
  UN.uRb = UN.uRib;
  for (const [i, T] of [[1, farT.D], [2, farT.C], [3, nearT.D], [4, nearT.C]]) bind(i, T);
  gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.enable(gl.DEPTH_TEST);
  const sheet = (Q, k, e) => { use(Q, e); gl.bindVertexArray(sheetV); gl.drawElements(gl.TRIANGLES, sheets[k][1], gl.UNSIGNED_INT, sheets[k][0] * 4); }, inst = (Q, v, n, c, e) => { if (!c) return; use(Q, e); gl.bindVertexArray(v); v.ix ? gl.drawElementsInstanced(gl.TRIANGLES, n, v.ix, 0, c) : gl.drawArraysInstanced(gl.TRIANGLES, 0, n, c); };
  // everything that moves
  GATE.update(cam, Sc, dt, level); const gt = out ? null : GATE.now, eyes = (x, z, yaw) => { if (!gt) return; const D = Math.hypot(gt.x - x, gt.z - z), b = turnTo(yaw, Math.atan2(gt.z - z, gt.x - x)); if (D < 15 && Math.abs(b) < 1.8) return clamp(b, -.95, .95) * ss(15, 11, D); }; // everyone stares at the alligator
  moveTraffic(Sc, out ? 0 : dOf(cam.z), out ? 1e9 : cam.h); const bl = [], cast = [], near = [...gen.pa], far = [...gen.pf], gx = wrapTo(gen.S - Sc, C), gsh = l => l.map(q => { const c = q.slice(); c[0] += gx; return c; }), au = gsh(near), fa = gsh(far), drive = st.view === 'drive';
  for (const t of traffic) { const x = t.S - Sc; if (drive && Math.hypot(wrapTo(t.S - me.S, C), t.z - me.z) < (car.cruise || car.demo || me.h > 0 ? (t.dir ? Math.abs(turnTo(t.y, car.hd)) < 1 ? 12 : 4 : 5) : 2.2)) continue; const q = carOf(t.k, 1), g = Math.hypot(x, t.z - cam.z, cam.h); (g < 45 ? au : fa).push([x, 0, t.z, q.s, t.y, 0, t.r || .01, ...q.c, q.k]); if (g < 36) cast.push({ x, h: 0, z: t.z, yaw: t.y, s: 1, i: 140 + Math.floor(hs(t.k, 3, 9) * 60), mode: 'sit', car: q.k, look: eyes(x, t.z, t.y) ?? .25 * Math.sin(time * .5 + t.k) }); }
  if (!out && cam.h < 400) for (const p of PEOPLE) { const g = gt || GATE.ev ? GATE.man(p) : null, S = Sc + wrapTo(p.o + p.d * (p.v * (p.run ? 2.4 : 1) * time - (g ? g[0] : 0)) - Sc, 260 > C ? C : 260), m = mapOf(S).m, d = p.way === 2 ? -dm.sand * .34 + p.l * 1.2 : p.way ? odAt(m) + 7.2 + p.l * 1.1 : odAt(m) - 7.4 + p.l * 1.1, z = zOf(d); if (d > roofD() - 1 || p.way && p.way < 2 && bAt(m, d, .25)) continue; const dz = z - cam.z, nr = cam.h < 3 ? ss(9, 3, Math.hypot(S - Sc, dz)) * Math.max(0, 1.7 - Math.abs(dz)) : 0; const v = p.v * (p.run ? 2.4 : 1); cast.push({ x: S - Sc, h: 0, z: z + (dz < 0 ? -nr : nr), yaw: p.v ? p.d < 0 ? Math.PI : 0 : p.yaw, s: p.s, i: p.i, mode: p.v ? 'walk' : 'stand', run: p.run, v, dist: v * time + p.o - (g ? g[0] : 0), kind: p.kind, still: g ? 1 - g[1] : 0, look: eyes(S - Sc, z, p.v ? p.d < 0 ? Math.PI : 0 : p.yaw) }); }
  for (const o of balls) bl.push([o.S - Sc, o.h, o.z, 0, 0, 1, 0, 1, 1, 1]); const bo = out ? [] : boats(Sc); props('ball', bl); BOAT.prep(Sc, cam); const boating = BOAT.here(); if (!boating) RIDE.roll = (RIDE.roll + car.v * dt) % 1e4; props('boat', [...bo.map(q => [q.x, q.y - .1, q.z, 0, q.dir > 0 ? 0 : Math.PI, 1, 0, 1, 1, 1]), ...BOAT.more]); const go = autos => autos.filter(q => Math.hypot(q[0], q[2] - cam.z) < 240).slice(0, 220), mine = drive && !boating ? [me.S - Sc, me.h, me.z, 1, car.hd, car.steer * .8, RIDE.roll || .01, .74, .73, .70, 'open'] : [wrapTo(ride.S - Sc, C), 0, ride.z, 1, ride.y, 0, 0, .74, .73, .70, 'open'], seen = (x, h, z) => { const a = x / R, s = Math.sin(a / 2), X = (R - h) * Math.sin(a), Y = 2 * R * s * s + h * Math.cos(a) - cam.h, Z = z - cam.z, d = -(b[0] * X + b[1] * Y + b[2] * Z); return X * X + Y * Y + Z * Z < 150 || d > 0 && Math.abs(r[0] * X + r[1] * Y + r[2] * Z) < d * tx + 9; }, autos = out ? [...au, ...fa] : [mine, ...au, ...fa].filter(q => seen(q[0], q[1], q[2])); /* only what the camera can see */ CAR.place(autos, cam, NEAR[level]); if (dk) cast.push(...DOCK.crew(Sc)); if (boating) BOAT.crew(cast); else if (drive) cast.unshift({ x: me.S - Sc, h: me.h, z: me.z, yaw: car.hd, s: 1, hero: 1, mode: 'sit', car: 'open', steer: car.steer, look: -clamp(car.steer * .8, -.5, .5) }); CROWD.place(cast.filter(q => seen(q.x, q.h, q.z)), cam, time, NEAR[level]); const lit = go(autos); poolN = lit.length; if (poolN) fill(poolI, new Float32Array(lit.flatMap(q => [q[0], q[1], q[2], q[3] === 1 ? 1 : 0, q[4], q[5], q[6] ? 1 : 0, 1, 1, 1])));
  // which blocks of buildings are in reach
  const pass = [], js = N === 1 ? [0] : N === 2 ? [0, mc > M0 + P / 2 ? 1 : -1] : [-1, 0, 1], dMax = roofD(); if (!out || C < 9000) for (const j of js) for (const q of GRP) { if (q.s1 < M0 || q.s0 > M0 + P || q.d0 > dMax) continue; const hw = (q.s1 - q.s0) / 2, x = Math.abs(N === 1 ? wrapTo((q.s0 + q.s1) / 2 - mc, C) : (q.s0 + q.s1) / 2 - mc + j * P), gs = Math.max(0, x - hw), gd = Math.max(0, q.d0 - dc, dc - q.d1), e = gs + Math.max(0, gd - bR * .3); if (e > (q.tall && !out ? 9000 : bR)) continue; pass.push([q, j, gs + gd]); } pass.sort((a, b) => a[2] - b[2]);
  const offs = j => j * P - mc, DS = { uDS: gx }, D0 = {};
  const city = (s, lim, e = {}) => { for (const [k, Q, nk, vk] of [['wall', PR['wall' + s], 'nw', 'wv'], ['roof', PR['roof' + s], 'nr', 'rv']]) { use(Q, e); let lj = null; for (const [q, j, g] of pass) { if (g > lim) break; if (j !== lj) { gl.uniform1f(Q.u.uOff[0], offs(j)); lj = j; } gl.bindVertexArray(q[vk]); gl.drawArraysInstanced(gl.TRIANGLES, 0, k === 'wall' ? 6 : 3, q[nk]); } } };
  const green = (s, e = {}, near = 9) => { for (const p of plants) p.s.forEach((m, i) => { if (i % 3 > near) return; const low = s && i === 0; inst(PR[m.kind + (s === 'L' ? '' : s)], low ? pS(p.s[0]) : m.v, low ? palmLow.n : m.n, m.c, { uOff: offs(p.j), ...e }); }); };
  const things = (s, e = {}, only) => { for (const k of only || Object.keys(PV)) if (k !== 'tuft' && k !== 'race') { const m = s === 'S' && PV[k].low || PV[k]; inst(PR['prop' + s], m.v, m.n, PV[k].c, { ...(STILL.has(k) ? DS : D0), ...e }); } };
  const ledges = (s, lim) => { const Q = PR['ledge' + s]; use(Q, { uRng: lim }); let lj = null; for (const [q, j, g] of pass) { if (g > lim) break; if (q.tall && !s && g > lim * .5) continue; if (j !== lj) { gl.uniform1f(Q.u.uOff[0], offs(j)); lj = j; } gl.bindVertexArray(q.lv); gl.drawArraysInstanced(gl.TRIANGLES, 0, LEDN, q.nw); } };
  const pools = () => { if (!poolN) return; if (!plV.v) plV.v = vao([[poolB, 2, [[0, 2, 0]]], [poolI, 10, [[1, 4, 0], [2, 3, 4]], 1]]); inst(PR.pool, plV.v, 72, poolN, D0); }, LR = out || cam.h > 160 ? 0 : (hi ? 150 : 70) * (touch ? .5 : 1);
  const signs = e => {
    const drawSigns = (v, n) => { for (const j of js) inst(PR.sign, v, 6, n, { uTx: 5, uOff: offs(j), ...e }); };
    // The solid panels can hide one another, the rooftop lettering glows through its halo.
    if (SIGN.blades) { gl.depthMask(true); drawSigns(SIGN.side, SIGN.blades); gl.depthMask(false); }
    drawSigns(SIGN.v, SIGN.n);
  };
  const over = f => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); f(); gl.depthMask(true); gl.disable(gl.BLEND); };
  const clear = () => { gl.clearColor(0, 0, 0, 1); gl.clearDepth(REV ? 0 : 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.depthFunc(REV ? gl.GEQUAL : gl.LEQUAL); };
  fill(spI, new Float32Array(Array.from({ length: SPOKES }, (_, i) => [wrapTo(i * C / SPOKES - Sc, C), spokeZ(), 0, 0]).flat()));

  // the sun's view of the streets, near, middling and far
  const sunK = out || !hi ? 0 : clamp((st.lk[0] + st.lk[1] - .04) * 3, 0, 1) * ss(.0, .07, Lk.uL[1]);
  if (sunK > 0) {
    const L = Lk.uL, X = norm(cross([0, 1, 0], L)), Y = cross(L, X), hh = Math.max(cam.h, 0), F = [-b[0], 0, -b[2]], fl = Math.hypot(F[0], F[2]) || 1, tx = [];
    const begin = () => { gl.viewport(0, 0, SMN, SMN); gl.depthFunc(gl.LEQUAL); gl.clearDepth(1); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); }; SH.tick++;
    [15 + hh * .7, 64 + hh * 1.6, 330 + hh * 3.6].forEach((rad, i) => {
      const W = SH.was[i], dS = W ? wrapTo(Sc - W.S, C) : 0, dz = W ? cam.z - W.z : 0, keep = W && Math.abs(W.D / st.D - 1) < .02 && dot(W.L, L) > .99999 && Math.abs(W.rad - rad) < rad * .04 && Math.hypot(dS, dz) < rad * .08 && dot(W.F, F) > .985 * fl * Math.hypot(...W.F) && (SH.tick + i) % (hi > 1 ? [1, 2, 5] : [1, 3, 8])[i];
      const col = rows => [0, 1, 2, 3].flatMap(n => [...rows.map(v => v[n]), n === 3 ? 1 : 0]);
      if (keep) { SMAT.set(col(W.rows.map(v => [v[0], v[1], v[2], v[3] + v[0] * dS + v[2] * dz])), i * 16); tx.push(W.t); return; } begin();
      const t = 2 * rad / SMN, k = rad * .62 / fl, c = [F[0] * k, Math.min(hh, 4), F[2] * k], ab = [Sc + c[0], c[1], cam.z + c[2]], q = (V, e) => { const v = dot(ab, V); return Math.round(v / t) * t - v; }, dx = q(X), dy = q(Y), o = c.map((v, n) => v + X[n] * dx + Y[n] * dy), zr = rad * 1.5 + Math.min(dm.H, 190) / Math.max(L[1], .12);
      const row = (V, s) => [V[0] * s, V[1] * s, V[2] * s, -dot(o, V) * s], [x, y, z] = [row(X, .5 / rad), row(Y, .5 / rad), row(L, -.5 / zr)]; x[3] += .5; y[3] += .5; z[3] += .5;
      SMAT.set(col([x, y, z]), i * 16); SH.was[i] = { S: Sc, z: cam.z, D: st.D, L, F, rad, t, rows: [x, y, z] };
      UN.uSV = new Float32Array([0, 1, 2, 3].flatMap(n => { const l = n === 3 ? 1 : 0; return [x[n] * 2 - l, y[n] * 2 - l, REV ? z[n] : z[n] * 2 - l, l]; }));
      tx.push(t); gl.bindFramebuffer(gl.FRAMEBUFFER, SH.f[i]); gl.clear(gl.DEPTH_BUFFER_BIT); city('S', rad * 1.8 + 60 / Math.max(L[1], .12)); if (i < 2 && LR) ledges('S', Math.min(LR, i ? 80 : 45)); green('S', {}, i); things('S', {}, i < 2 ? null : ['tower', 'shade']); CAR.shadow(i ? 2 : 1); if (i < 2) { BOAT.hullDraw(PR.propS); CROWD.shadow(i + 1); GATOR.shadow(i + 1); }
    });
    gl.disable(gl.POLYGON_OFFSET_FILL); UN.uShK = [...tx, sunK];
  }
  gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D_ARRAY, SH.t);

  // the street as a mirror would see it: one side of a cube each frame, for cars, glass and the light around you
  const envs = () => { gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_CUBE_MAP, ENV.c[ENV.now].t); };
  if (!out) {
    const far = Math.hypot(wrapTo(Sc - ENV.S, C), cam.z - ENV.z, cam.h - ENV.h) > 25 + cam.h * .3 || Math.abs(ENV.D / st.D - 1) > .5, n = far ? 6 : (ENV.beat = !ENV.beat) ? 1 : 0; if (far) ENV.side = 0; UN.uEnvK = ENV.ok && !far ? .55 : 0; envs(); const keep = UN;
    for (let i = 0; i < n; i++) {
      const k = ENV.side, [sc, tc, ma] = SIDES[k], E = ENV.c[1 - ENV.now]; UN = { ...keep, uVP: new Float32Array([0, 1, 2].flatMap(a => [sc[a], tc[a], 0, ma[a]]).concat([0, 0, 0, 0])), uB: new Float32Array([...sc, ...tc, ...ma.map(v => -v)]), uTan: [1, 1], uPix: 2 / ENVN, uPx: ENVN / 2, uWet: 0, uBR: Math.min(keep.uBR, 420) };
      gl.bindFramebuffer(gl.FRAMEBUFFER, E.f[k]); gl.viewport(0, 0, ENVN, ENVN); clear(); gl.disable(gl.DEPTH_TEST); use(PR.sky); full(); gl.enable(gl.DEPTH_TEST); sheet(PR.ground, 'ground'); city('', 420); green('L'); things('', {}, ['lamp']); CAR.far(); sheet(PR.hull, 'hull'); over(() => { signs(); sheet(PR.glass, 'canopy'); });
      if (++ENV.side === 6) { ENV.side = 0; ENV.now = 1 - ENV.now; ENV.ok = true; envs(); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); }
    }
    UN = keep; if (far) Object.assign(ENV, { S: Sc, z: cam.z, h: cam.h, D: st.D }); else if (ENV.side === 0) Object.assign(ENV, { S: Sc, z: cam.z, h: cam.h });
    UN.uEnvK = ENV.ok ? .55 : 0; envs();
  } else envs();

  // over the bay, first draw the city upside down: the water looks it up, broken by the waves
  const rk = out || !hi || !BOAT.inBay(cam) || cam.h > 60 ? 0 : ss(60, 30, cam.h) * ss(-1, -9, shore(mc, dc)); gl.activeTexture(gl.TEXTURE18); gl.bindTexture(gl.TEXTURE_2D, FB.Rz); gl.activeTexture(gl.TEXTURE17); gl.bindTexture(gl.TEXTURE_2D, FB.Rf); if (rk > 0) {
    const e = { uMir: 2, uEnvK: 0, uShK: [0, 0, 0, 0] }; gl.bindFramebuffer(gl.FRAMEBUFFER, FB.fR); gl.viewport(0, 0, FB.rw, FB.rh); gl.clearColor(0, 0, 0, 0); gl.clearDepth(REV ? 0 : 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.depthFunc(REV ? gl.GEQUAL : gl.LEQUAL);
    city('', 1e9, e); things('', e); BOAT.hullDraw(PR.prop, e); sheet(PR.hull, 'hull', e); over(() => { signs(e); BOAT.lights(e); }); gl.activeTexture(gl.TEXTURE17); gl.generateMipmap(gl.TEXTURE_2D);
  }
  // The bay and the street share one reflection buffer. At the lowest
  // quality, or over water, blend the street directly under the ground.
  const roadMirror = wet > 0 && hi > 0 && !rk, direct = wet > 0 && !roadMirror;
  const wa = { uRfK: rk, uRoadMirror: roadMirror ? 1 : 0 };
  const street = () => {
    const e = { uMir: 1 };
    gl.disable(gl.DEPTH_TEST); use(PR.sky, e); full(); gl.enable(gl.DEPTH_TEST);
    city('', 170, e); things('', e, ['lamp']); CAR.draw(0, e, true);
    CROWD.draw({ uTm: time, ...e }, 1); GATOR.draw(e, 1); over(() => signs(e));
  };
  if (roadMirror) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, FB.fR); gl.viewport(0, 0, FB.rw, FB.rh); clear(); street();
    gl.activeTexture(gl.TEXTURE17); gl.generateMipmap(gl.TEXTURE_2D);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, FB.ms); gl.viewport(0, 0, cv.width, cv.height); clear();
  const late = REV && !direct;
  if (direct) {
    street(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    sheet(PR.ground, 'ground', wa); gl.disable(gl.BLEND);
  } else if (!late) { gl.disable(gl.DEPTH_TEST); use(PR.sky); full(); gl.enable(gl.DEPTH_TEST); }
  city('', 1e9); if (LR) ledges('', LR); things(''); BOAT.hullDraw(PR.prop); DOCK.draw(Sc, cam); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); CROWD.draw({ uTm: time, ...(dk ? DOCK.lamp : {}) }); if (!out) GATOR.draw(); CAR.draw(); green(''); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); inst(PR.prop, PV.tuft.v, PV.tuft.n, PV.tuft.c, DS); inst(PR.spoke, spV, spB.length / 2, SPOKES, D0); if (!direct) sheet(PR.ground, 'ground', wa); sheet(PR.hull, 'hull'); if (late) { use(PR.sky); full(); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); if (!out) { pools(); CAR.draw(1); } signs();
  Throws.project(Sc, ey, cam.B, tx, ty);
  const rb = []; for (const q of bo) for (const sd of [-1, 1]) { const pts = []; for (let i = 0; i < 14; i++) pts.push(toCam(Sc + q.x - q.dir * (4 + i * 3.4), .07, q.z + sd * (.7 + i * .42), Sc, ey)); wake(rb, pts, .34); }
  for (const o of balls) {
    const alpha = Throws.opacity(o); if (!alpha) continue;
    const f = p => toCam(p[0], p[1], p[2], Sc, ey);
    if (o.gh.length > 1) ribbon(rb, o.gh.filter((_, i) => i % 3 === 0 || i === o.gh.length - 1).map(f), [.35, .98, .92, .8 * alpha], .016, .5);
    ribbon(rb, [...o.tr, [o.S, o.h, o.z]].map(f), [1, .16, .52, .95 * alpha], .026);
  }
  if (dk) DOCK.jets(rb, DOCK.toEye(Sc, cam)); if (!out) DAY.trails(rb, p => toCam(p[0], p[1], p[2], Sc, ey), cam); if (rb.length) { fill(ribB, new Float32Array(rb)); use(PR.rib); gl.bindVertexArray(ribV); gl.drawArrays(gl.TRIANGLES, 0, rb.length / 7); }
  if (!out) BOAT.sea();
  if (UN.uCl > .01) sheet(PR.cloud, 'ground', { uLift: dm.H * .62 });
  sheet(PR.glass, 'hub', { uPan: 3 / (2 * dm.Lh), uHub: 12 / TAU }); sheet(PR.glass, 'canopy'); if (!out) BOAT.lights(); gl.depthMask(true); gl.disable(gl.BLEND);
  const cs = v => [dot(v, r) / tx, dot(v, u) / ty, -dot(v, b)], [sx, sy, sw] = cs(Lk.uL);
  film(Lk, { hi, tan: [tx, ty], sun: !out && sw > .05 && sunK > 0 && Math.abs(sx / sw) < 1.6 && Math.abs(sy / sw) < 1.6 ? [sx / sw * .5 + .5, sy / sw * .5 + .5] : null, edge: ss(1.58, 1, Math.max(Math.abs(sx / sw), Math.abs(sy / sw))) }); // beams fade as the sun leaves the picture
  if (orbv) { const px = 2 * orb.d * R * ty / view.clientHeight, raw = px * 130, p = 10 ** Math.floor(Math.log10(raw)), n = [1, 2, 5, 10].reduce((a, c) => Math.abs(c * p - raw) < Math.abs(a * p - raw) ? c : a) * p; $('bar').style.width = n / px + 'px'; setText('barT', dist(n)); }
}
function film(Lk, o) { // resolve, then occlusion, sun shafts and bloom, then the print
  const { T, F, Z, A, Y } = FB, n = T.length, [a, b] = [T[0].a, T[0].b]; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, FB.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F[0]); gl.blitFramebuffer(0, 0, a, b, 0, 0, a, b, gl.COLOR_BUFFER_BIT | (o.hi > 1 ? gl.DEPTH_BUFFER_BIT : 0), gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); gl.disable(gl.DEPTH_TEST);
  const pass = (Q, f, t, e) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, t.a, t.b); use(Q, e); full(); }; bind(13, Z);
  if (o.hi > 1) { pass(PR.ao, FB.fA[0], A[0], { uDz: 13, uTan: o.tan, uRes: [A[0].a, A[0].b] }); bind(14, A[0]); pass(PR.blur, FB.fA[1], A[1], { uDz: 13, uTx: 14, uRes: [A[0].a, A[0].b] }); }
  if (o.hi > 1 && o.sun) pass(PR.ray, FB.fY, Y, { uDz: 13, uSun: o.sun, uTan: o.tan }); bind(14, A[1]); bind(15, Y);
  for (let i = 1; i < n; i++) { bind(9, T[i - 1]); pass(PR.down, F[i], T[i], { uTx: 9, uPxl: [1 / T[i - 1].a, 1 / T[i - 1].b], uCut: i === 1 ? Lk.cut : 0 }); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = n - 1; i > 1; i--) { bind(9, T[i]); pass(PR.up, F[i - 1], T[i - 1], { uTx: 9, uPxl: [1 / T[i].a, 1 / T[i].b], uK: .85 }); } gl.disable(gl.BLEND);
  bind(9, T[0]); bind(10, T[1]); pass(PR.film, null, T[0], { uTx: 9, uBl: 10, uAo: 14, uRy: 15, uRes: [a, b], uBlo: Lk.blo, uNight: UN.uOut ? 0 : Lk.uLit * (1 - .56 * Lk.uDusk), uGr: Lk.gr, uExp: Lk.exp, uAoK: o.hi > 1 ? .9 : 0, uRayC: o.hi > 1 && o.sun ? Lk.ray.map(v => v * o.edge) : [0, 0, 0], uVhs: st.vhs || winding() ? 1 : 0, uWind: winding() ? 1 : 0 });
}
