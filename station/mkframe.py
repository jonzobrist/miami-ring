p='v3/main.js';t=open(p).read()
# split out: screens(), draw(), film()
a=t.index("function screens(a, b) {");b=t.index("let refit = true;");t=t[:a]+t[b:]
a=t.index("const roofD = () =>");b=t.index("const STILL = new Set(");c=t.index("function film(Lk) {");d=t.index("// ---------- loop ----------")
old=t[a:b];open('v3/_olddraw.js','w').write(old+t[c:d])
t=t[:a]+t[b:c]+"//@FRAME\n"+t[d:]
open(p,'w').write(t)
def r(s,x,y):
    assert s.count(x)==1,(s.count(x),x[:90]);return s.replace(x,y)
D=old
D=r(D,"  const cam = camera(dt), out = st.view === 'out', now = performance.now(), Lk = look();","  const cam = camera(dt), out = st.view === 'out', now = performance.now(), Lk = look(), hi = gfx();")
D=r(D,"uAt: SIGN.at, uShade: .46 * st.lk[0] };","uAt: SIGN.at,\n    uSh: 11, uEnv: 12, uLm: [mc, dm.zB - cam.z], uEnvK: 0, uShK: [0, 0, 0, 0], uSM: SMAT };\n  UN.uRb = UN.uRib;")
i=D.index("  gl.bindFramebuffer(gl.FRAMEBUFFER, FB.ms);");j=D.index("  const sheet = (Q, k, e) =>")
D=D[:i]+"  gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.enable(gl.DEPTH_TEST);\n"+D[j:]
D=r(D,"  // everything that moves","  // everything that moves")
i=D.index("  const green = (s, e = {}, from = 0)");j=D.index("  if (out) { const px = 2 * orb.d")
new='''  const green = (s, e = {}, near = 9) => { for (const p of plants) p.s.forEach((m, i) => { if (i % 3 > near) return; const low = s && i === 0; inst(PR[m.kind + (s === 'L' ? '' : s)], low ? pS(p.s[0]) : m.v, low ? plants[0].s[1].n : m.n, m.c, { uOff: offs(p.j), ...e }); }); };
  const things = (s, e = {}, only) => { for (const k of only || Object.keys(PV)) if (k !== 'tuft') inst(PR['prop' + s], PV[k].v, PV[k].n, PV[k].c, { ...(STILL.has(k) ? DS : D0), ...e }); };
  const signs = e => { if (!SIGN.n) return; for (const j of js) inst(PR.sign, SIGN.v, 6, SIGN.n, { uTx: 5, uOff: offs(j), ...e }); };
  const over = f => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); f(); gl.depthMask(true); gl.disable(gl.BLEND); };
  const clear = () => { gl.clearColor(0, 0, 0, 1); gl.clearDepth(REV ? 0 : 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.depthFunc(REV ? gl.GEQUAL : gl.LEQUAL); };
  fill(spI, new Float32Array(Array.from({ length: SPOKES }, (_, i) => [wrapTo(i * C / SPOKES - Sc, C), spokeZ(), 0, 0]).flat()));

  // the sun's view of the streets, near, middling and far
  const sunK = out || !hi ? 0 : clamp((st.lk[0] + st.lk[1] - .04) * 3, 0, 1);
  if (sunK > 0) {
    const L = Lk.uL, X = norm(cross([0, 1, 0], L)), Y = cross(L, X), hh = Math.max(cam.h, 0), F = [-b[0], 0, -b[2]], fl = Math.hypot(F[0], F[2]) || 1, tx = [];
    gl.viewport(0, 0, SMN, SMN); gl.depthFunc(gl.LEQUAL); gl.clearDepth(1); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    [15 + hh * .7, 64 + hh * 1.6, 330 + hh * 3.6].forEach((rad, i) => {
      const t = 2 * rad / SMN, k = rad * .62 / fl, c = [F[0] * k, Math.min(hh, 4), F[2] * k], ab = [Sc + c[0], c[1], cam.z + c[2]], q = (V, e) => { const v = dot(ab, V); return Math.round(v / t) * t - v; }, dx = q(X), dy = q(Y), o = c.map((v, n) => v + X[n] * dx + Y[n] * dy), zr = rad * 1.5 + Math.min(dm.H, 190) / L[1];
      const row = (V, s) => [V[0] * s, V[1] * s, V[2] * s, -dot(o, V) * s], [x, y, z] = [row(X, .5 / rad), row(Y, .5 / rad), row(L, -.5 / zr)]; x[3] += .5; y[3] += .5; z[3] += .5;
      const col = [0, 1, 2, 3].flatMap(n => [x[n], y[n], z[n], n === 3 ? 1 : 0]); SMAT.set(col, i * 16);
      UN.uSV = new Float32Array([0, 1, 2, 3].flatMap(n => { const l = n === 3 ? 1 : 0; return [x[n] * 2 - l, y[n] * 2 - l, REV ? z[n] : z[n] * 2 - l, l]; }));
      tx.push(t); gl.bindFramebuffer(gl.FRAMEBUFFER, SH.f[i]); gl.clear(gl.DEPTH_BUFFER_BIT); city('S', rad * 1.8 + 60 / L[1]); green('S', {}, i); things('S', {}, i < 2 ? null : ['tower', 'shade', 'auto', 'far', 'ride']);
    });
    gl.disable(gl.POLYGON_OFFSET_FILL); UN.uShK = [...tx, sunK];
  }
  gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D_ARRAY, SH.t);

  // the street as a mirror would see it: one side of a cube each frame, for cars, glass and the light around you
  const envs = () => { gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_CUBE_MAP, ENV.c[ENV.now].t); };
  if (!out) {
    const far = Math.hypot(wrapTo(Sc - ENV.S, C), cam.z - ENV.z, cam.h - ENV.h) > 25 + cam.h * .3 || ENV.D !== st.D, n = far ? 6 : 1; if (far) ENV.side = 0; UN.uEnvK = ENV.ok && !far ? .55 : 0; envs(); const keep = UN;
    for (let i = 0; i < n; i++) {
      const k = ENV.side, [sc, tc, ma] = SIDES[k], E = ENV.c[1 - ENV.now]; UN = { ...keep, uVP: new Float32Array([0, 1, 2].flatMap(a => [sc[a], tc[a], 0, ma[a]]).concat([0, 0, 0, 0])), uB: new Float32Array([...sc, ...tc, ...ma.map(v => -v)]), uTan: [1, 1], uPix: 2 / ENVN, uPx: ENVN / 2, uWet: 0, uBR: Math.min(keep.uBR, 420) };
      gl.bindFramebuffer(gl.FRAMEBUFFER, E.f[k]); gl.viewport(0, 0, ENVN, ENVN); clear(); gl.disable(gl.DEPTH_TEST); use(PR.sky); full(); gl.enable(gl.DEPTH_TEST); sheet(PR.ground, 'ground'); city('', 420); green('L'); things('', {}, ['lamp', 'far']); sheet(PR.hull, 'hull'); over(() => { signs(); sheet(PR.glass, 'canopy'); });
      if (++ENV.side === 6) { ENV.side = 0; ENV.now = 1 - ENV.now; ENV.ok = true; envs(); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); }
    }
    UN = keep; if (far) Object.assign(ENV, { S: Sc, z: cam.z, h: cam.h, D: st.D }); else if (ENV.side === 0) Object.assign(ENV, { S: Sc, z: cam.z, h: cam.h });
    UN.uEnvK = ENV.ok ? .55 : 0; envs();
  } else envs();

  gl.bindFramebuffer(gl.FRAMEBUFFER, FB.ms); gl.viewport(0, 0, cv.width, cv.height); clear(); gl.disable(gl.DEPTH_TEST); use(PR.sky, { uMir: wet > 0 ? 1 : 0 }); full(); gl.enable(gl.DEPTH_TEST);
  if (wet > 0) { const e = { uMir: 1 }; city('', 170, e); things('', e, ['lamp', 'person', 'auto', 'ride']); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); signs(e); gl.depthMask(true); sheet(PR.ground, 'ground'); gl.disable(gl.BLEND); }
  city('', 1e9); things(''); green(''); inst(PR.prop, PV.tuft.v, PV.tuft.n, PV.tuft.c, DS); inst(PR.spoke, spV, spB.length / 2, SPOKES, D0); if (!(wet > 0)) sheet(PR.ground, 'ground'); sheet(PR.hull, 'hull');
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); signs();
  const rb = []; for (const q of bo) for (const sd of [-1, 1]) { const pts = []; for (let i = 0; i < 14; i++) pts.push(toCam(Sc + q.x - q.dir * (4 + i * 3.4), .07, q.z + sd * (.7 + i * .42), Sc, ey)); wake(rb, pts, .34); }
  for (const o of balls) { const f = p => toCam(p[0], p[1], p[2], Sc, ey); if (o.gh.length > 1) ribbon(rb, o.gh.filter((_, i) => i % 3 === 0 || i === o.gh.length - 1).map(f), [.35, .98, .92, .8], .016, .5); ribbon(rb, [...o.tr, [o.S, o.h, o.z]].map(f), [1, .16, .52, .95], .026); }
  if (rb.length) { fill(ribB, new Float32Array(rb)); use(PR.rib); gl.bindVertexArray(ribV); gl.drawArrays(gl.TRIANGLES, 0, rb.length / 7); }
  if (UN.uCl > .01) sheet(PR.cloud, 'ground', { uLift: dm.H * .62 });
  sheet(PR.glass, 'hub', { uPan: 3 / (2 * dm.Lh), uHub: 12 / TAU }); sheet(PR.glass, 'canopy'); gl.depthMask(true); gl.disable(gl.BLEND);
  const cs = v => [dot(v, r) / tx, dot(v, u) / ty, -dot(v, b)], [sx, sy, sw] = cs(Lk.uL);
  film(Lk, { hi, tan: [tx, ty], sun: !out && sw > .05 && sunK > 0 && Math.abs(sx / sw) < 1.6 && Math.abs(sy / sw) < 1.6 ? [sx / sw * .5 + .5, sy / sw * .5 + .5] : null });
'''
D=D[:i]+new+D[j:]
F='''// ---------- frames: storage for light, shadows, reflections and the film chain ----------
const DFMT = REV ? [gl.DEPTH_COMPONENT32F, gl.FLOAT] : [gl.DEPTH_COMPONENT24, gl.UNSIGNED_INT], CFMT = HDR ? gl.RGBA16F : gl.RGBA8, BFMT = HDR && gl.getExtension('EXT_color_buffer_float') ? gl.R11F_G11F_B10F : CFMT;
const gfx = () => st.gfx === 0 ? 0 : 1, SMAT = new Float32Array(48);
function store(unit, fmt, a, b, min = gl.LINEAR) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, a, b); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, min], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return { t, unit, a, b }; }
const SH = (() => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, DFMT[0], SMN, SMN, 3); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
  const f = [0, 1, 2].map(i => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, t, 0, i); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return f; }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f }; })();
const ENVN = 128, SIDES = [[[0, 0, -1], [0, -1, 0], [1, 0, 0]], [[0, 0, 1], [0, -1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, -1]]];
const ENV = { side: 0, now: 0, ok: false, S: 1e9, z: 0, h: 0, D: 0, c: [0, 1].map(() => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 8, CFMT, ENVN, ENVN); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_CUBE_MAP, k, v);
  return { t, f: SIDES.map((_, i) => { const f = gl.createFramebuffer(), r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, DFMT[0], ENVN, ENVN); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); return f; }) }; }) };
gl.bindFramebuffer(gl.FRAMEBUFFER, null);
function screens(a, b) {
  if (FB) { for (const f of FB.f) gl.deleteFramebuffer(f); for (const r of FB.r) gl.deleteRenderbuffer(r); for (const t of FB.t) gl.deleteTexture(t); }
  const n = Math.min(4, ...[CFMT, DFMT[0]].map(f => gl.getInternalformatParameter(gl.RENDERBUFFER, f, gl.SAMPLES)[0] || 0)), rb = (fmt, at) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, fmt, a, b); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); return r; };
  const ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); const r = [rb(CFMT, gl.COLOR_ATTACHMENT0), rb(DFMT[0], gl.DEPTH_ATTACHMENT)];
  const T = [store(9, CFMT, a, b)], Z = store(13, DFMT[0], a, b, gl.NEAREST), F = [target(T[0])]; gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, Z.t, 0); let x = a >> 1, y = b >> 1; const A = [0, 1].map(() => store(14, gl.R8, Math.max(1, x), Math.max(1, y))), Y = store(15, gl.R8, Math.max(1, x >> 1), Math.max(1, y >> 1));
  for (let i = 1; i < 7; i++) { const t = store(9, BFMT, Math.max(1, x), Math.max(1, y)); T.push(t); F.push(target(t)); x >>= 1; y >>= 1; } const fA = A.map(q => target(q)), fY = target(Y);
  FB = { ms, T, F, Z, A, Y, fA, fY, f: [ms, ...F, ...fA, fY], r, t: [...T, ...A, Y, Z].map(q => q.t) }; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
'''
FILM='''function film(Lk, o) { // resolve, then occlusion, sun shafts and bloom, then the print
  const { T, F, Z, A, Y } = FB, n = T.length, [a, b] = [T[0].a, T[0].b]; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, FB.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F[0]); gl.blitFramebuffer(0, 0, a, b, 0, 0, a, b, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST);
  const pass = (Q, f, t, e) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, t.a, t.b); use(Q, e); full(); }; bind(13, Z);
  if (o.hi) { pass(PR.ao, FB.fA[0], A[0], { uDz: 13, uTan: o.tan, uRes: [A[0].a, A[0].b] }); bind(14, A[0]); pass(PR.blur, FB.fA[1], A[1], { uDz: 13, uTx: 14, uRes: [A[0].a, A[0].b] }); }
  if (o.hi && o.sun) pass(PR.ray, FB.fY, Y, { uDz: 13, uSun: o.sun, uTan: o.tan }); bind(14, A[1]); bind(15, Y);
  for (let i = 1; i < n; i++) { bind(9, T[i - 1]); pass(PR.down, F[i], T[i], { uTx: 9, uPxl: [1 / T[i - 1].a, 1 / T[i - 1].b], uCut: i === 1 ? Lk.cut : 0 }); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = n - 1; i > 1; i--) { bind(9, T[i]); pass(PR.up, F[i - 1], T[i - 1], { uTx: 9, uPxl: [1 / T[i].a, 1 / T[i].b], uK: .85 }); } gl.disable(gl.BLEND);
  bind(9, T[0]); bind(10, T[1]); pass(PR.film, null, T[0], { uTx: 9, uBl: 10, uAo: 14, uRy: 15, uRes: [a, b], uBlo: Lk.blo, uGr: Lk.gr, uExp: Lk.exp, uAoK: o.hi ? .9 : 0, uRayC: o.hi && o.sun ? Lk.ray : [0, 0, 0], uVhs: st.vhs || winding() ? 1 : 0, uWind: winding() ? 1 : 0 });
}
'''
open('v3/frame.js','w').write(F+D+FILM)
t=open(p).read()
def m(x,y):
    global t
    assert t.count(x)==1,(t.count(x),x[:80]);t=t.replace(x,y)
m("blo: [.08, .26, .36], cut: [.95, .78, .66], gr:","blo: [.05, .11, .15], cut: [1.1, .9, .7], exp: [1, 1, 1.05], ray: [[.30, .27, .22], [.95, .38, .20], [0, 0, 0]], gr:")
open(p,'w').write(t)
p='build.mjs';s=open(p).read()
if 'FRAME' not in s: s=s.replace("['TOURS','tours.js']]","['FRAME','frame.js'],['TOURS','tours.js']]")
open(p,'w').write(s)
p='v3/engine.js';t=open(p).read()
m("palmS: prog(palmVS(1), SHADOW_FS,","palmS: prog(palmVS(1), PALM_SFS,")
m("up: prog(SKY_VS, UP_FS, ['aP']),","up: prog(SKY_VS, UP_FS, ['aP']), ao: prog(SKY_VS, AO_FS, ['aP']), blur: prog(SKY_VS, BLUR_FS, ['aP']), ray: prog(SKY_VS, RAY_FS, ['aP']),")
open(p,'w').write(t)
