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
  setText('fWrap', wrapText()); setText('fRise', dist(Math.sqrt(2 * 1.7 * R))); setText('fTurn', w ? span(TAU / w) : 'Never'); setText('fWalk', span(C / 1.4)); setText('fRoof', dist(dm.H));
  setText('fRoofN', dm.H < 300 ? 'Too little air to scatter light, so the sky stays black by day' : dm.H < 2500 ? 'Deep enough for haze and thin cloud, with a dark blue sky' : 'Deep enough for weather and a blue sky');
  $('spinBar').style.setProperty('--p', clamp(n / 6, 0, 1) * 100 + '%');
  setText('spinTxt', n > 6 ? 'Few people would ever adapt to this.' : n > 4 ? 'Sickening at first. Trained crews might adapt.' : n > 2 ? 'Most people need days to adapt, and quick head turns feel wrong.' : n > 1 ? 'Comfortable for most people after a short while.' : n > 0 ? 'Gentle enough that almost nobody would feel the spin.' : 'Not spinning.');
  const mv = Math.log10(Math.max(v, 10)); $('matBar').style.setProperty('--p', clamp((mv - 1) / 3, 0, 1) * 100 + '%');
  setText('matTxt', v < 500 ? 'Strong steel cable could hold this rim together.' : v < 1970 ? 'Too fast for steel. Carbon fibre could hold it.' : v < 7000 ? 'Only something like carbon nanotube could hold it.' : 'No known material could hold it.');
}
function crossNear(m) { let b = null; for (const [n, s] of MAP.x) if (!b || Math.abs(s - m) < Math.abs(b[1] - m)) b = [n, s]; return b; }
function wrapText() { return N === 1 ? `${dist(P)} of Miami Beach, from about ${crossNear(M0 + 20)[0]} to ${crossNear(M0 + P - 20)[0]}` : `${dist(P)} of Miami and Miami Beach, repeated ${num(N)} times`; }
function placeName() {
  const { m } = mapOf(me.S), d = dOf(me.z); if (st.view === 'out') return ''; if (me.h > 400) return `${num(me.h / 1000, 1)} km above Miami`; if (d > DT) return 'Past the mapped city';
  const c = crossNear(m), near = Math.abs(c[1] - m) < 260 && d < 900; if (d < -dm.sand) return near ? `In the ocean off ${c[0]}` : 'In the ocean'; if (d < 0) return near ? `The beach at ${c[0]}` : 'The beach';
  if (shore(m, d) < -4 && roadIn(m, d) < 0) return 'Over the water'; const r = roadsNear(m, d); if (!r.length) return 'Miami'; const a = r[0][0], e = r.find(q => q[0] !== a && /\d/.test(q[0]) !== /\d/.test(a)) || r[1]; if (/^\d/.test(a) && e && e[1] < 40) return `${e[0]} at ${a}`; return e && e[1] < 75 ? `${a} at ${e[0]}` : a;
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
let tween = null, sim = false; // sim: a tour is being worked out ahead of what is on screen
function resize(D, holdRpm) {
  const m0 = mapOf(me.S).m, d0 = dOf(me.z), w0 = w; st.D = clamp(D, DMIN, DMAX);
  if (holdRpm) { const x = w0 / Math.sqrt(G / (st.D / 2)); st.x = Math.min(x, 1.5); if (x > 1.5) say('Spin capped at 2.25 g. At the old spin rate this ring would crush you.'); }
  setRing(); me.S = m0 >= M0 && m0 < M0 + P ? wrapTo(m0 - HEART, C) : 0; me.z = clamp(zOf(d0), -dm.W / 2 + 1, dm.W / 2 - 1); // stay on the same street corner while the ring changes round you
  if (st.view === 'foot' || st.view === 'drive') me.h = me.air ? Math.min(me.h, dm.H * .8) : 0; else if (st.view === 'fly') me.h = Math.min(me.h, R); else if (st.view === 'lift') me.z = spokeZ() + dm.rs * 1.5 + 1;
  balls.length = 0; $('dia').value = d2t(st.D); $('spn').value = st.x; labels();
}
function goTo(D, g, dur = 3) { tween = { a: Math.log(st.D), b: Math.log(D), x0: st.x, x1: Math.sqrt(g), t: 0, dur: calm ? .01 : dur, end: D }; }

// ---------- balls ----------
const balls = []; let say0 = 0;
function say(t, ms = 6500) { if (sim) return; setText('say', t); $('say').classList.add('on'); say0 = performance.now() + ms; }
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
const PATH = 2.5; // the seaward pavement of Ocean Drive
const blocked = (S, z) => { if (me.h > 2) return false; const a = mapOf(S), b = mapOf(me.S); return !!bAt(a.m, dOf(z), .45) && !bAt(b.m, dOf(me.z), .4) || spokeNear(S, z, .4) && !spokeNear(me.S, me.z, .35); };
function wrapS() { const S1 = wrapTo(me.S, C); if (S1 !== me.S) { const d = S1 - me.S; me.S = S1; for (const o of balls) { o.S += d; o.S0 += d; o.gS += d; o.tr.forEach(p => p[0] += d); o.gh.forEach(p => p[0] += d); } } }
function stepMe(dt) {
  let f = (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0) - pad.y, r = (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0) + pad.x, run = key.ShiftLeft || key.ShiftRight || Math.hypot(pad.x, pad.y) > .92; if (sim) { f = r = 0; run = false; }
  if (st.view === 'drive') return stepCar(dt, f, r);
  if (f || r) auto = null; if (auto) { auto.t -= dt; f = 1; run = true; const s = Math.sign(Math.cos(me.yaw)) || 1; me.z += (zOf(PATH) - me.z) * Math.min(1, dt * 4); const t = s < 0 ? Math.PI : 0; me.yaw += Math.atan2(Math.sin(t - me.yaw), Math.cos(t - me.yaw)) * Math.min(1, dt * 3); if (auto.t <= 0) auto = null; }
  const m = Math.hypot(f, r); if (m > 1) { f /= m; r /= m; } const cy = Math.cos(me.yaw), sy = Math.sin(me.yaw), ds = f * cy - r * sy, dz = f * sy + r * cy;
  if (st.view === 'lift') { const top = R; liftT = clamp(liftT + dt * liftDir / 26, 0, 1); const u = ss(0, 1, liftT), a = 1.7; const h0 = me.h; me.h = liftT >= 1 ? top : a * ((top + a) / a) ** u - a; me.S = 0; me.z = spokeZ() + dm.rs * 1.5 + 1; me.vs = me.vh = me.vz = 0; felt = w * w * (R - me.h) / G; if (liftT >= 1 && h0 < top) say('The hub. No weight at all, and all of Miami turning around you.'); return; }
  if (st.view === 'fly') { const v = clamp(4 + me.h * .7, 4, R * .22) * (run ? 4 : 1) * flyK, up = (key.KeyE || key.Space ? 1 : 0) - (key.KeyQ || key.KeyC ? 1 : 0), cp = Math.cos(me.pitch), rho = Math.max(R - me.h, R * .03); me.S += (f * cp * cy - r * sy) * v * dt * R / rho; me.z += (f * cp * sy + r * cy) * v * dt; me.h = clamp(me.h + (f * Math.sin(me.pitch) + up) * v * dt, 0, R); me.z = clamp(me.z, -dm.W * 1.5, dm.W * 1.5); me.S = wrapTo(me.S, C); felt = w * w * (R - me.h) / G; return; }
  const top = roofAt(me.z) - 1.9, sp = run ? 6 : 1.9;
  if (!me.air) {
    const Nf = (w * R + me.vs) ** 2 / R; felt = Nf / G; const a = Math.max(.5, .9 * Nf) * dt, tx = ds * sp - me.vs, tz = dz * sp - me.vz, l = Math.hypot(tx, tz), k = l > a ? a / l : 1; me.vs += tx * k; me.vz += tz * k;
    if (jump) { me.air = true; me.vh = 2.9; me.h = 1e-4; }
    else { const S = me.S + me.vs * dt, z = me.z + me.vz * dt; if (auto || !blocked(S, me.z)) me.S = S; else me.vs = 0; if (!blocked(me.S, z)) me.z = z; else me.vz = 0; }
  }
  if (me.air) {
    felt = 0; me.vs += ds * .8 * dt; me.vz += dz * .8 * dt; if (!w) me.vh += ((key.Space ? 1 : 0) - (key.KeyQ ? 1 : 0)) * .8 * dt;
    fly(me, dt, w, R); if (me.h > top) { me.h = top; me.vh = -Math.abs(me.vh) * .3; } if (me.h <= 0) { me.h = 0; me.air = false; me.vh = 0; }
  }
  jump = false; const e = dm.W / 2 - .7; if (Math.abs(me.z) > e) { me.z = Math.sign(me.z) * e; me.vz = 0; } wrapS();
}

// ---------- the car ----------
const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), LANE = 1.95, VC = 9;
const OD0 = Math.min(...ROAD.filter(r => r.name === 'Ocean Drive').map(r => Math.min(...r.p.map(p => p[0])))) + 25, odRange = () => { const a = Math.max(M0, OD0), b = Math.min(M0 + P, MAP.o - 190); return { a, b, L: b - a, loop: b - a > P - 1 && N === 1 }; };
let floatT = 0;
function stepCar(dt, f, r) {
  const { m } = mapOf(me.S), od = odRange(); if (f || r) { if (car.cruise) $('cruise').setAttribute('aria-pressed', false); car.cruise = false; }
  if (me.air) { felt = 0; fly(me, dt, w, R); const top = roofAt(me.z) - 1.8; if (me.h > top) { me.h = top; me.vh = -Math.abs(me.vh) * .3; } if (Math.abs(me.z) > dm.W / 2 - 1.5) { me.z = Math.sign(me.z) * (dm.W / 2 - 1.5); me.vz = 0; } if (floatT > 0 && (floatT -= dt) <= 0 || me.h <= 0) { me.air = false; if (me.h <= 0) { me.h = 0; car.v = me.vs * Math.cos(car.hd) + me.vz * Math.sin(car.hd); } } wrapS(); return; }
  if (me.h > 0) { me.h = Math.max(0, me.h - dt * (1 + me.h * 2)); car.v *= Math.exp(-dt); if (me.h === 0) floatT = 0; }
  const c = Math.cos(car.hd), s = Math.sin(car.hd), vs = car.v * c, Nf = (w * R + vs) ** 2 / R; felt = Nf / G; const grip = Math.min(1, Nf / 6);
  let st1 = 0, target = null;
  if (car.demo) { // anti-spinward at the floor's own speed: the car stops circling, so nothing presses it to the road
    const e = turnTo(car.hd, Math.PI), dl = dOf(me.z) - (odAt(m) + LANE); st1 = e * 2 + dl * .06; target = w * R; car.v += clamp(target - car.v, -8 * dt, 5.5 * dt); if (Math.abs(car.v - target) < .02 && Math.abs(e) < .05) { car.demo = false; me.air = true; me.vs = -w * R; me.vz = 0; me.vh = .55; me.h = 1e-3; floatT = 13; say('Weightless. At this speed the car is standing still in space and the road is sliding past beneath it.', 11000); return; }
  } else if (car.cruise) {
    let dir = Math.cos(car.hd) >= 0 ? 1 : -1; if (car.uturn) dir = car.uturn; else if (!od.loop && (dir > 0 && m > od.b - 25 || dir < 0 && m < od.a + 25)) dir = car.uturn = -dir;
    const h = dir > 0 ? 0 : Math.PI, dl = dOf(me.z) - (odAt(m) - dir * LANE), e = turnTo(car.hd, h + clamp(dl * .16 * dir, -.7, .7)); st1 = e * 1.6; target = car.uturn ? 4 : VC; car.v += clamp(target - car.v, -7 * dt, 3.5 * dt); if (car.uturn && Math.abs(e) < .1) car.uturn = 0;
    if (car.uturn) car.hd += Math.sign(e) * Math.min(Math.abs(e), dt * 1.1);
  } else { const br = f && Math.sign(f) !== Math.sign(car.v) && Math.abs(car.v) > .5; car.v += f * (br ? 13 : f > 0 ? 7.5 : 4) * grip * dt; car.v -= car.v * (.045 + Math.abs(car.v) * .0009) * dt + (f ? 0 : clamp(car.v, -1.2 * dt, 1.2 * dt)); car.v = clamp(car.v, -9, 75); st1 = r * .62; }
  car.steer += (clamp(st1, -.62, .62) - car.steer) * Math.min(1, dt * 7);
  const lim = Nf * 1.05 / Math.max(car.v * car.v, 1), k = clamp(Math.tan(car.steer) / 2.7, -lim, lim); if (!car.uturn) car.hd += car.v * k * dt;
  const S = me.S + car.v * Math.cos(car.hd) * dt, z = me.z + car.v * Math.sin(car.hd) * dt, sg = Math.sign(car.v) * 1.9, S2 = S + Math.cos(car.hd) * sg, z2 = z + Math.sin(car.hd) * sg, q = mapOf(S2), d2 = dOf(z2);
  if (!car.demo && !car.cruise && (bAt(q.m, d2, .75) || spokeNear(S2, z2, .8) || Math.abs(z2) > dm.W / 2 - 1 || !dry(q.m, d2))) { car.v *= -.3; if (Math.abs(car.v) < 1) car.v = -Math.sign(sg) * 1; } else { me.S = S; me.z = clamp(z, -dm.W / 2 + 1.2, dm.W / 2 - 1.2); }
  if (!car.demo && !car.cruise) for (const o of traffic) { const x = wrapTo(o.S - me.S, C), y = o.z - me.z, a = x * c + y * s, b = -x * s + y * c; if (Math.abs(a) < 4.7 && Math.abs(b) < 1.8 && a * car.v > 0) { const ov = o.v * Math.cos(o.y - car.hd); if ((car.v - ov) * Math.sign(a) > 0) car.v = ov * .9 - Math.sign(a) * .6; } }
  me.vs = car.v * Math.cos(car.hd); me.vz = car.v * Math.sin(car.hd); me.vh = 0;
  if (jump && felt > 0) { me.air = true; me.vh = 2.1; me.h = 1e-3; floatT = 13; } jump = false; wrapS();
}

