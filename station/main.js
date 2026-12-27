// ---------- words and numbers ----------
const num = (v, d = 0) => v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const dist = m => { const a = Math.abs(m); return a < .01 ? num(a * 1000, 1) + ' mm' : a < 1 ? num(a * 100, a < .1 ? 1 : 0) + ' cm' : a < 10 ? num(a, 1) + ' m' : a < 1000 ? num(a) + ' m' : a < 1e4 ? num(a / 1000, 1) + ' km' : num(a / 1000) + ' km'; };
const span = s => s < 90 ? num(s, s < 10 ? 1 : 0) + ' s' : s < 5400 ? num(s / 60, 1) + ' min' : s < 172800 ? num(s / 3600, 1) + ' h' : num(s / 86400) + ' days';
const rpm = () => w * 60 / TAU, rpmText = v => num(v, v < .1 ? 3 : 2) + ' rpm';
const LIKE = [[109, 'the length of the International Space Station'], [330, 'the height of the Eiffel Tower'], [828, 'the height of the Burj Khalifa'], [2737, 'the length of the Golden Gate Bridge'], [8849, 'the height of Everest above the sea'], [21600, 'the length of Manhattan'], [50000, 'the length of the Channel Tunnel'], [344000, 'the distance from London to Paris'], [1300000, 'the length of Great Britain, twice over']];
LIKE[LIKE.length - 1] = [3474000, 'the width of the Moon'];
function likeText(D) { const [v, n] = LIKE.reduce((a, b) => Math.abs(Math.log(b[0] / D)) < Math.abs(Math.log(a[0] / D)) ? b : a), k = D / v; return k > .93 && k < 1.07 ? `About ${n}.` : k >= 1 ? `About ${num(k, 1)} times ${n}.` : `About ${num(k * 100)}% of ${n}.`; }
const setText = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };

function facts() {
  const v = w * R, g = w * w * R, d = -dropOffset(1.5, w, R), n = rpm(), run = 5;
  setText('fDrop', w ? dist(d) : 'Never lands'); setText('fDropN', w ? 'anti-spinward of your hand, when you let go at 1.5 m' : 'with no spin there is no down');
  setText('fHead', num(170 / R, 170 / R < .1 ? 4 : 1) + '%'); setText('fRun', v ? `${num(((v + run) / v) ** 2 * 100 - 100, v > 500 ? 1 : 0)}% heavier, ${num(100 - ((v - run) / v) ** 2 * 100, v > 500 ? 1 : 0)}% lighter` : 'No change');
  setText('fRise', dist(Math.sqrt(2 * 1.7 * R))); setText('fTurn', w ? span(TAU / w) : 'Never'); setText('fWalk', span(C / 1.4)); setText('fRoof', dist(dm.H));
  setText('fRoofN', dm.H < 300 ? 'Too little air to scatter light, so the sky stays black by day' : dm.H < 2500 ? 'Deep enough for haze and thin cloud, with a dark blue sky' : 'Deep enough for weather and a blue sky');
  $('spinBar').style.setProperty('--p', clamp(n / 6, 0, 1) * 100 + '%');
  setText('spinTxt', n > 6 ? 'Few people would ever adapt to this.' : n > 4 ? 'Sickening at first. Trained crews might adapt.' : n > 2 ? 'Most people need days to adapt, and quick head turns feel wrong.' : n > 1 ? 'Comfortable for most people after a short while.' : n > 0 ? 'Gentle enough that almost nobody would feel the spin.' : 'Not spinning.');
  const mv = Math.log10(Math.max(v, 10)); $('matBar').style.setProperty('--p', clamp((mv - 1) / 3, 0, 1) * 100 + '%');
  setText('matTxt', v < 500 ? 'Strong steel cable could hold this rim together.' : v < 1970 ? 'Too fast for steel. Carbon fibre could hold it.' : v < 7000 ? 'Only something like carbon nanotube could hold it.' : 'No known material could hold it.');
}
function labels() {
  const n = rpm(), g = st.x * st.x; setText('dOut', dist(st.D)); setText('sOut', rpmText(n)); setText('sG', num(g, 2) + ' g at the floor'); setText('dLike', likeText(st.D));
  setText('mSpin', rpmText(n)); setText('mRim', w * R >= 1000 ? num(w * R / 1000, 2) + ' km/s' : num(w * R, w * R < 10 ? 1 : 0) + ' m/s');
  $('dia').setAttribute('aria-valuetext', dist(st.D)); $('spn').setAttribute('aria-valuetext', `${rpmText(n)}, ${num(g, 2)} g`);
  document.querySelectorAll('#sizes button').forEach((b, i) => b.setAttribute('aria-pressed', Math.abs(st.D / SIZES[i].D - 1) < .004 && Math.abs(st.x ** 2 - SIZES[i].g) < .012)); facts();
}
const SIZES = [{ n: 'Small wheel', D: 120, g: 1 }, { n: '2001’s Station V', D: 300, g: .168 }, { n: 'Easy spin', D: 450, g: 1 }, { n: 'Stanford torus', D: 1800, g: 1 }, { n: 'O’Neill cylinder', D: 8000, g: 1 }, { n: 'City ring', D: 120000, g: 1 }, { n: 'Bishop ring', D: 2e6, g: 1 }];
$('sizes').innerHTML = SIZES.map((s, i) => `<button id="size${i}" type="button">${s.n}<small>${dist(s.D)}</small></button>`).join('');

