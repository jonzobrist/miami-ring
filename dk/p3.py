import sys; sys.path.insert(0,'bt')
from ed import ed
ed('v3/dock.js',[
# instruments
("tx(num(v * 60 / TAU, 2).padEnd(4, v * 60 / TAU % 1 ? '0' : ''), 226,","tx((v * 60 / TAU).toFixed(2), 226,"),
("const cx = 192, cy = 128, f = 330, zs","const cx = 192, cy = 122, f = 330 * Math.max(1, (q.z - MOUTH) / 42), zs"),
("const s = Math.max(74, Math.min(150, 7.6 * f / Math.max(q.z - MOUTH, 1)));","const s = clamp(7.6 * f / Math.max(q.z - MOUTH, 1), 50, 150);"),
# bay light reaches the back wall
("float e=smoothstep(9.,13.,p.z)*smoothstep(58.,36.,p.z)","float e=smoothstep(4.,9.,p.z)*smoothstep(58.,36.,p.z)"),
# face of the drum: dark, so the neon reads
("a=mix(vec3(.60,.59,.58),vec3(.74,.72,.70),hs(int(floor(A)),int(floor(r/2.2)),6))*","a=mix(vec3(.105,.105,.150),vec3(.145,.140,.190),hs(int(floor(A)),int(floor(r/2.2)),6))*"),
("gl+=a*(vec3(.04,.80,.76)*exp(-D*1.3)*1.1+wash()*exp(-D*.35)*.22);","gl+=(a+.10)*(vec3(.04,.80,.76)*exp(-D*1.1)*1.5+wash()*exp(-D*.30)*.55);"),
("mix(vec3(.82,.80,.76),vec3(.80,.10,.34),ch)","mix(vec3(.62,.60,.57),vec3(.80,.10,.34),ch)"),
# wall displays in the rooms
("c=mix(c,(h<.62?vec3(.05,.75,.75):h<.8?vec3(.95,.12,.45):vec3(.95,.55,.18))*(.45+.55*step(.35,fract(f.y*5.+h*7.)))*1.2,w);","float rw=floor(f.y*9.),ln1=step(.35,fract(f.y*9.))*step(.16,f.x)*step(f.x,.20+.62*hs(int(rw),int(h*97.),5));c=mix(c,vec3(.010,.022,.032)+(h<.62?vec3(.05,.75,.75):h<.8?vec3(.95,.12,.45):vec3(.95,.55,.18))*(.05+ln1*1.1),w);"),
("const cw = 4.4, c0 = .95, c1 = 3.35,","const cw = 4.4, c0 = .85, c1 = 3.35,"),
("const Z = BACK - 2.8, F = -.10, T = 3.55,","const Z = BACK - 2.8, F = .35, T = 3.55,"),
("g.box([0, .86, BACK - .55], [cw - .1, .10, .32], [.20, .21, .24], [7, 0]);","g.box([0, .98, BACK - .50], [cw - .1, .10, .28], [.20, .21, .24], [7, 0]);"),
("({ x, y: -.10, z: BACK - 1.25,","({ x, y: .35, z: BACK - 1.15,"),
# a way in on the right-hand wall, where the boarding arm comes out
("let z = BACK; for (const c of WIN) { W(z, c - hw, Y0, Y1); z = c + hw; } W(z, THR, Y0, Y1);","let z = BACK; for (const c of WIN) { if (s > 0 && c === ARMZ) continue; W(z, c - hw, Y0, Y1); z = c + hw; } W(z, THR, Y0, Y1); if (s > 0) { for (const q of [-1, 1]) { g.box([x - .16, .15, ARMZ + q * 1.12], [.16, 1.5, .14], DK, [13, 0]); g.box([x - .34, .15, ARMZ + q * 1.12], [.02, 1.36, .035], [1, 1, 1], [12, 4]); } for (const y of [-1.35, 1.65]) g.box([x - .16, y, ARMZ], [.16, .14, 1.26], DK, [13, 0]); g.quad([x - .02, -1.3, ARMZ - 1.1], [x - .02, -1.3, ARMZ + 1.1], [x - .02, 1.6, ARMZ + 1.1], [x - .02, 1.6, ARMZ - 1.1], [.05, .05, .06], [13, 0], [-1, 0, 0]); }"),
("for (const [k, c] of WIN.entries()) { const X =","for (const [k, c] of WIN.entries()) { if (s > 0 && c === ARMZ) continue; const X ="),
("const WIN = [14.5, 19.5, 24.5, 29.5, 34.5], bay","const WIN = [14.5, 19.5, 24.5, 29.5, 34.5], ARMZ = 19.5, bay"),
("[0, 1].filter(j => hs(k, j + s, 71) > .28)","[0, 1].filter(j => hs(k, j + s, 71) > .28 && !(s > 0 && z === ARMZ))"),
("go(arm, { uM: I3, uT0: [mix(-RX - .1, -1.92, u), .15, STOP + 2.12] });","go(arm, { uM: [-1, 0, 0, 0, 1, 0, 0, 0, -1], uT0: [mix(RX - .3, 1.95, u), .15, ARMZ] });"),
# the shuttle's door lines up with it
("step(1.55,z)*step(z,2.75)","step(.93,z)*step(z,2.07)"),("max(bnd(z,1.62,.02),bnd(z,2.62,.02))","max(bnd(z,1.0,.02),bnd(z,2.0,.02))"),("*step(1.62,z)*step(z,2.62);","*step(1.0,z)*step(z,2.0);"),
# cockpit: lower the coaming a little so more of the ring shows
("lo = [[-1.34, -.20, -.25], [-.66, -.185, -1.12], [.66, -.185, -1.12], [1.34, -.20, -.25]], hi = [[-1.12, .53, -.10], [-.53, .50, -.92], [.53, .50, -.92], [1.12, .53, -.10]]","lo = [[-1.34, -.235, -.25], [-.68, -.222, -1.12], [.68, -.222, -1.12], [1.34, -.235, -.25]], hi = [[-1.12, .47, -.10], [-.55, .44, -.92], [.55, .44, -.92], [1.12, .47, -.10]]"),
("hi[2], [.60, .60, .35], [-.60, .60, .35]","hi[2], [.60, .54, .35], [-.60, .54, .35]"),("s ? [1.1, .62, .35] : [-.60, .60, .35], s ? [.60, .60, .35] : [-1.1, .62, .35]","s ? [1.1, .56, .35] : [-.60, .54, .35], s ? [.60, .54, .35] : [-1.1, .56, .35]"),
("y = mix(.50, .60, (z + .92) / 1.27) - .012","y = mix(.44, .54, (z + .92) / 1.27) - .012"),
("const N0 = [[-1.0, -.180, -.60], [-.56, -.172, -.83], [.56, -.172, -.83], [1.0, -.180, -.60]];","const N0 = [[-1.0, -.216, -.60], [-.56, -.209, -.83], [.56, -.209, -.83], [1.0, -.216, -.60]];"),
("const A = [[-.56, -.186, -.822], [.56, -.186, -.822]], B = [[-.56, -.440, -.722], [.56, -.440, -.722]], PN = norm([0, .1, .254]), on = (x, y, e = 0) => [x, mix(-.186, -.440, y) + PN[1] * e, mix(-.822, -.722, y) + PN[2] * e];","const A = [[-.56, -.222, -.822], [.56, -.222, -.822]], B = [[-.56, -.462, -.722], [.56, -.462, -.722]], PN = norm([0, .1, .240]), on = (x, y, e = 0) => [x, mix(-.222, -.462, y) + PN[1] * e, mix(-.822, -.722, y) + PN[2] * e];"),
("[s * 1.0, -.194, -.585], [s * 1.0, -.45, -.50], D2, [11, 0], norm([-s * .5, .15, .8]));","[s * 1.0, -.230, -.585], [s * 1.0, -.47, -.50], D2, [11, 0], norm([-s * .5, .15, .8]));"),
("[1.0, -.445, -.70], [-1.0, -.445, -.70], D1,","[1.0, -.466, -.70], [-1.0, -.466, -.70], D1,"),
("const p = -.058, c = Math.cos(p)","const p = -.112, c = Math.cos(p)"),
# the pen is lit like the rest of the cockpit
("[.62, .60, .56], [13, 0]); g.skin([[-.058, .0052], [.03, .0052]].map(([z, r]) => R1(z, r)), [.86, .10, .38], [2, 9]);","[.62, .60, .56], [14, 0]); g.skin([[-.058, .0052], [.03, .0052]].map(([z, r]) => R1(z, r)), [.95, .12, .42], [14, 0]);"),
("[.70, .68, .64], [13, 0]); g.box([0, .0074, .048], [.0012, .0012, .020], [.7, .68, .64], [13, 0]);","[.70, .68, .64], [14, 0]); g.box([0, .0074, .048], [.0012, .0012, .020], [.7, .68, .64], [14, 0]);"),
("  if(m==11){ //","  if(m==14){vec3 ns=uBS*n;o=vec4(tone(a*(vec3(.16,.17,.22)+vec3(.55,.60,.75)*max(dot(ns,normalize(vec3(.5,.6,.5))),0.)+vec3(.05,.42,.42)*max(-ns.y,0.)*.8)+vec3(.5)*pow(max(dot(reflect(uBS*V,ns),normalize(vec3(.4,.8,.4))),0.),40.)),1.);${FDEPTH}return;}\n  if(m==11){ //"),
# opening shot from the sunny side, with the Earth in the corner
("[0, 'free', [-12.5, 5.2, 27], [5, -.6, -40], [-8, 6.6, 41], [4, 2.5, -70], 46],","[0, 'free', [9.5, 3.6, 17], [2.5, 4.2, -34], [11.5, 8.2, 58], [16, 13.5, -40], 56],"),
])
ed('v3/dock.js',[
("  const gap = () => {","  const hud = () => { const q = now(), a = Math.max(0, q.z - STOP); return q.docked ? ['To the cradle', '0 m'] : q.z - NOSE < MOUTH ? ['To the cradle', num(a, 1) + ' m'] : ['To the slot', num(gap(), gap() < 100 ? 1 : 0) + ' m']; };\n  // bright white hull in full sun beside a city at night: stop the lens down outside, open it up inside\n  const expo = Lk => { const q = lastAt || now(), k = cur && cur.seat ? ss(78, 50, q.z) : cur && SHOT[Math.max(cur.i, 0)][1] === 'bay' ? 1 : 0; Lk.exp *= mix(cur && cur.seat ? .66 : .60, 1, k); Lk.cut = mix(1.05, Lk.cut, k); };\n  const gap = () => {"),
("paint, now, gap,","paint, now, gap, hud, expo,"),
])
ed('v3/main.js',[
("setText('mHl', DOCK.on() ? 'To the slot' :","setText('mHl', DOCK.on() ? DOCK.hud()[0] :"),
("setText('mH', DOCK.on() ? dist(DOCK.gap()) :","setText('mH', DOCK.on() ? DOCK.hud()[1] :"),
])
ed('v3/_f2.js',[
("const vac = out ? 0 :","if (dk) DOCK.expo(Lk); const vac = out ? 0 :"),
])