// ---------- camera ----------
const M3 = (a, b, c) => [a, b, c], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
const ear = { lag: [0, 0, 0], e: [0, 0, 0], on: false };
let fov = 72, chase = 0;
function camera(dt) {
  if (st.view === 'out') { const D = orb.d * R, c = Math.cos(orb.el), s = Math.sin(orb.el), f = [0, c, -s], r = [1, 0, 0], u = cross(r, f); return { S: 0, h: R - D * c, z: D * s, B: [r, u, f.map(x => -x)], fov: 48 }; }
  const T = touring() ? tour : null; let yaw = me.yaw + (T ? T.ly : 0), pitch = clamp(me.pitch + (T ? T.lp : 0), -1.5, 1.5), S = me.S, z = me.z, h, fv = fov;
  if (st.view === 'drive') {
    if (!ptr.size && !(T && (T.mode === 'pause' || T.scrub)) && Math.abs(car.v) > 3 && performance.now() - car.t > 2500) { const k = Math.exp(-dt * 1.1); car.look *= k; car.lookP *= k; } if (!T) chase += turnTo(chase, car.hd) * Math.min(1, dt * 4.5); yaw = chase + car.look; pitch = -.10 + car.lookP; let b = 7.2; const cp = Math.cos(pitch);
    for (; b > 2.6; b -= .8) { const q = mapOf(me.S - Math.cos(yaw) * b); if (!bAt(q.m, dOf(me.z - Math.sin(yaw) * b), .5) && Math.abs(me.z - Math.sin(yaw) * b) < dm.W / 2 - .6) break; }
    S -= Math.cos(yaw) * b * cp; z -= Math.sin(yaw) * b * cp; const drop = me.h - (b * b) / (2 * R); h = Math.max(.5, drop + (b * b) / (R) * .5 + 1.25 - Math.sin(pitch) * b * 1.05); h = Math.min(h, roofAt(z) - .5); fv = fov - 6 + Math.min(14, Math.abs(car.v) * .28); me.yaw = yaw; me.pitch = Math.max(pitch, -.1) + .1;
  }
  const cp = Math.cos(pitch), f = [cp * Math.cos(yaw), Math.sin(pitch), cp * Math.sin(yaw)], r = [-Math.sin(yaw), 0, Math.cos(yaw)]; let B = [r, cross(r, f), f.map(x => -x)];
  if (st.ear) { // the canals adapt to steady spin, then report the change as tumbling when the head turns
    const O = B.map(b => b[2] * w); if (!ear.on) { ear.lag = O.slice(); ear.on = true; } const k = 1 - Math.exp(-dt / 6);
    for (let i = 0; i < 3; i++) { const s = O[i] - ear.lag[i]; ear.lag[i] += s * k; ear.e[i] += (s * .75 - ear.e[i] * .9) * dt; }
    const a = Math.hypot(...ear.e); if (a > 1e-5) { const n = ear.e.map(x => x / a), Wv = n.map((x, i) => B[0][i] * n[0] + B[1][i] * n[1] + B[2][i] * n[2]), ca = Math.cos(a), sa = Math.sin(a); B = B.map(b => { const x = cross(Wv, b), d = dot(Wv, b) * (1 - ca); return b.map((v, i) => v * ca + x[i] * sa + Wv[i] * d); }); }
  } else ear.on = false;
  if (h === undefined) { const d = dOf(me.z), sh = st.view === 'foot' && !me.air ? shore(mapOf(me.S).m, d) : 9, wade = sh < 0 && (d <= 0 || roadIn(mapOf(me.S).m, d) < 0) ? Math.min(.95, -sh * .12) : 0; eyeDip += (wade - eyeDip) * Math.min(1, dt * 6); h = me.h + (st.view === 'lift' ? 1.65 * (1 - liftT) : st.view === 'fly' ? 1.2 * (1 - me.h / R) : 1.65 - eyeDip); }
  return { S, h, z, B, fov: fv };
}

