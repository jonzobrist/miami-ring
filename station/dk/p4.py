import sys; sys.path.insert(0,'bt')
from ed import ed
ed('v3/dock.js',[
("[9.5, 3.6, 17], [2.5, 4.2, -34], [11.5, 8.2, 58], [16, 13.5, -40], 56]","[9.5, 2.8, 17], [6.4, 6.6, -34], [12.5, 5.6, 58], [21, 19, -40], 60]"),
("'bay', [8.6, 3.9, 11.6], [-.6, -.9, 27], [8.9, .4, 14.2], [-1.4, -.6, 30], 62]","'bay', [3.6, 4.35, 10.9], [.9, -1.1, 23], [-4.4, 4.2, 11.6], [.9, -.6, 25], 66]"),
# lettering kept clear of the edges of its row
("'400 116px Yellowtail","'400 94px Yellowtail"),("'400 118px Yellowtail","'400 100px Yellowtail"),("'400 104px Limelight","'400 88px Limelight"),("x.shadowBlur = 16;","x.shadowBlur = 13;"),
("[[.0, .75], [.5, .75], [.5, .5], [.0, .5]]","[[.0, .735], [.5, .735], [.5, .515], [.0, .515]]"),
("tx('TO THE SLOT', 14, 34, F1(26), TEAL); tx(d < 100 ? num(d, 1) : num(d), 14, 122, F1(d < 1000 ? 88 : 72), '#fff');","const inn = q.z - NOSE < MOUTH, dd = inn ? Math.max(0, q.z - STOP) : d; tx(inn ? 'TO THE CRADLE' : 'TO THE SLOT', 14, 34, F1(26), TEAL); tx(dd < 100 ? dd.toFixed(1) : num(dd), 14, 122, F1(d < 1000 ? 88 : 72), '#fff');"),
("m: axis([.3, .5, .8], .6 + u * .26) }; } if (i === 3) { const u = t - 36, a = -(q.phi - run(36).phi); return { p: spinV(a, [.200 - .002 * u, .085, -.60])","m: axis([.3, .5, .8], .6 + u * .26) }; } if (i === 3) { const u = t - 36, a = -(q.phi - run(36).phi); return { p: spinV(a, [.020 - .002 * u, .185, -.60])"),
# close the cockpit below the windows, and fill its side panels
("    g.quad([-1.0, -.62, -.30],","""    for (let i = 0; i < 3; i++) { const d = p => [p[0], p[1] - .8, p[2]]; g.quad(d(lo[i]), d(lo[i + 1]), lo[i + 1], lo[i], D3, [11, 0], [0, .3, 1]); } g.quad([-1.5, -.78, .4], [1.5, -.78, .4], [1.5, -.78, -1.2], [-1.5, -.78, -1.2], D3, [11, 0], [0, 1, 0]);
    for (const s of [-1, 1]) { const N = norm([-s * .5, .15, .8]), a = on(s * .56, 0), b = [s * 1.0, -.230, -.585], c = [s * 1.0, -.47, -.50], d = on(s * .56, 1), at = (u, v, e = .004) => [0, 1, 2].map(k => mix(mix(a[k], b[k], u), mix(d[k], c[k], u), v) + N[k] * e), tile = (u0, u1, v0, v1, col, m, e) => { const q = [at(u0, v1, e), at(u1, v1, e), at(u1, v0, e), at(u0, v0, e)]; g.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), col, m, N); };
      tile(.05, .60, .09, .50, [.02, .035, .045], [11, 0], .003); for (let i = 0; i < 9; i++) { const h = .06 + .28 * hs(i, s + 2, 81); tile(.08 + i * .056, .118 + i * .056, .47 - h, .47, i === 6 ? [1, .16, .46] : [.10, .80, .74], [1, .55]); }
      for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) { const u = .06 + k * .102, v = .58 + r * .125, l = hs(r * 9 + k, s + 2, 82); tile(u, u + .075, v, v + .085, [.23, .235, .26], [11, 0]); if (l < .34) tile(u + .012, u + .063, v + .02, v + .065, l < .16 ? [.10, .95, .86] : l < .26 ? [1, .62, .22] : [1, .16, .46], [1, .8], .006); }
      for (let k = 0; k < 3; k++) for (const [e, w1, col] of [[.004, .055, [.25, .255, .28]], [.012, .036, [.09, .095, .11]]]) { const u = .70 + k * .10 - w1 * .7, v = .30; tile(u, u + w1 * 1.4, v - w1 * 1.3, v + w1 * 1.3, col, [11, 0], e); } }
    g.quad([-1.0, -.62, -.30],"""),
])
ed('v3/tours.js',[
("[12.6, 'From the pilot’s seat. The slot in the hub turns with the ring, and the shuttle does not.', 6.4]","[12.6, 'From the pilot’s seat. The slot is turning, and the shuttle is not.', 6.4]"),
])
