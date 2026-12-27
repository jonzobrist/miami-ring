import re
def ed(p,L):
    t=open(p).read()
    for a,b in L:
        assert t.count(a)==1,(p,t.count(a),a[:120]); t=t.replace(a,b)
    open(p,'w').write(t)
ed('v3/engine.js',[
 ("return { hw: a[0] / 10, fl: a[1], name: MAP.n[a[2]], p, L, len: L[L.length - 1] }; });",
  "return { hw: a[0] / 10, fl: a[1], name: MAP.n[a[2]], p, L, len: L[L.length - 1] }; });\nfor (const r of ROAD) if (r.name === 'Port Miami Tunnel') Object.assign(r, { hw: .01, name: '', p: [[0, 6690], [1, 6690]], L: [0, 1], len: 1 }); // it runs under the ship channel, not across it"),
])
ed('v3/cast.js',[
 ("wedge: [-.20, .300, .62, .86] }","wedge: [-.20, .300, .62, .86], boat: [0, 0, .06, .9] }"),
 ("x += c * q[0] + s * .37; z += s * q[0] - c * .37; h += q[1]; }",
  "const sd = p.tilt ? 0 : .37; x += c * q[0] + s * sd; z += s * q[0] - c * sd; h += q[1]; if (p.tilt) for (let i = 0, o = rows * WD * 4; i < 17; i++, o += 12) for (let k = 0; k < 4; k++) { const a = data[o + k], b = data[o + 4 + k], e = data[o + 8 + k], T = p.tilt; for (let r = 0; r < 3; r++) data[o + r * 4 + k] = T[r] * a + T[3 + r] * b + T[6 + r] * e; } }"),
])
ed('v3/main.js',[
 ("//@GATOR","//@GATOR\n//@BOAT"),
 ("  const { m } = mapOf(me.S), od = odRange(); if (f || r) {","  if (car.boat) return BOAT.step(dt, f, r); const { m } = mapOf(me.S), od = odRange(); if (f || r) {"),
 ("  const T = touring() ? tour : null; let yaw = me.yaw + (T ? T.ly : 0),","  if (car.boat && st.view === 'drive') return BOAT.cam(dt); const T = touring() ? tour : null; let yaw = me.yaw + (T ? T.ly : 0),"),
 ("  if (shore(m, d) < -4 && roadIn(m, d) < 0) return 'Over the water';","  if (shore(m, d) < -4 && roadIn(m, d) < 0) return d > 250 && d < 6000 && m < 9000 ? 'Biscayne Bay' : 'Over the water';"),
 ("function setHelp() { const v = tour ? 'tour' : st.view,","function setHelp() { const v = tour ? 'tour' : st.view === 'drive' && car.boat ? 'boat' : st.view,"),
 ("drive: 'The pad steers. Drag to look around.',","drive: 'The pad steers. Drag to look around.', boat: 'The pad works the throttle and the wheel. Drag to look around.',"),
 ("drive: 'W and S for gas and brake, A and D to steer, Space to hop',","drive: 'W and S for gas and brake, A and D to steer, Space to hop', boat: 'W and S for the throttle, A and D to steer',"),
 ("  const was = st.view; if (v === 'lift' && was === 'lift')","  const boat = car.boat; if (boat) { car.boat = false; BOAT.off(); if (!tour) Music.done(); me.air = false; if (v === 'drive') { st.view = 'foot'; me.S = ride.S; me.z = ride.z; me.yaw = 0; } } const was = st.view; if (v === 'lift' && was === 'lift')"),
 ("if (was === 'drive') { ride.S = me.S;","if (was === 'drive' && !boat) { ride.S = me.S;"),
 ("setText('mHl', dr ? 'Car' : 'Height');","setText('mHl', dr ? car.boat ? 'Boat' : 'Car' : 'Height');"),
])
ed('build.mjs',[
 ("['GATOR','gator.js'],","['GATOR','gator.js'],['BOAT','boat.js'],"),
 ("{CROWDX:CROWD,","{BOAT,CROWDX:CROWD,"),
])
# drawing
ed('v3/_f2.js',[
 ("  for (let i = 1; i < 7; i++) { const t = store(9, BFMT,","  const rw = Math.max(2, a >> 1), rh = Math.max(2, b >> 1), Rf = gl.createTexture(); gl.activeTexture(gl.TEXTURE17); gl.bindTexture(gl.TEXTURE_2D, Rf); gl.texStorage2D(gl.TEXTURE_2D, 6, CFMT, rw, rh); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);\n  const fR = target({ t: Rf }), rR = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rR); gl.renderbufferStorage(gl.RENDERBUFFER, DFMT[0], rw, rh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rR); r.push(rR); // what still water would show\n  for (let i = 1; i < 7; i++) { const t = store(9, BFMT,"),
 ("FB = { ms, T, F, Z, A, Y, fA, fY, f: [ms, ...F, ...fA, fY], r, t: [...T, ...A, Y, Z].map(q => q.t) };","FB = { ms, T, F, Z, A, Y, fA, fY, fR, Rf, rw, rh, f: [ms, ...F, ...fA, fY, fR], r, t: [...[...T, ...A, Y, Z].map(q => q.t), Rf] };"),
 ("(mv > 20 + cam.h * .15 ||","(mv > 20 + cam.h * .15 + (BOAT.here() ? 45 : 0) ||"),
 ("uSh: 11, uEnv: 12,","uSh: 11, uEnv: 12, uRf: 17, uRfK: 0, uScr: [1 / cv.width, 1 / cv.height, FB.rh], uTl: [1, 0, 0, 0, 1, 0, 0, 0, 1],"),
 ("props('ball', bl); RIDE.roll = (RIDE.roll + car.v * dt) % 1e4; props('boat', bo.map(q => [q.x, q.y - .1, q.z, 0, q.dir > 0 ? 0 : Math.PI, 1, 0, 1, 1, 1]));","props('ball', bl); BOAT.prep(Sc, cam); const boating = BOAT.here(); if (!boating) RIDE.roll = (RIDE.roll + car.v * dt) % 1e4; props('boat', [...bo.map(q => [q.x, q.y - .1, q.z, 0, q.dir > 0 ? 0 : Math.PI, 1, 0, 1, 1, 1]), ...BOAT.more]);"),
 ("mine = drive ? [","mine = drive && !boating ? ["),
 ("if (drive) cast.unshift({","if (boating) BOAT.crew(cast); else if (drive) cast.unshift({"),
 ("if (k !== 'tuft') { const m","if (k !== 'tuft' && k !== 'race') { const m"),
 ("CAR.shadow(i ? 2 : 1); if (i < 2) {","CAR.shadow(i ? 2 : 1); if (i < 2) { BOAT.hullDraw(PR.propS);"),
 ("  gl.bindFramebuffer(gl.FRAMEBUFFER, FB.ms); gl.viewport(0, 0, cv.width, cv.height); clear(); const late","""  // over the bay, first draw the city upside down: the water looks it up, broken by the waves
  const rk = out || !hi || !BOAT.inBay(cam) || cam.h > 60 ? 0 : ss(60, 30, cam.h) * ss(-1, -9, shore(mc, dc)); gl.activeTexture(gl.TEXTURE17); gl.bindTexture(gl.TEXTURE_2D, FB.Rf); if (rk > 0) {
    const e = { uMir: 1, uEnvK: 0, uShK: [0, 0, 0, 0] }; gl.bindFramebuffer(gl.FRAMEBUFFER, FB.fR); gl.viewport(0, 0, FB.rw, FB.rh); gl.clearColor(0, 0, 0, 0); gl.clearDepth(REV ? 0 : 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.depthFunc(REV ? gl.GEQUAL : gl.LEQUAL);
    city('', 1e9, e); things('', e); BOAT.hullDraw(PR.prop, e); sheet(PR.hull, 'hull', e); over(() => { signs(e); BOAT.lights(e); }); gl.generateMipmap(gl.TEXTURE_2D);
  }
  const wa = { uRfK: rk };
  gl.bindFramebuffer(gl.FRAMEBUFFER, FB.ms); gl.viewport(0, 0, cv.width, cv.height); clear(); const late"""),
 ("signs(e); gl.depthMask(true); sheet(PR.ground, 'ground'); gl.disable(gl.BLEND); }","signs(e); gl.depthMask(true); sheet(PR.ground, 'ground', wa); gl.disable(gl.BLEND); }"),
 ("city('', 1e9); things('');","city('', 1e9); things(''); BOAT.hullDraw(PR.prop);"),
 ("if (!(wet > 0)) sheet(PR.ground, 'ground');","if (!(wet > 0)) sheet(PR.ground, 'ground', wa);"),
 ("  if (UN.uCl > .01) sheet(PR.cloud,","  if (!out) BOAT.sea();\n  if (UN.uCl > .01) sheet(PR.cloud,"),
 ("sheet(PR.glass, 'canopy'); gl.depthMask(true); gl.disable(gl.BLEND);\n  const cs","sheet(PR.glass, 'canopy'); if (!out) BOAT.lights(); gl.depthMask(true); gl.disable(gl.BLEND);\n  const cs"),
])
# boat.js: other boats handed to the frame
ed('v3/boat.js',[
 ("let nFoam = 0, nPuff = 0, nGlow = 0, tilt = null;","let nFoam = 0, nPuff = 0, nGlow = 0, tilt = null, more = [];"),
 ("for (const k of ['race', 'ship', 'buoy', 'mast']) PV[k].c = 0; tilt = null;","for (const k of ['race', 'ship', 'buoy', 'mast']) PV[k].c = 0; tilt = null; more = [];"),
 ("PV.boat.more = PV.boat.more || []; PV.boat.more.push(","more.push("),
 ("return { at, run,","return { get more() { return more; }, at, run,"),
 (" yaw = Math.atan2(a[2] * Math.sign(side), -a[3] * -Math.sign(side) * -1);",";"),
])
# music that can start on a beat of the tour, hold, and jump
ed('v3/music.js',[
 ("let ac, out, dly, rev, timer = 0, stepN = 0, next = 0, on = false;","let ac, out, bus, dly, rev, timer = 0, stepN = 0, next = 0, on = false, zero = null, mine = false;"),
 ("rg.gain.value = .20; rev.connect(rg).connect(out);\n  }","rg.gain.value = .20; rev.connect(rg).connect(out); fresh();\n  }\n  const fresh = () => { if (bus) { const b = bus, n = ac.currentTime; b.gain.setTargetAtTime(0, n, .02); setTimeout(() => b.disconnect(), 250); } bus = ac.createGain(); bus.connect(out); };"),
])
t=open('v3/music.js').read()
i=t.index("  function play16(");j=t.index("  const pump = ")
b=t[i:j].replace(".connect(out)",".connect(bus)")
t=t[:i]+b+t[j:]
k=t.index("  return { play(v) {")
t=t[:k]+"""  // A tour can carry the music: cue it at a moment t, hold it, and check it has not drifted from the picture
  const cue = t => { fresh(); stepN = Math.max(0, Math.ceil(t / S16 - 1e-6)); next = ac.currentTime + .06 + stepN * S16 - t; zero = ac.currentTime + .06 - t; clearInterval(timer); pump(); timer = setInterval(pump, 70); };
  const hush = () => { if (zero === null) return; zero = null; clearInterval(timer); fresh(); };
  const follow = (t, going) => { if (!on || !ac) return; if (!going) return hush(); if (ac.state !== 'running') return; if (zero === null || Math.abs(ac.currentTime - zero - t) > .14) cue(t); };
  const pressed = () => $('music').getAttribute('aria-pressed') === 'true';
  const start = () => { mine = !pressed(); if (mine) $('music').click(); else if (ac) hush(); }, done = () => { if (mine && pressed()) $('music').click(); mine = false; };
"""+t[k:]
t=t.replace("  return { play(v) { on = v;","  return { follow, start, done, get off() { return zero === null ? null : ac.currentTime - zero; }, play(v) { on = v; zero = null; if (!v) mine = false;",1)
open('v3/music.js','w').write(t)