// ---------- light: day, sunset and night ----------
const LOOK = {
  L: [[0, .80, .60], norm([.46, .25, -.85]), norm([-.25, .72, .50])], uSunC: [[1.95, 1.80, 1.54], [1.10, .42, .22], [.085, .11, .20]], uAmbU: [[.39, .47, .62], [.25, .165, .30], [.050, .052, .115]], uAmbD: [[.27, .27, .28], [.21, .105, .155], [.050, .030, .055]],
  uAirC: [[.52, .72, .82], [.80, .30, .30], [.060, .034, .095]], uAirT: [[.10, .30, .66], [.20, .10, .34], [.012, .014, .050]], uAirS: [[.55, .48, .36], [.80, .34, .10], [.02, .02, .04]], uLit: [0, .82, 1], uDusk: [0, 1, 0], uDim: [.55, .45, 1], uTint: [0, .92, .26], uWet: [0, .72, 1], uLamp: [0, .75, 1], blo: [.08, .26, .36], cut: [.95, .78, .66], gr: [.35, .8, 1]
};
const MOODS = ['day', 'sunset', 'night'];
function look() { const k = st.lk, m = v => Array.isArray(v[0]) ? v[0].map((_, i) => v[0][i] * k[0] + v[1][i] * k[1] + v[2][i] * k[2]) : v[0] * k[0] + v[1] * k[1] + v[2] * k[2], o = {}; for (const n in LOOK) o[n] = m(LOOK[n]); o.uL = norm(o.L); return o; }

