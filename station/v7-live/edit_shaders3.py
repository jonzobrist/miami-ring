# night on the bay: lights that hold together from far off, water that mirrors them, ships, and hulls that tilt
p='v3/shaders.js';t=open(p).read()
def r(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:110]); t=t.replace(a,b)
# towers seen from far off: rooms run together into fewer, brighter sparks, never into a patchwork
r("vec3 lamp=mix(vec3(1.,.62,.28),r>.93?vec3(.95,.25,.6):r>.86?vec3(.25,.75,.85):vec3(1.,.74,.44),step(.7,r));","""float fs1=0.;vec3 lampF=vec3(0.);if(tower&&lod>0.){float lv=max(log2(max(fq.x/3.,fq.y)*1.7),0.),l0=floor(lv);vec2 b=vec2(w.x/3.,w.y)/exp2(l0);int sd=int(g*9999.)+int(l0)*17;ivec2 k0=ivec2(floor(b)),k1=ivec2(floor(b*.5));
    float a0=hs(k0.x+int(L*13.),k0.y,sd),a1=hs(k1.x+int(L*13.),k1.y,sd+17),dk=hs(int(floor(w.y/(5.+9.*fract(g*41.)))),int(g*997.),7);vec2 q=max(vec2(a0,a1)-.70,0.)/.30;fs1=mix(q.x*q.x,q.y*q.y,fract(lv))*3.4+.10;fs1*=mix(.35,1.,step(.28,dk));
    float z=mix(a0,a1,step(.5,fract(lv)));lampF=z>.975?vec3(.95,.25,.60):z>.95?vec3(.30,.80,.90):mix(vec3(1.,.60,.28),vec3(1.,.86,.66),fract(z*37.));}
  vec3 lamp=mix(vec3(1.,.62,.28),r>.93?vec3(.95,.25,.6):r>.86?vec3(.25,.75,.85):vec3(1.,.74,.44),step(.7,r));if(tower)lamp=mix(lamp,lampF*max(1.,fs1*1.5),lod);""")
