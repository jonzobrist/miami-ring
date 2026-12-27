// ---------- shaders ----------
// World frame: origin on the floor under the camera, x spinward (north up the beach), y toward the axis, z toward the ocean.
// Every position is made relative to the camera, so a neon tube and a 2,000 km ring share one float format.
const COMMON = `#version 300 es
precision highp float;precision highp int;
uniform mat4 uVP;uniform vec3 uEye,uL,uLo,uSunC,uAmbU,uAmbD,uAirC,uAirT,uAirS;uniform float uR,uW,uH,uHw,uLit,uDS,uT,uOut,uMir;
const vec3 BETA=vec3(5.8,12.5,28.)*1.5e-6+4e-6;
vec3 place(float s0,vec3 q){if(uMir>.5)q.y=-q.y;float a=(s0+uDS)/uR,sa=sin(a),ca=cos(a),sh=sin(a*.5);
  return vec3(uR*sa+q.x*ca-q.y*sa,2.*uR*sh*sh+q.x*sa+q.y*ca,q.z)-uEye;}
vec3 turn(float s0,vec3 n){float a=(s0+uDS)/uR;return vec3(n.x*cos(a)-n.y*sin(a),n.x*sin(a)+n.y*cos(a),n.z);}
vec3 unturn(float s0,vec3 n){float a=-(s0+uDS)/uR;return vec3(n.x*cos(a)-n.y*sin(a),n.x*sin(a)+n.y*cos(a),n.z);}
bool hit(float a,float B,float c,out vec2 t){float d=B*B-a*c;if(d<=0.)return false;float q=B+(B<0.?-1.:1.)*sqrt(d);
  float x=q/a,y=q==0.?0.:c/q;t=vec2(min(x,y),max(x,y));return true;}
// metres of air along a sight line: only the part between floor and roof counts, the rest is vacuum
float airLen(vec3 d,float D){float h=uEye.y,t0=0.,t1=D,hz=uW*.5;
  if(abs(d.z)>1e-6){float a=(-hz-uEye.z)/d.z,b=(hz-uEye.z)/d.z;t0=max(t0,min(a,b));t1=min(t1,max(a,b));}
  else if(abs(uEye.z)>hz)return 0.;
  if(t1<=t0)return 0.;
  float a=dot(d.xy,d.xy),B=(uR-h)*d.y;vec2 o,v;
  if(a<1e-9)return h>0.&&h<uH?t1-t0:0.;
  if(!hit(a,B,-h*(2.*uR-h),o))return 0.;
  t0=max(t0,o.x);t1=min(t1,o.y);if(t1<=t0)return 0.;
  float len=t1-t0;
  if(hit(a,B,(uH-h)*(2.*uR-uH-h),v))len-=max(0.,min(t1,v.y)-max(t0,v.x));
  return max(len,0.);}
vec3 airlight(vec3 d){float m=max(dot(d,uL),0.);return mix(uAirC,uAirT,smoothstep(.02,.75,d.y))+uAirS*(pow(m,6.)*.5+pow(m,60.)*1.2);}
void fogOf(vec3 p,out vec3 e,out vec3 i){float D=length(p);vec3 d=p/max(D,1e-4);e=exp(-BETA*airLen(d,D));i=airlight(d)*(1.-e);}
vec3 tone(vec3 c){c=max(c,0.)*.82;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 amb(float up){return mix(uAmbD,uAmbU,up*.5+.5);}
float hs(int x,int y,int k){uint h=uint(x)*374761393u+uint(y)*668265263u+uint(k)*1103515245u;h=(h^(h>>13))*1274126177u;h^=h>>16;return float(h)/4294967296.;}
vec3 neon(float g){g=fract(g);return g<.34?vec3(1.,.10,.48):g<.60?vec3(.05,.95,.88):g<.76?vec3(.55,.20,1.):g<.90?vec3(1.,.36,.08):vec3(.15,.40,1.);}
`;
const VTAIL = `void emit(vec3 p){gl_Position=uVP*vec4(p,1.);vWc=gl_Position.w;gl_Position.z=0.;}`;
const FDEPTH = `gl_FragDepth=log2(1.+max(vWc,0.))*.0376;`;
const line = `float ln(float x,float hw,float f){float d=(.5-abs(fract(x)-.5));return clamp((hw-d)/max(f,1e-7)+.5,0.,1.)*min(1.,2.*hw/max(f,1e-7)+step(f,2.*hw));}`;

// Real Miami, unrolled. uMap = (map metre under the camera, first map metre on this ring, metres per lap, z of the city's seaward edge)
const MAPU = `uniform vec4 uMap,uSea;uniform float uOff;
float roofAt(float z){float q=2.*z/uW;return uHw+(uH-uHw)*pow(max(0.,1.-q*q),.35);}
bool gone(float s,float d){float z=uMap.w-d;return s<uMap.y||s>=uMap.y+uMap.z||z<-uW*.5+2.||d<-uSea.x+2.5;}
`;
const NOISE = `
uniform ivec2 uOi[4];uniform vec2 uOf[4];uniform float uCl;
int wr(int i,int n){int h=n/2;i=(i+h)%n;if(i<0)i+=n;return i-h;}
float vo(int k,float s,float z,int sd,int m){float M=float(m),x=(uOf[k].x+s*uOf[k].y)*M,y=z*uOf[k].y*M,fx=floor(x),fy=floor(y);
  int n=uOi[k].y*m,j=int(fy),i=uOi[k].x*m+int(fx),a=wr(i,n),b=wr(i+1,n),q=k*7+sd+m*13;vec2 f=vec2(x-fx,y-fy);f=f*f*(3.-2.*f);
  return mix(mix(hs(a,j,q),hs(b,j,q),f.x),mix(hs(a,j+1,q),hs(b,j+1,q),f.x),f.y);}
float vf(int k,float s,float z,int sd,int m,float fp){float w=smoothstep(1.,.35,fp*uOf[k].y*float(m));return w<=0.?.5:mix(.5,vo(k,s,z,sd,m),w);}
float cloud(float s,float z,float fp,int oct){float t=uT*5.,l=1./uOf[0].y;s+=t;
  vec2 w=vec2(vo(0,s,z,1,2),vo(0,s,z,2,2))-.5,v=oct>4?vec2(vo(0,s,z,3,7),vo(0,s,z,4,7))-.5:vec2(0.);s+=l*(w.x*.8+v.x*.16);z+=l*(w.y*.8+v.y*.16)+s*.13;
  float a=.5,n=0.;int m=1;for(int i=0;i<oct;i++){float k=smoothstep(1.,.4,fp*uOf[0].y*float(m));n+=a*(k>0.?mix(.5,vo(0,s,z,5+i,m),k):.5);a*=.5;m*=2;}
  return smoothstep(.47,.70,n+.008)*uCl;}
`;

const SHEET_VS = COMMON + `
in vec3 aQ,aN;uniform float uLift;out float vS,vZ,vH,vU,vWc;out vec3 vP,vN;${VTAIL}
void main(){vec3 p=place(aQ.x,vec3(0.,aQ.y+uLift,aQ.z));vS=aQ.x;vH=aQ.y;vZ=aQ.z;vU=aN.x;vN=vec3(0.,aN.y,aN.z);vP=p;emit(p);}`;
const SHEET_IN = `in float vS,vZ,vH,vU,vWc;in vec3 vP,vN;out vec4 o;`;