// ---------- drawing ----------
let scale = 1, slow = 0, fast = 0, FB = null;
const view = $('view'); function fit() { const d = Math.min(devicePixelRatio || 1, 1.5) * scale, a = Math.max(8, Math.round(view.clientWidth * d)), b = Math.max(8, Math.round(view.clientHeight * d)); if (cv.width !== a || cv.height !== b || !FB) { cv.width = a; cv.height = b; screens(a, b); } }
function screens(a, b) {
  if (FB) { for (const f of FB.f) gl.deleteFramebuffer(f); for (const r of FB.r) gl.deleteRenderbuffer(r); for (const t of FB.t) gl.deleteTexture(t); }
  const s = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), rb = fmt => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, fmt, a, b); return r; }, c = rb(gl.RGBA8), z = rb(gl.DEPTH24_STENCIL8), ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, z);
  const T = [], F = []; let x = a, y = b; for (let i = 0; i < 6; i++) { const t = tex(9, Math.max(1, x), Math.max(1, y)); T.push(t); F.push(target(t)); x >>= 1; y >>= 1; } FB = { ms, T, F, f: [ms, ...F], r: [c, z], t: T.map(q => q.t) }; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
let refit = true; const sizeWatch = new ResizeObserver(() => refit = true); sizeWatch.observe(view); // resizing clears the canvas, so it waits for the next frame
const toCam = (S, h, z, Sc, ey) => { const a = (S - Sc) / R, s = Math.sin(a / 2); return [(R - h) * Math.sin(a), 2 * R * s * s + h * Math.cos(a) - ey[1], z - ey[2]]; };
function ribbon(out, pts, col, wd, dash) {
  let Q, len = 0; const E = []; for (const p of pts) { if (Q) len += Math.hypot(p[0] - Q[0], p[1] - Q[1], p[2] - Q[2]); E.push([p, len]); Q = p; }
  for (let i = 0; i < E.length - 1; i++) { const a = E[i][0], b = E[i + 1][0]; if (dash && (E[i][1] / dash) % 1 > .5) continue; const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = v => { const c = cross(t, v), l = Math.hypot(...c) || 1, D = Math.hypot(...v), k = clamp(wd, D * .0015, D * .0042) / l; return c.map(x => x * k); }, na = n(a), nb = n(b), q = (p, m, s) => out.push(p[0] + m[0] * s, p[1] + m[1] * s, p[2] + m[2] * s, ...col); q(a, na, 1); q(a, na, -1); q(b, nb, 1); q(a, na, -1); q(b, nb, -1); q(b, nb, 1); }
}
// walkers in linen and pastels, on both pavements and the boardwalk
const PEOPLE = Array.from({ length: 78 }, (_, i) => ({ o: hs(i, 1, 1) * 260, d: hs(i, 2, 1) < .5 ? -1 : 1, v: 1.0 + .5 * hs(i, 3, 1), way: i % 5 < 2 ? 0 : i % 5 < 4 ? 1 : 2, l: hs(i, 5, 1) - .5, s: .9 + .16 * hs(i, 6, 1), c: PASTEL[Math.floor(hs(i, 7, 1) * 7)], run: hs(i, 8, 1) > .9 }));
let traffic = [], roadSet = { S: 1e9, z: 0, r: [] };
function moveTraffic(Sc, dc, hc) {
  traffic = []; const od = odRange(), { m: mc, c } = mapOf(Sc), rel = (m, j) => { const x = m - mc + j * P; return N === 1 ? wrapTo(x, C) : x; };
  if (od.L > 60) { const n = Math.max(2, Math.round(od.L / 41)), gap = od.L / n; for (const dir of [1, -1]) for (let i = 0; i < n; i++) { const m = od.a + ((i * gap + (hs(i, dir + 5, 4) - .5) * gap * .5 + dir * VC * time) % od.L + od.L) % od.L, x = rel(m, 0); if (Math.abs(x) > 700) continue; traffic.push({ S: Sc + x, z: zOf(odAt(m) - dir * LANE), y: dir > 0 ? 0 : Math.PI, v: VC, k: i * 2 + (dir > 0), dir }); } }
  if (dm.W - dm.sea > 60 && hc < 900) {
    if (Math.hypot(wrapTo(Sc - roadSet.S, C), dc - roadSet.d) > 60 || roadSet.D !== st.D) { const s = new Map(), n = 11; for (const j of N === 1 ? [0] : [-1, 0, 1]) for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { let m = mc - j * P + a * RC; if (N === 1) m = M0 + (((m - M0) % P) + P) % P; if (m < M0 || m >= M0 + P) continue; for (const [r] of rGrid.get(gridKey(Math.floor(m / RC), Math.floor(dc / RC) + b)) || []) { const q = ROAD[r]; if (q.name !== 'Ocean Drive' && q.len > 130 && q.hw > 4.2) s.set(r * 4 + j + 1, [r, j]); } } roadSet = { S: Sc, d: dc, D: st.D, r: [...s.values()] }; }
    const dm1 = dm.W - dm.sea - 2; for (const [ri, j] of roadSet.r) { const r = ROAD[ri], fast = r.hw > 6.4, gap = fast ? 62 : 95, n = Math.floor(r.len / gap), v = fast ? 15 : 9; for (let i = 0; i < n; i++) for (const sd of [1, -1]) { if (hs(i, ri, sd + 9) > .75) continue; const l = ((i * gap + sd * v * time + 40 * hs(i, ri, 3)) % r.len + r.len) % r.len, a = roadAt(r, l), o = r.hw * .42 * sd, m = a[0] + a[3] * o * -1, d = a[1] + a[2] * o; if (m < M0 || m >= M0 + P || d > dm1 || d < 1) continue; const x = rel(m, j); if (Math.hypot(x, d - dc) > 640) continue; traffic.push({ S: Sc + x, z: zOf(d), y: Math.atan2(-a[3] * sd, a[2] * sd), v, k: ri * 31 + i * 2 + (sd > 0) }); } }
  }
}
function boats(Sc) { const o = [], w0 = dm.sea - dm.sand; if (w0 < 13) return o; const n = Math.max(1, Math.round(C / 300)), gap = C / n, k0 = Math.round(Sc / gap); for (let i = -2; i <= 2; i++) for (const dir of [1, -1]) { const k = k0 + i, id = ((k % n) + n) % n; if (n < 4 && Math.abs(i) > n / 2) continue; const v = 13 + 7 * hs(id, dir + 1, 51), x = wrapTo(((id + .5 * (dir > 0)) * gap + dir * v * time) - Sc, C), z = dm.zB + dm.sand + w0 * (dir > 0 ? .42 : .74) + 2 * Math.sin(time * .2 + id); o.push({ x, z, dir, id, y: .06 * Math.sin(time * 2.1 + id) }); } return o; }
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
const STILL = new Set(['lamp', 'shade', 'tower', 'bird']), shV = new Map(), pS = m => { if (!shV.has(m)) shV.set(m, vao([[palmLow, 9, [[0, 3, 0], [1, 3, 3], [2, 3, 6]]], [m.i, 5, [[3, 4, 0], [4, 1, 4]], 1]])); return shV.get(m); }, palmLow = buf(palm(5, 3, 12, 3));
function wake(out, pts, a) { for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], f = a * (1 - i / pts.length), g = a * (1 - (i + 1) / pts.length), wa = .16 + i * .05, v = (o, z, k) => out.push(o[0], o[1], o[2] + z, .95, .97, 1, k); v(p, -wa, f); v(p, wa, f); v(q, wa, g); v(p, -wa, f); v(q, wa, g); v(q, -wa, g); } }
function film(Lk) { // resolve, bloom, grade
  const { T, F } = FB, n = T.length; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, FB.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F[0]); gl.blitFramebuffer(0, 0, T[0].a, T[0].b, 0, 0, T[0].a, T[0].b, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST);
  const go = (Q, i, e) => { gl.bindFramebuffer(gl.FRAMEBUFFER, i < 0 ? null : F[i]); const t = i < 0 ? T[0] : T[i]; gl.viewport(0, 0, t.a, t.b); use(Q, e); full(); };
  for (let i = 1; i < n; i++) { bind(9, T[i - 1]); go(PR.down, i, { uTx: 9, uPxl: [.5 / T[i - 1].a, .5 / T[i - 1].b].map(v => v * 2), uCut: i === 1 ? Lk.cut : 0 }); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = n - 1; i > 1; i--) { bind(9, T[i]); go(PR.up, i - 1, { uTx: 9, uPxl: [1 / T[i].a, 1 / T[i].b], uK: .85 }); } gl.disable(gl.BLEND);
  bind(9, T[0]); bind(10, T[1]); go(PR.film, -1, { uTx: 9, uBl: 10, uRes: [T[0].a, T[0].b], uBlo: Lk.blo, uGr: Lk.gr, uVhs: st.vhs || winding() ? 1 : 0, uWind: winding() ? 1 : 0 });
}