// ---------- changing size and spin ----------
const d2t = D => Math.log(D / DMIN) / Math.log(DMAX / DMIN), t2d = t => { const v = DMIN * (DMAX / DMIN) ** t, p = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 2); return Math.round(v / p) * p; };
let tween = null;
function resize(D, holdRpm) {
  const zr = me.z / dm.W, off = me.z - pathZ(me.S), w0 = w, Sf = me.S / C; st.D = clamp(D, DMIN, DMAX);
  if (holdRpm) { const x = w0 / Math.sqrt(G / (st.D / 2)); st.x = Math.min(x, 1.5); if (x > 1.5) say('Spin capped at 2.25 g. At the old spin rate this ring would crush you.'); }
  setRing(); if (Math.abs(me.S) > 400) me.S = Sf * C; me.S = wrapTo(me.S, C); me.z = Math.abs(off) < 14 ? pathZ(me.S) + clamp(off, -RV.po * .6, RV.po * 2) : zr * dm.W; me.z = clamp(me.z, -dm.W / 2 + 1, dm.W / 2 - 1);
  if (st.view === 'foot') me.h = me.air ? Math.min(me.h, dm.H * .8) : 0; else if (st.view === 'fly') me.h = Math.min(me.h, R); else if (st.view === 'lift') me.z = dm.rs + 1.7;
  balls.length = 0; $('dia').value = d2t(st.D); $('spn').value = st.x; labels();
}
function goTo(D, g, dur = 3) { tween = { a: Math.log(st.D), b: Math.log(D), x0: st.x, x1: Math.sqrt(g), t: 0, dur: calm ? .01 : dur, end: D }; }

// ---------- balls ----------
const balls = []; let say0 = 0;
function say(t, ms = 6500) { setText('say', t); $('say').classList.add('on'); say0 = performance.now() + ms; }
function launch(vs, vh, vz, drop) {
  if (st.view === 'out') return say('Go inside to throw things.'); if (balls.length > 5) balls.shift();
  const h = me.h + (drop ? 1.66 : 1.55), f = drop ? .7 : .45, z = me.z + Math.sin(me.yaw) * f, S = me.S + Math.cos(me.yaw) * f * R / Math.max(R - me.h, 1);
  const o = { S, h, z, vs: vs + me.vs, vh: vh + me.vh, vz: vz + me.vz, t: 0, live: true, n: 0, tr: [[S, h, z]], S0: S, drop }; balls.push(o);
  // the path instinct expects: the same throw under steady, straight-down gravity
  const g = w * w * R, gh = []; if (g > .01) { let t = 0; const dt = .01, rho = R - h; let x = 0, y = 0; while (t < 60) { x = o.vs * t; y = o.vh * t - g * t * t / 2; const r = Math.hypot(x, y - rho); if (r > R) break; gh.push([S + Math.atan2(x, rho - y) * R, R - r, z + o.vz * t]); t += dt; } o.gS = S + Math.atan2(x, rho - y) * R; o.gz = z + o.vz * t; } o.gh = gh;
}
function throwBall() { const v = st.throwV, c = Math.cos(me.pitch); launch(v * c * Math.cos(me.yaw), v * Math.sin(me.pitch), v * c * Math.sin(me.yaw)); }
const dropBall = () => launch(0, 0, 0, true);
function stepBall(o, dt) {
  if (!o.live) return; o.t += dt; const n = Math.max(1, Math.ceil(dt / .004)), d = dt / n;
  for (let i = 0; i < n; i++) {
    fly(o, d, w, R);
    if (o.h < .16) {
      if (!o.n++) { const k = o.S - o.gS, a = Math.abs(k); if (o.gS !== undefined) say(`${o.drop ? 'Dropped ball' : 'Ball'} landed ${dist(a)} ${k > 0 ? 'spinward' : 'anti-spinward'} of where instinct says, after ${num(o.t, 1)} s.`, 9000); }
      o.h = .16; const vh = o.vh; o.vh = Math.abs(vh) * .55; o.vs *= .8; o.vz *= .8; if (Math.abs(vh) < .5) { o.vh = 0; o.vs *= .9; o.vz *= .9; o.h = .1601; if (Math.hypot(o.vs, o.vz) < .15) { o.live = false; break; } }
    }
    const top = roofAt(o.z) - .2; if (o.h > top && o.h < dm.H * 1.2) { o.h = top; o.vh = -Math.abs(o.vh) * .5; }
    if (Math.abs(o.z) > dm.W / 2 - .3) { o.z = Math.sign(o.z) * (dm.W / 2 - .3); o.vz *= -.5; }
  }
  const p = o.tr[o.tr.length - 1], gap = Math.max(.12, o.t * .02); if (Math.hypot(o.S - p[0], o.h - p[1], o.z - p[2]) > gap && o.tr.length < 1500) o.tr.push([o.S, o.h, o.z]); if (o.t > 180) o.live = false;
}