const GROUND_FS = COMMON + MAPU + NOISE + SHEET_IN + line + `
uniform sampler2D uFD,uFC,uND,uNC;uniform vec4 uNW;uniform float uBR,uWet,uLamp;
void main(){
  float s=vS,z=vZ;vec2 gs=vec2(dFdx(s),dFdy(s)),gz=vec2(dFdx(z),dFdy(z));
  float fs=length(gs),fz=length(gz),fp=max(min(fs,fz),.4*max(fs,fz)),near=smoothstep(1.2,.05,fp),d=uMap.w-z,ms=uMap.y+mod(uMap.x-uMap.y+s,uMap.z),em=0.,A=1.;
  float n1=vf(1,s,z,0,1,fp),n2=vf(1,s,z,1,6,fp),n3=vf(2,s,z,0,1,fp),n4=vf(2,s,z,1,6,fp),n5=vf(3,s,z,0,1,fp),grain=1.;
  {float g=smoothstep(.035,.004,fp);if(g>0.){vec2 q=vec2(uOf[3].x+s*uOf[3].y,z*uOf[3].y)*22.;ivec2 k=ivec2(floor(q))+ivec2(uOi[3].x*22,0);grain=mix(1.,.82+.36*hs(k.x,k.y,99),g);}}
  vec3 c,glow=vec3(0.);float sd,rd,cl,wet=0.;vec4 C=vec4(0.);
  if(d>0.){
    vec4 D;vec2 q=vec2(ms-uNW.x,d-uNW.y)*uNW.zw;
    if(d<uSea.z){
      if(q.x>.004&&q.x<.996&&q.y<.992&&q.y>=0.){D=textureGrad(uND,q,vec2(gs.x,-gz.x)*uNW.zw,vec2(gs.y,-gz.y)*uNW.zw);C=textureGrad(uNC,q,vec2(gs.x,-gz.x)*uNW.zw,vec2(gs.y,-gz.y)*uNW.zw);}
      else{vec2 k=1./uSea.yz,u=vec2(ms,d)*k;D=textureGrad(uFD,u,vec2(gs.x,-gz.x)*k,vec2(gs.y,-gz.y)*k);C=textureGrad(uFC,u,vec2(gs.x,-gz.x)*k,vec2(gs.y,-gz.y)*k);}
    }else{ // beyond the surveyed city: suburbs, then the Everglades
      float gl=smoothstep(17000.,21000.,d+2500.*(vf(0,s,z,3,1,fp)-.5)),b=smoothstep(.2,.75,fp/95.);float r=mix(max(ln(s/160.,.03,fs/160.),ln(z/95.,.045,fz/95.)),.10,b);
      D=vec4(.5+.5*(1.-smoothstep(.60,.66,vf(0,s,z,4,3,fp))*(.35+gl)),mix(.45,.55,r),.25+gl*.6,0.);
      C=vec4(vec3(.42,.38,.33)*.26,.26)*(1.-gl);D.g=mix(D.g,.4,gl);}
    sd=(D.r-.5)*64.;rd=(D.g-.5)*32.;cl=(1.-D.a)*16.;
    vec3 grass=mix(vec3(.060,.118,.034),vec3(.150,.170,.062),clamp(n3*.7+n1*.5-.1,0.,1.))*(.78+.44*n4)*(.66+.68*n5)*grain;
    float leafy=clamp(smoothstep(.12,.45,D.b)+smoothstep(.40,.66,n3*.55+n1*.45)*smoothstep(80.,700.,d)*.85+.10,0.,1.);
    c=mix(vec3(.30,.275,.235)*(.82+.2*n4+.16*n5)*grain,grass,leafy);
    // pavements, kerbs, asphalt and paint
    float walk=smoothstep(-2.9-fp,-2.9+fp,rd);vec3 pv=mix(vec3(.46,.40,.37),vec3(.52,.36,.34),step(d,26.)*.55)*(.9+.16*n5)*grain;
    pv*=1.-.22*near*max(ln(s/1.5,.012,fs/1.5),ln(z/1.5,.012,fz/1.5));c=mix(c,pv,walk*(1.-D.b*.5));
    float road=smoothstep(-fp*.6,fp*.6,rd);c*=1.-.35*smoothstep(.30+fp,.0,abs(rd+.12))*(1.-smoothstep(.3,1.,fp));
    vec3 as=vec3(.060,.060,.066)*(.82+.36*n4)*grain;
    float mk=smoothstep(.10+fp*.7,.02,abs(cl-.14))*step(4.9,rd+cl)*(1.-smoothstep(.25,.8,fp));as=mix(as,vec3(.62,.42,.05),mk*.85);
    float ed=smoothstep(.09+fp*.7,.02,abs(rd-2.15))*step(.42,fract(ms/6.))*step(5.2,rd+cl)*(1.-smoothstep(.2,.6,fp));as=mix(as,vec3(.55),ed*.6);
    c=mix(c,as,road);wet=road*near;
    float fb=smoothstep(uBR*.8,uBR,abs(s)+max(0.,abs(d-uSea.w)-uBR*.3));
    c*=1.-.38*C.a*(1.-fb);c=mix(c,C.rgb/max(C.a,.01),C.a*max(fb,smoothstep(3.,9.,fp)));
    // lamps and neon spilling on the pavement, and the city seen from far away
    if(uLit>0.){vec3 nc=mix(vec3(1.,.16,.50),vec3(.08,.80,.86),smoothstep(.38,.62,n1*.6+n2*.4));float nr=1.-smoothstep(6.,20.,fp);
      float pool=0.;vec2 a=vec2((fract(ms/22.)-.5)*22.,d-1.2),b=vec2((fract(ms/22.+.5)-.5)*22.,d-19.6);pool=exp(-dot(a,a)/26.)+exp(-dot(b,b)/26.);
      glow+=vec3(1.,.58,.32)*pool*.15*uLamp*nr+nc*C.a*(1.-fb)*.35*smoothstep(330.,60.,d)+nc*exp(-abs(d-19.)*.22)*.10*uLamp*nr;
      glow+=vec3(1.,.56,.26)*road*(.05+.03*nr)+vec3(1.,.50,.22)*road*smoothstep(1.,6.,fp)*(1.1+2.2*n4*n2);
      glow+=mix(vec3(1.,.62,.32),nc,.45)*C.a*smoothstep(.8,3.,fp)*(.25+3.6*n4*n4*n3);
      {float g=smoothstep(2.,5.,fp)*smoothstep(400.,60.,fp);if(g>0.){float L=exp2(ceil(log2(max(fp*2.2,4.))));vec2 q=vec2(ms,d)/L;ivec2 k=ivec2(floor(q));float h=hs(k.x,k.y,int(L));vec2 e=fract(q)-.5;glow+=mix(vec3(1.,.70,.40),nc,step(.985,h))*step(.93,h)*exp(-dot(e,e)*9.)*g*4.*clamp(road+C.a+.15,0.,1.);}}
      if(d>uSea.z)glow*=.16;}
  }else{ // beach, then ocean
    sd=uSea.x+d+(vf(1,s,z,2,1,fp)-.5)*min(uSea.x*.24,14.);rd=-9.;cl=9.;
    c=mix(vec3(.60,.50,.37),vec3(.70,.61,.47),n4)*(.86+.24*n5)*mix(1.,grain,.6);c*=1.-.30*smoothstep(3.2,.2,sd);
    float park=smoothstep(uSea.x*.30+fp,uSea.x*.30-fp,-d+(n3-.5)*2.);
    vec3 g=mix(vec3(.066,.130,.036),vec3(.140,.180,.060),n3)*(.8+.4*n4)*(.66+.68*n5)*grain;c=mix(c,g,park);
    float bw=smoothstep(fp,-fp,abs(-d-uSea.x*.34)-min(1.5,uSea.x*.07));c=mix(c,vec3(.50,.34,.31)*(.88+.2*n5)*(1.-.2*near*ln(s/1.2,.02,fs/1.2)),bw);
    if(uLit>0.)glow+=vec3(1.,.55,.38)*exp(d*.12)*.05*uLamp;
  }
  float shade=1.-.55*(uCl>0.?cloud(s,z-uH*.45,fp,3):0.);
  vec3 col=c*(uSunC*uL.y*shade+amb(1.));
  float w=smoothstep(fp*.6+.05,-fp*.6-.05,sd)*(d>0.?1.-smoothstep(-.6,.1,rd):1.);
  if(w>0.){vec3 v=unturn(s,normalize(vP));float rp=near*.055+.013;
    vec3 n=normalize(vec3((vf(2,s+uT*.5,z+uT*.3,4,1,fp)-.5)*rp*2.+(vf(3,s-uT*.4,z+uT*.5,5,1,fp)-.5)*rp,1.,(vf(2,s-uT*.3,z,6,1,fp)-.5)*rp*2.+(vf(3,s,z-uT*.6,7,1,fp)-.5)*rp));
    vec3 r=reflect(v,n);r.y=abs(r.y);float fr=.03+.97*pow(1.-clamp(-dot(v,n),0.,1.),5.);
    vec3 sky=mix(uAirC,uAirT,smoothstep(.0,.6,r.y))*mix(.62,.30,smoothstep(0.,.7,r.y))+uAirS*pow(max(dot(r,uL),0.),10.)*.7;
    float deep=smoothstep(0.,d>0.?18.:max(30.,uSea.x*.6),-sd);vec3 wc=mix(vec3(.16,.46,.43),vec3(.010,.115,.155),deep)*(uSunC*.40*shade+amb(1.));
    wc=mix(wc,sky,fr)+uSunC*3.4*pow(max(dot(r,uL),0.),220.)*shade;
    if(d<=0.){float f=sin(-sd*.9-uT*.8+3.*vf(1,s,z,3,2,fp));wc=mix(wc,(uSunC*.5+amb(1.))*vec3(.9),smoothstep(.72,1.,f)*smoothstep(-9.,-.2,sd)*(1.-smoothstep(1.,3.,fp))*.8);}
    if(uLit>0.)wc+=uLit*mix(vec3(1.,.20,.5),vec3(.1,.7,.8),n1)*.05*(1.-deep);
    col=mix(col,wc,w);glow*=1.-w;wet*=1.-w;}
  col+=glow*uLit*(.55+c*3.);
  col*=.75+.25*smoothstep(0.,uH*.05,uW*.5-abs(z));
  if(uWet>0.&&wet>0.){float f=1.-clamp(-dot(unturn(s,normalize(vP)),vec3(0,1,0)),0.,1.);A=1.-uWet*wet*(.14+.62*f*f*f)*(.55+.9*n3);}
  vec3 e,i;fogOf(vP,e,i);o=vec4(tone(col*e+i)*A,A);${FDEPTH}}`;