// ---------- loop ----------
let last = 0, hud = 0, avg = 16; const ride = { S: 0, z: 0, y: 0 };
function step(dt) { { const g = MOODS.indexOf(st.mood), k = dt / 1.8; let t = 0; st.lk = st.lk.map((v, i) => { const u = v + clamp((i === g ? 1 : 0) - v, -k, k); t += u; return u; }).map(v => v / t); }
  if (touring()) return stepTour(dt); time += dt; if (!st.still) spin = (spin + w * dt) % TAU;
  if (tween) { tween.t += dt / tween.dur; const u = ss(0, 1, tween.t), last = tween.t >= 1; st.x = mix(tween.x0, tween.x1, u); const T = tween; resize(last ? T.end : Math.exp(mix(T.a, T.b, u))); if (last) tween = null; }
  if (st.view !== 'out') { const n = Math.ceil(dt / .012); for (let i = 0; i < n; i++) stepMe(dt / n); } balls.forEach(o => stepBall(o, dt)); }
function tick(t) {
  const raw = t - last, dt = clamp(raw / 1000, .001, .05); last = t; if (refit) { refit = false; fit(); } edgeTurn(dt); step(dt); draw(dt);
  if (raw < 200) { avg += (raw - avg) * .05; if (avg > 26 && ++slow > 40 && scale > .6) { scale *= .85; slow = 0; refit = true; } else if (avg < 17.6 && scale < 1 && ++fast > 400) { scale = Math.min(1, scale * 1.1); fast = 0; refit = true; } }
  if (t - hud > 90) { hud = t; const o = st.view === 'out', dr = st.view === 'drive'; setText('mG', o ? num(st.x ** 2, 2) + ' g' : num(felt, 2) + ' g'); setText('mGl', o ? 'Gravity at the floor' : me.air ? 'You feel, in mid-air' : 'Gravity you feel'); $('mHw').hidden = o || st.view === 'foot' && !me.air; setText('mHl', dr ? 'Car' : 'Height'); setText('mH', dr ? num(Math.abs(car.v) * 2.23694) + ' mph' : dist(Math.max(me.h, 0))); setText('where', o ? 'The Magic City from outside' : placeName()); $('dot').hidden = !held || dr || touring(); if (tour) tourHud(); if (t > say0 && !touring()) $('say').classList.remove('on'); }
  requestAnimationFrame(tick);
}

