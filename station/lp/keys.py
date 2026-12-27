import re
p='v3/tours.js';s=open(p).read()
i=s.index("    at(t) { const p = this.p");j=s.index("  arch: {")
s=s[:i]+'''    at(t) { // look out, look down, glance back at the hub, watch the roof come up, then stand on it
      const p = this.p, [S, h, z] = p.pos(t), W = Math.PI, K = [[0, W - .30, -.12], [4, W - .20, -.55], [10, W, -1.22], [17, W, -1.12], [21, W + .1, .98], [25, W + .1, 1.0], [30, W, -.82], [38, W, -.78], [47, W, -.42], [51, W, -.46], [54, W, -1.2], [58, W, -1.2], [62, W + .2, 1.18], [p.dur, W + .2, 1.18]]; let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const u = ss(K[i][0], K[i + 1][0], t), j = calm || t < p.t2 || t > p.t3 ? 0 : .0018 * Math.min(1, (t - p.t2) * 2, (p.t3 - t) * 2); // the jets shake you a little
      me.S = wrapTo(S, C); me.z = z; me.h = (h - 1.2) / (1 - 1.2 / R); me.yaw = mix(K[i][1], K[i + 1][1], u) + j * Math.sin(t * 57); me.pitch = mix(K[i][2], K[i + 1][2], u) + j * Math.sin(t * 71 + 1); felt = p.feel(t); },
    caps() { const p = this.p; return [[0, `Outside the hub, ${num(R - dm.rh - 2)} m above Ocean Drive. You weigh so little here that one hand is enough to hold on.`, 6.4], [p.t1, 'Let go, with a gentle push. Nothing pulls you down.', 5], [12.6, 'You are drifting in a straight line, at only 10 mph. The city is what moves.', 6], [20, 'Behind you, the hub and its six spokes keep turning.', 5.4], [27.5, 'The further out you get, the faster everything comes past.', 5], [34, `The roof glass is going by at ${num(p.mph)} mph.`, 5.6], [p.t2, 'Jets on. As you catch up with the city, your weight comes back.', 6.4], [p.t3 + .6, `Standing on the roof, at ${num(p.feel(p.t3 + 2), 2)} g. That is Ocean Drive below your boots.`, 8], [60, 'And there is the hub. The city turned once round you on the way down.', 6]]; } },
'''+s[j:]
s=s.replace("this.p = { pos,","this.p = { dur: this.dur, pos,")
open(p,'w').write(s)