const CLOUD_FS = COMMON + NOISE + SHEET_IN + `
void main(){float fp=max(length(vec2(dFdx(vS),dFdy(vS))),length(vec2(dFdx(vZ),dFdy(vZ))))*.5;
  float a=cloud(vS,vZ,fp,6)*smoothstep(uW*.5,uW*.44,abs(vZ));if(a<.004)discard;
  bool below=uEye.y<uH*.62;vec3 v=normalize(vP),c=(uSunC*(below?.46:.92)+amb(below?.2:1.)*.8)*(below?1.15-.45*a:1.);
  c+=uSunC*pow(max(dot(v,uL),0.),10.)*(1.-a)*1.2+vec3(1.,.35,.4)*uLit*.03;
  vec3 e,i;fogOf(vP,e,i);a*=.93*smoothstep(0.,uH*.05,length(vP));o=vec4(tone(c*e+i)*a,a);${FDEPTH}}`;

// The roof glass carries the sunset: orange at the sills, magenta, then violet overhead.
const GLASS_FS = COMMON + NOISE + SHEET_IN + line + `uniform float uPan,uHub,uTint,uSpin;uniform vec2 uRib;
void main(){float x=uHub>0.?(vS+uSpin)/uR*uHub:uRib.x+vS*uRib.y,u=vU*uPan;
  float fx=length(vec2(dFdx(x),dFdy(x))),fu=length(vec2(dFdx(u),dFdy(u)));
  float cov=max(max(ln(x,.022,fx),ln(u,.022,fu)),.75*max(ln(x*4.,.022,fx*4.),ln(u*4.,.022,fu*4.)));
  vec3 n=normalize(vec3(0.,vN.yz)),v=unturn(vS,normalize(vP));if(dot(n,v)>0.)n=-n;
  vec3 c=vec3(.80,.79,.77)*(uSunC*(.18+.55*abs(dot(n,uL)))+amb(n.y)*.8);
  c+=vec3(.5,.6,.8)*max(dot(turn(vS,-n),uLo),0.)*.25*uOut;
  float edge=ln(u*.5,.008,fu*.5);c+=mix(vec3(1.,.12,.5),vec3(.06,.8,.8),step(0.,vZ))*edge*uLit*1.6;
  float fr=.035+.35*pow(1.-abs(dot(n,v)),4.);vec3 r=reflect(v,n);
  vec3 g=uAirC*.42+uSunC*2.*pow(max(dot(r,uL),0.),220.)+vec3(.01,.014,.02);
  if(uHub<=0.&&uOut<.5&&uTint>0.){float f=clamp(vH/uH,0.,1.),m=max(dot(v,uL),0.);vec3 t=f<.45?mix(vec3(1.05,.42,.16),vec3(.92,.16,.36),f/.45):mix(vec3(.92,.16,.36),vec3(.20,.07,.42),(f-.45)/.55);
    t+=vec3(1.,.55,.18)*(pow(m,5.)*.5+pow(m,30.)*.6);float a=uTint*mix(.62,.26,f);g=mix(g,t,a/max(a+fr,1e-3));fr=max(fr,a);}
  float A=max(cov,fr);vec3 e,i;fogOf(vP,e,i);
  o=vec4(tone(mix(g,c,cov/max(A,1e-4))*e+i)*A,A);${FDEPTH}}`;