// ---------- controls ----------
const HELP = touch ? { foot: 'Drag to look. Use the pad to walk.', drive: 'The pad steers. Drag to look around.', lift: 'Drag to look around on the way up.', fly: 'Drag to look. The pad flies where you look.', out: 'Drag to orbit. Pinch to zoom.', tour: 'Drag to look around.' }
  : { foot: 'W A S D to walk, Shift to run, Space to jump', drive: 'W and S for gas and brake, A and D to steer, Space to hop', lift: '', fly: 'W A S D to fly, E and Q for up and down, Shift for speed', out: 'Drag to orbit. Scroll to zoom.', tour: 'J, K and L to rewind, pause and fast-forward, W A S D to take over' };
function setHelp() { const v = tour ? 'tour' : st.view, t = HELP[v]; if (touch || v === 'out') return setText('help', t); setText('help', held ? [t, v === 'foot' ? 'click to throw, G to drop' : '', 'Esc to free the mouse.'].filter(Boolean).join(', ') : `Click to look around with the mouse.${t ? ' ' + t + '.' : ''}`); }
function parkRide() { const m = clamp(HEART + 22, M0, M0 + P); ride.S = m - HEART; ride.z = zOf(odAt(m) - LANE); ride.y = 0; }
function setView(v, quiet) {
  const was = st.view; if (v === 'lift' && was === 'lift') liftDir = -liftDir; else if (v === 'lift') { liftT = 0; liftDir = 1; me.S = 0; me.yaw = -.5; me.pitch = .05; }
  st.view = v; auto = null; car.demo = false; floatT = 0; if (v !== was) me.air = false;
  if (v === 'foot') { if (was === 'lift' || was === 'fly' && me.h > 60) { me.S = was === 'lift' ? 6 : me.S; me.z = was === 'lift' ? zOf(PATH) : me.z; } if (was === 'drive') { ride.S = me.S; ride.z = me.z; ride.y = car.hd; me.z += 1.8 * Math.cos(car.hd); me.S -= 1.8 * Math.sin(car.hd); } me.h = 0; me.air = false; me.vs = me.vh = me.vz = 0; me.z = clamp(me.z, -dm.W / 2 + 1, dm.W / 2 - 1); if (was !== 'foot') me.pitch = clamp(me.pitch, -.2, .35); clearSpot(); }
  if (v === 'drive' && was !== 'drive') { const m = clamp(mapOf(me.S).m, odRange().a + 30, odRange().b - 30), near = was === 'foot' && Math.hypot(wrapTo(ride.S - me.S, C), ride.z - me.z) < 60; if (near && Math.abs(dOf(ride.z) - odAt(mapOf(ride.S).m)) < 6) { me.S = ride.S; } else me.S = N > 1 ? wrapTo(m - HEART, C) : m - HEART; car.hd = Math.cos(me.yaw) >= 0 ? 0 : Math.PI; me.z = zOf(odAt(mapOf(me.S).m) - (car.hd ? -1 : 1) * LANE); me.h = 0; me.air = false; car.v = 0; car.cruise = true; car.uturn = 0; car.look = car.lookP = 0; car.t = 0; chase = car.hd; $('cruise').setAttribute('aria-pressed', true); }
  if (v === 'fly' && was !== 'fly') { me.h = Math.max(me.h, Math.min(dm.H * .55, 160)); me.pitch = Math.min(me.pitch, -.05); }
  for (const b of $('views').children) b.setAttribute('aria-pressed', b.dataset.v === v); setText('liftL', v === 'lift' && liftDir > 0 ? 'Back down' : 'Ride to the hub'); setHelp(); document.body.classList.toggle('outside', v === 'out'); if (v === 'out') release(); $('scale').hidden = v !== 'out'; $('pad').hidden = !touch || v === 'out' || v === 'lift'; for (const k of ['throw', 'drop', 'spdw']) $(k).hidden = v === 'out'; $('jump').hidden = v !== 'foot'; $('cruise').hidden = v !== 'drive'; if (!quiet) cutIn();
}
function cutIn() { if (calm) return; cv.classList.remove('cut'); void cv.offsetWidth; cv.classList.add('cut'); }
function clearSpot() { // set down on the nearest open, dry ground
  const ok = (S, z) => { const m = mapOf(S).m, d = dOf(z); return Math.abs(z) < dm.W / 2 - 1.5 && !bAt(m, d, .8) && dry(m, d) && !spokeNear(S, z, .6); }; if (ok(me.S, me.z)) return;
  for (let r = 2; r < 1500; r += 2 + r * .06) for (let i = 0; i < 20; i++) { const S = me.S + r * Math.cos(i * TAU / 20), z = me.z + r * Math.sin(i * TAU / 20); if (ok(S, z)) { me.S = wrapTo(S, C); me.z = z; return; } }
  me.S = 0; me.z = zOf(PATH);
}
function setMood(v) { st.mood = v; for (const b of $('moods').children) b.setAttribute('aria-pressed', b.dataset.m === v); }
$('views').onclick = e => { const b = e.target.closest('button'); if (b) { leaveTour(); setView(b.dataset.v); } };
$('moods').onclick = e => { const b = e.target.closest('button'); if (b) setMood(b.dataset.m); };
$('dia').oninput = e => { leaveTour(); tween = null; resize(t2d(+e.target.value), !$('hold').checked); };
$('spn').oninput = e => { leaveTour(); tween = null; let x = +e.target.value; for (const g of [.1654, .3794, 1]) if (Math.abs(x - Math.sqrt(g)) < .012) x = Math.sqrt(g); st.x = x; w = x * Math.sqrt(G / R); balls.length = 0; if (!x) say('No spin, no gravity. Jump and you keep going.'); labels(); };
$('sizes').onclick = e => { const b = e.target.closest('button'); if (b) { leaveTour(); const s = SIZES[+b.id.slice(4)]; goTo(s.D, s.g, 3.2); } };
$('throw').onclick = () => { leaveTour(); throwBall(); }; $('drop').onclick = () => { leaveTour(); dropBall(); }; $('jump').onclick = () => { leaveTour(); jump = true; };
$('spd').oninput = e => { st.throwV = +e.target.value; setText('spdO', st.throwV + ' m/s'); };
const tog = (id, f) => { $(id).onclick = () => { const v = $(id).getAttribute('aria-pressed') !== 'true'; $(id).setAttribute('aria-pressed', v); f(v); }; };
tog('ear', v => { st.ear = v; if (v) say('Now turn your head quickly. The faster the spin, the more the world seems to tumble.', 8000); }); tog('still', v => st.still = v); $('still').setAttribute('aria-pressed', st.still); tog('vhs', v => st.vhs = v); tog('cruise', v => { leaveTour(); $('cruise').setAttribute('aria-pressed', v); car.cruise = v; if (v) { const { m } = mapOf(me.S), o = odRange(); if (m < o.a || m > o.b || Math.abs(dOf(me.z) - odAt(m)) > 9) setView('foot', true), setView('drive'); } });
tog('music', v => { try { Music.play(v); } catch { $('music').setAttribute('aria-pressed', false); say('This browser would not start the sound.'); } });
$('more').onclick = () => { const o = document.body.classList.toggle('open'); $('more').setAttribute('aria-expanded', o); };
$('full').onclick = () => { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); p?.catch?.(() => say('Full screen is not allowed here.')); };
//@TOURS
$('tries').onclick = e => { const b = e.target.closest('button'); if (b) { TRY[b.dataset.t](); if (innerWidth < 900) { document.body.classList.remove('open'); $('more').setAttribute('aria-expanded', false); } } };
const MOVE = /^(Key[WASD]|Arrow(Up|Down|Left|Right))$/;
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const inp = e.target.matches?.('input'), btn = e.target.matches?.('button'), k = e.code;
  if (k === 'Escape' && held === 'soft') release(); if (inp && /^Arrow/.test(k)) return; if (btn && (k === 'Space' || k === 'Enter')) return;
  if (/^Arrow|Space/.test(k)) e.preventDefault(); if (tour && !e.repeat) { if (k === 'KeyK' || k === 'Space' && touring()) return playPause(); if (k === 'KeyJ') return wind(-1); if (k === 'KeyL') return wind(1); if (MOVE.test(k) || k === 'KeyF' || k === 'KeyG' || k === 'Space') leaveTour(); }
  key[k] = true; if (k === 'Space') jump = true; if (e.repeat) return;
  if (k === 'KeyF') throwBall(); if (k === 'KeyG') dropBall(); if (k === 'KeyN') setMood(MOODS[(MOODS.indexOf(st.mood) + 1) % 3]); if (k === 'KeyM') $('music').click(); if (k === 'KeyH') document.body.classList.toggle('bare');
});
addEventListener('keyup', e => key[e.code] = false); addEventListener('blur', () => { for (const k in key) key[k] = false; if (held === 'soft') release(); });
// The mouse turns your head, as in a first-person game. One click and the browser hands the mouse over until Esc.
// Where a browser refuses, moving over the view still turns it, and resting near the left or right edge keeps turning.
let held = '', canLock = false, retry = 0; const edge = { x: 0, y: 0 };
function hold(v) { held = v; edge.x = edge.y = 0; document.body.classList.toggle('held', !!v); setHelp(); }
function release() { if (held === 'lock') document.exitPointerLock?.(); if (held) hold(''); }
function refused() { if (held) return; if (!canLock) return hold('soft'); if (!retry) retry = setTimeout(() => { retry = 0; if (!held && st.view !== 'out') lock(); }, 1300); } // browsers make you wait a moment after Esc
function lock() { if (!cv.requestPointerLock) return refused(); try { cv.requestPointerLock()?.catch?.(refused); } catch { refused(); } }
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === cv) { canLock = true; clearTimeout(retry); retry = 0; hold('lock'); } else if (held === 'lock') hold(''); });
document.addEventListener('pointerlockerror', refused);
function turn(right, up) { // radians
  if (st.view === 'drive') { car.look += right; car.lookP = clamp(car.lookP + up, -.6, 1.2); car.t = performance.now(); }
  else if (touring()) { tour.ly += right; tour.lp = clamp(me.pitch + tour.lp + up, -1.5, 1.5) - me.pitch; }
  else { me.yaw += right; me.pitch = clamp(me.pitch + up, -1.5, 1.5); }
}
document.addEventListener('mousemove', e => {
  if (!held || held === 'soft' && e.target !== cv || st.view === 'out') return; const k = .0023 * fov / 72; turn(clamp(e.movementX, -300, 300) * k, -clamp(e.movementY, -300, 300) * k);
  if (held === 'soft') { const r = cv.getBoundingClientRect(); edge.x = (e.clientX - r.left) / r.width * 2 - 1; edge.y = (e.clientY - r.top) / r.height * 2 - 1; }
});
cv.addEventListener('mouseleave', () => edge.x = edge.y = 0);
function edgeTurn(dt) { if (held === 'soft') { const f = v => Math.sign(v) * Math.max(0, Math.abs(v) - .7) / .3; if (f(edge.x) || f(edge.y)) turn(f(edge.x) * 2.4 * dt, -f(edge.y) * .8 * dt); } }
const ptr = new Map(); let pin = 0;
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && st.view !== 'out') { cv.focus({ preventScroll: true }); if (e.button) return; if (!held) lock(); else if (touring()) playPause(); else { leaveTour(); throwBall(); } return; }
  cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); pin = 0; cv.focus({ preventScroll: true });
});
cv.addEventListener('contextmenu', e => { if (held) e.preventDefault(); });
cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) zoom((pin - d) * 3); pin = d; return; } const k = 2.1 / view.clientHeight; if (st.view === 'out') { orb.az -= dx * k; orb.el = clamp(orb.el + dy * k, -1.45, 1.45); } else turn(-dx * k, dy * k); });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { ptr.delete(e.pointerId); pin = 0; });
function zoom(d) { if (st.view === 'out') orb.d = clamp(orb.d * Math.exp(d * .001), 1.25, 9); else if (st.view === 'fly') { flyK = clamp(flyK * Math.exp(-d * .001), .1, 8); say(`Flying speed ${num(flyK, 1)}×`, 1200); } else fov = clamp(fov + d * .03, 24, 95); }
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY); }, { passive: false });
{ const p = $('pad'), n = $('nub'); const mvp = e => { const r = p.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } pad.x = x; pad.y = y; n.style.transform = `translate(${x * 34}px,${y * 34}px)`; }; p.addEventListener('pointerdown', e => { p.setPointerCapture(e.pointerId); mvp(e); }); p.addEventListener('pointermove', e => { if (p.hasPointerCapture(e.pointerId)) mvp(e); }); for (const t of ['pointerup', 'pointercancel']) p.addEventListener(t, () => { pad.x = pad.y = 0; n.style.transform = ''; }); }

