p='v3/tours.js';s=open(p).read()
new='''  leap: { D: 450, g: 1, mood: 'sunset', dur: 66, end: 'End of the tour. You can fly from here, or choose On foot to go down to the street.',
    init() { // let go of the hub, drift in a straight line, then match the city's speed just above the roof glass
      setView('fly', true); const r0 = dm.rh + 2, z0 = 15, vz = -.26, top = roofAt(6) + 1.75, t1 = 7, tb = 7, go = t => Phys.fly({ S: 0, h: R - r0, z: z0, vs: 0, vh: -3, vz }, t, w, R);
      let a = 0, b = 200; for (let i = 0; i < 50; i++) { const m = (a + b) / 2, q = go(m); q.h + q.vh * tb / 2 > top ? a = m : b = m; } const q = go(a), vS = q.vs * R / (R - q.h), t2 = t1 + a, S0 = -6 - q.S - vS * tb / 2;
      const pos = t => { if (t < t1) return [S0, R - r0, z0]; if (t < t2) { const o = go(t - t1); return [S0 + o.S, o.h, o.z]; } const u = Math.min(t - t2, tb), k = u - u * u / (2 * tb); return [S0 + q.S + vS * k, q.h + q.vh * k, q.z + vz * k]; };
      const still = t => { const [S, h, z] = pos(t), a = S / R + w * t; return [(R - h) * Math.sin(a), (R - h) * Math.cos(a), z]; }; // the same path seen without the spin
      this.p = { pos, t1, t2, t3: t2 + tb, mph: w * (R - q.h) * 2.23694, feel(t) { const e = .04, A = still(t - e), B = still(t), D = still(t + e); return Math.hypot(...B.map((v, i) => (A[i] + D[i] - 2 * v) / (e * e))) / G; } }; },
    at(t) { const p = this.p, [S, h, z] = p.pos(t); me.S = wrapTo(S, C); me.z = z; me.h = (h - 1.2) / (1 - 1.2 / R); felt = p.feel(t);
      const K = [[0, 0, -.35], [6, 0, -.9]]; let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const u = ss(K[i][0], K[i + 1][0], t); me.yaw = mix(K[i][1], K[i + 1][1], u); me.pitch = mix(K[i][2], K[i + 1][2], u); },
    caps() { return [[0, 'x']]; } },
'''
assert "  arch: {" in s and 'leap:' not in s
s=s.replace("  arch: {",new+"  arch: {",1);open(p,'w').write(s)
p='v3/page.html';s=open(p).read();a='<button type="button" data-t="grow">';assert s.count(a)==1
s=s.replace(a,'<button type="button" data-t="leap">Jump from the hub</button>'+a);open(p,'w').write(s)