const HULL_FS = COMMON + NOISE + SHEET_IN + line + `uniform vec2 uRib;uniform sampler2D uTx;uniform vec4 uName;uniform float uSpin,uEng;
void main(){float P=max(uH*.35,2.6),x=uRib.x+vS*uRib.y,u=vU/P,fx=length(vec2(dFdx(x),dFdy(x))),fu=length(vec2(dFdx(u),dFdy(u)));
  vec3 n=turn(vS,vN),v=normalize(vP);bool inside=uOut<.5&&vH>=0.&&vH<uH;
  float h=mix(hs(int(floor(x*2.)),int(floor(u)),5),.5,smoothstep(.3,1.,fx*2.));
  vec3 a=mix(vec3(.62,.61,.60),vec3(.76,.74,.72),h),gl=vec3(0.);
  a*=1.-.45*max(ln(x*2.,.012,fx*2.),ln(u,.02,fu));
  if(!inside&&vN.y<-.5&&vH<0.){float t=vZ/uW,ft=fz(t);
    a=mix(a,vec3(.03,.36,.38),bnd(t,-.40,.030,ft));a=mix(a,vec3(.80,.12,.34),bnd(t,-.345,.016,ft));a=mix(a,vec3(.80,.12,.34),bnd(t,.40,.030,ft));a=mix(a,vec3(.03,.36,.38),bnd(t,.345,.016,ft));
    gl+=vec3(1.,.10,.45)*bnd(t,.455,.005,ft)*1.8+vec3(.05,.9,.85)*bnd(t,-.455,.005,ft)*1.8;
    float k=uName.w,q=fract((vS+uSpin)/(6.2831853*uR)*k),L=6.2831853*uR/k,hh=uW*.40,ww=hh*uName.z,tx=(q-.5)*L/ww+.5,ty=.5-vZ/hh;
    if(tx>0.&&tx<1.&&abs(ty-.5)<.5){vec2 uv=vec2(tx,ty)*vec2(uName.x,uName.y);float T=textureGrad(uTx,uv,vec2(-dFdx(vS)/ww*uName.x,-dFdx(vZ)/hh*uName.y),vec2(-dFdy(vS)/ww*uName.x,-dFdy(vZ)/hh*uName.y)).r;a=mix(a,vec3(.025,.03,.07),T);gl+=vec3(1.,.14,.5)*T*.35;}}
  vec3 col=inside?a*(uSunC*max(dot(vN,uL),.12)*.8+amb(vN.y)*.9):a*(vec3(1.,.96,.9)*2.6*max(dot(n,uLo),0.)+vec3(.05,.055,.10));
  if(inside)col+=mix(vec3(1.,.12,.48),vec3(.05,.85,.82),step(0.,vZ))*uLit*(smoothstep(.10,.03,abs(vH-uHw*.86)/uHw)*.9+.05);
  if(!inside){float wx=x*8.,wu=u*3.,wf=fx*8.;float w=step(.25,fract(wx))*step(fract(wx),.75)*step(.3,fract(wu))*step(fract(wu),.62);
    float hh=hs(int(floor(wx)),int(floor(wu)),9);float lit=mix(w*step(.62,hh),.06,smoothstep(.25,.8,wf));
    col=mix(col,vec3(1.,.78,.46)*1.5,lit*step(abs(vN.y),.5));}
  if(vH>uR*.5&&vZ<-uW*1.4&&abs(vN.z)>.5)gl+=vec3(.25,.85,1.)*3.;
  col+=gl;vec3 e,i;fogOf(vP,e,i);o=vec4(tone(col*e+i),1.);${FDEPTH}}`.replace('void main', 'float fz(float t){return length(vec2(dFdx(t),dFdy(t)));}float bnd(float t,float c,float w,float f){return clamp((w-abs(t-c))/max(f,1e-6)+.5,0.,1.);}\nvoid main');

const SPOKE_VS = COMMON + `
in vec2 aP;in vec4 iS;uniform float uRad,uTop;out float vWc,vA,vHt;out vec3 vP,vN,vNl;${VTAIL}
void main(){float c=cos(aP.x),s=sin(aP.x),r=uRad*(aP.y<.25&&iS.z<1.?1.5:1.);float h=aP.y<.2?iS.z:aP.y<.5?max(iS.z,0.)+uRad*2.4:uTop;
  vec3 p=place(iS.x,vec3(c*r,h,s*r+iS.y));vP=p;vNl=vec3(c,0.,s);vN=turn(iS.x,vNl);vA=aP.x;vHt=h;emit(p);}`;
const SPOKE_FS = COMMON + `in float vWc,vA,vHt;in vec3 vP,vN,vNl;out vec4 o;uniform float uRad;` + line + `
void main(){float q=max(1.,floor(uRad/2.2)),u=vHt/(uRad*2.2)*q,f=length(vec2(dFdx(u),dFdy(u))),a=vA/6.2831853*8.*q,fa=min(length(vec2(dFdx(a),dFdy(a))),.5);
  vec3 c=vec3(.74,.72,.70)*(1.-.35*max(ln(u,.02,f),ln(a,.03,fa)*.7));
  float inA=smoothstep(uH*1.4,uH*.6,vHt);
  vec3 col=c*mix(vec3(1.,.96,.9)*2.2*max(dot(vN,uLo),0.)+uAmbU*.5+.03,uSunC*max(dot(vNl,uL),0.)*.9+amb(0.),inA);
  float w=step(.3,fract(u*2.))*step(fract(u*2.),.75)*step(abs(fract(a)-.5),.22)*step(abs(fract(a/4.)-.375),.13);
  col=mix(col,mix(vec3(.05,.08,.10),vec3(1.,.66,.32)*.8,max(uLit,.35)),w*smoothstep(1.,.3,f*2.));
  col+=mix(vec3(1.,.10,.48),vec3(.05,.9,.85),step(.5,fract(u*.125)))*ln(u*.25,.018,f*.25)*(.3+uLit)*2.;
  vec3 e,i;fogOf(vP,e,i);o=vec4(tone(col*e+i),1.);${FDEPTH}}`;

const SHADOW_FS = COMMON + `in float vWc;in float vE;out vec4 o;uniform float uShade;void main(){o=vec4(0.,0.,0.,uShade*vE);${FDEPTH}}`;

// ---- buildings: every wall and roof triangle is one instance, cut to fit under this ring's roof
const wallVS = sh => COMMON + MAPU + `
in vec2 aP;in vec4 iA,iB;in float iC;out float vWc;${sh ? 'out float vE;' : 'out vec3 vE,vI,vV,vN;out vec4 vB;flat out vec4 vF;'}${VTAIL}
void main(){if(gone(iC,iB.w)){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec2 e=mix(iA.xy,iA.zw,aP.x);float z=max(uMap.w-e.y,-uW*.5+1.),H=min(iB.x,roofAt(z)-1.),y=aP.y<.5?(uMir>.5?0.:-1.5):H,s0=e.x+uOff,len=distance(iA.xy,iA.zw);
  ${sh ? 'z=max(z-max(y,0.)*uL.z/uL.y,-uW*.5+.3);vec3 p=place(s0,vec3(0.,.03,z));vE=exp(-length(p)*3e-5);' : `vec3 p=place(s0,vec3(0.,y,z));vec2 d=(iA.zw-iA.xy)/max(len,.01);vN=vec3(d.y,0.,d.x);
  vB=vec4(aP.x*len,y,len,H);vF=vec4(iB.y,iB.z,iB.w,iC);vV=unturn(s0,p);fogOf(p,vE,vI);`}emit(p);}`;
