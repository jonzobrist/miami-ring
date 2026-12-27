const roofD = () => dm.W - dm.sea;
function draw(dt) {
  const cam = camera(dt), out = st.view === 'out', now = performance.now(), Lk = look();
  const thC = out ? orb.az : 0, Sc = out ? wrapTo((thC - spin) * R, C) : cam.S, A = out ? thC : cam.S / R + spin, here = mapOf(Sc), mc = here.m, dc = clamp(dOf(out ? 0 : cam.z), -dm.sea, DT + 3000);
  if (geoDirty) { buildSheets(); geoDirty = false; }
  const mv = Math.hypot(wrapTo(Sc - gen.S, C), dOf(cam.z) - gen.d); if (instDirty || gen.out !== out || (!out && (mv > 20 + cam.h * .15 || Math.abs(cam.h - gen.h) > 30 + gen.h * .3) && now - gen.t > 120)) { plant(Sc, out ? 0 : cam.z, out ? 0 : Math.max(0, cam.h - 2), out); instDirty = false; }
  if (!out && cam.h < 25 && dm.sand > 3 && Math.hypot(wrapTo(Sc - tuftAt.S, C), cam.z - tuftAt.z) > 3) tufts(Sc, cam.z); if (out || cam.h >= 25) PV.tuft.c = 0;
  if (!out || C < 4000) nearMap(N === 1 && P < NW.w ? M0 + P / 2 : clamp(mc, M0, M0 + P), out ? 60 : Math.max(dc, 0));
  const as = cv.width / cv.height, ty = Math.tan(cam.fov * Math.PI / 360) * (as < 1 ? 1.12 : 1), tx = ty * as, [r, u, b] = cam.B;
  const VP = new Float32Array([r[0] / tx, u[0] / ty, 0, -b[0], r[1] / tx, u[1] / ty, 0, -b[1], r[2] / tx, u[2] / ty, 0, -b[2], 0, 0, 0, 0]), ey = [0, cam.h, cam.z], Ls = norm([.5, -.2, .84]), ca = Math.cos(A), sa = Math.sin(A);
  const oi = new Int32Array(8), of = new Float32Array(8); K.forEach((k, i) => { const x = Sc / k.l, f = Math.floor(x); oi[i * 2] = f; oi[i * 2 + 1] = k.N; of[i * 2] = x - f; of[i * 2 + 1] = 1 / k.l; });
  const ribL = C / Math.max(6, Math.round(C / clamp(.55 * dm.H, 7, 500))), wet = !out && cam.h < 60 ? Lk.uWet * ss(60, 25, cam.h) : 0, bR = out ? (C < 9000 ? 1e6 : 0) : ((touch ? 700 : 1400) + cam.h * 1.5) * ss(9000, 5000, cam.h);
  UN = { ...Lk, uVP: VP, uEye: ey, uLo: [Ls[0] * ca + Ls[1] * sa, -Ls[0] * sa + Ls[1] * ca, Ls[2]], uLs: Ls, uR: R, uW: dm.W, uH: dm.H, uHw: dm.Hw, uDS: 0, uT: time % 3600, uOut: out ? 1 : 0, uMir: 0, uOff: 0, uOi: oi, uOf: of, uCl: ss(200, 700, dm.H) * (1 - .35 * st.lk[1]), uMap: [mc, M0, P, dm.zB], uSea: [dm.sand, LT, DT, out ? 0 : dc], uFD: 1, uFC: 2, uND: 3, uNC: 4, uNW: [NW.x, NW.y, 1 / NW.w, 1 / NW.h], uBR: Math.max(bR, 1), uWet: wet,
    uB: new Float32Array([...r, ...u, ...b]), uTan: [tx, ty], uA: A, uPix: 2 * ty / cv.height, uPx: cv.height / (2 * ty), uLift: 0, uPan: sheets.panel, uHub: 0, uPl: 0, uRad: out ? 1.4 * Math.sqrt(R / 60) : dm.rs, uTop: R - dm.rh, uRib: [(Sc / ribL) % 256, 1 / ribL], uSpin: Sc, uEng: 1, uTx: 6, uName: [...SIGN.ship, Math.max(3, Math.round(C / (dm.W * .40 * SIGN.ship[2] * 2.2)))], uAt: SIGN.at, uShade: .46 * st.lk[0] };
  for (const [i, T] of [[1, farT.D], [2, farT.C], [3, nearT.D], [4, nearT.C]]) bind(i, T);
  gl.bindFramebuffer(gl.FRAMEBUFFER, FB.ms); gl.viewport(0, 0, cv.width, cv.height); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  use(PR.sky, { uMir: wet > 0 ? 1 : 0 }); full(); gl.enable(gl.DEPTH_TEST);
  const sheet = (Q, k, e) => { use(Q, e); gl.bindVertexArray(sheetV); gl.drawElements(gl.TRIANGLES, sheets[k][1], gl.UNSIGNED_INT, sheets[k][0] * 4); }, inst = (Q, v, n, c, e) => { if (!c) return; use(Q, e); gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLES, 0, n, c); };
  // everything that moves
  moveTraffic(Sc, out ? 0 : dOf(cam.z), out ? 1e9 : cam.h); const pe = [], bl = [], near = [...gen.pa], far = [...gen.pf], gx = wrapTo(gen.S - Sc, C), gsh = l => l.map(q => { const c = q.slice(); c[0] += gx; return c; }), au = gsh(near), fa = gsh(far), drive = st.view === 'drive';
  for (const t of traffic) { const x = t.S - Sc; if (drive && Math.hypot(wrapTo(t.S - me.S, C), t.z - me.z) < (car.cruise || car.demo || me.h > 0 ? (t.dir ? Math.abs(turnTo(t.y, car.hd)) < 1 ? 12 : 4 : 5) : 2.2)) continue; (Math.hypot(x, t.z - cam.z, cam.h) < 75 ? au : fa).push([x, 0, t.z, 0, t.y, 1, 0, ...PAINT[Math.floor(hs(t.k, 1, 8) * 9)]]); }
  if (!out && cam.h < 400) for (const p of PEOPLE) { const S = Sc + wrapTo(p.o + p.d * p.v * (p.run ? 2.4 : 1) * time - Sc, 260 > C ? C : 260), m = mapOf(S).m, d = p.way === 2 ? -dm.sand * .34 + p.l * 1.2 : p.way ? odAt(m) + 7.2 + p.l * 1.1 : odAt(m) - 7.4 + p.l * 1.1, z = zOf(d); if (d > roofD() - 1 || p.way && p.way < 2 && bAt(m, d, .25)) continue; const dz = z - cam.z, nr = cam.h < 3 ? ss(9, 3, Math.hypot(S - Sc, dz)) * Math.max(0, 1.7 - Math.abs(dz)) : 0; pe.push([S - Sc, 0, z + (dz < 0 ? -nr : nr), 0, p.d < 0 ? Math.PI : 0, p.s, time * p.v * (p.run ? 7 : 4.4) + p.o, ...p.c]); }
  for (const o of balls) bl.push([o.S - Sc, o.h, o.z, 0, 0, 1, 0, 1, 1, 1]); const bo = out ? [] : boats(Sc); props('person', pe); props('ball', bl); props('auto', au); props('far', fa); props('boat', bo.map(q => [q.x, q.y - .1, q.z, 0, q.dir > 0 ? 0 : Math.PI, 1, 0, 1, 1, 1])); props('ride', out ? [] : [drive ? [me.S - Sc, me.h, me.z, 0, car.hd, 1, 0, 1, 1, 1] : [wrapTo(ride.S - Sc, C), 0, ride.z, 0, ride.y, 1, 0, 1, 1, 1]]);
  // which blocks of buildings are in reach
  const pass = [], js = N === 1 ? [0] : N === 2 ? [0, mc > M0 + P / 2 ? 1 : -1] : [-1, 0, 1], dMax = roofD(); if (!out || C < 9000) for (const j of js) for (const q of GRP) { if (q.s1 < M0 || q.s0 > M0 + P || q.d0 > dMax) continue; const hw = (q.s1 - q.s0) / 2, x = Math.abs(N === 1 ? wrapTo((q.s0 + q.s1) / 2 - mc, C) : (q.s0 + q.s1) / 2 - mc + j * P), gs = Math.max(0, x - hw), gd = Math.max(0, q.d0 - dc, dc - q.d1), e = gs + Math.max(0, gd - bR * .3); if (e > (q.tall && !out ? 9000 : bR)) continue; pass.push([q, j, gs + gd]); } pass.sort((a, b) => a[2] - b[2]);
  const offs = j => j * P - mc, DS = { uDS: gx }, D0 = {};
  const city = (s, lim, e = {}) => { for (const [k, Q, nk, vk] of [['wall', PR['wall' + s], 'nw', 'wv'], ['roof', PR['roof' + s], 'nr', 'rv']]) { use(Q, e); let lj = null; for (const [q, j, g] of pass) { if (g > lim) break; if (j !== lj) { gl.uniform1f(Q.u.uOff[0], offs(j)); lj = j; } gl.bindVertexArray(q[vk]); gl.drawArraysInstanced(gl.TRIANGLES, 0, k === 'wall' ? 6 : 3, q[nk]); } } };
  const green = (s, e = {}, from = 0) => { for (const p of plants) p.s.forEach((m, i) => { if (i % 3 >= from) inst(PR[m.kind + s], s === 'S' && i === 0 ? pS(p.s[0]) : m.v, s === 'S' && i === 0 ? plants[0].s[1].n : m.n, m.c, { uOff: offs(p.j), ...e }); }); };
  const things = (s, e = {}, only) => { for (const k of only || Object.keys(PV)) if (k !== 'tuft') inst(PR['prop' + s], PV[k].v, PV[k].n, PV[k].c, { ...(STILL.has(k) ? DS : D0), ...e }); };
  const signs = e => { if (!SIGN.n) return; for (const j of js) inst(PR.sign, SIGN.v, 6, SIGN.n, { uTx: 5, uOff: offs(j), ...e }); };
  if (wet > 0) { const e = { uMir: 1 }; city('', 170, e); things('', e, ['lamp', 'person', 'auto', 'ride']); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); signs(e); gl.depthMask(true); sheet(PR.ground, 'ground'); gl.disable(gl.BLEND); } else sheet(PR.ground, 'ground');
  if (st.lk[0] > .03) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); city('S', out ? 1e9 : 900); green('S'); things('S'); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.disable(gl.BLEND); }
  city('', 1e9); green(''); things(''); inst(PR.prop, PV.tuft.v, PV.tuft.n, PV.tuft.c, DS);
  fill(spI, new Float32Array(Array.from({ length: SPOKES }, (_, i) => [wrapTo(i * C / SPOKES - Sc, C), spokeZ(), 0, 0]).flat())); inst(PR.spoke, spV, spB.length / 2, SPOKES, D0);
  sheet(PR.hull, 'hull');
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); signs();
  const rb = []; for (const q of bo) for (const sd of [-1, 1]) { const pts = []; for (let i = 0; i < 14; i++) pts.push(toCam(Sc + q.x - q.dir * (4 + i * 3.4), .07, q.z + sd * (.7 + i * .42), Sc, ey)); wake(rb, pts, .34); }
  for (const o of balls) { const f = p => toCam(p[0], p[1], p[2], Sc, ey); if (o.gh.length > 1) ribbon(rb, o.gh.filter((_, i) => i % 3 === 0 || i === o.gh.length - 1).map(f), [.35, .98, .92, .8], .016, .5); ribbon(rb, [...o.tr, [o.S, o.h, o.z]].map(f), [1, .16, .52, .95], .026); }
  if (rb.length) { fill(ribB, new Float32Array(rb)); use(PR.rib); gl.bindVertexArray(ribV); gl.drawArrays(gl.TRIANGLES, 0, rb.length / 7); }
  if (UN.uCl > .01) sheet(PR.cloud, 'ground', { uLift: dm.H * .62 });
  sheet(PR.glass, 'hub', { uPan: 3 / (2 * dm.Lh), uHub: 12 / TAU }); sheet(PR.glass, 'canopy'); gl.depthMask(true); gl.disable(gl.BLEND);
  film(Lk);
  if (out) { const px = 2 * orb.d * R * ty / view.clientHeight, raw = px * 130, p = 10 ** Math.floor(Math.log10(raw)), n = [1, 2, 5, 10].reduce((a, c) => Math.abs(c * p - raw) < Math.abs(a * p - raw) ? c : a) * p; $('bar').style.width = n / px + 'px'; setText('barT', dist(n)); }
}
function film(Lk) { // resolve, bloom, grade
  const { T, F } = FB, n = T.length; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, FB.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F[0]); gl.blitFramebuffer(0, 0, T[0].a, T[0].b, 0, 0, T[0].a, T[0].b, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST);
  const go = (Q, i, e) => { gl.bindFramebuffer(gl.FRAMEBUFFER, i < 0 ? null : F[i]); const t = i < 0 ? T[0] : T[i]; gl.viewport(0, 0, t.a, t.b); use(Q, e); full(); };
  for (let i = 1; i < n; i++) { bind(9, T[i - 1]); go(PR.down, i, { uTx: 9, uPxl: [.5 / T[i - 1].a, .5 / T[i - 1].b].map(v => v * 2), uCut: i === 1 ? Lk.cut : 0 }); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = n - 1; i > 1; i--) { bind(9, T[i]); go(PR.up, i - 1, { uTx: 9, uPxl: [1 / T[i].a, 1 / T[i].b], uK: .85 }); } gl.disable(gl.BLEND);
  bind(9, T[0]); bind(10, T[1]); go(PR.film, -1, { uTx: 9, uBl: 10, uRes: [T[0].a, T[0].b], uBlo: Lk.blo, uGr: Lk.gr, uVhs: st.vhs || winding() ? 1 : 0, uWind: winding() ? 1 : 0 });
}

