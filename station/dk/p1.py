import sys; sys.path.insert(0,'bt')
from ed import ed
# hub: the space end now opens into the docking bay
ed('v3/engine.js',[
("seg([top - rh * .12, s * Lh], [top - rh * .12, s * Lh * .86], 1, -1, 0), seg([R - rh * .38, s * Lh], [R - rh * .38, s * Lh * 1.9], 3, -1, 0), seg([R - rh * .38, s * Lh * 1.9], [R, s * Lh * 1.9], 1, 0, s)]",
 "seg([top - rh * .12, s * Lh], [top - rh * .12, s * Lh * .86], 1, -1, 0), ...(s > 0 ? [seg([R - rh * .38, Lh], [R - rh * .02, Lh], 2, 0, 1)] : [seg([R - rh * .38, s * Lh], [R - rh * .38, s * Lh * 1.9], 3, -1, 0), seg([R - rh * .38, s * Lh * 1.9], [R, s * Lh * 1.9], 1, 0, s)])]"),
])
# people can lean with whatever they stand in, not only when seated
T="if (p.tilt) for (let i = 0, o = rows * WD * 4; i < 17; i++, o += 12) for (let k = 0; k < 4; k++) { const a = data[o + k], b = data[o + 4 + k], e = data[o + 8 + k], T = p.tilt; for (let r = 0; r < 3; r++) data[o + r * 4 + k] = T[r] * a + T[3 + r] * b + T[6 + r] * e; }"
ed('v3/cast.js',[
("h += q[1]; "+T+" } B[D.k][l].push([x, h, z, rows]); rows++; }",
 "h += q[1]; } "+T+" B[D.k][l].push([x, h, z, rows]); rows++; }"),
])
ed('v3/_f2.js',[
("const cam = camera(dt), out = st.view === 'out', now = performance.now()","const cam = camera(dt), orbv = st.view === 'out', dk = DOCK.on(), out = orbv || dk, now = performance.now()"),
("const thC = out ? orb.az : 0, Sc = out ? wrapTo((thC - spin) * R, C) : cam.S, A = out ? thC : cam.S / R + spin,","const thC = orbv ? orb.az : 0, Sc = orbv ? wrapTo((thC - spin) * R, C) : cam.S, A = orbv ? thC : cam.S / R + spin,"),
("if (boating) BOAT.crew(cast);","if (dk) cast.push(...DOCK.crew(Sc)); if (boating) BOAT.crew(cast);"),
("BOAT.hullDraw(PR.prop); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); CROWD.draw({ uTm: time });","BOAT.hullDraw(PR.prop); DOCK.draw(Sc, cam); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); CROWD.draw({ uTm: time, ...(dk ? DOCK.lamp : {}) });"),
("if (!out) DAY.trails(rb, p => toCam(p[0], p[1], p[2], Sc, ey), cam);","if (dk) DOCK.jets(rb, DOCK.toEye(Sc, cam)); if (!out) DAY.trails(rb, p => toCam(p[0], p[1], p[2], Sc, ey), cam);"),
("  if (out) { const px = 2 * orb.d","  if (orbv) { const px = 2 * orb.d"),
])
ed('v3/main.js',[
("  if (car.boat) setView('foot', true); if (D !== st.D) GATE.clear();","  if (car.boat || DOCK.on()) setView('foot', true); if (D !== st.D) GATE.clear();"),
("if (st.view === 'out') return say('Go inside to throw things.');","if (st.view === 'out') return say('Go inside to throw things.'); if (DOCK.on()) return say('Not in the cockpit, please.', 2500);"),
("if (sim) { f = r = 0; run = false; }\n","if (sim) { f = r = 0; run = false; } if (DOCK.on()) { auto = null; jump = false; return DOCK.step(dt, f, r); }\n"),
("  if (car.boat && st.view === 'drive') return BOAT.cam(dt);","  if (DOCK.on()) return DOCK.cam(dt); if (car.boat && st.view === 'drive') return BOAT.cam(dt);"),
("//@DAY\n","//@DAY\n//@DOCK\n"),
("setText('mHl', DAY.on() ? 'Local time' : dr ?","setText('mHl', DOCK.on() ? 'To the slot' : DAY.on() ? 'Local time' : dr ?"),
("setText('mH', DAY.on() ?","setText('mH', DOCK.on() ? dist(DOCK.gap()) : DAY.on() ?"),
("o ? 'The Magic City from outside' : placeName()","o ? 'The Magic City from outside' : DOCK.on() ? DOCK.where() : placeName()"),
("|| dr || touring(); if (tour) tourHud();","|| dr || touring() || DOCK.on(); if (tour) tourHud();"),
("fly: 'Drag to look. The pad flies where you look.', out:","fly: 'Drag to look. The pad flies where you look.', ship: 'Push the pad up for forward, down for back, and sideways to roll.', out:"),
("E and Q for up and down, Shift for speed', out:","E and Q for up and down, Shift for speed', ship: 'W for forward, S for back, A and D to roll', out:"),
("st.view === 'drive' && car.boat ? 'boat' : st.view, t = HELP[v];","st.view === 'drive' && car.boat ? 'boat' : DOCK.on() ? 'ship' : st.view, t = HELP[v];"),
("function setView(v, quiet) {\n","function setView(v, quiet) {\n  if (DOCK.mine) DOCK.off();\n"),
("  if (st.view === 'drive') { car.look += right;","  if (st.view === 'drive' || DOCK.on()) { car.look += right;"),
("else if (st.view === 'fly') { flyK","else if (st.view === 'fly' && !DOCK.on()) { flyK"),
("then(paintNames, () => { });","then(() => { paintNames(); DOCK.paint(); }, () => { });"),
])
ed('v3/tours.js',[
("  grow: { D: 120, g: 1, dur: 41,","""  dock: { D: 300, g: .168, mood: 'night', dock: true, music: 'waltz', dur: DOCK.dur, sky: DOCK.sky, at: DOCK.at, end: touch ? 'End of the tour. The shuttle is yours: pull the pad down to back out, then dock it yourself.' : 'End of the tour. The shuttle is yours: hold S to back out, then dock it yourself.',
    init() { setView('fly', true); },
    caps() { const g = num((w * R) ** 2 / R / G, 2); return [[.3, 'A shuttle coasting in. The ring is 300 m across, like the station in 2001.', 5.4], [6.4, $('music').getAttribute('aria-pressed') === 'true' ? 'Once round takes a minute, or sixty bars of the waltz.' : 'Once round takes a minute, or sixty bars of a waltz. Press Music to hear it.', 5], [12.6, 'From the pilot’s seat. The slot in the hub turns with the ring, and the shuttle does not.', 6.4], [20, 'The slot is 18 m wide and the shuttle 15 m. It only fits if the two line up.', 6.4], [28.4, `Brakes on, and the wing-tip jets start a slow roll.`, 6], [36.4, 'Matched. Now the ring stands still, and the Earth and stars go round instead.', 5.6], [42.4, 'The floating pen is not turning. The cockpit is turning round it.', 5], [48.5, 'From inside the bay, the shuttle hangs still and the whole sky wheels behind it.', 6.2], [56.6, 'In through the slot, at about 7 mph.', 5], [T_DOCK + .4, 'Docked.', 3], [T_DOCK + 4.6, `Here on the axis you weigh nothing. Down on Ocean Drive you would weigh ${g} g, as on the Moon.`, 8]]; } },
  grow: { D: 120, g: 1, dur: 41,"""),
("const TOURS = {\n","const T_DOCK = DOCK.T1;\nconst TOURS = {\n"),
("car.steer = 0; def.init();","car.steer = 0; car.look = car.lookP = 0; Music.piece(def.music === 'waltz' ? 'waltz' : 'synth'); def.init();"),
("  if (!tour) return; if (car.boat && tour.mode !== 'live') Music.follow(tour.t, true);","  if (!tour) return; if ((car.boat || tour.def.dock) && tour.mode !== 'live') Music.follow(tour.t, true); if (tour.def.dock) DOCK.take();"),
])
ed('v3/music.js',[
("  const pump = () => { while (next < ac.currentTime + .22) { if (next < ac.currentTime) next = ac.currentTime + .03; play16(stepN++, next); next += S16; } };",
"""//@WALTZ
  let tune = 'synth'; const len = () => tune === 'waltz' ? BEAT : S16, piece = n => { if (n === tune) return; tune = n; stepN = 0; if (on && ac && !held) { fresh(); next = ac.currentTime + .1; zero = null; } };
  const pump = () => { while (next < ac.currentTime + .22) { if (next < ac.currentTime) next = ac.currentTime + .03; (tune === 'waltz' ? playW : play16)(stepN++, next); next += len(); } };"""),
("stepN = Math.max(0, Math.ceil((t + lag + .012) / S16)); next = zero + stepN * S16 - lag;","stepN = Math.max(0, Math.ceil((t + lag + .012) / len())); next = zero + stepN * len() - lag;"),
("return { follow, start, done, play, get state() { return { on,","return { follow, start, done, play, piece, playW, get state() { return { tune, on,"),
])
ed('build.mjs',[
("['DAY','day.js'],","['DAY','day.js'],['DOCK','dock.js'],"),
("['MUSIC','music.js'],","['MUSIC','music.js'],['WALTZ','waltz.js'],"),
("BOAT,DAY,look,","BOAT,DAY,DOCK,look,"),
])
