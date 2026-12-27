import sys;sys.path.insert(0,'bt')
from ed import ed
ed('v3/main.js',[(", uOcc: [1, 1, 1]\n",", uOcc: [1, 1, 1], uCq: [1, 1, 1],\n  uTa: Array(3).fill([1.05, .42, .16]), uTb: Array(3).fill([.92, .16, .36]), uTc: Array(3).fill([.20, .07, .42]), uTg: Array(3).fill([1, .55, .18])\n")])
ed('edit_shaders4.py',[("open(p,'w').write(t);print('shaders4 ok')","""# the painted sky: its three colours, low to high, and the glow round the sun
r("vec3 t=f<.45?mix(vec3(1.05,.42,.16),vec3(.92,.16,.36),f/.45):mix(vec3(.92,.16,.36),vec3(.20,.07,.42),(f-.45)/.55);","vec3 t=f<.45?mix(uTa,uTb,f/.45):mix(uTb,uTc,(f-.45)/.55);")
r("t+=vec3(1.,.55,.18)*(pow(m,5.)*.5+pow(m,30.)*.6);","t+=uTg*(pow(m,5.)*.5+pow(m,30.)*.6);")
i=t.index("vec3 t=f<.45?mix(uTa");j=t.rindex("void main(){",0,i);t=t[:j]+"uniform vec3 uTa,uTb,uTc,uTg;\\n"+t[j:]
# clouds can be broken into smaller puffs
r("uniform vec2 uOf[4];uniform float uCl;","uniform vec2 uOf[4];uniform float uCl,uCq;")
r("float t=uT*5.,l=1./uOf[0].y;s+=t;\\n  vec2 w=vec2(vo(0,s,z,1,2),vo(0,s,z,2,2))-.5,v=oct>4?vec2(vo(0,s,z,3,7),vo(0,s,z,4,7))-.5:vec2(0.);","int q0=int(uCq);float t=uT*5.,l=1./(uOf[0].y*uCq);s+=t;\\n  vec2 w=vec2(vo(0,s,z,1,2*q0),vo(0,s,z,2,2*q0))-.5,v=oct>4?vec2(vo(0,s,z,3,7*q0),vo(0,s,z,4,7*q0))-.5:vec2(0.);")
r("float a=.5,n=0.;int m=1;for(int i=0;i<oct;i++)","float a=.5,n=0.;int m=q0;for(int i=0;i<oct;i++)")
r("return smoothstep(.47,.70,n+.008)*uCl;}","return smoothstep(uCq>1.5?.53:.47,uCq>1.5?.68:.70,n+.008)*uCl;}")
open(p,'w').write(t);print('shaders4 ok')""")])
ed('v3/day.js',[
 ("o.uTint = q('uTint') * (am ? .72 : 1); o.uCl = .62 * (1 - .75 * n);","o.uTint = 1.22 * d + s * (am ? .84 : .95) + .26 * n; o.uDim = mix(.30, 1, n); o.uCl = .80 * (1 - .75 * n); o.uCq = 5;\n    const blend = (k, day, dawn) => lerp(lerp(day, am ? dawn : E[k][1], s / Math.max(s + d, 1e-3)), E[k][2], n); o.uTa = blend('uTa', [.62, .84, 1.05], [1.05, .56, .30]); o.uTb = blend('uTb', [.24, .54, 1.0], [.88, .34, .44]); o.uTc = blend('uTc', [.07, .27, .78], [.26, .20, .56]); o.uTg = blend('uTg', [.42, .42, .36], [1, .60, .26]);"),
 ("const K = [[0, 2742, -38, 2.3, 1.36, .10], [8, 2744, -31, 3.4, 1.22, .12], [18, 2756, 2, 10, .50, .06], [25, 2768, 17, 15, .02, .10], [32, 2780, 22, 19, -.42, .12], [38.5, 2790, 20, 21, -1.02, .10], [43, 2796, 16, 18, -.86, .06], [50, 2806, 10.5, 8, -.12, .06], [55, 2812, 10, 5.2, 0, .12], [60, 2816, 10, 4.6, .02, .40]];",
  "const K = [[0, 2742, -56, 2.2, 1.36, .12], [7, 2743, -50, 3.2, 1.24, .14], [13.5, 2747, -26, 11.5, .72, .06], [19, 2756, -1, 14, .22, .04], [25, 2766, 10, 16.5, -.03, .09], [32, 2778, 16, 20, -.42, .12], [38.5, 2787, 17, 21.5, -1.02, .10], [42.5, 2790, 14, 20, -.84, .04], [47, 2795, 10.5, 13, -.34, .03], [51.5, 2804, 9.6, 7, -.06, .06], [56, 2811, 9.8, 5, 0, .12], [60, 2815, 9.8, 4.6, .02, .40]];"),
 ("len = t.v * rate(tour.t) * .26,","len = t.v * rate(tour.t) * .42,"),
 ("w = clamp(.045, D * .0011, D * .003)","w = clamp(.075, D * .0013, D * .004)"),
 ("[[-2.2, -.62, .72, [2.2, .10, .10], len], [-2.2, .62, .72, [2.2, .10, .10], len], [2.0, -.58, .62, [1.9, 1.6, 1.1], len * .55], [2.0, .58, .62, [1.9, 1.6, 1.1], len * .55]]","[[-2.25, -.62, .74, [1, .07, .05], len], [-2.25, .62, .74, [1, .07, .05], len], [2.1, -.58, .64, [1, .86, .60], len * .7], [2.1, .58, .64, [1, .86, .60], len * .7]]"),
])
ed('v3/tours.js',[
 ("[h(7.9), 'The hotels on Ocean Drive face the sea, so they get the first of the sun.', 5], [h(10.1), 'Out here the sun never rises or sets. The station plays the day on its roof glass.', 6], [h(12.6), `Behind it, the ring turns about ${num(18 * 60 * w / TAU * 60)} times before midnight. We slowed the stars down for you.`, 6.4], [h(15.4), 'The shadows stretch out toward the beach.', 3.6], [h(17), 'Sunset, over the rooftops.', 3.6], [h(18.4), 'Then the windows come on, a few at a time.', 4.6], [h(20.4), 'And the neon takes over.', 4.4], [h(22.8), 'Midnight. Back to normal speed.', 5]]",
  "[5.8, 'There is no sunrise in space. The station plays one on its roof glass.', 6], [14.6, 'Ocean Drive faces the sea, so the hotels get the sun all morning.', 5.4], [21.8, `Behind the glass, the ring turns about ${Math.round(18 * 6 * w / TAU * 60) * 10} times before midnight. We kept the stars slow, so you stay on your feet.`, 7], [30.2, 'By late afternoon the shadows reach across the street toward the beach.', 4.8], [36.2, 'Sunset, over the rooftops.', 3.8], [h(18.4), 'The windows come on a few at a time.', 4.8], [47.6, 'And the neon takes over.', 4.6], [57, 'Nearly midnight. Back to normal speed.', 4]]"),
])
