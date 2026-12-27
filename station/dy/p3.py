import sys;sys.path.insert(0,'bt')
from ed import ed
ed('v3/day.js',[
 ("[7, 2743, -50, 3.2, 1.24, .14], [13.5, 2747, -26, 11.5, .72, .06], [19, 2756, -1, 14, .22, .04], [25, 2766, 10, 16.5, -.03, .09],",
  "[6.5, 2743, -49, 3.6, 1.26, .14], [12, 2746, -36, 15.5, .86, .03], [16.5, 2752, -19, 22, .42, -.04], [21, 2760, 0, 21.5, .10, .02], [26, 2767, 10.5, 18.5, -.05, .09],"),
 ("len = t.v * rate(tour.t) * .42,","len = t.v * rate(tour.t) * .62,"),
 ("w = clamp(.075, D * .0013, D * .004), e = [...col, k * (1 - u) ** 1.6 * .85 * ss(1.5, 6, D)]; if (P) { const v = (q, y, g) => rb.push(q[0], q[1] + y, q[2], ...g); v(P[0], P[1], P[2]); v(P[0], -P[1], P[2]); v(p, w, e); v(P[0], -P[1], P[2]); v(p, -w, e); v(p, w, e); } P = [p, w, e]; } } } }",
  "w = clamp(.085, D * .0014, D * .004), al = k * (1 - u) ** 1.3 * ss(1.5, 6, D); if (P) { const v = (q, y, a) => rb.push(q[0], q[1] + y, q[2], ...col, a), q = P[0]; for (const [g, m] of [[4.5, .13], [1, .92]]) { const W0 = P[1] * g, W1 = w * g, a0 = P[2] * m, a1 = al * m; v(q, W0, a0); v(q, -W0, a0); v(p, W1, a1); v(q, -W0, a0); v(p, -W1, a1); v(p, W1, a1); } } P = [p, w, al]; } } } }"),
])
ed('v3/tours.js',[
 ("'There is no sunrise in space. The station plays one on its roof glass.', 6]","'The station gets no real sunrise. It plays one on its roof glass.', 5.6]"),
 ("times before midnight. We kept the stars slow, so you stay on your feet.`, 7]","times between now and the next noon. The stars are left at their real speed.`, 7]"),
])
ed('edit_shaders4.py',[("open(p,'w').write(t);print('shaders4 ok')","""# far neighbourhoods at night: coloured lights rather than white patches, and fewer before the windows are on
r("glow+=mix(vec3(1.,.62,.32),nc,.45)*C.a*smoothstep(.8,3.,fp)*(.25+3.6*n4*n4*n3);","glow+=mix(vec3(1.,.46,.17),nc,.45)*C.a*smoothstep(.8,3.,fp)*(.12+1.9*n4*n4*n3)*uOcc;")
open(p,'w').write(t);print('shaders4 ok')""")])
ed('build.mjs',[("{BOAT,DAY,","{lawnPalms,BOAT,DAY,")])