// ---------- you ----------
const key = {}, pad = { x: 0, y: 0 }; let auto = null, jump = false, flyK = 1, liftT = 0, liftDir = 1, felt = 1, eyeDip = 0;
function stepMe(dt) {
  let f = (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0) - pad.y, r = (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0) + pad.x, run = key.ShiftLeft || key.ShiftRight || Math.hypot(pad.x, pad.y) > .92;
  if (f || r) auto = null; if (auto) { auto.t -= dt; f = 1; run = true; const s = Math.sign(Math.cos(me.yaw)) || 1; me.z += (pathZ(me.S) - me.z) * Math.min(1, dt * 4); me.yaw += Math.atan2(Math.sin((s < 0 ? Math.PI : 0) + Math.atan(pathZ(me.S + .5) - pathZ(me.S - .5)) - me.yaw), Math.cos((s < 0 ? Math.PI : 0) + Math.atan(pathZ(me.S + .5) - pathZ(me.S - .5)) - me.yaw)) * Math.min(1, dt * 3); if (auto.t <= 0) auto = null; }
  const m = Math.hypot(f, r); if (m > 1) { f /= m; r /= m; } const cy = Math.cos(me.yaw), sy = Math.sin(me.yaw), ds = f * cy - r * sy, dz = f * sy + r * cy;
  if (st.view === 'lift') { const top = R; liftT = clamp(liftT + dt * liftDir / 26, 0, 1); const u = ss(0, 1, liftT), a = 1.7; const h0 = me.h; me.h = liftT >= 1 ? top : a * ((top + a) / a) ** u - a; me.S = 0; me.z = dm.rs + 1.7; me.vs = me.vh = me.vz = 0; felt = w * w * (R - me.h) / G; if (liftT >= 1 && h0 < top) say('The hub. No weight at all, and the whole ring turning around you.'); return; }
  if (st.view === 'fly') { const v = clamp(4 + me.h * .7, 4, R * .22) * (run ? 4 : 1) * flyK, up = (key.KeyE || key.Space ? 1 : 0) - (key.KeyQ || key.KeyC ? 1 : 0), cp = Math.cos(me.pitch), rho = Math.max(R - me.h, R * .03); me.S += (f * cp * cy - r * sy) * v * dt * R / rho; me.z += (f * cp * sy + r * cy) * v * dt; me.h = clamp(me.h + (f * Math.sin(me.pitch) + up) * v * dt, 0, R); me.z = clamp(me.z, -dm.W * 1.5, dm.W * 1.5); me.S = wrapTo(me.S, C); felt = w * w * (R - me.h) / G; return; }
  const top = roofAt(me.z) - 1.9, sp = run ? 6 : 1.9;
  if (!me.air) {
    const N = (w * R + me.vs) ** 2 / R; felt = N / G; const a = Math.max(.5, .9 * N) * dt, tx = ds * sp - me.vs, tz = dz * sp - me.vz, l = Math.hypot(tx, tz), k = l > a ? a / l : 1; me.vs += tx * k; me.vz += tz * k;
    if (jump) { me.air = true; me.vh = 2.9; me.h = 1e-4; }
    else { const S = me.S + me.vs * dt, z = me.z + me.vz * dt; if (auto || !blocked(S, me.z)) me.S = S; else me.vs = 0; if (!blocked(me.S, z)) me.z = z; else me.vz = 0; }
  }
  if (me.air) {
    felt = 0; me.vs += ds * .8 * dt; me.vz += dz * .8 * dt; if (!w) me.vh += ((key.Space ? 1 : 0) - (key.KeyQ ? 1 : 0)) * .8 * dt;
    fly(me, dt, w, R); if (me.h > top) { me.h = top; me.vh = -Math.abs(me.vh) * .3; } if (me.h <= 0) { me.h = 0; me.air = false; me.vh = 0; }
  }
  jump = false; const e = dm.W / 2 - .7; if (Math.abs(me.z) > e) { me.z = Math.sign(me.z) * e; me.vz = 0; } const S1 = wrapTo(me.S, C); if (S1 !== me.S) { const d = S1 - me.S; me.S = S1; for (const o of balls) { o.S += d; o.S0 += d; o.gS += d; o.tr.forEach(p => p[0] += d); o.gh.forEach(p => p[0] += d); } }
}
const blocked = (S, z) => me.h < 2 && (inLot(S, z, .5) || spokeNear(S, z, dm.rs * .5 + .4)) && !inLot(me.S, me.z, .4);