r("tower?lit*(.12+1.9*pow(hs(int(floor(w.x/6.)),int(floor(w.y/3.)),int(g*9999.)),2.)):lit","tower?min(1.,fs1):lit")
r("c=mix(c,vec3(.78,.77,.74),mix(slab,.12,lod));lit=.34;","c=mix(c,vec3(.78,.77,.74),mix(slab,.12,lod));c*=1.-.45*uLit*(1.-uSunC.r);lit=.34;")
# hulls that pitch and roll, and ships with rows of cabins
r("in vec3 aP,aN,aC;in vec2 aM;in vec4 iA,iB;in vec3 iC;","in vec3 aP,aN,aC;in vec2 aM;in vec4 iA,iB;in vec3 iC;uniform mat3 uTl;")
r("vec3 n=aN;\n  q.xz=r*q.xz;","vec3 n=uTl*aN;q=uTl*q;\n  q.xz=r*q.xz;")
r("void main(){vec3 n=normalize(vN),V=normalize(vV),c;if(dot(n,V)>.15&&vEm<10.)n=-n;","""vec3 liner(vec3 n,vec3 V){vec2 p=vC.xy*100.;float k=vC.z,dk=2.9,cb=k<.25?5.2:3.1;vec2 w=vec2(p.x/cb,p.y/dk),f=fract(w),fq=max(fwidth(w),vec2(1e-4));float lod=smoothstep(.3,.8,max(fq.x,fq.y));
  vec2 lo=k<.25?vec2(.38,.42):k<.75?vec2(.04,.30):vec2(.10,.12),hi=k<.25?vec2(.62,.70):k<.75?vec2(.96,.72):vec2(.80,.74);float m=smoothstep(lo.x-fq.x,lo.x+fq.x,f.x)*smoothstep(hi.x+fq.x,hi.x-fq.x,f.x)*smoothstep(lo.y-fq.y,lo.y+fq.y,f.y)*smoothstep(hi.y+fq.y,hi.y-fq.y,f.y);
  m=mix(m,(hi.x-lo.x)*(hi.y-lo.y),lod);if(k<.25)m*=step(4.6,p.y);float l=max(log2(max(fq.x,fq.y)*1.6),0.),l0=floor(l);ivec2 a=ivec2(floor(w/exp2(l0))),b=ivec2(floor(w/exp2(l0+1.)));float h=hs(a.x,a.y,31+int(l0)),h1=hs(b.x,b.y,32+int(l0)),z=mix(h,h1,fract(l)),on=k<.25?step(.55,z):k<.75?.62+.2*z:step(.52,z)*(.35+.9*fract(z*19.));
  vec3 c=vec3(.80,.80,.78);if(k<.25)c=mix(c,vec3(.03,.07,.16),smoothstep(3.4+fq.y*2.,3.4-fq.y*2.,p.y));if(k>.75)c*=1.-.34*(1.-lod)*smoothstep(.10+fq.y,.10-fq.y,abs(f.y-.90))-.16*(1.-lod)*smoothstep(.06+fq.x,.06-fq.x,min(f.x,1.-f.x));float st=smoothstep(.8,.5,abs(p.y-(k<.25?11.9:-9.)));c=mix(c,vec3(.80,.10,.32),st);
  float sn=sunAt(vFp,n);vec3 am=ambAt(n),col=c*(uSunC*max(dot(n,uL),0.)*sn+am+uLit*vec3(1.,.78,.52)*(k<.25?.035:k<.75?.11:.07+.05*f.y));
  vec3 gl=mix(vec3(.05,.08,.10)*(uSunC*.5+am*2.),mix(vec3(1.,.58,.26),vec3(1.,.80,.54),fract(z*7.))*(.55+.75*fract(z*13.)),on*uLit);return mix(col,gl,m);}
void main(){vec3 n=normalize(vN),V=normalize(vV),c;if(dot(n,V)>.15&&(vEm<10.||vEm>12.5))n=-n;if(vEm>12.5){c=liner(n,V);if(uMir>.5)c*=.9;o=vec4(tone(c*vE+vI),1.);${FDEPTH}return;}""")
# the bay mirrors what stands beyond it
r("uniform sampler2D uFD,uFC,uND,uNC;uniform vec4 uNW;","uniform sampler2D uFD,uFC,uND,uNC,uRf;uniform highp sampler2D uRz;uniform vec4 uNW;uniform vec3 uScr;uniform vec2 uTan;uniform float uRfK;")
r("float deep=smoothstep(0.,d>0.?18.:max(30.,uSea.x*.6),-sd);","""if(uRfK>0.){vec2 uv=gl_FragCoord.xy*uScr.xy,hv=normalize(v.xz+vec2(1e-5)),k=.5/uTan;float al=dot(n.xz,hv),cr=dot(n.xz,vec2(-hv.y,hv.x)),sg=(2.*sqrt(sm)+.012)*k.y,jt=hs(int(gl_FragCoord.x),int(gl_FragCoord.y),int(uT*60.)&63)-.5;vec4 acc=vec4(0.);float ws=0.;
      for(int i=0;i<7;i++){float q=(float(i)+jt)/3.-1.,g=exp(-q*q*1.6);vec2 p=uv+vec2(2.*cr*(-v.y+.02)*k.x,2.*min(al,.35*abs(al))*k.y+q*sg*1.5-sg*.35);vec4 t=textureLod(uRf,p,clamp(log2(sg*uScr.z*.30+1.),0.,4.));float zz=textureLod(uRz,p,0.).r,wz=RZW;t*=step(vWc*.985-.4,wz);acc+=vec4(untone(min(t.rgb/max(t.a,1e-3),vec3(.90)))*t.a,t.a)*g;ws+=g;}
      acc/=ws;acc.rgb=max(mix(vec3(dot(acc.rgb,vec3(.3,.5,.2))),acc.rgb,1.45),0.);sky=mix(sky,sky*(1.-acc.a)+acc.rgb*2.1/(1.+1.5*max(acc.r,max(acc.g,acc.b))),uRfK);fr=mix(fr,min(1.,fr*1.35+.02),uRfK);}
    float deep=smoothstep(0.,d>0.?18.:max(30.,uSea.x*.6),-sd);""")
r("if(uMir>.5)col*=exp(-y*.045);","if(uMir>1.5)col=col*1.15+lamp*on*(tower?.62:.5)+em*uLit*1.6;else if(uMir>.5)col*=exp(-y*.045);")
r("calm=d>0.?.45:mix(.5,1.,smoothstep(0.,-20.,sd));","calm=d>0.?mix(.45,.27,uRfK):mix(.5,1.,smoothstep(0.,-20.,sd));")
r("sky=mix(sky,envAt(r,1.2),","sky=mix(sky,envAt(r,1.2+1.6*uRfK),")
r("RZW;","${REV?'zz>0.?.05/zz:1e9':'zz<1.?exp2(zz/.0376)-1.:1e9'};")
open(p,'w').write(t);print('shaders3 ok')