const WALL_FS = COMMON + `in float vWc;in vec3 vE,vI,vV,vN;in vec4 vB;flat in vec4 vF;out vec4 o;
vec3 paint(float g){g=fract(g);return g<.17?vec3(.82,.42,.44):g<.32?vec3(.42,.70,.60):g<.45?vec3(.84,.72,.40):g<.58?vec3(.40,.62,.74):g<.71?vec3(.86,.56,.38):g<.80?vec3(.62,.50,.72):vec3(.78,.76,.71);}
float bar(float x,float w,float f){return clamp((w-abs(x))/max(f,1e-5)+.5,0.,1.)*min(1.,2.*w/max(f,1e-5)+.25);}
void main(){float u=vB.x,y=vB.y,L=vB.z,H=vB.w,st=vF.x,g=vF.y,fu=max(fwidth(u),1e-4),fy=max(fwidth(y),1e-4),fw=max(fu,fy),cu=u-L*.5;
  vec3 V=normalize(vV),n=normalize(vN);if(dot(n,V)>0.)n=-n;
  vec3 wall=paint(g*7.3),trim=vec3(.84,.82,.78),em=vec3(0.),c;float win=0.,lit=.42,fl=3.4,bay=2.9;
  if(st>1.5&&st<2.5){fl=3.6;bay=1.7;wall=mix(vec3(.62,.64,.66),vec3(.74,.72,.70),fract(g*3.1));}
  if(st>3.5)wall=mix(vec3(.60,.58,.54),wall,.25);
  float N=max(1.,floor(L/bay+.3)),bw=L/N;vec2 w=vec2(u/bw,y/fl),f=fract(w);vec2 fq=vec2(fu/bw,fy/fl);float lod=smoothstep(.22,.62,max(fq.x,fq.y));
  vec2 lo=st>1.5&&st<2.5?vec2(.06,.16):st>.5&&st<1.5?vec2(.13,.24):vec2(.24,.30),hi=st>1.5&&st<2.5?vec2(.94,.97):st>.5&&st<1.5?vec2(.87,.70):vec2(.76,.74);
  vec2 m=smoothstep(lo-fq,lo+fq,f)*smoothstep(hi+fq,hi-fq,f);
  win=mix(m.x*m.y,(hi.x-lo.x)*(hi.y-lo.y),lod)*step(y,H-1.1)*step(.8,y);if(L<2.2)win=0.;
  c=wall*(.74+.26*smoothstep(-.5,2.5,y));
  if(st>.5&&st<1.5){ // South Beach deco: eyebrows, a centre pylon, racing stripes and tubes of neon
    float eb=smoothstep(.72-fq.y,.72+fq.y,f.y)*smoothstep(.86+fq.y,.86-fq.y,f.y)*step(y,H-1.);c=mix(c,trim,mix(eb,.14,lod)*.9);
    c*=1.-.38*(1.-lod)*smoothstep(.52,.71,f.y)*step(f.y,.72);
    float py=L>9.?clamp((1.5+g-abs(cu))/fu+.5,0.,1.):0.;vec3 pc=paint(g*7.3+.31);c=mix(c,mix(trim,pc,step(.5,fract(g*5.)))*(.86+.14*smoothstep(.2,.5,abs(fract(cu*2.2)-.5)*2.)),py);win*=1.-py*step(.35,abs(cu)/(1.5+g)+step(3.6,y)*0.);
    float gd=step(y,3.1)*step(.2,y);win=mix(win,smoothstep(.05,.12,f.x)*smoothstep(.95,.88,f.x),gd*.92);
    for(int i=0;i<3;i++)c=mix(c,pc*.8,bar(y-(H-.55-float(i)*.34),.07,fy));
    vec3 nc=neon(g*3.7),n2=neon(g*3.7+.41);float a=0.,b=0.,hw=.055,sc=smoothstep(7.,9.,L);
    a+=bar(y-(H-.16),hw,fy)+exp(-abs(y-H+.16)*1.7)*.34;
    if(fract(g*11.)<.72){float q=(f.y-.80)*fl;float k=step(3.2,y)*step(y,H-1.);b+=mix(bar(q,hw*.8,fy),.05,lod)*k+exp(-abs(q)*3.4)*.16*k*(1.-lod);}
    if(L>9.){float q=abs(cu)-(1.5+g);a+=bar(q,hw,fu)*step(1.,y)+exp(-abs(q)*2.2)*.24*step(1.,y);}
    em+=(nc*a+n2*b)*sc*1.5+vec3(1.,.62,.36)*gd*.24;lit=.55;}
  else if(st>1.5&&st<2.5){vec3 gls=mix(vec3(.05,.13,.16),vec3(.10,.12,.17),fract(g*9.));float slab=1.-smoothstep(.10,.13+fq.y,f.y);c=mix(c,vec3(.78,.77,.74),mix(slab,.12,lod));lit=.34;
    vec3 nc=neon(g*5.1);float k=fract(g*13.);if(k<.6)em+=nc*(bar(y-(H-.5),.5,fy)*1.6+smoothstep(H*.80,H,y)*.30*step(k,.32));if(k>.42&&k<.6)em+=nc*bar(abs(cu)-L*.5+.4,.25,fu)*.9;
    vec3 r=reflect(V,n);float fr=.10+.75*pow(1.-abs(dot(n,V)),3.);c=mix(c,mix(gls*.35,mix(uAirC,uAirT,clamp(r.y*1.6+.3,0.,1.))*.55+uAirS*.5*pow(max(dot(r,uL),0.),8.),fr),win);}
  ivec2 ic=ivec2(floor(w));if(st>1.5&&st<2.5)ic.x/=3;float r=hs(ic.x+int(L*13.),ic.y,int(g*9999.));
  if(!(st>1.5&&st<2.5))c=mix(c,mix(vec3(.035,.055,.065),uAirC*.40+vec3(.02),pow(1.-abs(dot(n,V)),2.)*.8+.12),win);
  vec3 lamp=mix(vec3(1.,.62,.28),r>.93?vec3(.95,.25,.6):r>.86?vec3(.25,.75,.85):vec3(1.,.74,.44),step(.7,r));
  float on=mix(step(1.-lit,r),lit,lod)*win;
  vec3 col=c*(uSunC*max(dot(n,uL),0.)+amb(0.));col=mix(col,lamp*(.55+.5*fract(r*7.)),on*uLit*.92);
  col+=c*vec3(1.,.42,.50)*uLit*.36*exp(-max(y,0.)*.16)*smoothstep(400.,40.,vF.z);
  col+=em*uLit*1.25+em*.10;
  if(uMir>.5)col*=exp(-y*.045);
  o=vec4(tone(col*vE+vI),1.);${FDEPTH}}`;
const roofVS = sh => COMMON + MAPU + `
in float aP;in vec4 iA,iB;in vec3 iC;out float vWc;${sh ? 'out float vE;' : 'out vec3 vE,vI,vL;flat out vec4 vF;'}${VTAIL}
void main(){if(gone(iC.z,iC.y)){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec2 e=aP<.5?iA.xy:aP<1.5?iA.zw:iB.xy;float z=max(uMap.w-e.y,-uW*.5+1.),y=min(iB.z,roofAt(z)-1.),s0=e.x+uOff;
  ${sh ? 'z=max(z-y*uL.z/uL.y,-uW*.5+.3);vec3 p=place(s0,vec3(0.,.03,z));vE=exp(-length(p)*3e-5);' : 'vec3 p=place(s0,vec3(0.,y,z));vL=vec3(e,y);vF=vec4(iB.w,iC.x,iC.yz);fogOf(p,vE,vI);'}emit(p);}`;
const roofCol = `vec3 roofCol(float st,float g){g=fract(g*17.);return st>2.5&&st<3.5?(g<.5?vec3(.50,.21,.12):g<.7?vec3(.62,.60,.56):vec3(.44,.31,.22)):g<.55?vec3(.62,.61,.58):g<.8?vec3(.48,.46,.43):vec3(.56,.50,.42);}`;
const ROOF_FS = COMMON + `in float vWc;in vec3 vE,vI,vL;flat in vec4 vF;out vec4 o;${roofCol}
void main(){vec3 c=roofCol(vF.x,vF.y);float f=max(fwidth(vL.x),fwidth(vL.y));float k=smoothstep(1.5,.3,f);vec2 q=vL.xy/3.7;ivec2 i=ivec2(floor(q));vec2 p=abs(fract(q)-.5);
  float ac=step(.90,hs(i.x,i.y,7))*step(max(p.x,p.y*1.4),.30)*k*step(vF.x,2.5);c=mix(c*(.94+.10*hs(int(vL.x*2.),int(vL.y*2.),3)*k),vec3(.34,.35,.36),ac);
  o=vec4(tone(c*(uSunC*uL.y+amb(1.))*vE+vI),1.);${FDEPTH}}`;

