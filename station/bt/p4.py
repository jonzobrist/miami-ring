import sys;sys.path.insert(0,'bt')
from ed import ed
ed('edit_shaders3.py',[
 # ships: fewer, dimmer, warmer cabins with balcony rails
 ("hi=k<.25?vec2(.62,.70):k<.75?vec2(.96,.78):vec2(.90,.86);","hi=k<.25?vec2(.62,.70):k<.75?vec2(.96,.72):vec2(.80,.74);"),
 ("on=k<.25?step(.45,z):k<.75?.95:step(.30,z);","on=k<.25?step(.55,z):k<.75?.62+.2*z:step(.52,z)*(.35+.9*fract(z*19.));"),
 ("float st=smoothstep(.8,.5,","if(k>.75)c*=1.-.34*(1.-lod)*smoothstep(.10+fq.y,.10-fq.y,abs(f.y-.90))-.16*(1.-lod)*smoothstep(.06+fq.x,.06-fq.x,min(f.x,1.-f.x));float st=smoothstep(.8,.5,"),
 ("uLit*vec3(1.,.80,.55)*(k<.25?.05:.20));","uLit*vec3(1.,.78,.52)*(k<.25?.035:k<.75?.11:.07+.05*f.y));"),
 ("mix(vec3(1.,.66,.34),vec3(1.,.86,.62),fract(z*7.))*(1.05+.9*fract(z*13.)),on*uLit);","mix(vec3(1.,.58,.26),vec3(1.,.80,.54),fract(z*7.))*(.55+.75*fract(z*13.)),on*uLit);"),
 # the mirror: sheltered water, and nothing nearer than the water itself may show in it
 ("uniform sampler2D uFD,uFC,uND,uNC,uRf;","uniform sampler2D uFD,uFC,uND,uNC,uRf;uniform highp sampler2D uRz;"),
 ("vec4 t=textureLod(uRf,p,clamp(log2(sg*uScr.z*.30+1.),0.,4.));acc+=vec4(untone(t.rgb/max(t.a,1e-3))*t.a,t.a)*g;ws+=g;}","vec4 t=textureLod(uRf,p,clamp(log2(sg*uScr.z*.30+1.),0.,4.));float zz=textureLod(uRz,p,0.).r,wz=RZW;t*=step(vWc*.985-.4,wz);acc+=vec4(untone(t.rgb/max(t.a,1e-3))*t.a,t.a)*g;ws+=g;}"),
 ("sky=mix(sky,sky*(1.-acc.a)+acc.rgb,uRfK);","sky=mix(sky,sky*(1.-acc.a)+acc.rgb*1.7,uRfK);"),
 ("open(p,'w').write(t);print('shaders3 ok')","""r("calm=d>0.?.45:mix(.5,1.,smoothstep(0.,-20.,sd));","calm=d>0.?mix(.45,.27,uRfK):mix(.5,1.,smoothstep(0.,-20.,sd));")
r("sky=mix(sky,envAt(r,1.2),","sky=mix(sky,envAt(r,1.2+1.6*uRfK),")
r("RZW;","${REV?'zz>0.?.05/zz:1e9':'zz<1.?exp2(zz/.0376)-1.:1e9'};")
open(p,'w').write(t);print('shaders3 ok')"""),
])
ed('v3/_f2.js',[
 ("const fR = target({ t: Rf }), rR = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rR); gl.renderbufferStorage(gl.RENDERBUFFER, DFMT[0], rw, rh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rR); r.push(rR);","const fR = target({ t: Rf }), Rz = store(18, DFMT[0], rw, rh, gl.NEAREST).t; gl.bindFramebuffer(gl.FRAMEBUFFER, fR); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, Rz, 0);"),
 ("fR, Rf, rw, rh,","fR, Rf, Rz, rw, rh,"),
 (".map(q => q.t), Rf] };",".map(q => q.t), Rf, Rz] };"),
 ("uRf: 17, uRfK: 0,","uRf: 17, uRz: 18, uRfK: 0,"),
 ("gl.activeTexture(gl.TEXTURE17); gl.bindTexture(gl.TEXTURE_2D, FB.Rf); if (rk > 0) {","gl.activeTexture(gl.TEXTURE18); gl.bindTexture(gl.TEXTURE_2D, FB.Rz); gl.activeTexture(gl.TEXTURE17); gl.bindTexture(gl.TEXTURE_2D, FB.Rf); if (rk > 0) {"),
 ("BOAT.lights(e); }); gl.generateMipmap(gl.TEXTURE_2D);","BOAT.lights(e); }); gl.activeTexture(gl.TEXTURE17); gl.generateMipmap(gl.TEXTURE_2D);"),
])
ed('v3/boat.js',[
 # foam: torn, streaky, and white rather than pink
 ("float n=vn(vec2(L*.9,y*1.7))*.45+vn(vec2(L*2.7+7.,y*4.1))*.33+vn(vec2(L*7.9,y*9.)+3.)*.22,m=abs(vn(vec2(L*1.6,y*2.3+9.))-.5)*2.;n=mix(n,.5,lod);",
  "vec2 e=vec2(L*.55+vn(vec2(L*.4,y*.8))*1.6,y+vn(vec2(L*.7+5.,y*.6))*.8);float n=vn(e*vec2(1.3,2.6))*.34+vn(e*vec2(3.7,6.3)+7.)*.28+vn(e*vec2(9.,15.)+3.)*.22+vn(e*vec2(23.,31.))*.16,m=abs(vn(e*vec2(2.1,3.4)+9.)-.5)*2.;n=mix(n,.5,lod);"),
 ("float f=smoothstep(1.0-k*.74,1.28-k*.60,n+.30*(1.-m)*(1.-lod)),A=clamp(f*(.45+.5*k)+k*k*.10,0.,.92)*vV","float f=smoothstep(.98-k*.62,1.16-k*.46,n+.34*(1.-m)*(1.-lod)),A=clamp(f*(.40+.55*k)+k*k*.07,0.,.92)*vV"),
 ("vec3(.86,.90,.92)*(uSunC","vec3(.84,.93,.95)*(.72+.56*n)*(uSunC"),
 ("uBg: [.42, .07, .24]","uBg: [.24, .05, .15]"),
 # spray: finer, faster, more of it
 ("float r=length(vU);if(r>1.)discard;float n=vn(vU*2.3+vB.y*91.)*.6+vn(vU*6.1+vB.y*37.)*.4,a=vB.x*smoothstep(1.,.1,r)*smoothstep(.22+.4*vB.z,.80,n+.38*(1.-r))","float r=length(vU);if(r>1.)discard;float n=vn(vU*vec2(2.1,3.4)+vB.y*91.)*.42+vn(vU*vec2(5.,8.7)+vB.y*37.)*.33+vn(vU*vec2(12.,19.)+vB.y*53.)*.25,a=vB.x*smoothstep(1.,.15,r)*smoothstep(.30+.36*vB.z,.74,n+.32*(1.-r))"),
 ("vec2 q=mat2(c,s,-s,c)*vU*iA.w;","vec2 q=mat2(c,s,-s,c)*(vU*vec2(1.25,.8))*iA.w;"),
 ("throwUp(230 * q, .95,","throwUp(400 * q, .80,"),
 (".16 + 1.15 * u + .25 * e, .34 * k",".10 + .80 * u + .20 * e, .40 * k"),
 ("throwUp(120 * q, 1.35,","throwUp(200 * q, 1.25,"),
 (".22 + 1.35 * u, .30 * k",".16 + 1.0 * u, .34 * k"),
 ("throwUp(170 * q, .8,","throwUp(320 * q, .75,"),
 (".035 + .05 * h(5), .75 * k",".018 + .032 * h(5), .85 * k"),
 ("I.length < 7600","I.length < 12000"),
 (".04, [1, .95, .85], 2.4); if (!p.air)",".03, [1, .95, .85], .9); if (!p.air)"),
 ("L([4.08, ys(4) + .18, -.30], .035, [1, .04, .04], 2.6); L([4.08, ys(4) + .18, .30], .035, [.04, 1, .32], 2.6);","L([4.08, ys(4) + .18, -.30], .028, [1, .04, .04], 1.7); L([4.08, ys(4) + .18, .30], .028, [.04, 1, .32], 1.7);"),
 # paint: dark below the chine, stripes across the stern
 ("return j === 5 ? [HOT, 4]","return j < 4 ? [[.018, .028, .07], 4] : j === 5 ? [HOT, 4]"),
 ("...[0, 1, 2, 3].flatMap(i => [-1, 1].flatMap(s => box(-5.02","...box(-5.83, .50, -1.06, -5.795, .60, 1.06, TEAL, [99, 4]), ...box(-5.83, .34, -1.02, -5.795, .47, 1.02, HOT, [99, 4]), ...[0, 1, 2, 3].flatMap(i => [-1, 1].flatMap(s => box(-5.02"),
 # shots
 ("[32, [-17, 0, 3.4], [80, 0, 7], [-34, 0, 16], [200, 0, 22], 52],","[32, [-15, 0, 3.2], [60, 0, 4.2], [-30, 0, 10.5], [60, 0, -1.5], 54],"),
 ("[40, [-11, -4.6, 1.7], [60, 6, 9], [-17, 5.5, 2.7], [60, -2, 17], 60]];","[40, [-11, -4.6, 1.7], [60, 3, 7], [-15, 4.6, 2.5], [60, -2, 9], 60],\n    [45, [-13, -6, 2.0], [60, 4, 14], [-10, -9, 1.7], [24, 40, 21], 70]];"),
 ("i === 9 || i === 8 ?","i > 7 ?"),
 ("SHOT[i], end","SHOT[i], end"),
])