// ---------- camera ----------
const M3 = (a, b, c) => [a, b, c], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
const ear = { lag: [0, 0, 0], e: [0, 0, 0], on: false };
let fov = 72;
function camera(dt) {
  if (st.view === 'out') { const D = orb.d * R, c = Math.cos(orb.el), s = Math.sin(orb.el), f = [0, c, -s], r = [1, 0, 0], u = cross(r, f); return { h: R - D * c, z: D * s, B: [r, u, f.map(x => -x)], fov: 48 }; }
  const cp = Math.cos(me.pitch), f = [cp * Math.cos(me.yaw), Math.sin(me.pitch), cp * Math.sin(me.yaw)], r = [-Math.sin(me.yaw), 0, Math.cos(me.yaw)]; let B = [r, cross(r, f), f.map(x => -x)];
  if (st.ear) { // the canals adapt to steady spin, then report the change as tumbling when the head turns
    const O = B.map(b => b[2] * w); if (!ear.on) { ear.lag = O.slice(); ear.on = true; } const k = 1 - Math.exp(-dt / 6);
    for (let i = 0; i < 3; i++) { const s = O[i] - ear.lag[i]; ear.lag[i] += s * k; ear.e[i] += (s * .75 - ear.e[i] * .9) * dt; }
    const a = Math.hypot(...ear.e); if (a > 1e-5) { const n = ear.e.map(x => x / a), W = n.map((x, i) => B[0][i] * n[0] + B[1][i] * n[1] + B[2][i] * n[2]), ca = Math.cos(a), sa = Math.sin(a); B = B.map(b => { const x = cross(W, b), d = dot(W, b) * (1 - ca); return b.map((v, i) => v * ca + x[i] * sa + W[i] * d); }); }
  } else ear.on = false;
  const wade = st.view === 'foot' && !me.air && river(me.S, me.z) < 0 ? .7 : 0; eyeDip += (wade - eyeDip) * Math.min(1, dt * 6);
  return { h: me.h + (st.view === 'lift' ? 1.65 * (1 - liftT) : st.view === 'fly' ? 1.2 * (1 - me.h / R) : 1.65 - eyeDip), z: me.z, B, fov };
}

