import sys;sys.path.insert(0,'bt')
from ed import ed
ed('v3/main.js',[
 (" o = {}; for (const n in LOOK) o[n] = m(LOOK[n]); o.uL = norm(o.L); return o; }"," o = {}; for (const n in LOOK) o[n] = m(LOOK[n]);\n  if (sunny) for (const n in sunny.o) o[n] = Array.isArray(o[n]) ? o[n].map((v, i) => mix(v, sunny.o[n][i], sunny.k)) : mix(o[n] ?? sunny.o[n], sunny.o[n], sunny.k); o.uL = norm(o.L); return o; }"),
 ("gr: [.35, .8, 1]\n","gr: [.35, .8, 1], uOcc: [1, 1, 1]\n"),
 ("//@BOAT\n","//@BOAT\n//@DAY\n"),
 ("  if (touring()) return stepTour(dt); time += dt;","  if (touring()) return stepTour(dt); if (sunny && (sunny.k -= dt / 1.8) <= 0) sunny = null; time += dt;"),
 ("if (b) setMood(b.dataset.m); };","if (b) askMood(b.dataset.m); };"),
 ("if (k === 'KeyN') setMood(MOODS[(MOODS.indexOf(st.mood) + 1) % 3]);","if (k === 'KeyN') askMood(MOODS[(MOODS.indexOf(st.mood) + 1) % 3]);"),
 ("function setMood(v) {","const askMood = v => DAY.on() ? seek(DAY.go[v]) : setMood(v); // while the day tour runs, these jump to that time of its day\nfunction setMood(v) {"),
 ("setText('mHl', dr ? car.boat ? 'Boat' : 'Car' : 'Height'); setText('mH', dr ?","setText('mHl', DAY.on() ? 'Local time' : dr ? car.boat ? 'Boat' : 'Car' : 'Height'); setText('mH', DAY.on() ? DAY.clockAt(tour.t) : dr ?"),
])
ed('v3/_f2.js',[
 ("uCl: ss(200, 700, dm.H) * (1 - .35 * st.lk[1]),","uCl: sunny ? mix(ss(200, 700, dm.H) * (1 - .35 * st.lk[1]), Lk.uCl, sunny.k) : ss(200, 700, dm.H) * (1 - .35 * st.lk[1]),"),
 ("clamp((st.lk[0] + st.lk[1] - .04) * 3, 0, 1);","clamp((st.lk[0] + st.lk[1] - .04) * 3, 0, 1) * ss(.0, .07, Lk.uL[1]);"),
 ("+ Math.min(dm.H, 190) / L[1];","+ Math.min(dm.H, 190) / Math.max(L[1], .12);"),
 ("rad * 1.8 + 60 / L[1])","rad * 1.8 + 60 / Math.max(L[1], .12))"),
 ("  if (rb.length) { fill(ribB,","  if (!out) DAY.trails(rb, p => toCam(p[0], p[1], p[2], Sc, ey), cam); if (rb.length) { fill(ribB,"),
])
ed('v3/tours.js',[
 ("time = T.T0 + t; if (T.def.at)","time = T.T0 + (T.def.warp ? T.def.warp(t) : t); if (T.def.at)"),
 ("  arch: { D: 120000,","""  day: { D: 9000, g: 1, mood: 'night', day: true, dur: DAY.dur, warp: DAY.warp, at: DAY.at, end: 'End of the tour. You can fly from here, or choose On foot to go down to the street.',
    init() { setView('fly', true); }, sky: t => SKY1 + w * t,
    caps() { const h = DAY.when; return [[.3, 'Six in the morning on Miami Beach. Each second is about 18 minutes.', 4.6], [h(7.9), 'The hotels on Ocean Drive face the sea, so they get the first of the sun.', 5], [h(10.1), 'Out here the sun never rises or sets. The station plays the day on its roof glass.', 6], [h(12.6), `Behind it, the ring turns about ${num(18 * 60 * w / TAU * 60)} times before midnight. We slowed the stars down for you.`, 6.4], [h(15.4), 'The shadows stretch out toward the beach.', 3.6], [h(17), 'Sunset, over the rooftops.', 3.6], [h(18.4), 'Then the windows come on, a few at a time.', 4.6], [h(20.4), 'And the neon takes over.', 4.4], [h(22.8), 'Midnight. Back to normal speed.', 5]]; } },
  arch: { D: 120000,"""),
 ("const BALLK = ","const SKY1 = 0; // and for the day tour\nconst BALLK = "),
])
ed('v3/page.html',[('<button type="button" data-t="arch">','<button type="button" data-t="day">Watch a whole day in 60 seconds</button><button type="button" data-t="arch">')])
ed('build.mjs',[("['BOAT','boat.js'],","['BOAT','boat.js'],['DAY','day.js'],"),("{BOAT,CROWDX:CROWD,","{BOAT,DAY,look,SUN:()=>sunny,CROWDX:CROWD,")])
