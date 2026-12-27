p='v3/shaders.js';t=open(p).read()
def r(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:110]); t=t.replace(a,b)
# ground
r("const GROUND_FS = COMMON + MAPU + NOISE + SHEET_IN + line + `\nuniform sampler2D uFD,uFC,uND,uNC;uniform vec4 uNW;uniform float uBR,uWet,uLamp;","const GROUND_FS = COMMON + LIGHT + MAPU + NOISE + SHEET_IN + line + `\nuniform sampler2D uFD,uFC,uND,uNC;uniform vec4 uNW;uniform float uBR,uWet;")
r("glow+=vec3(1.,.58,.32)*pool*.15*uLamp*nr+nc*","glow+=nc*")
r("float pool=0.;vec2 a=vec2((fract(ms/22.)-.5)*22.,d-1.2),b=vec2((fract(ms/22.+.5)-.5)*22.,d-19.6);pool=exp(-dot(a,a)/26.)+exp(-dot(b,b)/26.);\n","\n")
r("  vec3 col=c*(uSunC*uL.y*shade+amb(1.));\n","  vec3 F3=vec3(s,0.,z-uEye.z);float sun=shade*(uShK.w>0.?sunAt(F3,vec3(0.,1.,0.)):1.);vec3 col=c*(uSunC*uL.y*sun+ambAt(vec3(0.,1.,0.))+lampAt(F3,vec3(0.,1.,0.)));\n")
r("(uSunC*.40*shade+amb(1.))","(uSunC*.40*sun+amb(1.))")
r("+uSunC*3.4*pow(max(dot(r,uL),0.),220.)*shade;","+uSunC*3.4*pow(max(dot(r,uL),0.),220.)*sun;")
r("wc=mix(wc,(uSunC*.5+amb(1.))*vec3(.9)","wc=mix(wc,(uSunC*.5*sun+amb(1.))*vec3(.9)")
# shadow shaders
r("const SHADOW_FS = COMMON + `in float vWc;in float vE;out vec4 o;uniform float uShade;void main(){o=vec4(0.,0.,0.,uShade*vE);${FDEPTH}}`;","const SHADOW_FS = `#version 300 es\nprecision mediump float;void main(){}`;\nconst CAST = 'uniform mat4 uSV;void cast(float s,float h,float z){gl_Position=uSV*vec4(s+uDS,h,z-uEye.z,1.);}';")
# walls
r("in vec2 aP;in vec4 iA,iB;in float iC;out float vWc;${sh ? 'out float vE;' : 'out vec3 vE,vI,vV,vN;out vec4 vB;flat out vec4 vF;'}${VTAIL}","in vec2 aP;in vec4 iA,iB;in float iC;${sh ? CAST : 'out float vWc;out vec3 vE,vI,vV,vN,vFp;out vec4 vB;flat out vec4 vF;' + VTAIL}")
r("${sh ? 'z=max(z-max(y,0.)*uL.z/uL.y,-uW*.5+.3);vec3 p=place(s0,vec3(0.,.03,z));vE=exp(-length(p)*3e-5);' : `vec3 p=place(s0,vec3(0.,y,z));vec2 d","${sh ? 'cast(s0,y,z);' : `vFp=vec3(s0,y,z-uEye.z);vec3 p=place(s0,vec3(0.,y,z));vec2 d")
r("vV=unturn(s0,p);fogOf(p,vE,vI);`}emit(p);}`;\nconst WALL_FS = COMMON + `in float vWc;in vec3 vE,vI,vV,vN;","vV=unturn(s0,p);fogOf(p,vE,vI);emit(p);`}}`;\nconst WALL_FS = COMMON + LIGHT + `in float vWc;in vec3 vE,vI,vV,vN,vFp;")
r("vec3 col=c*(uSunC*max(dot(n,uL),0.)+amb(0.));col=mix(col,lamp","float nl=max(dot(n,uL),0.);vec3 col=c*(uSunC*nl*(nl>0.?sunAt(vFp,n):0.)+ambAt(n)+lampAt(vFp,n));col=mix(col,lamp")
# roofs
r("in float aP;in vec4 iA,iB;in vec3 iC;out float vWc;${sh ? 'out float vE;' : 'out vec3 vE,vI,vL;flat out vec4 vF;'}${VTAIL}","in float aP;in vec4 iA,iB;in vec3 iC;${sh ? CAST : 'out float vWc;out vec3 vE,vI,vL,vFp;flat out vec4 vF;' + VTAIL}")
r("${sh ? 'z=max(z-y*uL.z/uL.y,-uW*.5+.3);vec3 p=place(s0,vec3(0.,.03,z));vE=exp(-length(p)*3e-5);' : 'vec3 p=place(s0,vec3(0.,y,z));vL=vec3(e,y);vF=vec4(iB.w,iC.x,iC.yz);fogOf(p,vE,vI);'}emit(p);}`;","${sh ? 'cast(s0,y,z);' : 'vFp=vec3(s0,y,z-uEye.z);vec3 p=place(s0,vec3(0.,y,z));vL=vec3(e,y);vF=vec4(iB.w,iC.x,iC.yz);fogOf(p,vE,vI);emit(p);'}}`;")
r("const ROOF_FS = COMMON + `in float vWc;in vec3 vE,vI,vL;","const ROOF_FS = COMMON + LIGHT + `in float vWc;in vec3 vE,vI,vL,vFp;")
r("c*(uSunC*uL.y+amb(1.))*vE+vI),1.);","c*(uSunC*uL.y*sunAt(vFp,vec3(0.,1.,0.))+ambAt(vec3(0.,1.,0.)))*vE+vI),1.);")
# palms
r("in vec3 aP,aN;in vec3 aU;in vec4 iA;in float iW;out float vWc;${sh ? 'out float vE;' : 'out vec3 vE,vI,vN,vU;out float vG;'}${VTAIL}","in vec3 aP,aN;in vec3 aU;in vec4 iA;in float iW;${sh ? 'out vec3 vU;' + CAST : 'out float vWc;out vec3 vE,vI,vN,vU,vFp;out float vG;' + VTAIL}")
r("  ${sh ? 'vec3 p=place(s0+q.x,vec3(0.,.035,max(z+q.z-max(q.y,0.)*uL.z/uL.y,-uW*.5+.3)));vE=exp(-length(p)*3e-5);' : 'vec3 p=place(s0,vec3(q.xy,z+q.z));vN=n;vU=aU;vG=g;fogOf(p,vE,vI);'}emit(p);}`;\nconst PALM_FS = COMMON + `in float vWc,vG;in vec3 vE,vI,vN,vU;","  vU=aU;${sh ? 'cast(s0+q.x,q.y,z+q.z);' : 'vFp=vec3(s0+q.x,q.y,z+q.z-uEye.z);vec3 p=place(s0,vec3(q.xy,z+q.z));vN=n;vG=g;fogOf(p,vE,vI);emit(p);'}}`;\nconst PALM_SFS = `#version 300 es\nprecision highp float;in vec3 vU;void main(){if(vU.z<.5){float v=abs(vU.y);if(v>.13&&fract(vU.x*30.-v*2.2)>.66||v>1.-.55*smoothstep(.75,1.,vU.x))discard;}}`;\nconst PALM_FS = COMMON + LIGHT + `in float vWc,vG;in vec3 vE,vI,vN,vU,vFp;")
r("float d=dot(n,uL);vec3 col=c*(uSunC*(max(d,0.)+tr*max(-d,0.)+tr*.35)+amb(n.y));","float d=dot(n,uL);vec3 col=c*(uSunC*(max(d,0.)+tr*max(-d,0.)+tr*.35)*sunAt(vFp,uL*.5)+ambAt(n)+lampAt(vFp,n));")
# trees
r("in vec4 aP;in vec3 aN;in vec4 iA;in float iW;out float vWc;${sh ? 'out float vE;' : 'out float vK,vG;out vec3 vE,vI,vN,vL;'}${VTAIL}","in vec4 aP;in vec3 aN;in vec4 iA;in float iW;${sh ? CAST : 'out float vWc,vK,vG;out vec3 vE,vI,vN,vL,vFp;' + VTAIL}")
r("  ${sh ? 'vec3 p=place(s0+q.x,vec3(0.,.035,max(z+q.z-max(q.y,0.)*uL.z/uL.y,-uW*.5+.3)));vE=exp(-length(p)*3e-5);' : 'vK=aP.w;","  ${sh ? 'cast(s0+q.x,q.y,z+q.z);' : 'vFp=vec3(s0+q.x,q.y,z+q.z-uEye.z);vK=aP.w;")
r("vec3 p=place(s0,vec3(q.xy,z+q.z));vN=n;fogOf(p,vE,vI);'}emit(p);}`;\nconst TREE_FS = COMMON + `in float vWc,vK,vG;in vec3 vE,vI,vN,vL;","vec3 p=place(s0,vec3(q.xy,z+q.z));vN=n;fogOf(p,vE,vI);emit(p);'}}`;\nconst TREE_FS = COMMON + LIGHT + `in float vWc,vK,vG;in vec3 vE,vI,vN,vL,vFp;")
r("vec3 col=c*(uSunC*max(dot(n,uL)*.75+.25,0.)*.95+amb(n.y)*(.55+.45*n.y));","vec3 col=c*(uSunC*max(dot(n,uL)*.75+.25,0.)*.95*sunAt(vFp,uL*.8)+ambAt(n)*(.55+.45*n.y)+lampAt(vFp,n));")
# props
r("in vec3 aP,aN,aC;in vec2 aM;in vec4 iA,iB;in vec3 iC;out float vWc;${sh ? 'out float vE;' : 'out float vEm;out vec3 vE,vI,vN,vC,vV;'}${VTAIL}","in vec3 aP,aN,aC;in vec2 aM;in vec4 iA,iB;in vec3 iC;${sh ? CAST : 'out float vWc,vEm;out vec3 vE,vI,vN,vC,vV,vFp;' + VTAIL}")
r("${sh ? 'q.z=max(q.z-q.y*uL.z/uL.y,-uW*.5+.3);p=place(s0+q.x,vec3(0.,.04,q.z));vE=exp(-length(p)*3e-5)*(aM.y>1.5&&aM.y<3.5?0.:1.);' : 'p=place(s0,q);","${sh ? 'if(aM.y>1.5&&aM.y<3.5)gl_Position=vec4(2.,2.,2.,1.);else cast(s0+q.x,q.y,q.z);' : 'vFp=vec3(s0+uDS+q.x,q.y,q.z-uEye.z);p=place(s0,q);")
r("fogOf(p,vE,vI);vV=unturn(s0,p);'}emit(p);}`;\nconst PROP_FS = COMMON + `in float vWc,vEm;in vec3 vE,vI,vN,vC,vV;","fogOf(p,vE,vI);vV=unturn(s0,p);emit(p);'}}`;\nconst PROP_FS = COMMON + LIGHT + `in float vWc,vEm;in vec3 vE,vI,vN,vC,vV,vFp;")
r("vec3 c=vC*(uSunC*max(dot(n,uL)*.85+.15,0.)+amb(n.y));c+=vC*vec3(1.,.4,.55)*uLit*.22;","float sun=sunAt(vFp,n);vec3 lm=lampAt(vFp,n);vec3 c=vC*(uSunC*max(dot(n,uL)*.85+.15,0.)*sun+ambAt(n)+lm);c+=vC*vec3(1.,.4,.55)*uLit*.12;")
r("c=vC*(uSunC*max(dot(n,uL),0.)*.9+amb(n.y))+f*(mix(uAirC,uAirT,clamp(r.y*1.4+.2,0.,1.))*.6+mix(vec3(1.,.15,.5),vec3(.1,.8,.85),step(0.,n.x+n.z))*uLit*.30)+vC*uLit*vec3(.34,.25,.28)+uSunC*pow(max(dot(r,uL),0.),60.)*1.2;}","c=vC*(uSunC*max(dot(n,uL),0.)*.9*sun+ambAt(n)+lm)+f*envAt(r,.6)+uSunC*pow(max(dot(r,uL),0.),160.)*3.*sun;}")
# sky and glass sun brighter now that highlights are kept
# film
a=t.index("const DOWN_FS =");
t=t[:a]+r'''const DOWN_FS = `#version 300 es
precision highp float;in vec2 vQ;uniform sampler2D uTx;uniform vec2 uPxl;uniform float uCut;out vec4 o;
vec3 un(vec3 c){${HDR ? '' : 'c*=c;'}return c/(1.-min(max(c.r,max(c.g,c.b)),.985));}
void main(){vec2 u=vQ*.5+.5;vec3 c=vec3(0.);float W=0.;
  for(int i=0;i<4;i++){vec3 s=texture(uTx,u+(vec2(i&1,i>>1)*2.-1.)*uPxl).rgb;float w=1.;if(uCut>0.){s=un(s);float m=max(s.r,max(s.g,s.b));s*=max(m-uCut,0.)/max(m,1e-3);w=1./(1.+m*.35);}c+=s*w;W+=w;}o=vec4(${HDR ? 'c/W' : 'min(c/W*.25,1.)'},1.);}`;
const UP_FS = `#version 300 es
precision highp float;in vec2 vQ;uniform sampler2D uTx;uniform vec2 uPxl;uniform float uK;out vec4 o;void main(){vec2 u=vQ*.5+.5;vec3 c=texture(uTx,u).rgb*2.;
  for(int i=0;i<4;i++){c+=texture(uTx,u+(vec2(i&1,i>>1)*2.-1.)*uPxl).rgb;vec2 a=i<2?vec2(float(i)*2.-1.,0.):vec2(0.,float(i)*2.-5.);c+=texture(uTx,u+a*uPxl*1.5).rgb*.5;}o=vec4(c/8.*uK,1.);}`;
// how far away each pixel is, read back from the depth buffer
const FAR = `uniform highp sampler2D uDz;float dw(vec2 u){float d=textureLod(uDz,u,0.).r;return ${REV ? 'd<1e-8?5e6:.05/d' : 'd>=1.?5e6:exp2(d/.0376)-1.'};}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
// ambient occlusion: how much of the sky each point can see past its neighbours
const AO_FS = `#version 300 es
precision highp float;in vec2 vQ;uniform vec2 uTan,uRes;out vec4 o;${FAR}
vec3 P(vec2 u){float w=dw(u);return vec3((u*2.-1.)*uTan*w,-w);}
void main(){vec2 u=vQ*.5+.5,px=1./uRes;vec3 p=P(u);float w=-p.z;if(w>2500.){o=vec4(1.);return;}
  vec3 a=P(u+vec2(px.x,0.))-p,b=p-P(u-vec2(px.x,0.)),c=P(u+vec2(0.,px.y))-p,d=p-P(u-vec2(0.,px.y)),n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
  float R=clamp(w*.09,.7,9.),rv=min(R/(w*uTan.y)*.5,.22),rot=ign(gl_FragCoord.xy)*6.2831853,s=0.;const int N=14;
  for(int i=0;i<N;i++){float k=(float(i)+.5)/float(N),t=float(i)*2.39996+rot;vec2 q=u+vec2(cos(t)*uTan.y/uTan.x,sin(t))*rv*k;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)continue;
    vec3 v=P(q)-p;float vv=dot(v,v),f=max(1.-vv/(R*R),0.);s+=f*f*f*max((dot(v,n)-.004*w-.01)/(vv+.0004*w*w+.0005),0.);}
  float A=max(1.-s*R*.95/float(N),0.);o=vec4(mix(A,1.,smoothstep(300.,2500.,w)));}`;
const BLUR_FS = `#version 300 es
precision highp float;in vec2 vQ;uniform vec2 uRes;uniform sampler2D uTx;out vec4 o;${FAR}
void main(){vec2 u=vQ*.5+.5,px=1./uRes;float w=dw(u),s=0.,W=0.;for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){vec2 q=u+(vec2(i,j)+.5)*px;float k=max(1e-3,1.-abs(dw(q)-w)/(w*.03+.03));s+=texture(uTx,q).r*k;W+=k;}o=vec4(s/W);}`;
// shafts of sun past palms and rooftops
const RAY_FS = `#version 300 es
precision highp float;in vec2 vQ;uniform vec2 uSun,uTan;out vec4 o;${FAR}
void main(){vec2 u=vQ*.5+.5,d=uSun-u,st=d/26.;float l=length(d*uTan*vec2(1.,1.)),s=0.,k=1.,W=0.;u+=st*ign(gl_FragCoord.xy);
  for(int i=0;i<26;i++){vec2 q=clamp(u,.001,.999);s+=step(4e6,dw(q))*k*exp(-dot((uSun-q)*uTan,(uSun-q)*uTan)*9.);W+=k;k*=.975;u+=st;}o=vec4(s/W*exp(-l*1.5));}`;
const FILM_FS = `#version 300 es
precision highp float;in vec2 vQ;uniform sampler2D uTx,uBl,uAo,uRy;uniform vec2 uRes;uniform vec3 uRayC;uniform float uBlo,uGr,uVhs,uWind,uT,uAoK,uExp;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 un(vec3 c){${HDR ? '' : 'c*=c;'}return c/(1.-min(max(c.r,max(c.g,c.b)),.985));}
vec3 lens(vec2 u){vec3 c=un(texture(uTx,u).rgb);float a=mix(1.,texture(uAo,u).r,uAoK);a=mix(a,1.,smoothstep(.7,2.2,max(c.r,max(c.g,c.b))));
  return c*mix(vec3(a),pow(vec3(a),vec3(.86,1.,.94)),.8);}
vec3 film(vec3 c){c*=.80*uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
void main(){vec2 u=vQ*.5+.5;vec3 c;float wb=0.,tape=0.;
  if(uVhs>.5){float y=floor(u.y*240.),t=floor(uT*24.),j=(h(vec2(y,t))-.5)*.0016,tr=smoothstep(.06,.0,abs(fract(u.y*1.+uT*.07)-.5)-.0)*(h(vec2(y,t+3.))-.5)*.012;u.x+=j+tr+.0015*sin(u.y*30.+uT*3.);if(uWind>.5){float q=abs(fract(u.y*1.5+uT*.11)-.5);wb=smoothstep(.05,.0,q);u.x+=wb*(h(vec2(y,t+5.))-.35)*.07+smoothstep(.16,.0,q)*.006;}}
  vec3 bl=texture(uBl,u).rgb*uBlo+uRayC*texture(uRy,u).r;
  if(uVhs>.5){float y=floor(u.y*240.),t=floor(uT*24.);vec3 a=film(lens(u)+bl),b=film(lens(u+vec2(.0022,0.))+bl),d=film(lens(u-vec2(.0030,0.))+bl),e=film(lens(u+vec2(.0045,0.))+bl);float Y=dot(mix(a,(b+d)*.5,.45),vec3(.3,.59,.11));vec3 q=(b+d+e)/3.;q-=dot(q,vec3(.3,.59,.11));c=vec3(Y)+q*1.25;
    c+=(h(vec2(u.x*640.,y+t*7.))-.5)*.075;c*=.93+.07*sin(u.y*uRes.y*3.14159*.5);c=c*.93+.035;c=mix(c,vec3(step(.62,h(vec2(floor(u.x*150.),y+t)))),wb*.42);}
  else{vec2 px=1./uRes;vec3 m=lens(u);vec3 n=(un(texture(uTx,u+vec2(px.x,0.)).rgb)+un(texture(uTx,u-vec2(px.x,0.)).rgb)+un(texture(uTx,u+vec2(0.,px.y)).rgb)+un(texture(uTx,u-vec2(0.,px.y)).rgb))*.25;
    c=film(m+bl);vec3 s=film(n+bl);c=clamp(c+(c-s)*.35,min(c,s)*.92,max(c,s)*1.06+.01);}
  float Y=dot(c,vec3(.3,.59,.11));c=mix(c,c*mix(vec3(.90,.98,1.10),vec3(1.06,.985,.95),smoothstep(.1,.75,Y))+vec3(.012,.0,.020)*(1.-Y),uGr);c=mix(vec3(Y),c,1.+.10*uGr);
  c*=1.-.16*dot(vQ*vec2(.8,.7),vQ*vec2(.8,.7));o=vec4(c+(h(gl_FragCoord.xy+fract(uT)*61.)-.5)*.014,1.);}`;
'''
open(p,'w').write(t)
