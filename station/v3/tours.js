// ---------- tours ----------
// A tour runs on its own clock. Walking, driving and balls are simulated in fixed steps and every step is kept,
// so the tour can be paused, wound back, wound on or scrubbed and always shows the same moment at the same time.
const TDT = 1 / 60; let tour = null; // tour.mode: play, pause, wind (tour.k times speed, negative for back), live (over, and the world runs on)
const touring = () => !!tour && tour.mode !== 'live', winding = () => !calm && !!tour && tour.mode === 'wind'; // a tape on fast wind
const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function sizeTo(D, g) { const x = Math.sqrt(g); if (st.D === D && st.x === x) return; st.D = D; st.x = x; setRing(); $('dia').value = d2t(D); $('spn').value = x; labels(); }
const growD = t => Math.exp(mix(Math.log(120), Math.log(120000), ss(3, 33, t))), growT = D => { let a = 3, b = 33; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; growD(m) < D ? a = m : b = m; } return a; };
const CRUISE0 = 2640, passing = name => (MAP.h.find(h => h[0].includes(name))[1] - CRUISE0) / VC - 1.2; // a moment before the car draws level
const ease = (a, b, t0, t1, t) => mix(a, b, ss(t0, t1, t));
const T_DOCK = DOCK.T1;
const TOURS = {
  cruise: { D: 1800, g: 1, mood: 'sunset', dur: 114, end: 'End of the tour. The car is still cruising, and the wheel is yours.',
    init() { me.S = CRUISE0 - HEART; me.yaw = 0; setView('drive', true); },
    caps: () => [[0, 'North on Ocean Drive from 6th Street, at about 20 mph.'], [9, 'Driving with the spin adds to it, so you weigh 1.2 g in here.'], [passing('The Colony'), 'The Colony, on the left.'], [33, 'The road climbs ahead because the ring is 1.8 km across. Drive 5.7 km and you are back where you started.', 10], [passing('Breakwater'), 'The Breakwater, between 9th and 10th Streets.'], [passing('Clevelander'), 'The Clevelander, just past 10th Street.'], [passing('Casuarina'), 'Villa Casa Casuarina, just past 11th Street.'], [88, 'That sunset is painted on the roof glass.'], [passing('Carlyle'), 'The Carlyle, just before 13th Street.', 4.4], [passing('Cardozo') + .2, 'And the Cardozo, just after it.']] },
  float: { D: 120, g: 1, dur: 36, end: 'End of the tour. The car is yours.',
    init() { me.S = 0; me.yaw = Math.PI; setView('drive', true); car.cruise = false; car.demo = true; },
    caps: () => [[0, 'Driving against the spin. At 54 mph the car will cancel it completely.', 4.2], [4.5, 'Weightless. The car is standing still in space, and the road is sliding past beneath it.', 8], [13, 'Everyone on the street is being carried round. You have stopped going round.', 4.4], [18, 'Back on the road, the car slows down and its weight returns.', 8]] },
  orbit: { D: 120, g: .168, dur: 46, end: 'End of the tour. The ball will keep going round. Throw another.',
    init() { me.S = -8; me.z = zOf(PATH); me.yaw = Math.PI; me.pitch = .02; launch(-w * (R - 1.55), 0, 0); balls[balls.length - 1].gh = []; },
    go(t) { me.yaw = t < 30 ? ease(Math.PI, 0, 21, 26, t) : ease(0, -Math.PI, 37, 38.8, t); me.pitch = ease(.02, .12, 2, 9, t) - ease(0, .10, 21, 26, t); me.z = zOf(PATH) + ease(0, 1.5, 16, 19, t); },
    caps: () => [[0, 'A ball thrown against the spin, at exactly the floor’s speed.', 5], [6, 'It is standing still in space while the ring turns under it, so it never lands.', 8], [16, 'Step aside, and turn round.', 5], [26, 'Here it comes from the other way, still at the height it was thrown.', 8], [37.6, 'One full lap of the ring in 38 seconds.']] },
  run: { D: 120, g: .05, dur: 27, end: 'End of the tour. You will drift until the roof or the street meets you.',
    init() { me.S = -8; me.z = zOf(PATH); me.yaw = Math.PI; me.pitch = .05; auto = { t: 60 }; },
    go(t) { if (!me.air && t > 2 && felt < .002) { auto = null; me.air = true; me.vs = -w * R; me.vz = 0; me.vh = .9; me.h = 1e-3; } me.pitch = ease(.05, -.5, 11, 17, t); },
    caps: () => [[0, 'Running against the spin, on a ring with a twentieth of Earth’s gravity.', 4], [4.2, 'Every stride cancels a little more of the spin, so you keep getting lighter.', 3.8], [8.4, 'Weightless. The last step sends you drifting off the street.', 7], [17, 'The city slides past below at 12 mph, and nothing pulls you back down to it.', 8]] },
  dock: { D: 300, g: .168, mood: 'night', dock: true, music: 'waltz', dur: DOCK.dur, sky: DOCK.sky, at: DOCK.at, end: touch ? 'End of the tour. The shuttle is yours: pull the pad down to back out, then dock it yourself.' : 'End of the tour. The shuttle is yours: hold S to back out, then dock it yourself.',
    init() { setView('fly', true); },
    caps() { const g = num((w * R) ** 2 / R / G, 2); return [[.3, 'A shuttle coasting in. The ring is 300 m across, like the station in 2001.', 5.4], [6.4, $('music').getAttribute('aria-pressed') === 'true' ? 'Once round takes a minute, or sixty bars of the waltz.' : 'Once round takes a minute, or sixty bars of a waltz. Press Music to hear it.', 5], [12.6, 'From the pilot’s seat. The slot is turning, and the shuttle is not.', 6.4], [20, 'The slot is 18 m wide and the shuttle 15 m. It only fits if the two line up.', 6.4], [28.4, `Brakes on, and the wing-tip jets start a slow roll.`, 6], [36.4, 'Matched. Now the ring stands still, and the Earth and stars go round instead.', 5.6], [42.4, 'The floating pen is not turning. The cockpit is turning round it.', 5], [48.5, 'From inside the bay, the shuttle hangs still and the whole sky wheels behind it.', 6.2], [56.6, 'In through the slot, at about 7 mph.', 5], [T_DOCK + .4, 'Docked.', 3], [T_DOCK + 4.6, `Here on the axis you weigh nothing. Down on Ocean Drive you would weigh ${g} g, as on the Moon.`, 8]]; } },
  grow: { D: 120, g: 1, dur: 41, end: 'End of the tour. The whole city is yours to explore.',
    init() { me.S = 0; me.z = zOf(PATH); },
    at(t) { let D = growD(t); if (calm) D = SIZES.filter(s => s.g === 1 && s.D <= D * 1.001).pop().D; sizeTo(t >= 33 ? 120000 : D, 1); me.S = 0; me.z = zOf(PATH); me.h = 0; me.yaw = -.12; me.pitch = ease(.40, .26, 22, 33, t); felt = 1; },
    caps: () => [[0, 'Three blocks of Ocean Drive, wrapped round a ring 120 m across.', 5], [growT(450), '450 m across, and ten blocks aboard.', 3.4], [growT(1800), '1.8 km. The size of the Stanford torus, from a 1975 NASA design study.', 4], [growT(4400), '4.4 km. The whole mapped coast now fits once round.', 3], [growT(9000), '9 km, a little wider than an O’Neill cylinder.', 4], [growT(50000), 'Now the bay and downtown are coming aboard.', 4], [33.4, '120 km. You weighed 1 g all the way, while the spin fell from 3.9 rpm to 0.12.', 7.6]] },
  gator: { D: 450, g: 1, mood: 'day', dur: 58, end: 'End of the tour. Follow it down to the sea, or carry on. Another turns up every ten minutes or so.',
    init() { const m = MAP.x.find(x => x[0] === '8th Street')[1]; GATE.begin(m, m - HEART, time - 20, 34); GATE.ev.said = 2; },
    at(t) { // wait at the corner, walk beside it across the road, then crouch in front of it on the grass
      const e = GATE.ev, q = GATE.state(time - e.t0), a = e.path(q.s + 1.0), b = e.path(q.s + 1.6), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, fx = (b[0] - a[0]) / l, fz = (b[1] - a[1]) / l, o = e.path(q.s);
      const K = [[0, 3.4, -3.3, 1.45], [5, 2.7, -2.3, 1.0], [11, 2.2, -1.75, .62], [18, 2.3, -1.65, .60], [24, 4.0, -.2, .75], [31, 3.4, 1.2, .52], [38, 2.7, 1.05, .42], [47, 2.55, 1.15, .46], [58, 4.3, 2.4, 1.65]]; let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const u = ss(K[i][0], K[i + 1][0], t), f = n => mix(K[i][n], K[i + 1][n], u);
      const x = o[0] + fx * f(1) - fz * f(2), z = o[1] + fz * f(1) + fx * f(2), k = ease(.9, 1.35, 6, 16, t), h = e.path(q.s + k), y = mix(.40, .24, q.low); me.S = wrapTo(e.S0 + x, C); me.z = z; me.h = f(3) - 1.65; me.yaw = Math.atan2(h[1] - z, h[0] - x); me.pitch = Math.atan2(y - f(3), Math.hypot(h[0] - x, h[1] - z)) + .05; felt = 1; },
    caps: () => [[0, 'Ocean Drive at 8th Street. Something is coming out of the side street.', 5], [6, 'Now and then an alligator goes for a walk, and everyone stops for it.', 6.5], [14, 'This gait is called the high walk: legs under the body, belly clear of the ground.', 8], [24, 'It is about 11 feet long.', 5], [33, 'It rests on the lawn before it goes on.', 6], [43, 'Next stop, the sea. It can only stay in salt water briefly, because it has no working salt glands.', 9]] },
  leap: { D: 450, g: 1, mood: 'day', dur: 66, end: 'End of the tour. You can fly from here, or choose On foot to go down to the street.',
    init() { // let go of the hub, drift in a straight line, then match the city's speed just above the roof glass
      setView('fly', true); const r0 = dm.rh + 2, z0 = 15, vz = -.26, top = roofAt(6) + 1.75, t1 = 7, tb = 7, go = t => Phys.fly({ S: 0, h: R - r0, z: z0, vs: 0, vh: -3, vz }, t, w, R);
      let a = 0, b = 200; for (let i = 0; i < 50; i++) { const m = (a + b) / 2, q = go(m); q.h + q.vh * tb / 2 > top ? a = m : b = m; } const q = go(a), vS = q.vs * R / (R - q.h), t2 = t1 + a, S0 = 57 - q.S - vS * tb / 2;
      const pos = t => { if (t < t1) return [S0, R - r0, z0]; if (t < t2) { const o = go(t - t1); return [S0 + o.S, o.h, o.z]; } const u = Math.min(t - t2, tb), k = u - u * u / (2 * tb); return [S0 + q.S + vS * k, q.h + q.vh * k, q.z + vz * k]; };
      const still = t => { const [S, h, z] = pos(t), a = S / R + w * t; return [(R - h) * Math.sin(a), (R - h) * Math.cos(a), z]; }; // the same path seen without the spin
      this.p = { dur: this.dur, pos, t1, t2, t3: t2 + tb, mph: w * (R - q.h) * 2.23694, drift: num(Math.hypot(3, w * r0, vz) * 2.23694), sky: -2.78 - (S0 + q.S) / R - w * t2, feel(t) { const e = .04, A = still(t - e), B = still(t), D = still(t + e); return Math.hypot(...B.map((v, i) => (A[i] + D[i] - 2 * v) / (e * e))) / G; } }; },
    sky(t) { return this.p.sky + w * t; }, // you leave the turning city, so the stars and Earth hold still
    at(t) { // look out, look down, glance back at the hub, watch the roof come up, then stand on it
      const p = this.p, [S, h, z] = p.pos(t), W = Math.PI, K = [[0, W - .30, -.12], [4, W - .20, -.55], [10, W, -1.22], [17, W, -1.12], [21, W + .1, .98], [25, W + .1, 1.0], [30, W, -.82], [38, W, -.78], [47, W, -.42], [51, W, -.46], [54, W, -1.2], [58, W, -1.2], [62, W + .2, 1.18], [p.dur, W + .2, 1.18]]; let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const u = ss(K[i][0], K[i + 1][0], t), j = calm || t < p.t2 || t > p.t3 ? 0 : .0018 * Math.min(1, (t - p.t2) * 2, (p.t3 - t) * 2); // the jets shake you a little
      me.S = wrapTo(S, C); me.z = z; me.h = (h - 1.2) / (1 - 1.2 / R); me.yaw = mix(K[i][1], K[i + 1][1], u) + j * Math.sin(t * 57); me.pitch = mix(K[i][2], K[i + 1][2], u) + j * Math.sin(t * 71 + 1); felt = p.feel(t); },
    caps() { const p = this.p; return [[0, `Outside the hub, ${num(R - dm.rh - 2)} m above Ocean Drive. You weigh so little here that one hand is enough to hold on.`, 6.4], [p.t1, 'Let go, with a gentle push. Nothing pulls you down.', 5], [12.6, `You are drifting in a straight line, at only ${p.drift} mph. The city is what moves.`, 6], [20, 'Look back at the hub, with its six spokes still turning.', 5.4], [27.5, 'The further out you get, the faster everything comes past.', 5], [34, `The roof glass is going by at ${num(p.mph)} mph.`, 5.6], [p.t2, 'Jets on. As you catch up with the city, your weight comes back.', 6.4], [p.t3 + .6, `Standing on the roof, at ${num(p.feel(p.t3 + 2), 2)} g. That is Ocean Drive below your boots.`, 8], [60, 'And there is the hub. The city turned once round you on the way down.', 6]]; } },
  boat: { D: 150000, g: 1, mood: 'night', music: true, dur: BOAT.dur, end: touch ? 'End of the tour. The boat is yours. Use the pad to drive it.' : 'End of the tour. The boat is yours: W and S for the throttle, A and D to steer.',
    init() { if (AUTO_MUSIC) Music.start(); }, sky: t => SKY0 + w * t, at: BOAT.at,
    caps() { const b = BOAT.bar, p = BOAT.run(0), q = BOAT.run(b(14)), g = (w * R + q.v * Math.cos(q.hd)) ** 2 / R / G, km = Math.hypot(p.S + HEART - 2300, dOf(p.z) - 5900) / 1000; return [[.3, `Night on Biscayne Bay, just off Miami Beach. Downtown is ${num(km, 1)} km ahead.`, 6.6], [b(4) + .1, 'Throttles open.', 3], [b(8), `100 mph, straight up the ship channel to downtown.`, 6], [b(12) + .4, 'On the right, the MacArthur Causeway. Star Island is just behind it.', 6.6], [b(16) + .4, `The channel runs across the ring, not round it, so even at this speed you weigh ${num(g, 2)} g.`, 7.4], [b(20) + .4, 'The spin holds the bay down just as it holds you, so the water stays put.', 6.6], [b(24) + 1.4, 'Off another boat’s wake, and weightless for a second.', 4], [b(26) + .6, 'The Port of Miami, with cruise ships in for the night.', 6], [b(32) + .4, 'Downtown, dead ahead. The towers stand where the real ones do. The neon is ours.', 7.6], [b(41) + .3, 'Ease off, and let the wake go by.', 5], [b(45), 'On both sides, the rest of the city climbs away into the sky.', 7]]; } },
  day: { D: 9000, g: 1, mood: 'night', day: true, dur: DAY.dur, warp: DAY.warp, at: DAY.at, end: 'End of the tour. You can fly from here, or choose On foot to go down to the street.',
    init() { setView('fly', true); }, sky: t => SKY1 + w * t,
    caps() { const h = DAY.when; return [[.3, 'Six in the morning on Miami Beach. Each second is about 18 minutes.', 4.6], [5.8, 'The station gets no real sunrise. It plays one on its roof glass.', 5.6], [14.6, 'Ocean Drive faces the sea, so the hotels get the sun all morning.', 5.4], [21.8, `Behind the glass, the ring turns about ${Math.round(24 * 6 * w / TAU * 60) * 10} times between now and the next noon. The stars are left at their real speed.`, 7], [30.2, 'By late afternoon the shadows reach across the street toward the beach.', 4.8], [36.2, 'Sunset, over the rooftops.', 3.8], [h(18.4), 'The windows come on a few at a time.', 4.8], [47.6, 'And the neon takes over.', 4.6], [57, 'Nearly midnight. Back to normal speed.', 4]]; } },
  arch: { D: 120000, g: 1, mood: 'night', dur: 34, end: 'End of the tour. Fly up for a closer look.',
    init() { },
    at(t) { me.S = 190; me.z = zOf(-dm.sand * .5); me.h = 0; me.yaw = -.05; me.pitch = ease(.08, 1.40, 5, 27, t); felt = 1; },
    caps: () => [[0, 'Night on the beach, on a ring 120 km across.', 5], [6.5, 'Follow the lights north. The city climbs into the sky.', 8], [23, 'Straight overhead, the far side of Miami hangs 120 km up.', 9]] }
};
const AUTO_MUSIC = false; // music stays off until someone presses Music or M; set true and the speedboat tour starts it by itself
const SKY0 = 0; // where the stars and Earth stand as the speedboat sets off
const SKY1 = 0; // and for the day tour
const BALLK = ['S', 'h', 'z', 'vs', 'vh', 'vz', 't', 'live', 'n', 'leg', 'trailAge'];
const snap = () => ({ me: { ...me }, hd: car.hd, v: car.v, steer: car.steer, cruise: car.cruise, demo: car.demo, uturn: car.uturn, chase, felt, floatT, auto: auto && { ...auto }, balls: balls.map(o => { o.all = o.tr; const s = { o, len: o.tr.length }; for (const k of BALLK) s[k] = o[k]; return s; }) });
function load(s) {
  Object.assign(me, s.me); for (const k of ['hd', 'v', 'steer', 'cruise', 'demo', 'uturn']) car[k] = s[k]; chase = s.chase; felt = s.felt; floatT = s.floatT; auto = s.auto && { ...s.auto };
  balls.length = 0; for (const b of s.balls) { for (const k of BALLK) b.o[k] = b[k]; b.o.tr = b.len === b.o.all.length ? b.o.all : b.o.all.slice(0, b.len); balls.push(b.o); }
}
function record(n) { // simulate up to step n, picking up from the last step kept
  const r = tour.rec; if (r.length > n) return; load(r[r.length - 1]); sim = true;
  try { while (r.length <= n) { tour.def.go?.(r.length * TDT); stepMe(TDT / 2); stepMe(TDT / 2); for (const o of balls) stepBall(o, TDT); if (st.view === 'drive') chase += turnTo(chase, car.hd) * Math.min(1, TDT * 4.5); r.push(snap()); } } finally { sim = false; }
}
function show(t) { // put the world where the tour has it at time t
  const T = tour, d = t - T.t; T.t = t; time = T.T0 + (T.def.warp ? T.def.warp(t) : t); if (T.def.at) T.def.at(t);
  else {
    const i = Math.floor(t / TDT), u = t / TDT - i; record(i + 1); const a = T.rec[i], b = T.rec[i + 1]; load(a);
    me.S += wrapTo(b.me.S - a.me.S, C) * u; for (const k of ['z', 'h', 'pitch']) me[k] = mix(a.me[k], b.me[k], u); me.yaw += turnTo(a.me.yaw, b.me.yaw) * u; car.hd += turnTo(a.hd, b.hd) * u; car.v = mix(a.v, b.v, u); chase += turnTo(a.chase, b.chase) * u; felt = mix(a.felt, b.felt, u);
    a.balls.forEach((p, k) => { const q = b.balls[k]; if (q && q.o === p.o) { p.o.S += wrapTo(q.S - p.S, C) * u; p.o.h = mix(p.h, q.h, u); p.o.z = mix(p.z, q.z, u); } });
  }
  if (T.def.sky || !st.still) spin = ((T.def.sky ? T.def.sky(t) : spin + w * d) % TAU + TAU) % TAU;
}
function stepTour(dt) {
  const T = tour, k = T.scrub || T.mode === 'pause' ? 0 : T.mode === 'wind' ? T.k : 1; show(clamp(T.t + dt * k, 0, T.dur)); if (T.def.music) Music.follow(T.t, T.mode === 'play' && !T.scrub);
  if (T.t >= T.dur && k > 0) { mode('live'); me.yaw += T.ly; me.pitch = clamp(me.pitch + T.lp, -1.5, 1.5); T.ly = T.lp = 0; if (T.def.dock) DOCK.take(true); say(T.def.end, 9000); } else if (T.t <= 0 && k < 0) mode('pause');
}
function startTour(id) {
  const def = TOURS[id]; tween = null; tour = null; GATE.clear(); for (const k in key) key[k] = false; pad.x = pad.y = 0; say0 = 0;
  setView('foot', true); sizeTo(def.D, def.g); parkRide(); balls.length = 0; sunny = null; me.S = 0; me.h = me.vs = me.vh = me.vz = 0; me.air = false; if (def.mood) { setMood(def.mood); st.lk = MOODS.map(m => m === def.mood ? 1 : 0); }
  car.steer = 0; car.look = car.lookP = 0; Music.piece(def.music === 'waltz' ? 'waltz' : 'synth'); def.init(); if (st.view === 'drive') chase = car.hd;
  tour = { id, def, dur: def.dur, caps: def.caps(), t: 0, T0: time, mode: 'play', k: 1, ly: 0, lp: 0, rec: def.at ? null : [snap()], scrub: false };
  setText('tName', document.querySelector(`#tries [data-t=${id}]`).textContent); $('tSeek').max = def.dur; mode('play'); show(0); cutIn(); $('tPlay').focus({ preventScroll: true });
}
function leaveTour() { // hand over at this very moment
  if (!tour) return; if ((car.boat || tour.def.dock) && tour.mode !== 'live') Music.follow(tour.t, true); if (tour.def.dock) DOCK.take(); if (st.view === 'foot' && !me.air) me.h = 0; if (touring() && st.view !== 'drive') { me.yaw += tour.ly; me.pitch = clamp(me.pitch + tour.lp, -1.5, 1.5); } tour = null; auto = null; car.demo = false; say0 = 0; $('cruise').setAttribute('aria-pressed', !!car.cruise); tourUi();
}
function mode(m, k = 1) { const T = tour; if (!T) return; if (T.mode === 'live' && m !== 'live') { say0 = 0; if (m === 'play' && T.t >= T.dur) { T.t = 0; } } T.mode = m; T.k = k; tourUi(); }
const playPause = () => { if (tour) mode(tour.mode === 'play' ? 'pause' : 'play'); };
function wind(s) { if (!tour) return; const T = tour, same = T.mode === 'wind' && Math.sign(T.k) === s; if (s > 0 && T.mode === 'live' || s < 0 && T.t <= 0) return; mode('wind', s * (same ? { 2: 4, 4: 8, 8: 2 }[Math.abs(T.k)] : 2)); }
function seek(t) { if (!tour) return; if (tour.mode === 'live' || tour.mode === 'wind') mode('play'); show(clamp(t, 0, tour.dur - .01)); tourHud(); }
const ICON = { play: 'M7 4l13 8-13 8z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z', again: 'M12 5V1L6 6l6 5V7.4a5.3 5.3 0 1 1-5.3 5.3H4.2A7.8 7.8 0 1 0 12 5z' };
function tourUi() {
  const T = tour, on = touring(); $('player').hidden = !T; document.body.classList.toggle('touring', !!T); $('pad').hidden = !touch || on || st.view === 'out' || st.view === 'lift'; setHelp(); if (!T) return;
  const i = T.mode === 'play' ? 'pause' : T.mode === 'live' ? 'again' : 'play', n = { pause: 'Pause', again: 'Watch again', play: 'Play' }[i]; $('tIcon').setAttribute('d', ICON[i]); $('tPlay').setAttribute('aria-label', n); $('tPlay').title = n + ' (K)';
  $('tRew').setAttribute('aria-pressed', T.mode === 'wind' && T.k < 0); $('tFf').setAttribute('aria-pressed', T.mode === 'wind' && T.k > 0); setText('tEnd', on ? 'Take over' : 'Close'); tourHud();
}
function tourHud() {
  const T = tour; if (!T) return; if (!T.scrub) $('tSeek').value = T.t; const at = `${clock(T.t)} / ${clock(T.dur)}`; setText('tTime', T.mode === 'wind' ? `${T.k > 0 ? 'Forward' : 'Back'} ${Math.abs(T.k)}×   ${at}` : T.mode === 'pause' ? `Paused   ${at}` : at); $('tSeek').setAttribute('aria-valuetext', `${clock(T.t)} of ${clock(T.dur)}`);
  if (touring() && performance.now() > say0) { let c = null; for (const q of T.caps) if (q[0] <= T.t + 1e-6) c = q; const v = c && T.t < c[0] + (c[2] || 6.5); if (v) setText('say', c[1]); $('say').classList.toggle('on', !!v); }
}
const TRY = {}; for (const id in TOURS) TRY[id] = () => startTour(id);
$('tPlay').onclick = playPause; $('tRew').onclick = () => wind(-1); $('tFf').onclick = () => wind(1); $('tEnd').onclick = () => { leaveTour(); cv.focus({ preventScroll: true }); };
{ const s = $('tSeek'); s.addEventListener('pointerdown', () => { if (tour) tour.scrub = true; }); for (const n of ['pointerup', 'pointercancel', 'change', 'blur']) s.addEventListener(n, () => { if (tour) tour.scrub = false; }); s.oninput = () => seek(+s.value); s.addEventListener('keydown', e => { const k = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.code]; if (k && tour) { e.preventDefault(); seek(tour.t + k); } }); }
