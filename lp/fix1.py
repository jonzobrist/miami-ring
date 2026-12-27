def ed(p,L):
    s=open(p).read()
    for a,b in L:
        assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w').write(s)
ed('v3/_s1.js',[
 ("uniform mat3 uB;uniform vec2 uTan;uniform float uA,uPix,uDusk,uDim;uniform vec3 uLs;","uniform mat3 uB;uniform vec2 uTan;uniform float uA,uPix,uDusk,uDim,uVac;uniform vec3 uLs;"),
 ("(smoothstep(.99962,.99974,m)*14.+pow(m,1400.)*1.6+pow(m,90.)*.16);\n    if(uDusk>0.)","(smoothstep(.99962,.99974,m)*14.+pow(m,1400.)*1.6+pow(m,90.)*.16*(1.-uVac));\n    if(uDusk*(1.-uVac)>0.)"),
 ("c=mix(c,sc*1.35,k*uDusk);c+=vec3(1.,.42,.22)*uDusk*(","c=mix(c,sc*1.35,k*uDusk*(1.-uVac));c+=vec3(1.,.42,.22)*uDusk*(1.-uVac)*("),
])
ed('v3/_f2.js',[
 ("  UN = { ...Lk, uVP: VP,","  const vac = out ? 0 : ss(0, .2 * dm.H, cam.h - roofAt(cam.z)); Lk.ray = Lk.ray.map(v => v * (1 - vac)); // above the roof glass there is no air to glow\n  UN = { ...Lk, uVac: vac, uVP: VP,"),
])
ed('v3/main.js',[
 ("o = r.hw * .42 * sd, m = a[0] + a[3] * o * -1, d = a[1] + a[2] * o; if (m < M0 || m >= M0 + P || d > dm1 || d < 1 || GATE.bars(m, d)) continue;",
  "o = Math.min(r.hw * .42, r.hw < 6.8 ? r.hw - 3.05 : 9) * sd, m = a[0] + a[3] * o * -1, d = a[1] + a[2] * o; if (m < M0 || m >= M0 + P || d > dm1 || d < 1 || GATE.bars(m, d) || m > od.a && m < od.b && Math.abs(d - odAt(m)) < 8.4) continue;"),
])
ed('v3/tours.js',[
 ("S0 = -6 - q.S - vS * tb / 2","S0 = 47 - q.S - vS * tb / 2"),
 ("'You are drifting in a straight line, at only 10 mph. The city is what moves.'","`You are drifting in a straight line, at only ${p.drift} mph. The city is what moves.`"),
 ("mph: w * (R - q.h) * 2.23694,","mph: w * (R - q.h) * 2.23694, drift: num(Math.hypot(3, w * r0, vz) * 2.23694),"),
 ("[20, 'Behind you, the hub and its six spokes keep turning.', 5.4]","[20, 'Look back at the hub, with its six spokes still turning.', 5.4]"),
])