// ---- palms and shade trees
const palmVS = sh => COMMON + MAPU + `
in vec3 aP,aN;in vec3 aU;in vec4 iA;in float iW;out float vWc;${sh ? 'out float vE;' : 'out vec3 vE,vI,vN,vU;out float vG;'}${VTAIL}
void main(){float d=iA.y,h=min(iA.z,roofAt(uMap.w-d)-2.6),g=iA.w;if(gone(iA.x,d)||h<2.2){gl_Position=vec4(2.,2.,2.,1.);return;}
  float a=g*40.,b=(.03+.13*fract(g*7.))*h,t=aP.y;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));vec3 q,n=aN;float sw=sin(uT*.9+g*50.)*.05;
  if(aU.z>.5){q=vec3(aP.x*(.17+.10*pow(1.-t,3.))+b*t*t,t*h-.2,aP.z*(.17+.10*pow(1.-t,3.)));}
  else{q=aP*iW;q.x+=sw*aU.x*2.;q.y+=sw*aU.x*aU.x*3.*sin(a+aP.x);q+=vec3(b,h-.2,0.);}
  q.xz=r*q.xz;n.xz=r*n.xz;float s0=iA.x+uOff,z=uMap.w-d;
  ${sh ? 'vec3 p=place(s0+q.x,vec3(0.,.035,max(z+q.z-max(q.y,0.)*uL.z/uL.y,-uW*.5+.3)));vE=exp(-length(p)*3e-5);' : 'vec3 p=place(s0,vec3(q.xy,z+q.z));vN=n;vU=aU;vG=g;fogOf(p,vE,vI);'}emit(p);}`;
const PALM_FS = COMMON + `in float vWc,vG;in vec3 vE,vI,vN,vU;out vec4 o;
void main(){vec3 n=normalize(vN),c;float tr=0.;
  if(vU.z>.5)c=vec3(.30,.245,.19)*(.84+.2*smoothstep(.2,.5,abs(fract(vU.x*24.)-.5)));
  else{float v=abs(vU.y),f=fwidth(vU.x*30.);if(f<.9&&v>.13&&fract(vU.x*30.-v*2.2)>.66)discard;if(v>1.-.55*smoothstep(.75,1.,vU.x))discard;
    c=mix(vec3(.050,.115,.030),vec3(.155,.215,.060),vU.x*.6+.4*fract(vG*13.));tr=.55;}
  float d=dot(n,uL);vec3 col=c*(uSunC*(max(d,0.)+tr*max(-d,0.)+tr*.35)+amb(n.y));col+=c*vec3(1.,.35,.55)*uLit*.55*smoothstep(40.,4.,vWc);
  o=vec4(tone(col*vE+vI),1.);${FDEPTH}}`;
const treeVS = sh => COMMON + MAPU + `
in vec4 aP;in vec3 aN;in vec4 iA;in float iW;out float vWc;${sh ? 'out float vE;' : 'out float vK,vG;out vec3 vE,vI,vN,vL;'}${VTAIL}
void main(){float g=iA.w,d=iA.y,h=min(iA.z,roofAt(uMap.w-d)-.8),a=g*40.;if(gone(iA.x,d)||h<2.){gl_Position=vec4(2.,2.,2.,1.);return;}mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
  vec3 q=aP.xyz,n=aN;if(aP.w>.5)q=vec3(q.x*.032*h,q.y*h*.45-.3,q.z*.032*h);else q=vec3(q.x*iW,h*.6+q.y*h*.41,q.z*iW);
  q.xz=r*q.xz;n.xz=r*n.xz;float s0=iA.x+uOff,z=uMap.w-d;
  ${sh ? 'vec3 p=place(s0+q.x,vec3(0.,.035,max(z+q.z-max(q.y,0.)*uL.z/uL.y,-uW*.5+.3)));vE=exp(-length(p)*3e-5);' : 'vK=aP.w;vG=g;vL=aP.xyz*vec3(iW,h*.42,iW);vec3 p=place(s0,vec3(q.xy,z+q.z));vN=n;fogOf(p,vE,vI);'}emit(p);}`;
const TREE_FS = COMMON + `in float vWc,vK,vG;in vec3 vE,vI,vN,vL;out vec4 o;
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);ivec3 q=ivec3(i);
  #define H(a,b,c) hs(q.x+a,(q.y+b)*57+(q.z+c)*131,3)
  return mix(mix(mix(H(0,0,0),H(1,0,0),f.x),mix(H(0,1,0),H(1,1,0),f.x),f.y),mix(mix(H(0,0,1),H(1,0,1),f.x),mix(H(0,1,1),H(1,1,1),f.x),f.y),f.z);}
void main(){vec3 n=normalize(vN),c;
  if(vK>.5)c=vec3(.13,.09,.06);
  else{float w=smoothstep(60.,8.,vWc),m=w>0.?mix(.5,n3(vL*2.2)*.6+n3(vL*6.)*.4,w):.5;
    c=mix(vec3(.040,.095,.026),vec3(.12,.17,.045),fract(vG*17.3));c=vG>.975?vec3(.62,.12,.05):vG>.95?vec3(.60,.10,.34):c;
    c*=.45+1.1*m;n=normalize(n+(m-.5)*1.1);}
  vec3 col=c*(uSunC*max(dot(n,uL)*.75+.25,0.)*.95+amb(n.y)*(.55+.45*n.y));o=vec4(tone(col*vE+vI),1.);${FDEPTH}}`;

// ---- people, cars, boats, umbrellas, lifeguard towers
const propVS = sh => COMMON + `
in vec3 aP,aN,aC;in vec2 aM;in vec4 iA,iB;in vec3 iC;out float vWc;${sh ? 'out float vE;' : 'out float vEm;out vec3 vE,vI,vN,vC,vV;'}${VTAIL}
void main(){vec3 q=aP;q.x+=aM.x>9.?0.:sign(aM.x)*sin(iB.z)*.42*max(abs(aM.x)-q.y,0.);q*=iB.y;float a=iB.x;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));vec3 n=aN;
  q.xz=r*q.xz;n.xz=r*n.xz;q.y+=iA.y;q.z+=iA.z;float s0=iA.x;vec3 p;
  ${sh ? 'q.z=max(q.z-q.y*uL.z/uL.y,-uW*.5+.3);p=place(s0+q.x,vec3(0.,.04,q.z));vE=exp(-length(p)*3e-5)*(aM.y>1.5&&aM.y<3.5?0.:1.);' : 'p=place(s0,q);vN=n;vC=aM.y>.5&&aM.y<1.5||aM.y>4.5?iC:aC;vEm=aM.y;fogOf(p,vE,vI);vV=unturn(s0,p);'}emit(p);}`;