// ---------- drawing ----------
let scale = 1, slow = 0, fast = 0, lastGeo = 0;
const view = $('view'); function fit() { const d = Math.min(devicePixelRatio || 1, 1.5) * scale, a = Math.max(2, Math.round(view.clientWidth * d)), b = Math.max(2, Math.round(view.clientHeight * d)); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } }
const sizeWatch = new ResizeObserver(fit); sizeWatch.observe(view);
const toCam = (S, h, z, Sc, ey) => { const a = (S - Sc) / R, s = Math.sin(a / 2); return [(R - h) * Math.sin(a), 2 * R * s * s + h * Math.cos(a) - ey[1], z - ey[2]]; };
function ribbon(out, pts, col, wd, dash) {
  let P, len = 0; const E = []; for (const p of pts) { if (P) len += Math.hypot(p[0] - P[0], p[1] - P[1], p[2] - P[2]); E.push([p, len]); P = p; }
  for (let i = 0; i < E.length - 1; i++) { const a = E[i][0], b = E[i + 1][0]; if (dash && (E[i][1] / dash) % 1 > .5) continue; const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = v => { const c = cross(t, v), l = Math.hypot(...c) || 1, D = Math.hypot(...v), k = clamp(wd, D * .0015, D * .0042) / l; return c.map(x => x * k); }, na = n(a), nb = n(b), A = [a, na, 1], q = (p, m, s) => out.push(p[0] + m[0] * s, p[1] + m[1] * s, p[2] + m[2] * s, ...col); q(a, na, 1); q(a, na, -1); q(b, nb, 1); q(a, na, -1); q(b, nb, -1); q(b, nb, 1); }
}
const PEOPLE = Array.from({ length: 54 }, (_, i) => ({ o: hs(i, 1, 1) * 260, d: hs(i, 2, 1) < .5 ? -1 : 1, v: 1.05 + .5 * hs(i, 3, 1), sd: hs(i, 4, 1) < .5 ? -1 : 1, l: (hs(i, 5, 1) - .5) * 1.3, s: .9 + .16 * hs(i, 6, 1), c: [[.55, .04, .06], [.70, .68, .62], [.05, .13, .30], [.62, .36, .05], [.08, .26, .24], [.35, .10, .22], [.16, .17, .19]][Math.floor(hs(i, 7, 1) * 7)], run: hs(i, 8, 1) > .88 }));
function draw(dt) {
  const cam = camera(dt), out = st.view === 'out', now = performance.now();
  const thC = out ? orb.az : 0, Sc = out ? wrapTo((thC - spin) * R, C) : me.S, A = out ? thC : me.S / R + spin;
  if (geoDirty) { buildSheets(); geoDirty = false; }
  const mv = Math.hypot(wrapTo(Sc - gen.S, C), cam.z - gen.z), out1 = out && gen.out && !instDirty;
  if (instDirty || (gen.out !== out) || (!out && (mv > 22 + cam.h * .15 || Math.abs(cam.h - gen.h) > 30 + gen.h * .3) && now - gen.t > 120)) { plant(Sc, out ? 0 : cam.z, out ? 0 : Math.max(0, cam.h - 2), out); gen.out = out; instDirty = false; tuftAt.S = 1e9; }
  if (!out && cam.h < 25 && Math.hypot(wrapTo(Sc - tuftAt.S, C), cam.z - tuftAt.z) > 3) tufts(Sc, cam.z); if (out || cam.h >= 25) PV.tuft.c = 0;
  const as = cv.width / cv.height, ty = Math.tan(cam.fov * Math.PI / 360) * (as < 1 ? 1.12 : 1), tx = ty * as, [r, u, b] = cam.B;
  const VP = new Float32Array([r[0] / tx, u[0] / ty, 0, -b[0], r[1] / tx, u[1] / ty, 0, -b[1], r[2] / tx, u[2] / ty, 0, -b[2], 0, 0, 0, 0]), ey = [0, cam.h, cam.z], Ls = norm([.5, -.2, .84]), ca = Math.cos(A), sa = Math.sin(A);
  const oi = new Int32Array(20), of = new Float32Array(20); K.forEach((k, i) => { const x = Sc / k.l, f = Math.floor(x); oi[i * 2] = f; oi[i * 2 + 1] = k.N; of[i * 2] = x - f; of[i * 2 + 1] = 1 / k.l; });
  UN = { uVP: VP, uEye: ey, uL: norm([0, .80, .60]), uLo: [Ls[0] * ca + Ls[1] * sa, -Ls[0] * sa + Ls[1] * ca, Ls[2]], uLs: Ls, uR: R, uW: dm.W, uH: dm.H, uDay: 1 - st.night * .985, uDS: 0, uT: time % 3600, uOut: out ? 1 : 0, uOi: oi, uOf: of, uRv: [RV.a + RV.k1 * Sc / R, RV.b + RV.k2 * Sc / R, RV.rw, RV.po], uRk: [RV.k1 / R, RV.k2 / R, 0, RV.ph], uHm: [HOME.S, HOME.z, HOME.pr, 0], uSc: Sc, uHomeR: HOME.r, uLake: HOME.lake, uRs: dm.rs, uCl: ss(200, 700, dm.H), uB: new Float32Array([...r, ...u, ...b]), uTan: [tx, ty], uA: A, uPix: 2 * ty / cv.height, uPx: cv.height / (2 * ty), uLift: 0, uPan: sheets.panel, uHub: 0, uPl: 0, uRad: dm.rs, uTop: R - dm.rh, uH0: -1 };
  gl.viewport(0, 0, cv.width, cv.height); gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  use(PR.sky); gl.bindVertexArray(skyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
  const sheet = (P, k, e) => { use(P, e); gl.bindVertexArray(sheetV); gl.drawElements(gl.TRIANGLES, sheets[k][1], gl.UNSIGNED_INT, sheets[k][0] * 4); }, inst = (P, v, n, c, e) => { if (!c) return; use(P, e); gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLES, 0, n, c); };
  sheet(PR.ground, 'ground');
  // people and balls move every frame
  const pe = [], bl = []; if (!out && cam.h < 400) for (const p of PEOPLE) { const S = Sc + wrapTo(p.o + p.d * p.v * (p.run ? 2.4 : 1) * time - Sc, 260 > C ? C : 260), z = pathZ(S, p.sd) + p.l * RV.ph, k = pathZ(S + .5, p.sd) - pathZ(S - .5, p.sd); if (Math.abs(z) > dm.W / 2 - .5 ) continue; const dz = z - cam.z, near = cam.h < 3 ? ss(9, 3, Math.hypot(S - Sc, dz)) * Math.max(0, 2.1 - Math.abs(dz)) : 0; // walkers step aside
    pe.push([S - Sc, 0, z + (dz < 0 ? -near : near), 0, Math.atan2(k, 1) + (p.d < 0 ? Math.PI : 0), p.s, time * p.v * (p.run ? 7 : 4.4) + p.o, ...p.c]); }
  for (const o of balls) bl.push([o.S - Sc, o.h, o.z, 0, 0, 1, 0, 1, 1, 1]); props('person', pe); props('ball', bl);
  const DS = { uDS: wrapTo(gen.S - Sc, C) }, D0 = {}, each = f => { f('bld', bldV, bx.length / 3, nB, DS); f('tree', trN.v, trN.n, nTN, DS); f('tree', trM.v, trM.n, nTM, DS); f('tree', trF.v, trF.n, nTF, DS); for (const k in PV) if (k !== 'tuft') f('prop', PV[k].v, PV[k].n, PV[k].c, k === 'person' || k === 'ball' ? D0 : DS); };
  if (st.night < .97) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); each((k, v, n, c, e) => v === trN.v ? inst(PR.treeS, trNS.v, trNS.n, c, e) : inst(PR[k + 'S'], v, n, c, e)); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.disable(gl.BLEND); }
  each((k, v, n, c, e) => inst(PR[k], v, n, c, e)); inst(PR.prop, PV.tuft.v, PV.tuft.n, PV.tuft.c, DS);
  fill(spI, new Float32Array(Array.from({ length: SPOKES }, (_, i) => wrapTo(i * C / SPOKES - Sc, C)))); inst(PR.spoke, spV, spB.length / 2, SPOKES, D0);
  sheet(PR.hull, 'hull');
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  // fountain: every droplet is a tiny thrown ball
  if (!out && w > 0 && Math.abs(wrapTo(HOME.S - Sc, C)) < 500 && cam.h < 500) { const g = w * w * R, sc = HOME.pr / 9, vt = Math.sqrt(2 * g * Math.min(5.5 * sc + 1, dm.H * .42)), life = 2.15 * vt / g, P = [], J = 9, n = touch ? 36 : 64; for (let j = 0; j < J; j++) for (let i = 0; i < n; i++) { const ph = (i + hs(i, j, 3)) / n, t = ((time / life + ph) % 1) * life, a = j / (J - 1) * TAU, k = j === J - 1 ? 0 : .13, v = vt * (.985 + .03 * hs(i, j, 4)) * (k ? .86 : 1), o = { S: HOME.S, h: 1.05 * sc, z: HOME.z, vs: v * k * Math.cos(a) + (hs(i, j, 5) - .5) * .12 * vt * .2, vh: v, vz: v * k * Math.sin(a) + (hs(i, j, 6) - .5) * .12 * vt * .2 }; fly(o, t, w, R); if (o.h > .1) P.push(...toCam(HOME.S + wrapTo(o.S - HOME.S, C), o.h, o.z, HOME.S + wrapTo(Sc - HOME.S, C), ey)); } fill(dotB, new Float32Array(P)); use(PR.dot, { uPx: UN.uPx * (.4 + .6 * sc) }); gl.bindVertexArray(dotV); gl.drawArrays(gl.POINTS, 0, P.length / 3); }
  const rb = []; for (const o of balls) { const f = p => toCam(p[0], p[1], p[2], Sc, ey); if (o.gh.length > 1) ribbon(rb, o.gh.filter((_, i) => i % 3 === 0 || i === o.gh.length - 1).map(f), [.92, .95, 1, .75], .016, .5); ribbon(rb, [...o.tr, [o.S, o.h, o.z]].map(f), [.93, .10, .14, .95], .026); }
  if (rb.length) { fill(ribB, new Float32Array(rb)); use(PR.rib); gl.bindVertexArray(ribV); gl.drawArrays(gl.TRIANGLES, 0, rb.length / 7); }
  if (UN.uCl > .01) sheet(PR.cloud, 'ground', { uLift: dm.H * .62 });
  sheet(PR.glass, 'hub', { uPan: 3 / (2 * dm.Lh), uHub: 12 / TAU }); sheet(PR.glass, 'canopy'); gl.depthMask(true); gl.disable(gl.BLEND);
  if (out) { const px = 2 * orb.d * R * ty / view.clientHeight, raw = px * 130, p = 10 ** Math.floor(Math.log10(raw)), n = [1, 2, 5, 10].reduce((a, c) => Math.abs(c * p - raw) < Math.abs(a * p - raw) ? c : a) * p; $('bar').style.width = n / px + 'px'; setText('barT', dist(n)); }
}