// ---------- start ----------
const keep = () => ({ D: st.D, x: st.x, mood: st.mood, view: st.view === 'lift' ? 'foot' : st.view, S: me.S, z: me.z, yaw: me.yaw, pitch: me.pitch });
function start(d) {
  let s = d && d.D ? d : null; if (!s) try { s = JSON.parse(localStorage.getItem('ring') || 'null'); } catch { }
  if (s && s.D) { st.D = clamp(+s.D || 450, DMIN, DMAX); st.x = clamp(+s.x, 0, 1.5) || 0; if (MOODS.includes(s.mood)) st.mood = s.mood; }
  st.lk = MOODS.map(m => m === st.mood ? 1 : 0); setMood(st.mood); setRing(); me.S = 0; me.z = zOf(PATH); me.yaw = -.42; me.pitch = .10; if (d && d.D) { me.S = +d.S || 0; me.z = +d.z || me.z; me.yaw = +d.yaw || 0; me.pitch = +d.pitch || 0; } parkRide();
  $('dia').value = d2t(st.D); $('spn').value = st.x; labels(); setView(d?.view || 'foot', true); fit(); $('boot').hidden = true;
  requestAnimationFrame(t => { last = t; tick(t); });
}
setInterval(() => { try { localStorage.setItem('ring', JSON.stringify({ D: st.D, x: st.x, mood: st.mood })); } catch { } }, 2000);
paintNames(); Promise.race([Promise.all(['62px Yellowtail', '50px Limelight', '500 52px Jost'].map(f => document.fonts.load(f, 'MAGIC CITY'))), new Promise(r => setTimeout(r, 6000))]).then(paintNames, () => { });
//@HOOKS
window.ring = { st, me, car, balls, step, resize, setView, setMood, TRY, get tour() { return tour; }, get held() { return held; }, get facts() { return { R, w, C, P, N, M0, scale, felt }; } }; // handy in the console
const hot = window.claude?.hot; hot?.snapshot?.(keep); hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
