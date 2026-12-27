import re
def ed(p,L):
    t=open(p).read()
    for a,b in L:
        assert t.count(a)==1,(p,t.count(a),a[:120]); t=t.replace(a,b)
    open(p,'w').write(t)
ed('v3/engine.js',[
 ("function plant(S0, z0, h0, out) {","""// the palms of the beach park, and a row along the seaward pavement: [m, inland, height, look, crown]
function lawnPalms(a, b) { const o = [], pk = dm.sand * .30; for (let i = Math.floor(a / 5.5); i <= b / 5.5; i++) { const g = hs(i, 1, 21), m = i * 5.5 + 2; if (m >= a && m < b && i % 2 === 0) o.push([m, .1, 8.5 + 4 * g, g, 2.4 + .6 * g]); for (let k = 0; k < pk / 6.5; k++) { if (hs(i, k, 22) > .40) continue; const d = -(k + .25 + .6 * hs(i, k, 23)) * 6.5, mm = i * 5.5 + 5 * hs(i, k, 24), e = hs(i, k, 25); if (-d > pk || -d < .8 || mm < a || mm >= b) continue; o.push([mm, d, 8 + 8 * e, e, 2.3 + e]); } } return o; }
// beach umbrellas: [m, inland, lean, colour]
function beachShades(a, b) { const o = [], wide = dm.sand > 18, p = wide ? 5.2 : 4.6; if (dm.sand > 5) for (let i = Math.ceil(a / p); i * p < b; i++) for (let k = 0; k < (wide ? 4 : 1); k++) { if (hs(i, k, 31) > .46) continue; const d = -dm.sand * (wide ? .52 : .62) - k * 6 - hs(i, k, 33) * 1.5; if (-d < dm.sand - 2) o.push([i * p + hs(i, k, 32) * 1.5, d, -Math.PI / 2 + .3 * (hs(i, k, 34) - .5), PASTEL[Math.floor(hs(i, k, 35) * 7)]]); } return o; }
function plant(S0, z0, h0, out) {"""),
])
t=open('v3/engine.js').read()
a=t.index("    // the palms of the beach park, and a row along the seaward pavement\n"); b=t.index("\n",t.index("const pk = dm.sand * .30; for (let i = Math.floor(a / 5.5)",a)); t=t[:a]+"    for (const q of lawnPalms(a, b)) T[lod(rel(q[0], j), q[1] - dc)].push(...q);"+(" }" if t[a:b].rstrip().endswith("} } }") else "")+t[b:]
a=t.index("    if (dm.sand > 5) { const p = wide"); b=t.index("\n",a); t=t[:a]+"    for (const [m, d, y, c] of beachShades(a, b)) um.push(at(m, d, 0, y, 1, c));"+t[b:]
open('v3/engine.js','w').write(t)
ed('v3/cast.js',[
 ("const y0 = -low(S);","const y0 = -low(S);") if False else ("write(rows, S, y, p.s, p.yaw, D); let { x, h, z } = p;",
  "write(rows, S, y, p.s, p.yaw, D); if (p.still > .01) { const o = rows * WD * 4, was = data.slice(o, o + 204), u = Math.min(1, p.still); stand(S, D.g, time, D.seed, 0, look); write(rows, S, -low(S), p.s, p.yaw, D); for (let i = 0; i < 204; i++) data[o + i] = mix(was[i], data[o + i], u); } let { x, h, z } = p;"),
])
ed('v3/main.js',[
 ("let traffic = [], roadSet","//@GATOR\nlet traffic = [], roadSet"),
 ("* gap * .5 + dir * VC * time) % od.L + od.L) % od.L, x = rel(m, 0); if (Math.abs(x) > 700) continue; traffic.push({ S: Sc + x, z: zOf(odAt(m) - dir * LANE), y: dir > 0 ? 0 : Math.PI, v: VC, k: i * 2 + (dir > 0), dir }); } }",
  "* gap * .5 + dir * (VC * time - GATE.car(dir, i, n))) % od.L + od.L) % od.L, x = rel(m, 0); if (Math.abs(x) > 700) continue; traffic.push({ S: Sc + x, z: zOf(odAt(m) - dir * LANE), y: dir > 0 ? 0 : Math.PI, v: GATE.speed(dir, i, n), r: VC * time - GATE.car(dir, i, n), k: i * 2 + (dir > 0), dir }); } }"),
 ("y: Math.atan2(-a[3] * sd, a[2] * sd), v, k: ri * 31","y: Math.atan2(-a[3] * sd, a[2] * sd), v, r: v * time, k: ri * 31"),
 ("function resize(D, holdRpm) {\n","function resize(D, holdRpm) {\n  if (D !== st.D) GATE.clear();\n"),
 ("  jump = false; const e = dm.W / 2 - .7;","  if (!sim && me.h < .7) { const g = GATE.hit(me.S, me.z, .62); if (g) { me.S += g[0] * g[2]; me.z += g[1] * g[2]; } }\n  jump = false; const e = dm.W / 2 - .7;"),
 ("target = car.uturn ? 4 : VC; car.v +=","target = car.uturn ? 4 : sim ? VC : Math.min(VC, Math.sqrt(6 * GATE.clear4(me.S, dir))); car.v +="),
 ("  me.vs = car.v * Math.cos(car.hd); me.vz = car.v * Math.sin(car.hd); me.vh = 0;\n","  if (!sim && !car.demo && GATE.now) for (const p of GATE.now.pts) { const x = wrapTo(GATE.now.S + p[0] - me.S, C), y = GATE.now.z + p[2] - me.z, a = x * c + y * s, b = -x * s + y * c; if (Math.abs(a) < 3 && Math.abs(b) < 1.35 && a * car.v > 0) car.v = -Math.sign(a) * .25; } // nobody runs over the alligator\n  me.vs = car.v * Math.cos(car.hd); me.vz = car.v * Math.sin(car.hd); me.vh = 0;\n"),
 ("if (touring()) return stepTour(dt); time += dt;","if (touring()) return stepTour(dt); time += dt; GATE.tick(dt);"),
])
ed('v3/gator.js',[
 ("car: (dir, i, n) => ev ? read(0, (dir > 0 ? 0 : n) + i) : 0,","car: (dir, i, n) => ev ? read(0, (dir > 0 ? 0 : n) + i) : 0, speed: (dir, i, n) => { const v = ev ? read(1, (dir > 0 ? 0 : n) + i) : -1; return v < 0 ? VC : v; },"),
 ("'Close enough. An open mouth means back away.'","'Close enough. Give it some room.'"),
])
ed('v3/_f2.js',[
 ("  moveTraffic(Sc, out ? 0","  GATE.update(cam, Sc, dt, level); const gt = out ? null : GATE.now, eyes = (x, z, yaw) => { if (!gt) return; const D = Math.hypot(gt.x - x, gt.z - z), b = turnTo(yaw, Math.atan2(gt.z - z, gt.x - x)); if (D < 15 && Math.abs(b) < 1.8) return clamp(b, -.95, .95) * ss(15, 11, D); }; // everyone stares at the alligator\n  moveTraffic(Sc, out ? 0"),
 ("t.v * time || .01, ...q.c, q.k]","t.r || .01, ...q.c, q.k]"),
 ("look: .25 * Math.sin(time * .5 + t.k) }","look: eyes(x, t.z, t.y) ?? .25 * Math.sin(time * .5 + t.k) }"),
 ("const S = Sc + wrapTo(p.o + p.d * p.v * (p.run ? 2.4 : 1) * time - Sc,","const g = gt || GATE.ev ? GATE.man(p) : null, S = Sc + wrapTo(p.o + p.d * (p.v * (p.run ? 2.4 : 1) * time - (g ? g[0] : 0)) - Sc,"),
 ("run: p.run, v, dist: v * time + p.o, kind: p.kind });","run: p.run, v, dist: v * time + p.o - (g ? g[0] : 0), kind: p.kind, still: g ? 1 - g[1] : 0, look: eyes(S - Sc, z, p.v ? p.d < 0 ? Math.PI : 0 : p.yaw) });"),
 ("CAR.shadow(i ? 2 : 1); if (i < 2) CROWD.shadow(i + 1);","CAR.shadow(i ? 2 : 1); if (i < 2) { CROWD.shadow(i + 1); GATOR.shadow(i + 1); }"),
 ("CROWD.draw({ uTm: time, ...e }, 1);","CROWD.draw({ uTm: time, ...e }, 1); GATOR.draw(e, 1);"),
 ("CROWD.draw({ uTm: time }); green('');","CROWD.draw({ uTm: time }); if (!out) GATOR.draw(); green('');"),
])
ed('build.mjs',[("['CAST','cast.js'],","['CAST','cast.js'],['GATOR','gator.js'],"),("CARX:CAR,T:{","CARX:CAR,GATE,GATOR,T:{")])
ed('v3/tours.js',[
 ("  arch: { D: 120000,","""  gator: { D: 450, g: 1, mood: 'day', dur: 60, end: 'End of the tour. Follow it down to the sea, or carry on. Another turns up every few minutes.',
    init() { const m = MAP.x.find(x => x[0] === '8th Street')[1]; GATE.begin(m, m - HEART, time - 13, 30); },
    at(t) {
      const e = GATE.ev, q = GATE.state(time - e.t0), h = e.path(q.s + 1.3), K = [[0, 9.5, 2.2, 0], [8, 9, 2.2, 0], [17, 5.2, 2.6, -.75], [25, 4.6, 1.4, -.85], [35, 2.5, -4.9, -1], [46, 1.7, -5.3, -1.05], [52, 2.2, -5.6, -.9], [60, 4.4, -4.2, 0]]; let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const a = K[i], b = K[i + 1], u = ss(a[0], b[0], t), f = n => mix(a[n], b[n], u);
      me.S = wrapTo(e.S0 + f(1), C); me.z = zOf(f(2)); me.h = f(3); const x = e.S0 + h[0] - me.S, z = h[1] - me.z, l = Math.hypot(x, z), y = mix(.45, .26, q.low); me.yaw = Math.atan2(z, x); me.pitch = Math.atan2(y - me.h - 1.65, l) + .03; felt = 1; },
    caps: () => [[0, 'Ocean Drive at 8th Street. Watch the side street.', 5], [7, 'Now and then an alligator goes for a walk. Everyone stops for it.', 7], [16, 'This gait is called the high walk: legs under the body, belly clear of the ground.', 8], [27, 'It is about 11 feet long.', 5], [36, 'It rests on the lawn before it goes on.', 6], [49, 'Next stop, the sea. It can only stay in salt water briefly, because it has no working salt glands.', 9]] },
  arch: { D: 120000,"""),
 ("tween = null; tour = null; for (const k in key)","tween = null; tour = null; GATE.clear(); for (const k in key)"),
 ("  if (!tour) return; if (touring() && st.view !== 'drive')","  if (!tour) return; if (st.view === 'foot' && !me.air) me.h = 0; if (touring() && st.view !== 'drive')"),
])
ed('v3/page.html',[("""<button type="button" data-t="arch">""","""<button type="button" data-t="gator">Wait for the alligator to cross</button><button type="button" data-t="arch">""")])