// ---------- loop ----------
let last = 0, hud = 0, avg = 16;
function step(dt) { time += dt; if (!st.still) spin = (spin + w * dt) % TAU; st.night += clamp(st.nightTo - st.night, -dt / 1.6, dt / 1.6);
  if (tween) { tween.t += dt / tween.dur; const u = ss(0, 1, tween.t), last = tween.t >= 1; st.x = mix(tween.x0, tween.x1, u); const T = tween; resize(last ? T.end : Math.exp(mix(T.a, T.b, u))); if (last) tween = null; }
  if (st.view !== 'out') { const n = Math.ceil(dt / .012); for (let i = 0; i < n; i++) stepMe(dt / n); } balls.forEach(o => stepBall(o, dt)); }
function tick(t) {
  const raw = t - last, dt = clamp(raw / 1000, .001, .05); last = t; step(dt); draw(dt);
  if (raw < 200) { avg += (raw - avg) * .05; if (avg > 26 && ++slow > 40 && scale > .6) { scale *= .85; slow = 0; fit(); } else if (avg < 17.6 && scale < 1 && ++fast > 400) { scale = Math.min(1, scale * 1.1); fast = 0; fit(); } }
  if (t - hud > 90) { hud = t; const o = st.view === 'out'; setText('mG', o ? num(st.x ** 2, 2) + ' g' : num(felt, 2) + ' g'); setText('mGl', o ? 'Gravity at the floor' : me.air && st.view === 'foot' ? 'You feel, in mid-air' : 'Gravity you feel'); $('mHw').hidden = o || st.view === 'foot' && !me.air; setText('mH', dist(Math.max(me.h, 0))); if (t > say0) $('say').classList.remove('on'); }
  requestAnimationFrame(tick);
}