const PROP_FS = COMMON + `in float vWc,vEm;in vec3 vE,vI,vN,vC,vV;out vec4 o;
void main(){vec3 n=normalize(vN),V=normalize(vV);if(dot(n,V)>.15)n=-n;vec3 c=vC*(uSunC*max(dot(n,uL)*.85+.15,0.)+amb(n.y));c+=vC*vec3(1.,.4,.55)*uLit*.22;
  if(vEm>3.5){vec3 r=reflect(V,n);float f=.06+.7*pow(1.-abs(dot(n,V)),3.);c=vC*(uSunC*max(dot(n,uL),0.)*.9+amb(n.y))+f*(mix(uAirC,uAirT,clamp(r.y*1.4+.2,0.,1.))*.6+mix(vec3(1.,.15,.5),vec3(.1,.8,.85),step(0.,n.x+n.z))*uLit*.30)+vC*uLit*vec3(.34,.25,.28)+uSunC*pow(max(dot(r,uL),0.),60.)*1.2;}
  else if(vEm>2.5)c=vC*(.25+3.*uLit);
  else if(vEm>1.5)c=mix(vec3(.9,.88,.8)*(uSunC*.4+amb(0.)),vec3(1.,.70,.42)*2.6,uLit);
  o=vec4(tone(c*vE+vI),1.);${FDEPTH}}`;

// ---- neon hotel names
const SIGN_VS = COMMON + MAPU + `in vec2 aP;in vec4 iA,iB;out vec2 vU;out float vWc;out vec3 vC,vE,vI;uniform vec2 uAt;${VTAIL}
void main(){float z=uMap.w-iA.y,room=roofAt(z)-.5,hh=iA.w,y0=min(iA.z,room-hh);if(gone(iA.x,iA.y)||y0<2.5){gl_Position=vec4(2.,2.,2.,1.);return;}
  float w=hh*iB.x;vec3 p=place(iA.x+uOff,vec3((aP.x-.5)*w,y0+aP.y*hh,z));vU=vec2(aP.x*iB.x*uAt.x,(iB.y+1.-aP.y)*uAt.y);vC=neon(iB.z);fogOf(p,vE,vI);emit(p);}`;
const SIGN_FS = COMMON + `in vec2 vU;in float vWc;in vec3 vC,vE,vI;out vec4 o;uniform sampler2D uTx;
void main(){vec4 t=texture(uTx,vU);float core=t.r,gl=t.g;vec3 c=mix(vC*(.25+.9*uLit),mix(vC,vec3(1.),.62)*(.55+.75*uLit),core);float a=clamp(core+gl*.42*uLit,0.,1.);if(a<.01)discard;
  if(uMir>.5)a*=.8;o=vec4(tone(c*vE+vI)*a,a);${FDEPTH}}`;

const RIB_VS = COMMON + `in vec3 aP;in vec4 aC;out vec4 vC;out float vWc;${VTAIL}void main(){vC=aC;emit(aP);}`;
const RIB_FS = COMMON + `in vec4 vC;in float vWc;out vec4 o;void main(){o=vec4(vC.rgb*vC.a,vC.a);${FDEPTH}}`;
const DOT_VS = COMMON + `in vec3 aP;uniform float uPx;out float vWc;${VTAIL}void main(){emit(aP);gl_PointSize=clamp(.11*uPx/max(vWc,.1),1.5,26.);}`;
const DOT_FS = COMMON + `in float vWc;out vec4 o;void main(){vec2 q=gl_PointCoord-.5;float a=smoothstep(.5,.2,length(q))*.75;
  vec3 c=vec3(.80,.90,.96)*(uSunC*.45+amb(1.))+vec3(.1,.6,.62)*uLit*.5;o=vec4(tone(c)*a,a);${FDEPTH}}`;

// ---- space
const NOISE3 = `float h3(vec3 p){ivec3 q=ivec3(p);return hs(q.x,q.y,q.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
const SKY_VS = `#version 300 es
in vec2 aP;out vec2 vQ;void main(){vQ=aP;gl_Position=vec4(aP,0.,1.);}`;
// The planet is painted once into a texture: colour, plus city lights in alpha.
const PLANET_FS = COMMON + `in vec2 vQ;out vec4 o;${NOISE3}
void main(){float lo=vQ.x*3.14159265,la=vQ.y*1.57079633;vec3 n=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo)),q=n*1.55;float w=fbm(q*1.6+vec3(4.2,1.,8.));
  float land=smoothstep(.500,.516,w+.22*(fbm(q*6.)-.48)),lat=abs(n.y+.12);
  vec3 g=mix(vec3(.030,.062,.022),vec3(.20,.145,.080),smoothstep(.40,.66,fbm(q*3.+9.)+.10*(1.-abs(lat-.4)*4.)))*(.6+.8*fbm(q*14.));
  g=mix(g,vec3(.75,.80,.85),smoothstep(.80,.88,lat+.1*w));vec3 c=mix(vec3(.010,.040,.105),g,land);
  float cl=smoothstep(.44,.74,fbm(q*vec3(2.6,4.4,2.6)+2.2*vec3(fbm(q*2.1+3.),fbm(q*2.1+11.),0.)));
  o=vec4(sqrt(mix(c,vec3(.80,.83,.86),cl*.95)),land*(1.-cl)*pow(n3(q*95.)*n3(q*21.+2.),2.5)*2.2);}`;
const SKY_FS = COMMON + `in vec2 vQ;out vec4 o;uniform mat3 uB;uniform vec2 uTan;uniform float uA,uPix,uDusk,uDim;uniform vec3 uLs;uniform sampler2D uPl;
${NOISE3}
vec3 stars(vec3 d){vec3 c=vec3(0.);for(int k=0;k<2;k++){float K=k==0?70.:150.;vec3 p=d*K,i=floor(p);float h=h3(i+vec3(k*91));
   if(h>.975){vec3 o3=vec3(h3(i+17.),h3(i+31.),h3(i+47.))*.6+.2;float r=length(d-normalize(i+o3)),b=pow((h-.975)/.025,4.)*1.5+.07;
     float sz=max(uPix*.8,.0004);c+=mix(vec3(1.,.78,.58),vec3(.70,.82,1.),h3(i+5.))*b*smoothstep(sz*1.7,sz*.3,r)*2.2;}}
  float g=dot(d,normalize(vec3(.42,.35,.84))),bd=exp(-g*g*16.);if(bd>.02){float f=fbm(d*5.+3.);c+=bd*vec3(.062,.046,.074)*pow(f*1.5,4.);}
  return c;}
vec3 space(vec3 d){
  vec3 pc=normalize(vec3(.45,.66,-.60));const float sr=.30;float b=dot(d,pc),ds=b*b-1.+sr*sr,rim=acos(clamp(b,-1.,1.))-asin(sr);
  float m=max(dot(d,uLs),0.);
  if(ds<0.||b<0.){vec3 c=uMir>.5?vec3(0.):stars(d);
    vec3 nn=normalize(d-pc*b+1e-6);float lit=smoothstep(-.35,.5,dot(nn,uLs));
    c+=vec3(.25,.52,1.)*exp(-max(rim,0.)*95.)*.95*lit*step(0.,b);
    if(uOut>.5)c+=vec3(1.,.96,.9)*(smoothstep(.99992,.99996,m)*30.+pow(m,900.)*1.6+pow(m,60.)*.10);
    return c;}
  float t=b-sqrt(ds);vec3 n=(d*t-pc)/sr;
  vec3 q=vec3(n.x*.8-n.z*.6,n.y,n.x*.6+n.z*.8);float nl=dot(n,uLs),dy=smoothstep(-.12,.35,nl);
  vec4 T=textureLod(uPl,vec2(atan(q.z,q.x)/6.2831853+.5,asin(clamp(q.y,-1.,1.))/3.14159265+.5),0.);vec3 c=T.rgb*T.rgb;
  c+=smoothstep(.02,.08,c.b-c.r)*step(c.r,.06)*vec3(1.,.9,.7)*pow(max(dot(reflect(d,n),uLs),0.),30.)*.35;c*=dy*2.1;
  c+=vec3(1.,.68,.34)*T.a*smoothstep(.05,-.2,nl);
  float f=pow(1.-max(-dot(d,n),0.),3.);c+=vec3(.22,.48,1.)*f*dy*1.15;
  return c;}
