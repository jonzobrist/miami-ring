# lamps and windows that come on one at a time as the light goes
p='v3/shaders.js';t=open(p).read()
def r(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:110]); t=t.replace(a,b)
r("uniform float uR,uW,uH,uHw,uLit,uDS,uT,uOut,uMir;","uniform float uR,uW,uH,uHw,uLit,uOcc,uDS,uT,uOut,uMir;float sw(float h){h=fract(h)*.55;return uLit*smoothstep(h,h+.2,uLit);}")
r("step(1.-lit,r)","step(1.-lit*uOcc,r)",2)
r("tower?min(1.,fs1):lit,lod)","(tower?min(1.,fs1):lit)*uOcc,lod)")
r("out vec2 vU;out float vWc;out vec3 vC,vE,vI;uniform vec2 uAt;","out vec2 vU;out float vWc,vS;out vec3 vC,vE,vI;uniform vec2 uAt;")
r("vC=neon(iB.z);fogOf(p,vE,vI);emit(p);}","vC=neon(iB.z);vS=sw(iB.z*7.3+iA.x*.137);fogOf(p,vE,vI);emit(p);}")
r("in vec2 vU;in float vWc;in vec3 vC,vE,vI;out vec4 o;uniform sampler2D uTx;\nvoid main(){vec4 t=texture(uTx,vU);","in vec2 vU;in float vWc,vS;in vec3 vC,vE,vI;out vec4 o;uniform sampler2D uTx;\nvoid main(){vec4 t=texture(uTx,vU);")
r("mix(vC*(.25+.9*uLit),mix(vC,vec3(1.),.62)*(.55+.75*uLit),core);float a=clamp(core+gl*.42*uLit,0.,1.)","mix(vC*(.25+.9*vS),mix(vC,vec3(1.),.62)*(.55+.75*vS),core);float a=clamp(core+gl*.42*vS,0.,1.)")
r("em*(uLit*1.15+.05)","em*(sw(g*23.)*1.15+.05)",2)
# the painted sky: its three colours, low to high, and the glow round the sun
r("vec3 t=f<.45?mix(vec3(1.05,.42,.16),vec3(.92,.16,.36),f/.45):mix(vec3(.92,.16,.36),vec3(.20,.07,.42),(f-.45)/.55);","vec3 t=f<.45?mix(uTa,uTb,f/.45):mix(uTb,uTc,(f-.45)/.55);")
r("t+=vec3(1.,.55,.18)*(pow(m,5.)*.5+pow(m,30.)*.6);","t+=uTg*(pow(m,5.)*.5+pow(m,30.)*.6);")
i=t.index("vec3 t=f<.45?mix(uTa");j=t.rindex("void main(){",0,i);t=t[:j]+"uniform vec3 uTa,uTb,uTc,uTg;\n"+t[j:]
# clouds can be broken into smaller puffs
r("uniform vec2 uOf[4];uniform float uCl;","uniform vec2 uOf[4];uniform float uCl,uCq;")
r("float t=uT*5.,l=1./uOf[0].y;s+=t;\n  vec2 w=vec2(vo(0,s,z,1,2),vo(0,s,z,2,2))-.5,v=oct>4?vec2(vo(0,s,z,3,7),vo(0,s,z,4,7))-.5:vec2(0.);","int q0=int(uCq);float t=uT*5.,l=1./(uOf[0].y*uCq);s+=t;\n  vec2 w=vec2(vo(0,s,z,1,2*q0),vo(0,s,z,2,2*q0))-.5,v=oct>4?vec2(vo(0,s,z,3,7*q0),vo(0,s,z,4,7*q0))-.5:vec2(0.);")
r("float a=.5,n=0.;int m=1;for(int i=0;i<oct;i++)","float a=.5,n=0.;int m=q0;for(int i=0;i<oct;i++)")
r("return smoothstep(.47,.70,n+.008)*uCl;}","return smoothstep(uCq>1.5?.53:.47,uCq>1.5?.68:.70,n+.008)*uCl;}")
# far neighbourhoods at night: coloured lights rather than white patches, and fewer before the windows are on
r("glow+=mix(vec3(1.,.62,.32),nc,.45)*C.a*smoothstep(.8,3.,fp)*(.25+3.6*n4*n4*n3);","glow+=mix(vec3(1.,.46,.17),nc,.45)*C.a*smoothstep(.8,3.,fp)*(.12+1.9*n4*n4*n3)*uOcc;")
open(p,'w').write(t);print('shaders4 ok')