// ---------- controls ----------
const HELP = { foot: touch ? 'Drag to look. Use the pad to walk.' : 'Drag to look. W A S D to walk, Shift to run, Space to jump, F to throw, G to drop.', lift: 'Drag to look around on the way up.', fly: touch ? 'Drag to look. The pad flies where you look.' : 'Drag to look. W A S D to fly, E and Q for up and down, Shift for speed.', out: 'Drag to orbit. Scroll or pinch to zoom.' };
function setView(v, quiet) {
  const was = st.view; if (v === 'lift' && was === 'lift') liftDir = -liftDir; else if (v === 'lift') { liftT = 0; liftDir = 1; me.S = 0; me.yaw = .25; me.pitch = .05; }
  st.view = v; auto = null; if (v === 'foot') { if (was === 'lift' || was === 'fly' && me.h > 60) { me.S = was === 'lift' ? HOME.go : me.S; me.z = pathZ(me.S); } me.h = 0; me.air = false; me.vs = me.vh = me.vz = 0; me.z = clamp(me.z, -dm.W / 2 + 1, dm.W / 2 - 1); if (was !== 'foot') me.pitch = clamp(me.pitch, -.2, .35); if (inLot(me.S, me.z, .5)) me.z = pathZ(me.S); }
  if (v === 'fly' && was !== 'fly') { me.h = Math.max(me.h, Math.min(dm.H * .55, 160)); me.pitch = Math.min(me.pitch, -.05); }
  for (const b of $('views').children) b.setAttribute('aria-pressed', b.dataset.v === v); setText('liftL', v === 'lift' && liftDir > 0 ? 'Back down' : 'Ride to the hub'); setText('help', HELP[v]); $('scale').hidden = v !== 'out'; $('pad').hidden = !touch || v === 'out' || v === 'lift'; $('acts').hidden = v === 'out'; $('jump').hidden = v !== 'foot'; if (!quiet && !calm) { cv.classList.remove('cut'); void cv.offsetWidth; cv.classList.add('cut'); }
}
$('views').onclick = e => { const b = e.target.closest('button'); if (b) setView(b.dataset.v); };
$('dia').oninput = e => { tween = null; resize(t2d(+e.target.value), !$('hold').checked); };
$('spn').oninput = e => { tween = null; let x = +e.target.value; for (const g of [.1654, .3794, 1]) if (Math.abs(x - Math.sqrt(g)) < .012) x = Math.sqrt(g); st.x = x; w = x * Math.sqrt(G / R); balls.length = 0; if (!x) say('No spin, no gravity. Jump and you keep going.'); labels(); };
$('sizes').onclick = e => { const b = e.target.closest('button'); if (b) { const s = SIZES[+b.id.slice(4)]; goTo(s.D, s.g, 3.2); } };
$('throw').onclick = throwBall; $('drop').onclick = dropBall; $('jump').onclick = () => jump = true;
$('spd').oninput = e => { st.throwV = +e.target.value; setText('spdO', st.throwV + ' m/s'); };
const tog = (id, f) => { $(id).onclick = () => { const v = $(id).getAttribute('aria-pressed') !== 'true'; $(id).setAttribute('aria-pressed', v); f(v); }; };
tog('night', v => st.nightTo = v ? 1 : 0); tog('ear', v => { st.ear = v; if (v) say('Now turn your head quickly. The faster the spin, the more the world seems to tumble.', 8000); }); tog('still', v => st.still = v); $('still').setAttribute('aria-pressed', st.still);
$('more').onclick = () => { const o = document.body.classList.toggle('open'); $('more').setAttribute('aria-expanded', o); };
$('full').onclick = () => { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); p?.catch?.(() => say('Full screen is not allowed here.')); };
const TRY = {
  orbit() { setView('foot'); goTo(120, .168, 1.6); st.after = () => { me.S = -HOME.go; me.z = pathZ(me.S) + .2; me.yaw = Math.PI; me.pitch = .02; launch(-w * (R - 1.55), 0, 0); balls[balls.length - 1].gh = []; say('Thrown anti-spinward at exactly the floor’s speed. The ball is standing still in space while the ring turns under it.', 14000); }; },
  run() { setView('foot'); goTo(120, .05, 1.6); st.after = () => { me.S = -HOME.go; me.z = pathZ(me.S); me.yaw = Math.PI; me.pitch = .05; auto = { t: 14 }; say('Running anti-spinward cancels the spin. Watch your weight fall, then jump.', 12000); }; },
  grow() { setView('foot'); resize(120); me.S = HOME.go; me.z = pathZ(me.S); me.yaw = .05; me.pitch = .42; st.x = 1; goTo(120000, 1, 26); say('From 120 m to 120 km, always at 1 g.', 9000); },
  arch() { setView('foot'); goTo(120000, 1, 2.4); st.nightTo = 1; $('night').setAttribute('aria-pressed', true); me.yaw = .02; me.pitch = .5; say('Street lights on the far side of the sky, 120 km up.', 9000); }
};
$('tries').onclick = e => { const b = e.target.closest('button'); if (b) { TRY[b.dataset.t](); if (innerWidth < 900) { document.body.classList.remove('open'); $('more').setAttribute('aria-expanded', false); } } };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const inp = e.target.matches?.('input'), btn = e.target.matches?.('button'), k = e.code; if (inp && /^Arrow/.test(k)) return; if (btn && (k === 'Space' || k === 'Enter')) return; key[k] = true; if (k === 'Space') { jump = true; } if (/^Arrow|Space/.test(k)) e.preventDefault(); if (e.repeat) return; if (k === 'KeyF') throwBall(); if (k === 'KeyG') dropBall(); if (k === 'KeyN') $('night').click(); if (k === 'KeyH') { document.body.classList.toggle('bare'); } });
addEventListener('keyup', e => key[e.code] = false); addEventListener('blur', () => { for (const k in key) key[k] = false; });
const ptr = new Map(); let pin = 0;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); pin = 0; cv.focus({ preventScroll: true }); });
cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) zoom((pin - d) * 3); pin = d; return; } const k = 2.1 / view.clientHeight; if (st.view === 'out') { orb.az -= dx * k; orb.el = clamp(orb.el + dy * k, -1.45, 1.45); } else { me.yaw -= dx * k; me.pitch = clamp(me.pitch + dy * k, -1.5, 1.5); } });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { ptr.delete(e.pointerId); pin = 0; });
function zoom(d) { if (st.view === 'out') orb.d = clamp(orb.d * Math.exp(d * .001), 1.25, 9); else if (st.view === 'fly') { flyK = clamp(flyK * Math.exp(-d * .001), .1, 8); say(`Flying speed ${num(flyK, 1)}×`, 1200); } else fov = clamp(fov + d * .03, 24, 95); }
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY); }, { passive: false });
{ const p = $('pad'), n = $('nub'); const mv = e => { const r = p.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } pad.x = x; pad.y = y; n.style.transform = `translate(${x * 34}px,${y * 34}px)`; }; p.addEventListener('pointerdown', e => { p.setPointerCapture(e.pointerId); mv(e); }); p.addEventListener('pointermove', e => { if (p.hasPointerCapture(e.pointerId)) mv(e); }); for (const t of ['pointerup', 'pointercancel']) p.addEventListener(t, () => { pad.x = pad.y = 0; n.style.transform = ''; }); }