void main(){vec3 d=normalize(uB*vec3(vQ*uTan,-1.));if(uMir>.5)d.y=abs(d.y);float ca=cos(uA),sa=sin(uA);
  vec3 c=space(vec3(d.x*ca-d.y*sa,d.x*sa+d.y*ca,d.z))*mix(uDim,1.,uOut);
  float A=airLen(d,1e9);vec3 e=exp(-BETA*A);c=c*e+airlight(d)*(1.-e);
  if(uOut<.5){float m=max(dot(d,uL),0.);
    c+=uSunC*.5*(1.-uDusk)*(smoothstep(.99962,.99974,m)*14.+pow(m,1400.)*1.6+pow(m,90.)*.16);
    if(uDusk>0.){float k=smoothstep(.99886,.99896,m);vec3 sc=mix(vec3(1.7,.22,.42),vec3(1.9,1.25,.42),smoothstep(-.045,.045,d.y-uL.y));c=mix(c,sc*1.35,k*uDusk);c+=vec3(1.,.42,.22)*uDusk*(pow(m,260.)*.55+pow(m,24.)*.22);}}
  o=vec4(tone(c),1.);}`;

// ---- baking the map: signed distances to shore and kerbs, park cover, roofs
const BK = `#version 300 es
precision highp float;uniform vec4 uBox;vec4 at(vec2 p){return vec4((p-uBox.xy)*uBox.zw*2.-1.,0.,1.);}`;
const SEG_VS = BK + `in vec2 aP;in vec4 iA;in vec2 iB;uniform float uPad;out vec2 vP;flat out vec4 vA;flat out float vH;void main(){vec2 d=iA.zw-iA.xy;float l=length(d);d=l<1e-4?vec2(1.,0.):d/l;float r=iB.x+uPad;
  vec2 p=mix(iA.xy,iA.zw,aP.x)+d*(aP.x*2.-1.)*r+vec2(-d.y,d.x)*(aP.y*2.-1.)*r;vP=p;vA=iA;vH=iB.x;gl_Position=at(p);}`;
const SEG_FS = `#version 300 es
precision highp float;in vec2 vP;flat in vec4 vA;flat in float vH;uniform float uPad;out vec4 o;void main(){vec2 a=vP-vA.xy,b=vA.zw-vA.xy;float d=length(a-b*clamp(dot(a,b)/max(dot(b,b),1e-6),0.,1.));
  o=vec4(1.-d/32.,.5+(vH-d)/32.,0.,1.-d/16.);}`;
const POLY_VS = BK + `in vec2 aP;in vec4 aC;out vec4 vC;void main(){vC=aC;gl_Position=at(aP);}`;
const POLY_FS = `#version 300 es
precision highp float;in vec4 vC;out vec4 o;void main(){o=vC;}`;
const JOIN_FS = `#version 300 es
precision highp float;in vec2 vQ;uniform sampler2D uA1,uA2;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 a=texelFetch(uA1,p,0),m=texelFetch(uA2,p,0);
  float d=(1.-a.r)*32.;bool land=m.r>.5&&m.g<.5;o=vec4(.5+(land?d:-d)/64.,a.g,m.b,a.a);}`;

// ---- film: bloom, a warm pink and teal grade, and an optional worn VHS tape
const DOWN_FS = `#version 300 es
precision highp float;in vec2 vQ;uniform sampler2D uTx;uniform vec2 uPxl;uniform float uCut;out vec4 o;void main(){vec2 u=vQ*.5+.5;vec3 c=vec3(0.);
  for(int i=0;i<4;i++){vec3 s=texture(uTx,u+(vec2(i&1,i>>1)*2.-1.)*uPxl).rgb;if(uCut>0.){float m=max(s.r,max(s.g,s.b)),n=min(s.r,min(s.g,s.b));s*=smoothstep(uCut,1.,m+.35*(m-n));s*=s;}c+=s;}o=vec4(c*.25,1.);}`;
const UP_FS = `#version 300 es
precision highp float;in vec2 vQ;uniform sampler2D uTx;uniform vec2 uPxl;uniform float uK;out vec4 o;void main(){vec2 u=vQ*.5+.5;vec3 c=texture(uTx,u).rgb*2.;
  for(int i=0;i<4;i++){c+=texture(uTx,u+(vec2(i&1,i>>1)*2.-1.)*uPxl).rgb;vec2 a=i<2?vec2(float(i)*2.-1.,0.):vec2(0.,float(i)*2.-5.);c+=texture(uTx,u+a*uPxl*1.5).rgb*.5;}o=vec4(c/8.*uK,1.);}`;
const FILM_FS = `#version 300 es
precision highp float;in vec2 vQ;uniform sampler2D uTx,uBl;uniform vec2 uRes;uniform float uBlo,uGr,uVhs,uWind,uT;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 u=vQ*.5+.5;vec3 c;float wb=0.;
  if(uVhs>.5){float y=floor(u.y*240.),t=floor(uT*24.),j=(h(vec2(y,t))-.5)*.0016,tr=smoothstep(.06,.0,abs(fract(u.y*1.+uT*.07)-.5)-.0)*(h(vec2(y,t+3.))-.5)*.012;u.x+=j+tr+.0015*sin(u.y*30.+uT*3.);if(uWind>.5){float q=abs(fract(u.y*1.5+uT*.11)-.5);wb=smoothstep(.05,.0,q);u.x+=wb*(h(vec2(y,t+5.))-.35)*.07+smoothstep(.16,.0,q)*.006;}
    vec2 s=vec2(1.8/uRes.x*uRes.x/640.*1.,0.);vec3 a=texture(uTx,u).rgb,b=texture(uTx,u+vec2(.0022,0.)).rgb,d=texture(uTx,u-vec2(.0030,0.)).rgb,e=texture(uTx,u+vec2(.0045,0.)).rgb;float Y=dot(mix(a,(b+d)*.5,.45),vec3(.3,.59,.11));vec3 q=(b+d+e)/3.;q-=dot(q,vec3(.3,.59,.11));c=vec3(Y)+q*1.25;
    c+=(h(vec2(u.x*640.,y+t*7.))-.5)*.075;c*=.93+.07*sin(u.y*uRes.y*3.14159*.5);c=c*.93+.035;c=mix(c,vec3(step(.62,h(vec2(floor(u.x*150.),y+t)))),wb*.42);}
  else c=texture(uTx,u).rgb;
  c+=texture(uBl,u).rgb*uBlo;
  float Y=dot(c,vec3(.3,.59,.11));c=mix(c,c*mix(vec3(.90,.98,1.10),vec3(1.06,.985,.95),smoothstep(.1,.75,Y))+vec3(.012,.0,.020)*(1.-Y),uGr);c=mix(vec3(Y),c,1.+.10*uGr);
  c*=1.-.16*dot(vQ*vec2(.8,.7),vQ*vec2(.8,.7));o=vec4(c+(h(gl_FragCoord.xy)-.5)/255.,1.);}`;