// ---------- start ----------
const keep = () => ({ D: st.D, x: st.x, night: st.nightTo, view: st.view === 'lift' ? 'foot' : st.view, S: me.S, z: me.z, yaw: me.yaw, pitch: me.pitch });
function start(d) {
  let s = d && d.D ? d : null; if (!s) try { s = JSON.parse(localStorage.getItem('ring') || 'null'); } catch { }
  if (s && s.D) { st.D = clamp(+s.D || 450, DMIN, DMAX); st.x = clamp(+s.x, 0, 1.5) || 0; st.night = st.nightTo = s.night ? 1 : 0; $('night').setAttribute('aria-pressed', !!s.night); }
  setRing(); me.S = HOME.go; me.z = pathZ(me.S); if (d && d.D) { me.S = +d.S || 0; me.z = +d.z || me.z; me.yaw = +d.yaw || 0; me.pitch = +d.pitch || 0; }
  $('dia').value = d2t(st.D); $('spn').value = st.x; labels(); setView(d?.view || 'foot', true); fit();
  requestAnimationFrame(t => { last = t; launch(6.5, 6.8, 1.6); tick(t); });
}
const after = () => { if (!tween && st.after) { const f = st.after; st.after = null; f(); } }; setInterval(after, 60);
setInterval(() => { try { localStorage.setItem('ring', JSON.stringify({ D: st.D, x: st.x, night: st.nightTo })); } catch { } }, 2000);
window.ring = { st, me, balls, step, resize, setView, TRY, get facts() { return { R, w, C, nB, scale, felt }; } }; // handy in the console
const hot = window.claude?.hot; hot?.snapshot?.(keep); hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
