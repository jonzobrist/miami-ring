
(async () => {
const Phys = (() => {
  const G = 9.80665;
  // Station proportions, scaled gently with radius so small rings are cosy and big ones are landscapes.
  const dims = R => {
    const k = R / 60, W = 44 * k ** 0.73, H = 20 * k ** 0.55, sea = Math.min(.36 * W, 100 + .1 * W), sand = Math.min(sea * .5, 110);
    return { W, H, Hw: Math.max(1.2, 0.06 * H), T: 4 * k ** 0.55, rs: Math.min(1.4 * k ** 0.5, 14), rh: 5 * k ** 0.8, Lh: 0.6 * W, sea, sand, zB: W / 2 - sea };
  };
  // Free flight, exact for any dt. In the non-spinning frame the object just goes straight;
  // we turn that straight line back into ring coordinates.
  // S = distance along the floor (spinward +), h = height above floor, z = along the axis,
  // vs, vh, vz = velocity as seen by someone standing on the ring.
  function fly(o, dt, w, R) {
    const rho = R - o.h, vx = o.vs + w * rho, vy = o.vh;
    const px = vx * dt, py = -rho + vy * dt, r = Math.hypot(px, py), f = Math.atan2(px, -py);
    const c = Math.cos(f), s = Math.sin(f);
    o.vs = vx * c + vy * s - w * r;
    o.vh = -vx * s + vy * c;
    o.S += (f - w * dt) * R;
    o.h = R - r;
    o.z += o.vz * dt;
    return o;
  }
  // Where a ball let go at height h touches down, relative to the point below the hand.
  const dropOffset = (h, w, R) => { if (!w) return 0; const wt = Math.sqrt((R / (R - h)) ** 2 - 1); return R * (Math.atan(wt) - wt); };
  const rimSpeed = (w, R) => w * R;
  const feltOnFloor = (w, R, vs) => (w * R + vs) ** 2 / R;   // m/s², running spinward adds to the spin
  return { G, dims, fly, dropOffset, rimSpeed, feltOnFloor };
})();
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
precision highp float;in vec2 vQ;uniform sampler2D uTx,uBl;uniform vec2 uRes;uniform float uBlo,uGr,uVhs,uT;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 u=vQ*.5+.5;vec3 c;
  if(uVhs>.5){float y=floor(u.y*240.),t=floor(uT*24.),j=(h(vec2(y,t))-.5)*.0016,tr=smoothstep(.06,.0,abs(fract(u.y*1.+uT*.07)-.5)-.0)*(h(vec2(y,t+3.))-.5)*.012;u.x+=j+tr+.0015*sin(u.y*30.+uT*3.);
    vec2 s=vec2(1.8/uRes.x*uRes.x/640.*1.,0.);vec3 a=texture(uTx,u).rgb,b=texture(uTx,u+vec2(.0022,0.)).rgb,d=texture(uTx,u-vec2(.0030,0.)).rgb,e=texture(uTx,u+vec2(.0045,0.)).rgb;float Y=dot(mix(a,(b+d)*.5,.45),vec3(.3,.59,.11));vec3 q=(b+d+e)/3.;q-=dot(q,vec3(.3,.59,.11));c=vec3(Y)+q*1.25;
    c+=(h(vec2(u.x*640.,y+t*7.))-.5)*.075;c*=.93+.07*sin(u.y*uRes.y*3.14159*.5);c=c*.93+.035;}
  else c=texture(uTx,u).rgb;
  c+=texture(uBl,u).rgb*uBlo;
  float Y=dot(c,vec3(.3,.59,.11));c=mix(c,c*mix(vec3(.90,.98,1.10),vec3(1.06,.985,.95),smoothstep(.1,.75,Y))+vec3(.012,.0,.020)*(1.-Y),uGr);c=mix(vec3(Y),c,1.+.10*uGr);
  c*=1.-.16*dot(vQ*vec2(.8,.7),vQ*vec2(.8,.7));o=vec4(c+(h(gl_FragCoord.xy)-.5)/255.,1.);}`;
// ---------- small helpers ----------
const $ = id => document.getElementById(id), TAU = Math.PI * 2, { G, dims, fly, dropOffset } = Phys;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, fr = v => v - Math.floor(v);
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapTo = (v, n) => v - n * Math.floor(v / n + .5);
const hs = (x, y, k) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(k, 1103515245)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;

// ---------- the map of Miami ----------
// Metres north along the beach (m) and metres inland from the city's seaward edge (d).
const MAP = await (async () => { const s = atob($('map').textContent.trim()), a = Uint8Array.from(s, c => c.charCodeAt(0)); $('map').remove(); return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).json(); })();
const LT = 13800, DT = 6700, HEART = 2920; // HEART: Ocean Drive at 8th Street, where every ring starts
const dec = (a, i) => { const p = []; let x = 0, y = 0; for (; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; p.push([x / 10, y / 10]); } return p; };
const segD = (px, py, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = clamp(((px - a[0]) * x + (py - a[1]) * y) / (x * x + y * y || 1), 0, 1); return Math.hypot(px - a[0] - x * t, py - a[1] - y * t); };
const BLD = MAP.b.map((a, i) => { const p = dec(a, 2), S = p.map(q => q[0]), D = p.map(q => q[1]); return { h: a[0] / 10, st: a[1], p, s0: Math.min(...S), s1: Math.max(...S), d0: Math.min(...D), d1: Math.max(...D), g: hs(i, Math.round(p[0][0]), 3) }; });
const ROAD = MAP.r.map(a => { const p = dec(a, 3), L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { hw: a[0] / 10, fl: a[1], name: MAP.n[a[2]], p, L, len: L[L.length - 1] }; });
const gridKey = (i, j) => (i + 64) * 1024 + j + 64, bGrid = new Map(), rGrid = new Map(), BC = 40, RC = 60;
const put = (g, k, v) => { const a = g.get(k); a ? a.push(v) : g.set(k, [v]); };
BLD.forEach((b, n) => { for (let i = Math.floor((b.s0 - 1) / BC); i <= Math.floor((b.s1 + 1) / BC); i++) for (let j = Math.floor((b.d0 - 1) / BC); j <= Math.floor((b.d1 + 1) / BC); j++) put(bGrid, gridKey(i, j), n); });
ROAD.forEach((r, n) => { for (let k = 0; k < r.p.length - 1; k++) { const [a, b] = [r.p[k], r.p[k + 1]], m = 16; for (let i = Math.floor((Math.min(a[0], b[0]) - m) / RC); i <= Math.floor((Math.max(a[0], b[0]) + m) / RC); i++) for (let j = Math.floor((Math.min(a[1], b[1]) - m) / RC); j <= Math.floor((Math.max(a[1], b[1]) + m) / RC); j++) { const x0 = i * RC, y0 = j * RC; if (segD(x0 + RC / 2, y0 + RC / 2, a, b) < RC * .72 + m) put(rGrid, gridKey(i, j), [n, k]); } } });
const inPoly = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
function bAt(m, d, r) { const l = bGrid.get(gridKey(Math.floor(m / BC), Math.floor(d / BC))); if (l) for (const n of l) { const b = BLD[n]; if (m < b.s0 - r || m > b.s1 + r || d < b.d0 - r || d > b.d1 + r) continue; if (inPoly(b.p, m, d)) return b; if (r > 0) for (let i = 0, j = b.p.length - 1; i < b.p.length; j = i++) if (segD(m, d, b.p[i], b.p[j]) < r) return b; } return null; }
// distance in from the nearest kerb: positive on the road
function roadIn(m, d, not) { let v = -99; const l = rGrid.get(gridKey(Math.floor(m / RC), Math.floor(d / RC))); if (l) for (const [n, k] of l) { if (n === not) continue; const r = ROAD[n], e = r.hw - segD(m, d, r.p[k], r.p[k + 1]); if (e > v) v = e; } return v; }
function roadsNear(m, d) { const o = new Map(); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const l = rGrid.get(gridKey(Math.floor(m / RC) + i, Math.floor(d / RC) + j)); if (l) for (const [n, k] of l) { const r = ROAD[n]; if (!r.name) continue; const e = segD(m, d, r.p[k], r.p[k + 1]); if (!(o.get(r.name) < e)) o.set(r.name, e); } } return [...o].sort((a, b) => a[1] - b[1]); }
const roadAt = (r, l) => { let k = r.k || 0; if (r.L[k] > l) k = 0; while (k < r.L.length - 2 && r.L[k + 1] < l) k++; r.k = k; const a = r.p[k], b = r.p[k + 1], t = (l - r.L[k]) / (r.L[k + 1] - r.L[k] || 1), x = b[0] - a[0], y = b[1] - a[1], n = Math.hypot(x, y) || 1; return [a[0] + x * t, a[1] + y * t, x / n, y / n]; };
// Ocean Drive's centre line, one sample every 10 m, for the cruise and its traffic
const OD = (() => { const o = []; for (let m = 0; m <= LT; m += 10) { let best = null; if (m < MAP.o - 15) for (const r of ROAD) if (r.name === 'Ocean Drive') for (let k = 0; k < r.p.length - 1; k++) { const [a, b] = [r.p[k], r.p[k + 1]]; if ((a[0] - m) * (b[0] - m) <= 0 && a[0] !== b[0]) { const d = a[1] + (b[1] - a[1]) * (m - a[0]) / (b[0] - a[0]); if (best === null || Math.abs(d - 10) < Math.abs(best - 10)) best = d; } } o.push(best); } let last = 10; for (let i = 0; i < o.length; i++) if (o[i] === null) o[i] = last; else last = o[i]; const f = o.findIndex((v, i) => v !== 10); return o.map((_, i) => { let a = 0, n = 0; for (let k = -3; k <= 3; k++) { const v = o[clamp(i + k, 0, o.length - 1)]; a += v; n++; } return a / n; }); })();
const odAt = m => { const x = clamp(m / 10, 0, OD.length - 1.01), i = Math.floor(x); return mix(OD[i], OD[i + 1], x - i); };

// ---------- station state ----------
const DMIN = 120, DMAX = 2e6, SPOKES = 6;
const st = { D: 450, x: 1, view: 'foot', mood: 'sunset', lk: [0, 1, 0], ear: false, still: calm, vhs: false, throwV: 12 };
const me = { S: 0, h: 0, z: 0, vs: 0, vh: 0, vz: 0, air: false, yaw: .1, pitch: .1 };
const car = { v: 0, hd: 0, cruise: true, steer: 0, look: 0, lookP: 0 };
const orb = { az: 0, el: .40, d: 2.6 };
let R, w, C, dm, K = [], P, N, M0, SA, geoDirty = true, instDirty = true, spin = 0, time = 0;
function setRing() {
  R = st.D / 2; C = TAU * R; w = st.x * Math.sqrt(G / R); dm = dims(R);
  K = [clamp(2.2 * dm.W, 60, 14000), clamp(.5 * dm.W, 24, 90), 5, .7].map(l => { const n = Math.max(3, Math.round(C / l)); return { N: n, l: C / n }; });
  // small rings wrap one stretch of the beach; once a ring is longer than the map, the map repeats
  N = Math.max(1, Math.ceil(C / LT - 1e-9)); P = C / N; M0 = N > 1 ? 0 : clamp(HEART - P / 2, 0, LT - P); SA = HEART - M0; geoDirty = instDirty = true;
}
const mapOf = S => { const U = S + SA, c = Math.floor(U / P); return { m: M0 + U - c * P, c }; };
const dOf = z => dm.zB - z, zOf = d => dm.zB - d;
const roofAt = z => dm.Hw + (dm.H - dm.Hw) * Math.pow(Math.max(0, 1 - (2 * z / dm.W) ** 2), .35);
const spokeZ = () => dm.zB + dm.sand * .62;
const spokeNear = (S, z, m) => Math.abs(wrapTo(S, C / SPOKES)) < dm.rs * 1.5 + m && Math.abs(z - spokeZ()) < dm.rs * 1.5 + m;

// ---------- WebGL ----------
const cv = $('c'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { $('nogl').hidden = false; $('boot').hidden = true; throw new Error('WebGL2 is not available'); }
function prog(vs, fs, attrs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { const e = gl.getShaderInfoLog(h), n = +(e.match(/0:(\d+)/) || [])[1] || 1; throw new Error(e.slice(0, 400) + '\n' + s.split('\n').slice(n - 1, n).join('\n').slice(0, 300)); } gl.attachShader(p, h); }
  attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const q = gl.getActiveUniform(p, i), n = q.name.replace('[0]', ''); u[n] = [gl.getUniformLocation(p, q.name), q.type]; }
  return { p, u };
}
const SET = { [gl.FLOAT]: (l, v) => gl.uniform1f(l, v), [gl.FLOAT_VEC2]: (l, v) => gl.uniform2fv(l, v), [gl.FLOAT_VEC3]: (l, v) => gl.uniform3fv(l, v), [gl.FLOAT_VEC4]: (l, v) => gl.uniform4fv(l, v), [gl.FLOAT_MAT3]: (l, v) => gl.uniformMatrix3fv(l, false, v), [gl.FLOAT_MAT4]: (l, v) => gl.uniformMatrix4fv(l, false, v), [gl.INT_VEC2]: (l, v) => gl.uniform2iv(l, v), [gl.SAMPLER_2D]: (l, v) => gl.uniform1i(l, v) };
let UN = {};
function use(Q, extra) { gl.useProgram(Q.p); for (const n in Q.u) { const v = extra && n in extra ? extra[n] : UN[n]; if (v !== undefined) SET[Q.u[n][1]](Q.u[n][0], v); } }
function vao(parts, idx, first = 0) { const a = gl.createVertexArray(); gl.bindVertexArray(a); for (const [b, stride, at, inst] of parts) { gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const [l, n, o] of at) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride * 4, (o + (inst ? first * stride : 0)) * 4); if (inst) gl.vertexAttribDivisor(l, 1); } } if (idx) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx); gl.bindVertexArray(null); return a; }
const buf = (d, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (d) gl.bufferData(gl.ARRAY_BUFFER, d, u); return b; };
const fill = (b, d) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); };
// textures live on fixed units: 0 planet, 1-4 map, 5 neon names, 6 ship name, 7 scratch, 8 scratch
function tex(unit, a, b, { levels = 1, min = gl.LINEAR, wrapS = gl.CLAMP_TO_EDGE } = {}) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, a, b); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrapS], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return { t, unit, a, b, levels }; }
const target = (T, level = 0) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.t, level); return f; };
const bind = (unit, T) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, T.t); };

const PA = ['aP', 'aN', 'aC', 'aM', 'iA', 'iB', 'iC'];
const PR = {
  sky: prog(SKY_VS, SKY_FS, ['aP']), ground: prog(SHEET_VS, GROUND_FS, ['aQ', 'aN']), cloud: prog(SHEET_VS, CLOUD_FS, ['aQ', 'aN']), glass: prog(SHEET_VS, GLASS_FS, ['aQ', 'aN']), hull: prog(SHEET_VS, HULL_FS, ['aQ', 'aN']),
  spoke: prog(SPOKE_VS, SPOKE_FS, ['aP', 'iS']), wall: prog(wallVS(0), WALL_FS, ['aP', 'iA', 'iB', 'iC']), wallS: prog(wallVS(1), SHADOW_FS, ['aP', 'iA', 'iB', 'iC']), roof: prog(roofVS(0), ROOF_FS, ['aP', 'iA', 'iB', 'iC']), roofS: prog(roofVS(1), SHADOW_FS, ['aP', 'iA', 'iB', 'iC']),
  palm: prog(palmVS(0), PALM_FS, ['aP', 'aN', 'aU', 'iA', 'iW']), palmS: prog(palmVS(1), SHADOW_FS, ['aP', 'aN', 'aU', 'iA', 'iW']), tree: prog(treeVS(0), TREE_FS, ['aP', 'aN', 'iA', 'iW']), treeS: prog(treeVS(1), SHADOW_FS, ['aP', 'aN', 'iA', 'iW']),
  prop: prog(propVS(0), PROP_FS, PA), propS: prog(propVS(1), SHADOW_FS, PA), sign: prog(SIGN_VS, SIGN_FS, ['aP', 'iA', 'iB']), rib: prog(RIB_VS, RIB_FS, ['aP', 'aC']), dot: prog(DOT_VS, DOT_FS, ['aP']),
  seg: prog(SEG_VS, SEG_FS, ['aP', 'iA', 'iB']), poly: prog(POLY_VS, POLY_FS, ['aP', 'aC']), join: prog(SKY_VS, JOIN_FS, ['aP']), down: prog(SKY_VS, DOWN_FS, ['aP']), up: prog(SKY_VS, UP_FS, ['aP']), film: prog(SKY_VS, FILM_FS, ['aP'])
};
const skyVAO = vao([[buf(new Float32Array([-1, -1, 3, -1, -1, 3])), 2, [[0, 2, 0]]]]), full = () => { gl.bindVertexArray(skyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); };
const quadB = buf(new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1]));
{ // paint the planet once
  const T = tex(0, 2048, 1024, { wrapS: gl.REPEAT }), f = target(T), Q = prog(SKY_VS, PLANET_FS, ['aP']); gl.viewport(0, 0, 2048, 1024); gl.useProgram(Q.p); full(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f);
}

// ---------- buildings: walls and roofs, grouped into blocks so distant ones can be skipped ----------
const area2 = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a; };
function ears(p) { // cut a footprint into triangles
  const n = p.length, V = [...Array(n).keys()], o = []; if (area2(p) < 0) V.reverse(); const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = n * n; V.length > 3 && guard-- > 0;) { let cut = false; for (let i = 0; i < V.length; i++) { const a = p[V[(i + V.length - 1) % V.length]], b = p[V[i]], c = p[V[(i + 1) % V.length]]; if (cr(a, b, c) <= 1e-9) continue; let ok = true; for (const k of V) { const q = p[k]; if (q === a || q === b || q === c) continue; if (cr(a, b, q) >= 0 && cr(b, c, q) >= 0 && cr(c, a, q) >= 0) { ok = false; break; } } if (!ok) continue; o.push([a, b, c]); V.splice(i, 1); cut = true; break; } if (!cut) V.splice(0, 1); }
  if (V.length === 3) o.push(V.map(k => p[k])); return o;
}
const wallQ = buf(new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1])), roofQ = buf(new Float32Array([0, 1, 2])); let GRP = [], roofPaint;
{
  const by = new Map(); BLD.forEach(b => { const tall = b.h > 40, k = tall ? 'T' + Math.floor(b.s0 / 900) : Math.floor(b.s0 / 200) + '_' + Math.floor(b.d0 / 260); let q = by.get(k); if (!q) by.set(k, q = { tall, b: [], s0: 1e9, s1: -1e9, d0: 1e9, d1: -1e9, h: 0 }); q.b.push(b); q.s0 = Math.min(q.s0, b.s0); q.s1 = Math.max(q.s1, b.s1); q.d0 = Math.min(q.d0, b.d0); q.d1 = Math.max(q.d1, b.d1); q.h = Math.max(q.h, b.h); });
  const Wv = [], Rv = [], Pv = [], rc = (s, g) => { g = fr(g * 17); return s === 3 ? (g < .5 ? [.50, .21, .12] : g < .7 ? [.62, .60, .56] : [.44, .31, .22]) : g < .55 ? [.62, .61, .58] : g < .8 ? [.48, .46, .43] : [.56, .50, .42]; };
  for (const q of by.values()) { q.w0 = Wv.length / 9; q.r0 = Rv.length / 11; for (const b of q.b) { for (let i = 0; i < b.p.length; i++) { const a = b.p[i], c = b.p[(i + 1) % b.p.length]; Wv.push(a[0], a[1], c[0], c[1], b.h, b.st, b.g, b.d0, b.s0); } const col = rc(b.st, b.g); for (const [x, y, z] of ears(b.p)) { Rv.push(...x, ...y, ...z, b.h, b.st, b.g, b.d0, b.s0); for (const v of [x, y, z]) Pv.push(v[0], v[1], ...col, 1); } } q.nw = Wv.length / 9 - q.w0; q.nr = Rv.length / 11 - q.r0; delete q.b; }
  const wb = buf(new Float32Array(Wv)), rb = buf(new Float32Array(Rv));
  for (const q of by.values()) { q.wv = vao([[wallQ, 2, [[0, 2, 0]]], [wb, 9, [[1, 4, 0], [2, 4, 4], [3, 1, 8]], 1]], null, q.w0); q.rv = vao([[roofQ, 1, [[0, 1, 0]]], [rb, 11, [[1, 4, 0], [2, 4, 4], [3, 3, 8]], 1]], null, q.r0); }
  GRP = [...by.values()]; roofPaint = { n: Pv.length / 6, v: vao([[buf(new Float32Array(Pv)), 6, [[0, 2, 0], [1, 4, 2]]]]) };
}

// ---------- painting the map: shore, kerbs, parks and roofs, once for everywhere and again finely round the camera ----------
const LAND = MAP.l.map(a => dec(a, 0)), WATER = MAP.w.map(a => dec(a, 0)), GREEN = MAP.g.map(a => dec(a, 1)), MAPT = {};
{
  const segs = [], rs = []; for (const p of [...LAND, ...WATER]) for (let i = 0, j = p.length - 1; i < p.length; j = i++) segs.push(...p[j], ...p[i], 0, 0); for (const r of ROAD) for (let i = 0; i < r.p.length - 1; i++) rs.push(...r.p[i], ...r.p[i + 1], r.hw, 0);
  const sv = a => ({ n: a.length / 6, v: vao([[quadB, 2, [[0, 2, 0]]], [buf(new Float32Array(a)), 6, [[1, 4, 0], [2, 2, 4]], 1]]) }), fan = L => { const o = []; for (const p of L) { const s = area2(p) < 0 ? p.slice().reverse() : p; for (let i = 1; i < s.length - 1; i++) o.push(...s[0], ...s[i], ...s[i + 1]); } return { n: o.length / 2, v: vao([[buf(new Float32Array(o)), 2, [[0, 2, 0]]]]) }; };
  Object.assign(MAPT, { shore: sv(segs), roads: sv(rs), land: fan(LAND), water: fan(WATER), green: fan(GREEN), big: vao([[buf(new Float32Array([-1e5, -1e5, 3e5, -1e5, -1e5, 3e5])), 2, [[0, 2, 0]]]]) });
}
function mapPair(ud, uc, a, b, rep) { const l = Math.floor(Math.log2(Math.max(a, b))) + 1, o = { levels: l, min: gl.LINEAR_MIPMAP_LINEAR, wrapS: rep ? gl.REPEAT : gl.CLAMP_TO_EDGE }, D = tex(ud, a, b, o), Cc = tex(uc, a, b, o); return { a, b, D, C: Cc, fD: target(D), fC: target(Cc) }; }
function scratch(a, b) { const A = tex(7, a, b, { min: gl.NEAREST }), M = tex(8, a, b, { min: gl.NEAREST }), fA = target(A), fM = target(M), r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, a, b); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, r); return { A, M, fA, fM, free() { gl.deleteFramebuffer(fA); gl.deleteFramebuffer(fM); gl.deleteTexture(A.t); gl.deleteTexture(M.t); gl.deleteRenderbuffer(r); } }; }
function bake(T, X, x, y, ww, hh) {
  const e = { uBox: [x, y, 1 / ww, 1 / hh] }; gl.viewport(0, 0, T.a, T.b); gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST); gl.clearColor(0, 0, 0, 0); gl.depthMask(false);
  gl.bindFramebuffer(gl.FRAMEBUFFER, X.fA); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
  use(PR.seg, { ...e, uPad: 32 }); gl.colorMask(true, false, false, false); gl.bindVertexArray(MAPT.shore.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, MAPT.shore.n); use(PR.seg, { ...e, uPad: 16 }); gl.colorMask(false, true, false, true); gl.bindVertexArray(MAPT.roads.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, MAPT.roads.n); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
  gl.colorMask(true, true, true, true); gl.bindFramebuffer(gl.FRAMEBUFFER, X.fM); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.STENCIL_TEST); use(PR.poly, e); gl.vertexAttrib4f(1, 1, 1, 1, 1); gl.stencilMask(255);
  for (const [k, m] of [['land', [1, 0, 0]], ['water', [0, 1, 0]], ['green', [0, 0, 1]]]) { gl.clearStencil(0); gl.clear(gl.STENCIL_BUFFER_BIT); gl.colorMask(false, false, false, false); gl.stencilFunc(gl.ALWAYS, 0, 255); gl.stencilOpSeparate(gl.FRONT, gl.KEEP, gl.KEEP, gl.INCR_WRAP); gl.stencilOpSeparate(gl.BACK, gl.KEEP, gl.KEEP, gl.DECR_WRAP); gl.bindVertexArray(MAPT[k].v); gl.drawArrays(gl.TRIANGLES, 0, MAPT[k].n); gl.colorMask(...m.map(Boolean), false); gl.stencilFunc(gl.NOTEQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.bindVertexArray(MAPT.big); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.disable(gl.STENCIL_TEST); gl.colorMask(true, true, true, true); gl.bindFramebuffer(gl.FRAMEBUFFER, T.fD); bind(7, X.A); bind(8, X.M); use(PR.join, { uA1: 7, uA2: 8 }); full();
  gl.bindFramebuffer(gl.FRAMEBUFFER, T.fC); gl.clear(gl.COLOR_BUFFER_BIT); use(PR.poly, e); gl.bindVertexArray(roofPaint.v); gl.drawArrays(gl.TRIANGLES, 0, roofPaint.n);
  for (const q of [T.D, T.C]) { bind(q.unit, q); gl.generateMipmap(gl.TEXTURE_2D); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.depthMask(true);
}
const big = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), touch ? 2048 : 4096), farT = mapPair(1, 2, big, big / 2, true), nearT = mapPair(3, 4, touch ? 1536 : 3072, touch ? 768 : 1536), NW = { x: 0, y: 0, w: touch ? 620 : 920, h: touch ? 310 : 460, ok: false }; let landA, LA, LB;
{ const X = scratch(farT.a, farT.b); bake(farT, X, 0, 0, LT, DT); X.free(); const lv = big > 2048 ? 1 : 0, f = target(farT.D, lv); LA = farT.a >> lv; LB = farT.b >> lv; landA = new Uint8Array(LA * LB * 4); gl.readPixels(0, 0, LA, LB, gl.RGBA, gl.UNSIGNED_BYTE, landA); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); }
const nearX = scratch(nearT.a, nearT.b);
function nearMap(m, d) { const y = clamp(d - NW.h * .5, 0, Math.max(0, DT - NW.h)); if (NW.ok && Math.abs(m - NW.x - NW.w / 2) < NW.w * .22 && Math.abs(y - NW.y) < NW.h * .2) return; NW.x = m - NW.w / 2; NW.y = y; NW.ok = true; bake(nearT, nearX, NW.x, NW.y, NW.w, NW.h); }
// metres in from the nearest shore: negative over water
function shore(m, d) { if (d <= 0) return dm.sand + d; if (d >= DT) return 32; const x = clamp(m / LT * LA - .5, 0, LA - 1.01), y = clamp(d / DT * LB - .5, 0, LB - 1.01), i = Math.floor(x), j = Math.floor(y), g = (a, b) => landA[(b * LA + a) * 4], u = x - i, v = y - j; return (mix(mix(g(i, j), g(i + 1, j), u), mix(g(i, j + 1), g(i + 1, j + 1), u), v) / 255 - .5) * 64; }
const dry = (m, d) => shore(m, d) > -.5 || d > 0 && roadIn(m, d) > -2.5;

// ---------- meshes ----------
const sheetB = buf(), sheetI = gl.createBuffer(), sheetV = vao([[sheetB, 6, [[0, 3, 0], [1, 3, 3]]]], sheetI); let sheets = {};
function buildSheets() {
  const a = [0]; let t = 0; while (t < Math.PI) { const d = 2 * R * Math.sin(t / 2); t = Math.min(Math.PI, t + Math.min(Math.sqrt(8 * R * (.002 + d * 1.6e-4)) / R, .05)); a.push(t); }
  const ang = [...a.slice(1).reverse().map(v => -v), ...a], n = ang.length, { W, H, Hw, T, rh, Lh } = dm, h2 = W / 2, tk = T * .5, seg = (p, q, m, nh, nz) => { const o = [], L = Math.hypot(p[0] - q[0], p[1] - q[1]); for (let i = 0; i <= m; i++) o.push([mix(p[0], q[0], i / m), mix(p[1], q[1], i / m), L * i / m, nh, nz]); return o; };
  const can = []; let u = 0, ph, pz; for (let i = 0; i <= 28; i++) { const f = Math.PI * i / 28, z = -h2 * Math.cos(f), h = Hw + (H - Hw) * Math.pow(Math.sin(f) + 1e-9, .7); if (i) u += Math.hypot(h - ph, z - pz); can.push([h, z, u, 0, 0]); ph = h; pz = z; }
  can.forEach((p, i) => { const q = can[Math.max(0, i - 1)], r = can[Math.min(28, i + 1)], dh = r[0] - q[0], dz = r[1] - q[1], l = Math.hypot(dh, dz); p[3] = dz / l; p[4] = -dh / l; }); sheets.panel = 6 / u;
  const top = R - rh, e0 = -Lh * 1.9, e1 = -W * 1.45, e2 = -W * 1.75, def = { ground: [seg([0, -h2], [0, h2], 10, 1, 0)], canopy: [can], hull: [seg([0, -h2], [Hw, -h2], 1, 0, 1), seg([Hw, -h2], [Hw, -h2 - tk], 1, 1, 0), seg([Hw, -h2 - tk], [-T, -h2 - tk], 2, 0, -1), seg([-T, -h2 - tk], [-T, h2 + tk], 12, -1, 0), seg([-T, h2 + tk], [Hw, h2 + tk], 2, 0, 1), seg([Hw, h2 + tk], [Hw, h2], 1, 1, 0), seg([Hw, h2], [0, h2], 1, 0, -1), ...[-1, 1].flatMap(s => [seg([top, s * Lh], [R - rh * .38, s * Lh], 1, 0, s), seg([top, s * Lh], [top - rh * .12, s * Lh], 1, 0, s), seg([top - rh * .12, s * Lh], [top - rh * .12, s * Lh * .86], 1, -1, 0), seg([R - rh * .38, s * Lh], [R - rh * .38, s * Lh * 1.9], 3, -1, 0), seg([R - rh * .38, s * Lh * 1.9], [R, s * Lh * 1.9], 1, 0, s)]),
      seg([R - rh * .26, e0], [R - rh * .26, e1], 2, -1, 0), seg([R - rh * .3, e1], [R - rh * .95, e2], 4, -.8, .6), seg([R - rh * .9, e2 * .995], [R, e2 * .97], 1, 0, -1)], hub: [seg([top, -Lh], [top, Lh], 8, -1, 0)] };
  const V = [], I = []; let base = 0;
  for (const k in def) { const start = I.length; for (const L of def[k]) { const m = L.length; for (const g of ang) for (const p of L) V.push(g * R, p[0], p[1], p[2], p[3], p[4]);
      const order = [...Array(n - 1).keys()].sort((x, y) => Math.abs(ang[y] + ang[y + 1]) - Math.abs(ang[x] + ang[x + 1]));
      for (const i of order) for (let j = 0; j < m - 1; j++) { const q = base + i * m + j; I.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); } base += n * m; } sheets[k] = [start, I.length - start]; }
  fill(sheetB, new Float32Array(V)); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sheetI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I), gl.DYNAMIC_DRAW);
}
const spB = [], N1 = 20; for (let i = 0; i < N1; i++) for (const [p, q] of [[0, .24], [.24, .4], [.4, 1]]) { const a = i / N1 * TAU, b = (i + 1) / N1 * TAU; spB.push(a, p, b, p, a, q, b, p, b, q, a, q); }
const spI = buf(), spV = vao([[buf(new Float32Array(spB)), 2, [[0, 2, 0]]], [spI, 4, [[1, 4, 0]], 1]]);
// shade trees
function ico(sub) {
  const t = (1 + Math.sqrt(5)) / 2; let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => v.map(x => x / Math.hypot(1, t))), F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let s = 0; s < sub; s++) { const m = {}, mid = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (!(k in m)) { const p = V[a].map((x, i) => x + V[b][i]), l = Math.hypot(...p); m[k] = V.push(p.map(x => x / l)) - 1; } return m[k]; }; F = F.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); } return { V, F };
}
const blob = (sub, cx, cy, cz, r, bump) => { const { V, F } = ico(sub), Q = V.map((v, i) => { const k = r * (1 + bump * (hs(i, 7, 5) - .5)); return [v[0] * k + cx, v[1] * k + cy, v[2] * k + cz]; }), o = []; for (const f of F) for (const i of f) o.push(...Q[i], 0, ...V[i]); return o; };
const trunk = n => { const o = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = [Math.cos(a), Math.sin(a)], q = [Math.cos(b), Math.sin(b)], v = (c, y) => o.push(c[0], y, c[1], 1, c[0], 0, c[1]); v(p, 0); v(q, 0); v(p, 1); v(q, 0); v(q, 1); v(p, 1); } return o; };
// palms: a ringed trunk and arching fronds, folded along the spine
function palm(sides, rings, fronds, cuts) {
  const o = []; for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) { const a = i / sides * TAU, b = (i + 1) / sides * TAU, y0 = j / rings, y1 = (j + 1) / rings, v = (t, y) => o.push(Math.cos(t), y, Math.sin(t), Math.cos(t), 0, Math.sin(t), y, 0, 1); v(a, y0); v(b, y0); v(a, y1); v(b, y0); v(b, y1); v(a, y1); }
  for (let f = 0; f < fronds; f++) { const a = f * 2.39996, e = 1.15 - 1.55 * (f / fronds) ** .8, L = .82 + .26 * hs(f, 1, 8), c = Math.cos(a), s = Math.sin(a), at = (u, v) => { const r = L * u * (1 - .22 * u * Math.max(e, 0)), y = u * e * .78 - u * u * (.62 + .30 * e), wd = .21 * Math.pow(Math.sin(Math.PI * Math.min(1, u * .93 + .07)), .6) * v, dr = -.55 * Math.abs(wd); return [c * r - s * wd, y + dr, s * r + c * wd]; }, nrm = (u, v) => { const k = -(e * .78 - 2 * u * (.62 + .30 * e)); return [c * k * .8 - s * v * .5, 1, s * k * .8 + c * v * .5]; };
    for (let j = 0; j < cuts; j++) for (const sd of [-1, 1]) { const u0 = j / cuts, u1 = (j + 1) / cuts, v = (u, k) => o.push(...at(u, k), ...nrm(u, k), u, k, 0); v(u0, 0); v(u0, sd); v(u1, 0); v(u0, sd); v(u1, sd); v(u1, 0); } }
  return new Float32Array(o);
}
const plants = (() => { const set = () => { const mk = (m, i, k) => k ? { n: m.length / 9, i, c: 0, kind: 'palm', v: vao([[buf(m), 9, [[0, 3, 0], [1, 3, 3], [2, 3, 6]]], [i, 5, [[3, 4, 0], [4, 1, 4]], 1]]) } : { n: m.length / 7, i, c: 0, kind: 'tree', v: vao([[buf(m), 7, [[0, 4, 0], [1, 3, 4]]], [i, 5, [[2, 4, 0], [3, 1, 4]], 1]]) }; const T = [new Float32Array([...blob(2, 0, .05, 0, .86, .34), ...blob(1, .5, -.35, .25, .52, .3), ...blob(1, -.45, -.25, -.35, .55, .3), ...trunk(6)]), new Float32Array([...blob(1, 0, 0, 0, 1, .3), ...trunk(3)]), new Float32Array(blob(0, 0, 0, 0, 1.06, .16))]; return [mk(palm(8, 6, 18, 5), buf(), 1), mk(palm(5, 3, 12, 3), buf(), 1), mk(palm(3, 1, 8, 2), buf(), 1), mk(T[0], buf()), mk(T[1], buf()), mk(T[2], buf())]; }; return [{ j: 0, s: set() }, { j: 1, s: set() }]; })();

// ---------- props ----------
// each vertex: position, normal, colour, [leg swing or stay-put, finish]. Finish: 0 plain, 1 takes the item's colour, 2 lamp glass, 3 neon, 4 gloss, 5 gloss in the item's colour
const V11 = (o, p, n, c, m) => o.push(...p, ...n, ...c, ...m), sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const quad = (o, a, b, c, d, col, m) => { const u = sub3(b, a), v = sub3(d, a), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, q = n.map(x => x / l); for (const p of [a, b, c, a, c, d]) V11(o, p, q, col, m); };
const box = (x0, y0, z0, x1, y1, z1, col, m = [99, 0], tx = 0, tz = 0) => { const o = [], b = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], t = [[x0 + tx, y1, z0 + tz], [x1 - tx, y1, z0 + tz], [x1 - tx, y1, z1 - tz], [x0 + tx, y1, z1 - tz]]; quad(o, t[3], t[2], t[1], t[0], col, m); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(o, b[i], t[i], t[j], b[j], col, m); } return o; };
// loft: sections along x, each a ring of [y, z] points
const loft = (secs, col, m = [99, 0], caps = true) => { const o = [], pt = (s, i) => [s[0], s[1][i][0], s[1][i][1]]; for (let k = 0; k < secs.length - 1; k++) { const a = secs[k], b = secs[k + 1], n = a[1].length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad(o, pt(a, i), pt(a, j), pt(b, j), pt(b, i), col, m); } } if (caps) for (const [s, f] of [[secs[0], 1], [secs[secs.length - 1], 0]]) for (let i = 1; i < s[1].length - 1; i++) { const q = [pt(s, 0), pt(s, f ? i + 1 : i), pt(s, f ? i : i + 1)]; for (const p of q) V11(o, p, [f ? -1 : 1, 0, 0], col, m); } return o; };
function lathe(prof, sides, col, { m = [99, 0], at = [0, 0, 0], ax = 'y' } = {}) { const o = []; for (let j = 0; j < prof.length - 1; j++) { const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / l, ny = (r0 - r1) / l; for (let i = 0; i < sides; i++) { const a = i / sides * TAU, b = (i + 1) / sides * TAU, v = (r, y, t) => { const p = [r * Math.cos(t), y, r * Math.sin(t)], n = [nr * Math.cos(t), ny, nr * Math.sin(t)]; if (ax === 'z') { p.splice(0, 3, p[0], p[2], p[1]); n.splice(0, 3, n[0], n[2], n[1]); } V11(o, [p[0] + at[0], p[1] + at[1], p[2] + at[2]], n, col, m); }; v(r0, y0, a); v(r0, y0, b); v(r1, y1, a); v(r0, y0, b); v(r1, y1, b); v(r1, y1, a); } } return o; }
const ball = (r, y, n = 7, sq = 1) => Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * i / n; return [r * Math.cos(a), y + r * sq * Math.sin(a)]; });
const skin = [.42, .26, .18], dark = [.05, .05, .07], linen = [.72, .68, .60], chrome = [.62, .62, .64], glassC = [.03, .05, .06], PINK = [1, .10, .48], AQUA = [.05, .95, .88];
const body = S => S.map(([x, yb, ym, yt, hw, tw]) => [x, [[yb, -hw * .93], [ym, -hw], [yt, -tw], [yt, tw], [ym, hw], [yb, hw * .93]]]);
const wheels = (x0, x1, z, r) => [x0, x1].flatMap(x => [-1, 1].flatMap(s => [...lathe([[0, -.11], [r, -.11], [r, .11], [0, .11]], 14, [.03, .03, .035], { ax: 'z', at: [x, r, s * z], m: [99, 0] }), ...lathe([[0, -.115], [r * .62, -.115]], 5, chrome, { ax: 'z', at: [x, r, s * z], m: [99, 4] }), ...lathe([[r * .62, .115], [0, .115]], 5, chrome, { ax: 'z', at: [x, r, s * z], m: [99, 4] })]));
const lights = (xb, xf, y, z) => [...[-1, 1].flatMap(s => box(xf - .03, y - .05, s * z - .16, xf + .01, y + .05, s * z + .16, [1, .88, .66], [99, 3])), ...box(xb - .02, y + .10, -z - .18, xb + .03, y + .20, z + .18, [1, .04, .05], [99, 3])];
const person = (x, y, z, c) => [...lathe([[.17, 0], [.21, .28], [.17, .46], [.06, .50], [.055, .55]], 8, c, { at: [x, y, z], m: [99, 1] }), ...lathe(ball(.115, .64), 8, skin, { at: [x, y, z] }), ...lathe([[.122, .63], [.126, .71], [.08, .775], [0, .785]], 8, [.05, .035, .025], { at: [x, y, z] })];
const PM = {
  person: [...[-1, 1].flatMap(s => [...lathe([[.055, 0], [.075, .45], [.095, .88]], 8, linen, { m: [s * .9, 0], at: [0, 0, s * .095] }), ...lathe([[.045, .78], [.055, 1.1], [.068, 1.42]], 7, skin, { m: [-s * 1.42, 1], at: [0, 0, s * .245] })]), ...lathe([[.15, .80], [.17, 1.0], [.20, 1.3], [.16, 1.43], [.06, 1.47], [.055, 1.52]], 10, skin, { m: [0, 1] }), ...lathe(ball(.112, 1.62), 10, skin, { m: [0, 0] }), ...lathe([[.122, 1.60], [.128, 1.68], [.08, 1.75], [0, 1.76]], 10, [.05, .035, .025], { m: [0, 0] })],
  lamp: [...lathe([[.13, 0], [.08, .35], [.055, 3.7]], 8, [.62, .66, .64]), ...lathe(ball(.23, 3.92), 12, [1, 1, 1], { m: [99, 2] })],
  ride: [...loft(body([[-2.18, .40, .58, .70, .84, .74], [-1.95, .24, .55, .82, .93, .80], [-1.25, .20, .52, .84, .97, .84], [-.55, .20, .50, .78, .95, .82]]), [.80, .79, .76], [99, 4]), ...loft(body([[-.55, .20, .50, .62, .95, .86], [.62, .20, .50, .62, .94, .86]]), [.80, .79, .76], [99, 4]), ...loft(body([[.62, .20, .50, .75, .94, .80], [1.35, .20, .50, .70, .94, .78], [1.95, .24, .46, .60, .90, .72], [2.28, .34, .44, .50, .78, .66]]), [.80, .79, .76], [99, 4]), ...[-1, 1].flatMap(s => box(-1.35, .34, s * .965 - .02, .75, .40, s * .965 + .02, PINK, [99, 3])), ...box(-.5, .60, -.78, .60, .635, .78, [.62, .50, .44]), ...[-1, 1].flatMap(s => [...box(-.46, .5, s * .40 - .27, -.20, 1.02, s * .40 + .27, [.74, .70, .64], [99, 0], .04, .05)]), ...box(-.25, .5, -.70, .30, .72, .70, [.70, .66, .60]), ...loft([[.36, [[.72, -.76], [.75, -.76], [.75, .76], [.72, .76]]], [.10, [[1.10, -.62], [1.13, -.62], [1.13, .62], [1.10, .62]]]], glassC, [99, 4]), ...person(-.12, .55, -.40, [.35, .75, .72]), ...wheels(-1.35, 1.38, .84, .32), ...lights(-2.2, 2.27, .47, .55), ...box(-1.7, .11, -.72, 1.6, .13, .72, PINK, [99, 3])],
  auto: [...loft(body([[-2.25, .38, .56, .74, .82, .74], [-2.0, .26, .55, .86, .90, .80], [-.9, .22, .54, .88, .92, .82], [.8, .22, .54, .86, .92, .82], [2.0, .26, .50, .72, .90, .78], [2.32, .36, .48, .58, .80, .70]]), [.5, .5, .5], [99, 5]), ...loft(body([[-1.55, .84, .86, .88, .78, .74], [-.95, .84, 1.08, 1.30, .74, .62], [.10, .84, 1.08, 1.32, .74, .62], [.95, .84, .85, .87, .78, .74]]), glassC, [99, 4]), ...box(-.92, 1.30, -.60, .08, 1.345, .60, [.5, .5, .5], [99, 5], .06, .06), ...wheels(-1.40, 1.45, .82, .32), ...lights(-2.27, 2.31, .52, .56)],
  far: [...box(-2.2, .3, -.88, 2.2, .85, .88, [.5, .5, .5], [99, 5], .12, .06), ...box(-1.4, .85, -.74, .8, 1.32, .74, glassC, [99, 4], .45, .12), ...lights(-2.2, 2.2, .5, .5)],
  boat: [...loft([[-5.4, [[-.2, -.9], [.9, -1.15], [.9, 1.15], [-.2, .9]]], [-1, [[-.35, -.85], [1.0, -1.2], [1.0, 1.2], [-.35, .85]]], [3.2, [[-.1, -.35], [1.12, -.85], [1.12, .85], [-.1, .35]]], [6.2, [[1.0, -.03], [1.22, -.05], [1.22, .05], [1.0, .03]]]], [.82, .80, .76], [99, 4]), ...[-1, 1].flatMap(s => loft([[-5.35, [[.55, s * 1.08], [.72, s * 1.13], [.72, s * 1.15], [.55, s * 1.10]]], [-1, [[.62, s * 1.11], [.80, s * 1.17], [.80, s * 1.19], [.62, s * 1.13]]], [3.2, [[.80, s * .75], [.96, s * .81], [.96, s * .83], [.80, s * .77]]]], [.85, .10, .38], [99, 5])), ...box(-3.6, .9, -.8, -.6, 1.02, .8, [.10, .10, .13]), ...loft([[-.5, [[1.0, -.75], [1.05, -.75], [1.05, .75], [1.0, .75]]], [-1.0, [[1.45, -.6], [1.48, -.6], [1.48, .6], [1.45, .6]]]], glassC, [99, 4]), ...person(-1.7, .8, -.35, [.8, .4, .5]), ...person(-1.7, .8, .35, [.8, .8, .8]), ...box(-5.5, .15, -.7, -5.42, .25, .7, AQUA, [99, 3])],
  tower: [...[-1, 1].flatMap(x => [-1, 1].flatMap(z => lathe([[.09, 0], [.09, 1.9]], 6, linen, { at: [x * 1.2, 0, z * 1.2] }))), ...box(-1.9, 1.85, -1.8, 1.9, 2.0, 2.4, [.78, .72, .62]), ...box(-1.35, 2.0, -1.35, 1.35, 4.0, 1.35, [.5, .5, .5], [99, 1]), ...box(-.9, 2.7, 1.33, .9, 3.6, 1.38, glassC, [99, 4]), ...box(-1.75, 4.0, -1.75, 1.75, 4.55, 2.1, [.86, .30, .42], [99, 0], .5, .5), ...[0, 1, 2].flatMap(i => box(-1.4, 2.0 + i * .7, 1.36, 1.4, 2.12 + i * .7, 1.40, [.85, .82, .76])), ...box(-1.9, 2.75, 2.36, 1.9, 2.83, 2.42, [.85, .82, .76]), ...loft([[-1.9, [[1.9, -.4], [2.0, -.4], [2.0, .4], [1.9, .4]]], [-4.4, [[.0, -.4], [.1, -.4], [.1, .4], [.0, .4]]]], [.78, .72, .62])],
  shade: [...lathe([[.025, 0], [.025, 2.1]], 5, linen), ...lathe([[1.35, 1.75], [.7, 2.08], [0, 2.22]], 10, [.5, .5, .5], { m: [99, 1] }), ...box(1.0, .18, -.32, 2.8, .26, .32, [.80, .77, .70]), ...loft([[1.0, [[.24, -.32], [.30, -.32], [.30, .32], [.24, .32]]], [.55, [[.72, -.32], [.78, -.32], [.78, .32], [.72, .32]]]], [.80, .77, .70])],
  bird: (() => { const p = [.92, .34, .40], neck = [[.24, 1.0], [.40, 1.12], [.44, 1.28], [.34, 1.42], [.36, 1.54], [.48, 1.58]], o = [...lathe(ball(.17, 0, 6, .8), 10, p, { at: [0, .95, 0] }), ...lathe(ball(.11, 0, 5, .8), 8, [.96, .46, .48], { at: [-.17, .97, 0] }), ...lathe([[.011, 0], [.011, .85]], 4, [.75, .30, .32], { at: [.02, 0, .05] }), ...lathe(ball(.06, 0, 4), 7, p, { at: [.47, 1.58, 0] }), ...loft([[.50, [[1.55, -.02], [1.60, -.02], [1.60, .02], [1.55, .02]]], [.60, [[1.48, -.006], [1.50, -.006], [1.50, .006], [1.48, .006]]]], dark)]; for (let i = 0; i < neck.length - 1; i++) { const [a, b] = [neck[i], neck[i + 1]], r = .034; o.push(...loft([[a[0], [[a[1] - r, -r], [a[1] + r, -r], [a[1] + r, r], [a[1] - r, r]]], [b[0] + .001, [[b[1] - r, -r], [b[1] + r, -r], [b[1] + r, r], [b[1] - r, r]]]], p)); } return o; })(),
  ball: lathe(ball(.16, 0, 10), 16, [.95, .10, .42], { m: [0, 0] }),
  tuft: (() => { const o = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .06 + .03 * i, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .10 + .12 * hs(i, 1, 1), c = [Math.cos(a * 1.7) * .016, Math.sin(a * 1.7) * .016], v = (X, Y, Z) => o.push(X, Y, Z, 0, 1, 0, .10, .19, .045, 99, 1); v(x - c[0], 0, z - c[1]); v(x + c[0], 0, z + c[1]); v(x * 1.5, h, z * 1.5); } return o; })()
};
const PV = {}; for (const k in PM) { const i = buf(); PV[k] = { n: PM[k].length / 11, i, c: 0, v: vao([[buf(new Float32Array(PM[k])), 11, [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 2, 9]]], [i, 10, [[4, 4, 0], [5, 3, 4], [6, 3, 7]], 1]]) }; }
const props = (k, list) => { PV[k].c = list.length; if (list.length) fill(PV[k].i, new Float32Array(list.flat())); };
const ribB = buf(), ribV = vao([[ribB, 7, [[0, 3, 0], [1, 4, 3]]]]), dotB = buf(), dotV = vao([[dotB, 3, [[0, 3, 0]]]]);
const PASTEL = [[.86, .42, .50], [.36, .72, .70], [.82, .78, .70], [.62, .52, .78], [.88, .60, .42], [.44, .64, .82], [.86, .80, .46]], PAINT = [[.72, .70, .66], [.05, .05, .06], [.55, .03, .06], [.10, .34, .42], [.72, .30, .40], [.62, .55, .40], [.12, .16, .36], [.50, .52, .54], [.45, .70, .62]];

// ---------- neon hotel names, and the ship's own name ----------
const SIGN = { n: 0, v: null, b: buf(), at: [1, 1] };
function paintNames() {
  const FO = ['400 62px Yellowtail, "Brush Script MT", cursive', '400 50px Limelight, Futura, sans-serif', '500 52px Jost, Futura, sans-serif'], used = new Set(), L = [];
  for (const [n, m, d] of MAP.h) { let b = bAt(m, d, 6); if (/Marriott|Hilton|Eurostars|Vacation|Prime|Suites|Residence|Hyatt|Courtyard/i.test(n)) continue; if (!b || used.has(b) || L.length > 47) continue; used.add(b); const s = (b.s0 + b.s1) / 2; let f = b.d1; for (let i = 0, j = b.p.length - 1; i < b.p.length; j = i++) { const p = b.p[i], q = b.p[j]; if ((p[0] - s) * (q[0] - s) <= 0 && p[0] !== q[0]) f = Math.min(f, p[1] + (q[1] - p[1]) * (s - p[0]) / (q[0] - p[0])); } L.push({ n: n.replace(/\s*(Miami Beach|South Beach|,.*| - .*)$/i, '').replace(/ (Hotel)?( &| and) .*/i, '$1'), s, d: f, h: b.h, w: b.s1 - b.s0, g: b.g }); }
  const c = document.createElement('canvas'), RH = 84, rows = Math.max(1, L.length); c.width = 1024; c.height = RH * rows; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.textBaseline = 'middle'; x.globalCompositeOperation = 'lighter';
  const I = []; L.forEach((o, r) => { const k = Math.floor(o.g * 97) % 3; x.font = FO[k]; const t = k ? o.n.toUpperCase() : o.n, tw = Math.min(980, x.measureText(t).width), y = r * RH + RH / 2; x.save(); x.beginPath(); x.rect(0, r * RH + 1, 1024, RH - 2); x.clip(); x.fillStyle = '#0c0'; x.shadowColor = '#0f0'; x.shadowBlur = 11; x.fillText(t, 20, y, 980); x.shadowBlur = 0; x.fillStyle = '#f00'; x.fillText(t, 20, y, 980); x.restore(); const as = (tw + 40) / RH, hh = clamp(Math.min(o.w * .8 / as, 1.1 + o.h * .10), 1.0, 7); I.push(o.s, o.d - .35, o.h + .15, hh, as, r, fr(o.g * 3.7 + .41), 0); });
  const up = (unit, cn) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cn); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
  up(5, c); fill(SIGN.b, new Float32Array(I)); SIGN.n = L.length; SIGN.at = [RH / 1024, RH / c.height]; SIGN.v = SIGN.v || vao([[quadB, 2, [[0, 2, 0]]], [SIGN.b, 8, [[1, 4, 0], [2, 4, 4]], 1]]);
  const q = document.createElement('canvas'); q.width = 1024; q.height = 128; const y = q.getContext('2d'); y.fillStyle = '#000'; y.fillRect(0, 0, 1024, 128); y.fillStyle = '#fff'; y.textBaseline = 'middle'; y.font = '400 112px Limelight, Futura, sans-serif'; const tw = Math.min(1000, y.measureText('MAGIC CITY').width); y.fillText('MAGIC CITY', 6, 70, 1000); up(6, q); SIGN.ship = [(tw + 12) / 1024, 1, (tw + 12) / 128];
}

// ---------- planting: which trees, lamps, loungers and parked cars are close enough to draw ----------
let gen = { S: 0, d: 0, h: 0, t: 0 }, tuftAt = { S: 1e9, z: 0 }; const TC = 100, tCell = new Map(), kerb = new Map(), PARK = new Map();
for (let n = 0; n < ROAD.length; n++) { const r = ROAD[n], od = r.name === 'Ocean Drive'; if (r.fl & 2 && r.hw > 7.2) continue; const gap = r.hw > 6 ? 15 : 17; for (let l = 8, i = 0; l < r.len - 6; l += gap, i++) for (const sd of [-1, 1]) { const a = roadAt(r, l + 5 * hs(i, n, 5)), o = r.hw + 1.7, m = a[0] - a[3] * o * sd, d = a[1] + a[2] * o * sd; if (!od && hs(i * 2 + (sd > 0), n, 6) < .72) put(kerb, gridKey(Math.floor(m / TC), Math.floor(d / TC)), [m, d, n, d < 420 ? 1 : r.hw > 5 ? .8 : .35]); }
  if (r.hw >= 4 && r.hw < 6.8 && !(r.fl & 1)) for (let l = 9, i = 0; l < r.len - 9; l += 6.4, i++) for (const sd of [-1, 1]) if (hs(i * 2 + (sd > 0), n, 7) < (od ? .42 : .58)) { const a = roadAt(r, l), o = r.hw - 1.05, m = a[0] - a[3] * o * sd, d = a[1] + a[2] * o * sd; put(PARK, gridKey(Math.floor(m / TC), Math.floor(d / TC)), [m, d, Math.atan2(-a[3], a[2]) + (sd < 0 ? Math.PI : 0), n, i]); } }
function treesOf(i, j) {
  const k = gridKey(i, j); if (tCell.has(k)) return tCell.get(k); const o = [], ok = (m, d, r, n) => d > .6 && !bAt(m, d, r) && roadIn(m, d, n) < -.7 && (d > 350 || roadIn(m, d) < -.7 && Math.abs(d - odAt(m)) > 8.5) && shore(m, d) > 1.5;
  for (const [m, d, n, pc] of kerb.get(k) || []) if (ok(m, d, 1.3, n)) { const g = hs(Math.round(m * 9), Math.round(d * 9), 1), p = hs(Math.round(m * 7), Math.round(d * 7), 2) < pc; o.push(p ? [m, d, 7 + 7.5 * g, g, 2.3 + g, 1] : [m, d, 5 + 4 * g, g, 2.1 + 1.6 * g, 0]); }
  for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) { const I = i * 7 + a, J = j * 7 + b, m = (I + hs(I, J, 11)) * TC / 7, d = (J + hs(I, J, 12)) * TC / 7, q = hs(I, J, 13); if (q > .12 + .40 * ss(60, 500, d) || !ok(m, d, 1.6)) continue; const g = hs(I, J, 14), p = hs(I, J, 15) < (d < 420 ? 1 : .28); o.push(p ? [m, d, 6 + 8 * g, g, 2.2 + g, 1] : [m, d, 4.5 + 5 * g, g, 2 + 2.2 * g, 0]); }
  tCell.set(k, o); return o;
}
// the lap [M0, M0+P) seen from map metre m: pieces within reach r, as [from, to, copy]
function reach(m, r) { if (2 * r >= P) return N === 1 ? [[M0, M0 + P, 0]] : [[M0, M0 + P, 0], [M0, M0 + P, m > M0 + P / 2 ? 1 : -1]]; const a = m - r, b = m + r, o = [[Math.max(a, M0), Math.min(b, M0 + P), 0]]; if (a < M0) o.push([a + P, M0 + P, -1]); if (b > M0 + P) o.push([M0, b - P, 1]); if (N === 1) o.forEach(p => p[2] = 0); return o; }
function plant(S0, z0, h0, out) {
  const { m: mc, c } = mapOf(S0), dc = dOf(z0); gen = { S: S0, d: dc, h: h0, t: performance.now(), m: mc, out };
  const q = touch ? .6 : 1, rt = out ? (C < 7000 ? C : 0) : h0 > 900 ? 0 : (380 + 120 * ss(100, 700, dm.W)) * q, dMax = dm.W - dm.sea - 1.5, L = [0, 1].map(() => [[], [], [], [], [], []]); let j1 = 1;
  const rel = (m, j) => { let x = m - mc + j * P; return N === 1 ? wrapTo(x, C) : x; }, lod = (x, y) => { const l = Math.hypot(x, y, h0); return out ? 2 : l < 48 * q ? 0 : l < 170 * q ? 1 : 2; };
  const ranges = rt ? reach(mc, rt) : []; for (const [a, b, j] of ranges) { if (j) j1 = j; const T = L[j ? 1 : 0];
    for (let i = Math.floor(a / TC); i <= Math.floor(b / TC); i++) for (let k = Math.max(0, Math.floor((dc - rt) / TC)); k <= Math.floor(Math.min(dMax, dc + rt) / TC); k++) for (const t of treesOf(i, k)) { if (t[0] < a || t[0] >= b || t[1] > dMax) continue; T[lod(rel(t[0], j), t[1] - dc) + (t[5] ? 0 : 3)].push(t[0], t[1], t[2], t[3], t[4]); }
    // the palms of the beach park, and a row along the seaward pavement
    const pk = dm.sand * .30; for (let i = Math.floor(a / 5.5); i <= b / 5.5; i++) { const g = hs(i, 1, 21), m = i * 5.5 + 2, near = m >= a && m < b; if (near && i % 2 === 0) T[lod(rel(m, j), 0 - dc)].push(m, .1, 8.5 + 4 * g, g, 2.4 + .6 * g); for (let k = 0; k < pk / 6.5; k++) { if (hs(i, k, 22) > .40) continue; const d = -(k + .25 + .6 * hs(i, k, 23)) * 6.5, mm = i * 5.5 + 5 * hs(i, k, 24), e = hs(i, k, 25); if (-d > pk || -d < .8 || mm < a || mm >= b) continue; T[lod(rel(mm, j), d - dc)].push(mm, d, 8 + 8 * e, e, 2.3 + e); } }
  }
  plants.forEach((s, i) => { s.j = i ? j1 : 0; s.s.forEach((p, k) => { p.c = L[i][k].length / 5; if (p.c) fill(p.i, new Float32Array(L[i][k])); }); });
  // things standing still, placed relative to the point planted from
  const la = [], um = [], to = [], bi = [], pa = [], pf = [], W2 = dm.W / 2, rl = out ? (C < 3000 ? C : 0) : 330 * q, wide = dm.sand > 18; if (rl) for (const [a, b, j] of reach(mc, rl)) {
    const at = (m, d, y, yaw, s, col) => [rel(m, j), y, zOf(d), 0, yaw, s, 0, ...col], one = [1, 1, 1];
    for (let i = Math.ceil(a / 11); i * 11 < b; i++) { const m = i * 11, d = i & 1 ? 1.2 : 19.6; if (d < dMax - .5 && !bAt(m, d, .4) && roadIn(m, d) < 0) la.push(at(m, d, 0, 0, 1, one)); }
    if (dm.sand > 5) { const p = wide ? 5.2 : 4.6; for (let i = Math.ceil(a / p); i * p < b; i++) for (let k = 0; k < (wide ? 4 : 1); k++) { if (hs(i, k, 31) > .46) continue; const m = i * p + hs(i, k, 32) * 1.5, d = -dm.sand * (wide ? .52 : .62) - k * 6 - hs(i, k, 33) * 1.5; if (-d < dm.sand - 2) um.push(at(m, d, 0, -Math.PI / 2 + .3 * (hs(i, k, 34) - .5), 1, PASTEL[Math.floor(hs(i, k, 35) * 7)])); } }
    if (dm.sand > 13) for (let i = Math.ceil((a - 60) / 170); i * 170 + 60 < b; i++) to.push(at(i * 170 + 60, -dm.sand * .80, 0, 0, 1, PASTEL[((i % 7) + 7) % 7]));
    for (let i = Math.ceil(a / 47); i * 47 < b; i++) for (let k = 0; k < 7; k++) bi.push(at(i * 47 + 5 * hs(i, k, 36), -dm.sand - .5 + 3.2 * hs(i, k, 37), -.25 * hs(i, k, 38), hs(i, k, 39) * 6.3, .85 + .3 * hs(i, k, 40), one));
    for (let i = Math.floor(a / TC); i <= Math.floor(b / TC); i++) for (let k = Math.max(0, Math.floor((dc - rl) / TC)); k <= Math.floor(Math.min(dMax, dc + rl) / TC); k++) for (const [m, d, y, n, e] of PARK.get(gridKey(i, k)) || []) { if (m < a || m >= b || d > dMax - 1 || roadIn(m, d, n) > -1 || bAt(m, d, 1)) continue; const x = rel(m, j); (Math.hypot(x, d - dc, h0) < 60 ? pa : pf).push(at(m, d, 0, y, 1, PAINT[Math.floor(hs(n, e, 8) * 9)])); }
  }
  props('lamp', la); props('shade', um); props('tower', to); props('bird', bi); gen.pa = pa; gen.pf = pf; tuftAt.S = 1e9;
}
function tufts(S0, z0) { tuftAt = { S: S0, z: z0 }; const g = .62, o = [], n = 28, pk = dm.sand * .27, sp = dm.sand * .34; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const I = Math.floor(S0 / g) + i, J = Math.floor(z0 / g) + j, S = (I + hs(I, J, 41)) * g, z = (J + hs(I, J, 42)) * g, d = -dOf(z); if (i * i + j * j > n * n || d < .3 || d > pk || Math.abs(d - sp) < 1.8 || spokeNear(S, z, .2)) continue; const f = hs(I, J, 43); o.push([S - gen.S, 0, z, 0, f * 60, .5 + .75 * hs(I, J, 44), 0, .058 + .05 * f, .108 + .045 * f, .028]); } props('tuft', o); }
$('dT').innerHTML = [[120, '120 m'], [1e3, '1 km'], [1e4, '10 km'], [1.2e5, '120 km'], [2e6, '2,000 km']].map(([d, t], i) => `<span ${i === 4 ? 'class="end"' : ''} style="left:${Math.log(d / 120) / Math.log(2e6 / 120) * 100}%">${t}</span>`).join('');
$('sT').innerHTML = [[0, 'None'], [.1654, 'Moon'], [.3794, 'Mars'], [1, 'Earth'], [2.25, '2.25 g']].map(([g, t], i) => `<span ${i === 4 ? 'class="end"' : ''} style="left:${Math.sqrt(g) / 1.5 * 100}%">${t}</span>`).join('');
// ---------- an original synth-pop loop, played live by the browser ----------
const Music = (() => {
  let ac, out, dly, rev, timer = 0, stepN = 0, next = 0, on = false; const BPM = 104, S16 = 60 / BPM / 4, hz = n => 440 * 2 ** ((n - 69) / 12);
  // two eight-bar halves: a slow minor climb, then a brighter answer
  const CH = [[50, [65, 69, 72, 76]], [50, [65, 69, 72, 76]], [46, [65, 70, 74, 77]], [48, [64, 67, 72, 74]], [43, [65, 70, 74, 77]], [45, [64, 67, 72, 76]], [46, [62, 65, 70, 77]], [48, [64, 67, 70, 76]], [53, [65, 69, 72, 79]], [52, [64, 67, 72, 79]], [50, [65, 69, 74, 77]], [50, [65, 69, 72, 77]], [46, [65, 70, 74, 81]], [48, [64, 72, 76, 79]], [45, [64, 69, 72, 76]], [45, [61, 67, 69, 76]]];
  const TUNE = { 8: [[0, 81, 6], [6, 79, 2], [8, 77, 6]], 9: [[0, 79, 8], [10, 76, 4]], 10: [[0, 77, 6], [6, 74, 2], [8, 72, 7]], 11: [[4, 72, 3], [8, 74, 3], [12, 77, 4]], 12: [[0, 81, 5], [6, 82, 2], [8, 81, 7]], 13: [[0, 79, 6], [8, 84, 7]], 14: [[0, 81, 12]], 15: [[6, 76, 3], [10, 73, 5]] };
  const env = (t, a, p, d, s = 0) => { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(Math.max(p * s, 1e-4), t + a + d); return g; };
  function voice(type, f, t, len, g, fc, q = 1, det = 0, sweep = 1) { const o = ac.createOscillator(), l = ac.createBiquadFilter(); o.type = type; o.frequency.value = f; o.detune.value = det; l.type = 'lowpass'; l.Q.value = q; l.frequency.setValueAtTime(fc * sweep, t); l.frequency.exponentialRampToValueAtTime(fc, t + Math.min(len, .3)); o.connect(l).connect(g); o.start(t); o.stop(t + len + .05); }
  let nb; const noise = (t, len, g, type, f, q = .7) => { const s = ac.createBufferSource(), l = ac.createBiquadFilter(); s.buffer = nb; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; s.connect(l).connect(g); s.start(t, Math.random()); s.stop(t + len); };
  function build() {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0; const c = ac.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 4; out.connect(c).connect(ac.destination);
    nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    dly = ac.createDelay(1); dly.delayTime.value = S16 * 3; const fb = ac.createGain(), lp = ac.createBiquadFilter(); fb.gain.value = .38; lp.frequency.value = 2600; dly.connect(lp).connect(fb).connect(dly); const dg = ac.createGain(); dg.gain.value = .32; lp.connect(dg).connect(out);
    const ir = ac.createBuffer(2, ac.sampleRate * 1.6, ac.sampleRate); for (let k = 0; k < 2; k++) { const a = ir.getChannelData(k); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 2.4; } rev = ac.createConvolver(); rev.buffer = ir; const rg = ac.createGain(); rg.gain.value = .20; rev.connect(rg).connect(out);
  }
  function play16(i, t) {
    const bar = Math.floor(i / 16) % 16, s = i % 16, [bass, ch] = CH[bar], loop = Math.floor(i / 256), full = loop > 0 || bar >= 4;
    if (full && (s === 0 || s === 8 || s === 10 && bar % 2)) { const o = ac.createOscillator(), g = env(t, .002, .75, .26); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(43, t + .11); o.connect(g).connect(out); o.start(t); o.stop(t + .32); }
    if (full && (s === 4 || s === 12)) { const g = ac.createGain(); g.gain.setValueAtTime(.34, t); g.gain.setValueAtTime(.26, t + .03); g.gain.linearRampToValueAtTime(.17, t + .19); g.gain.linearRampToValueAtTime(0, t + .215); noise(t, .23, g, 'bandpass', 1500, .5); g.connect(out); const o = ac.createOscillator(), h = env(t, .002, .35, .12); o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(150, t + .1); o.connect(h).connect(out); o.start(t); o.stop(t + .15); }
    if (full && bar % 8 === 7 && s >= 11) { const f = [0, 0, 0, 210, 180, 150, 120, 95][s - 8] || 120, o = ac.createOscillator(), h = env(t, .003, .5, .24); o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f * .7, t + .2); o.connect(h); h.connect(out); h.connect(rev); o.start(t); o.stop(t + .3); }
    if (full) { const g = env(t, .001, s % 4 === 2 ? .085 : .034, s % 4 === 2 ? .09 : .035); noise(t, .12, g, 'highpass', 8200); g.connect(out); }
    if (s % 2 === 0) { const n = bass - 12 + (s === 6 || s === 14 ? 12 : 0), g = env(t, .004, .30, S16 * 1.8, .2); voice('sawtooth', hz(n), t, S16 * 1.8, g, 420, 5, 0, 3.2); voice('square', hz(n), t, S16 * 1.8, g, 300, 1, 6); g.connect(out); }
    if (s === 0) for (const n of ch) for (const d of [-9, 8]) { const g = ac.createGain(), L = S16 * 16; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.030, t + .35); g.gain.setValueAtTime(.030, t + L - .25); g.gain.linearRampToValueAtTime(0, t + L + .2); voice('sawtooth', hz(n), t, L + .2, g, 1150, .6, d, 1.5); g.connect(out); g.connect(rev); }
    { const p = [0, 2, 1, 3, 2, 1, 3, 2, 0, 3, 1, 2, 3, 1, 2, 3][s], g = env(t, .003, .055, .17); voice('square', hz(ch[p] + 12), t, .2, g, 2100, 3, 0, 1.6); g.connect(out); g.connect(dly); }
    if (loop > 0 || bar >= 8) for (const [a, n, l] of TUNE[bar] || []) if (a === s) for (const d of [-5, 5]) { const L = l * S16, g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.062, t + .03); g.gain.setValueAtTime(.055, t + L * .8); g.gain.linearRampToValueAtTime(0, t + L + .12); voice('sawtooth', hz(n), t, L + .15, g, 2400, 1.2, d, 1.4); g.connect(out); g.connect(dly); g.connect(rev); }
  }
  const pump = () => { while (next < ac.currentTime + .22) { if (next < ac.currentTime) next = ac.currentTime + .03; play16(stepN++, next); next += S16; } };
  return { play(v) { on = v; if (v && !ac) build(); if (!ac) return; clearInterval(timer); const n = ac.currentTime; out.gain.cancelScheduledValues(n); out.gain.setValueAtTime(out.gain.value, n); if (v) { ac.resume?.(); next = n + .08; out.gain.linearRampToValueAtTime(.62, n + .25); pump(); timer = setInterval(pump, 70); } else { out.gain.linearRampToValueAtTime(0, n + .5); setTimeout(() => { if (!on) ac.suspend?.(); }, 700); } }, get state() { return { on, step: stepN, ac: ac?.state }; }, _ctx: () => ac, _out: () => out };
})();
document.addEventListener('visibilitychange', () => { if (document.hidden && $('music').getAttribute('aria-pressed') === 'true') $('music').click(); });
// ---------- words and numbers ----------
const num = (v, d = 0) => v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const dist = m => { const a = Math.abs(m); return a < .01 ? num(a * 1000, 1) + ' mm' : a < 1 ? num(a * 100, a < .1 ? 1 : 0) + ' cm' : a < 10 ? num(a, 1) + ' m' : a < 1000 ? num(a) + ' m' : a < 1e4 ? num(a / 1000, 1) + ' km' : num(a / 1000) + ' km'; };
const span = s => s < 90 ? num(s, s < 10 ? 1 : 0) + ' s' : s < 5400 ? num(s / 60, 1) + ' min' : s < 172800 ? num(s / 3600, 1) + ' h' : num(s / 86400) + ' days';
const rpm = () => w * 60 / TAU, rpmText = v => num(v, v < .1 ? 3 : 2) + ' rpm';
const LIKE = [[109, 'the length of the International Space Station'], [330, 'the height of the Eiffel Tower'], [828, 'the height of the Burj Khalifa'], [2737, 'the length of the Golden Gate Bridge'], [8849, 'the height of Everest above the sea'], [21600, 'the length of Manhattan'], [50000, 'the length of the Channel Tunnel'], [344000, 'the distance from London to Paris'], [1300000, 'the length of Great Britain, twice over']];
LIKE[LIKE.length - 1] = [3474000, 'the width of the Moon'];
function likeText(D) { const [v, n] = LIKE.reduce((a, b) => Math.abs(Math.log(b[0] / D)) < Math.abs(Math.log(a[0] / D)) ? b : a), k = D / v; return k > .93 && k < 1.07 ? `About ${n}.` : k >= 1 ? `About ${num(k, 1)} times ${n}.` : `About ${num(k * 100)}% of ${n}.`; }
const setText = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };

function facts() {
  const v = w * R, g = w * w * R, d = -dropOffset(1.5, w, R), n = rpm(), run = 5;
  setText('fDrop', w ? dist(d) : 'Never lands'); setText('fDropN', w ? 'anti-spinward of your hand, when you let go at 1.5 m' : 'with no spin there is no down');
  setText('fHead', num(170 / R, 170 / R < .1 ? 4 : 1) + '%'); setText('fRun', v ? `${num(((v + run) / v) ** 2 * 100 - 100, v > 500 ? 1 : 0)}% heavier, ${num(100 - ((v - run) / v) ** 2 * 100, v > 500 ? 1 : 0)}% lighter` : 'No change');
  setText('fWrap', wrapText()); setText('fRise', dist(Math.sqrt(2 * 1.7 * R))); setText('fTurn', w ? span(TAU / w) : 'Never'); setText('fWalk', span(C / 1.4)); setText('fRoof', dist(dm.H));
  setText('fRoofN', dm.H < 300 ? 'Too little air to scatter light, so the sky stays black by day' : dm.H < 2500 ? 'Deep enough for haze and thin cloud, with a dark blue sky' : 'Deep enough for weather and a blue sky');
  $('spinBar').style.setProperty('--p', clamp(n / 6, 0, 1) * 100 + '%');
  setText('spinTxt', n > 6 ? 'Few people would ever adapt to this.' : n > 4 ? 'Sickening at first. Trained crews might adapt.' : n > 2 ? 'Most people need days to adapt, and quick head turns feel wrong.' : n > 1 ? 'Comfortable for most people after a short while.' : n > 0 ? 'Gentle enough that almost nobody would feel the spin.' : 'Not spinning.');
  const mv = Math.log10(Math.max(v, 10)); $('matBar').style.setProperty('--p', clamp((mv - 1) / 3, 0, 1) * 100 + '%');
  setText('matTxt', v < 500 ? 'Strong steel cable could hold this rim together.' : v < 1970 ? 'Too fast for steel. Carbon fibre could hold it.' : v < 7000 ? 'Only something like carbon nanotube could hold it.' : 'No known material could hold it.');
}
function crossNear(m) { let b = null; for (const [n, s] of MAP.x) if (!b || Math.abs(s - m) < Math.abs(b[1] - m)) b = [n, s]; return b; }
function wrapText() { return N === 1 ? `${dist(P)} of Miami Beach, from about ${crossNear(M0 + 20)[0]} to ${crossNear(M0 + P - 20)[0]}` : `${dist(P)} of Miami and Miami Beach, repeated ${num(N)} times`; }
function placeName() {
  const { m } = mapOf(me.S), d = dOf(me.z); if (st.view === 'out') return ''; if (me.h > 400) return `${num(me.h / 1000, 1)} km above Miami`; if (d > DT) return 'Past the mapped city';
  const c = crossNear(m), near = Math.abs(c[1] - m) < 260 && d < 900; if (d < -dm.sand) return near ? `In the ocean off ${c[0]}` : 'In the ocean'; if (d < 0) return near ? `The beach at ${c[0]}` : 'The beach';
  if (shore(m, d) < -4 && roadIn(m, d) < 0) return 'Over the water'; const r = roadsNear(m, d); if (!r.length) return 'Miami'; const a = r[0][0], e = r.find(q => q[0] !== a && /\d/.test(q[0]) !== /\d/.test(a)) || r[1]; if (/^\d/.test(a) && e && e[1] < 40) return `${e[0]} at ${a}`; return e && e[1] < 75 ? `${a} at ${e[0]}` : a;
}
function labels() {
  const n = rpm(), g = st.x * st.x; setText('dOut', dist(st.D)); setText('sOut', rpmText(n)); setText('sG', num(g, 2) + ' g at the floor'); setText('dLike', likeText(st.D));
  setText('mSpin', rpmText(n)); setText('mRim', w * R >= 1000 ? num(w * R / 1000, 2) + ' km/s' : num(w * R, w * R < 10 ? 1 : 0) + ' m/s');
  $('dia').setAttribute('aria-valuetext', dist(st.D)); $('spn').setAttribute('aria-valuetext', `${rpmText(n)}, ${num(g, 2)} g`);
  document.querySelectorAll('#sizes button').forEach((b, i) => b.setAttribute('aria-pressed', Math.abs(st.D / SIZES[i].D - 1) < .004 && Math.abs(st.x ** 2 - SIZES[i].g) < .012)); facts();
}
const SIZES = [{ n: 'Small wheel', D: 120, g: 1 }, { n: '2001’s Station V', D: 300, g: .168 }, { n: 'Easy spin', D: 450, g: 1 }, { n: 'Stanford torus', D: 1800, g: 1 }, { n: 'O’Neill cylinder', D: 8000, g: 1 }, { n: 'City ring', D: 120000, g: 1 }, { n: 'Bishop ring', D: 2e6, g: 1 }];
$('sizes').innerHTML = SIZES.map((s, i) => `<button id="size${i}" type="button">${s.n}<small>${dist(s.D)}</small></button>`).join('');

// ---------- changing size and spin ----------
const d2t = D => Math.log(D / DMIN) / Math.log(DMAX / DMIN), t2d = t => { const v = DMIN * (DMAX / DMIN) ** t, p = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 2); return Math.round(v / p) * p; };
let tween = null, sim = false; // sim: a tour is being worked out ahead of what is on screen
function resize(D, holdRpm) {
  const m0 = mapOf(me.S).m, d0 = dOf(me.z), w0 = w; st.D = clamp(D, DMIN, DMAX);
  if (holdRpm) { const x = w0 / Math.sqrt(G / (st.D / 2)); st.x = Math.min(x, 1.5); if (x > 1.5) say('Spin capped at 2.25 g. At the old spin rate this ring would crush you.'); }
  setRing(); me.S = m0 >= M0 && m0 < M0 + P ? wrapTo(m0 - HEART, C) : 0; me.z = clamp(zOf(d0), -dm.W / 2 + 1, dm.W / 2 - 1); // stay on the same street corner while the ring changes round you
  if (st.view === 'foot' || st.view === 'drive') me.h = me.air ? Math.min(me.h, dm.H * .8) : 0; else if (st.view === 'fly') me.h = Math.min(me.h, R); else if (st.view === 'lift') me.z = spokeZ() + dm.rs * 1.5 + 1;
  balls.length = 0; $('dia').value = d2t(st.D); $('spn').value = st.x; labels();
}
function goTo(D, g, dur = 3) { tween = { a: Math.log(st.D), b: Math.log(D), x0: st.x, x1: Math.sqrt(g), t: 0, dur: calm ? .01 : dur, end: D }; }

// ---------- balls ----------
const balls = []; let say0 = 0;
function say(t, ms = 6500) { if (sim) return; setText('say', t); $('say').classList.add('on'); say0 = performance.now() + ms; }
function launch(vs, vh, vz, drop) {
  if (st.view === 'out') return say('Go inside to throw things.'); if (balls.length > 5) balls.shift();
  const h = me.h + (drop ? 1.66 : 1.55), f = drop ? .7 : .45, z = me.z + Math.sin(me.yaw) * f, S = me.S + Math.cos(me.yaw) * f * R / Math.max(R - me.h, 1);
  const o = { S, h, z, vs: vs + me.vs, vh: vh + me.vh, vz: vz + me.vz, t: 0, live: true, n: 0, tr: [[S, h, z]], S0: S, drop }; balls.push(o);
  // the path instinct expects: the same throw under steady, straight-down gravity
  const g = w * w * R, gh = []; if (g > .01) { let t = 0; const dt = .01, rho = R - h; let x = 0, y = 0; while (t < 60) { x = o.vs * t; y = o.vh * t - g * t * t / 2; const r = Math.hypot(x, y - rho); if (r > R) break; gh.push([S + Math.atan2(x, rho - y) * R, R - r, z + o.vz * t]); t += dt; } o.gS = S + Math.atan2(x, rho - y) * R; o.gz = z + o.vz * t; } o.gh = gh;
}
function throwBall() { const v = st.throwV, c = Math.cos(me.pitch); launch(v * c * Math.cos(me.yaw), v * Math.sin(me.pitch), v * c * Math.sin(me.yaw)); }
const dropBall = () => launch(0, 0, 0, true);
function stepBall(o, dt) {
  if (!o.live) return; o.t += dt; const n = Math.max(1, Math.ceil(dt / .004)), d = dt / n;
  for (let i = 0; i < n; i++) {
    fly(o, d, w, R);
    if (o.h < .16) {
      if (!o.n++) { const k = o.S - o.gS, a = Math.abs(k); if (o.gS !== undefined) say(`${o.drop ? 'Dropped ball' : 'Ball'} landed ${dist(a)} ${k > 0 ? 'spinward' : 'anti-spinward'} of where instinct says, after ${num(o.t, 1)} s.`, 9000); }
      o.h = .16; const vh = o.vh; o.vh = Math.abs(vh) * .55; o.vs *= .8; o.vz *= .8; if (Math.abs(vh) < .5) { o.vh = 0; o.vs *= .9; o.vz *= .9; o.h = .1601; if (Math.hypot(o.vs, o.vz) < .15) { o.live = false; break; } }
    }
    const top = roofAt(o.z) - .2; if (o.h > top && o.h < dm.H * 1.2) { o.h = top; o.vh = -Math.abs(o.vh) * .5; }
    if (Math.abs(o.z) > dm.W / 2 - .3) { o.z = Math.sign(o.z) * (dm.W / 2 - .3); o.vz *= -.5; }
  }
  const p = o.tr[o.tr.length - 1], gap = Math.max(.12, o.t * .02); if (Math.hypot(o.S - p[0], o.h - p[1], o.z - p[2]) > gap && o.tr.length < 1500) o.tr.push([o.S, o.h, o.z]); if (o.t > 180) o.live = false;
}

// ---------- you ----------
const key = {}, pad = { x: 0, y: 0 }; let auto = null, jump = false, flyK = 1, liftT = 0, liftDir = 1, felt = 1, eyeDip = 0;
const PATH = 2.5; // the seaward pavement of Ocean Drive
const blocked = (S, z) => { if (me.h > 2) return false; const a = mapOf(S), b = mapOf(me.S); return !!bAt(a.m, dOf(z), .45) && !bAt(b.m, dOf(me.z), .4) || spokeNear(S, z, .4) && !spokeNear(me.S, me.z, .35); };
function wrapS() { const S1 = wrapTo(me.S, C); if (S1 !== me.S) { const d = S1 - me.S; me.S = S1; for (const o of balls) { o.S += d; o.S0 += d; o.gS += d; o.tr.forEach(p => p[0] += d); o.gh.forEach(p => p[0] += d); } } }
function stepMe(dt) {
  let f = (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0) - pad.y, r = (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0) + pad.x, run = key.ShiftLeft || key.ShiftRight || Math.hypot(pad.x, pad.y) > .92; if (sim) { f = r = 0; run = false; }
  if (st.view === 'drive') return stepCar(dt, f, r);
  if (f || r) auto = null; if (auto) { auto.t -= dt; f = 1; run = true; const s = Math.sign(Math.cos(me.yaw)) || 1; me.z += (zOf(PATH) - me.z) * Math.min(1, dt * 4); const t = s < 0 ? Math.PI : 0; me.yaw += Math.atan2(Math.sin(t - me.yaw), Math.cos(t - me.yaw)) * Math.min(1, dt * 3); if (auto.t <= 0) auto = null; }
  const m = Math.hypot(f, r); if (m > 1) { f /= m; r /= m; } const cy = Math.cos(me.yaw), sy = Math.sin(me.yaw), ds = f * cy - r * sy, dz = f * sy + r * cy;
  if (st.view === 'lift') { const top = R; liftT = clamp(liftT + dt * liftDir / 26, 0, 1); const u = ss(0, 1, liftT), a = 1.7; const h0 = me.h; me.h = liftT >= 1 ? top : a * ((top + a) / a) ** u - a; me.S = 0; me.z = spokeZ() + dm.rs * 1.5 + 1; me.vs = me.vh = me.vz = 0; felt = w * w * (R - me.h) / G; if (liftT >= 1 && h0 < top) say('The hub. No weight at all, and all of Miami turning around you.'); return; }
  if (st.view === 'fly') { const v = clamp(4 + me.h * .7, 4, R * .22) * (run ? 4 : 1) * flyK, up = (key.KeyE || key.Space ? 1 : 0) - (key.KeyQ || key.KeyC ? 1 : 0), cp = Math.cos(me.pitch), rho = Math.max(R - me.h, R * .03); me.S += (f * cp * cy - r * sy) * v * dt * R / rho; me.z += (f * cp * sy + r * cy) * v * dt; me.h = clamp(me.h + (f * Math.sin(me.pitch) + up) * v * dt, 0, R); me.z = clamp(me.z, -dm.W * 1.5, dm.W * 1.5); me.S = wrapTo(me.S, C); felt = w * w * (R - me.h) / G; return; }
  const top = roofAt(me.z) - 1.9, sp = run ? 6 : 1.9;
  if (!me.air) {
    const Nf = (w * R + me.vs) ** 2 / R; felt = Nf / G; const a = Math.max(.5, .9 * Nf) * dt, tx = ds * sp - me.vs, tz = dz * sp - me.vz, l = Math.hypot(tx, tz), k = l > a ? a / l : 1; me.vs += tx * k; me.vz += tz * k;
    if (jump) { me.air = true; me.vh = 2.9; me.h = 1e-4; }
    else { const S = me.S + me.vs * dt, z = me.z + me.vz * dt; if (auto || !blocked(S, me.z)) me.S = S; else me.vs = 0; if (!blocked(me.S, z)) me.z = z; else me.vz = 0; }
  }
  if (me.air) {
    felt = 0; me.vs += ds * .8 * dt; me.vz += dz * .8 * dt; if (!w) me.vh += ((key.Space ? 1 : 0) - (key.KeyQ ? 1 : 0)) * .8 * dt;
    fly(me, dt, w, R); if (me.h > top) { me.h = top; me.vh = -Math.abs(me.vh) * .3; } if (me.h <= 0) { me.h = 0; me.air = false; me.vh = 0; }
  }
  jump = false; const e = dm.W / 2 - .7; if (Math.abs(me.z) > e) { me.z = Math.sign(me.z) * e; me.vz = 0; } wrapS();
}

// ---------- the car ----------
const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), LANE = 1.95, VC = 9;
const OD0 = Math.min(...ROAD.filter(r => r.name === 'Ocean Drive').map(r => Math.min(...r.p.map(p => p[0])))) + 25, odRange = () => { const a = Math.max(M0, OD0), b = Math.min(M0 + P, MAP.o - 190); return { a, b, L: b - a, loop: b - a > P - 1 && N === 1 }; };
let floatT = 0;
function stepCar(dt, f, r) {
  const { m } = mapOf(me.S), od = odRange(); if (f || r) { if (car.cruise) $('cruise').setAttribute('aria-pressed', false); car.cruise = false; }
  if (me.air) { felt = 0; fly(me, dt, w, R); const top = roofAt(me.z) - 1.8; if (me.h > top) { me.h = top; me.vh = -Math.abs(me.vh) * .3; } if (Math.abs(me.z) > dm.W / 2 - 1.5) { me.z = Math.sign(me.z) * (dm.W / 2 - 1.5); me.vz = 0; } if (floatT > 0 && (floatT -= dt) <= 0 || me.h <= 0) { me.air = false; if (me.h <= 0) { me.h = 0; car.v = me.vs * Math.cos(car.hd) + me.vz * Math.sin(car.hd); } } wrapS(); return; }
  if (me.h > 0) { me.h = Math.max(0, me.h - dt * (1 + me.h * 2)); car.v *= Math.exp(-dt); if (me.h === 0) floatT = 0; }
  const c = Math.cos(car.hd), s = Math.sin(car.hd), vs = car.v * c, Nf = (w * R + vs) ** 2 / R; felt = Nf / G; const grip = Math.min(1, Nf / 6);
  let st1 = 0, target = null;
  if (car.demo) { // anti-spinward at the floor's own speed: the car stops circling, so nothing presses it to the road
    const e = turnTo(car.hd, Math.PI), dl = dOf(me.z) - (odAt(m) + LANE); st1 = e * 2 + dl * .06; target = w * R; car.v += clamp(target - car.v, -8 * dt, 5.5 * dt); if (Math.abs(car.v - target) < .02 && Math.abs(e) < .05) { car.demo = false; me.air = true; me.vs = -w * R; me.vz = 0; me.vh = .55; me.h = 1e-3; floatT = 13; say('Weightless. At this speed the car is standing still in space and the road is sliding past beneath it.', 11000); return; }
  } else if (car.cruise) {
    let dir = Math.cos(car.hd) >= 0 ? 1 : -1; if (car.uturn) dir = car.uturn; else if (!od.loop && (dir > 0 && m > od.b - 25 || dir < 0 && m < od.a + 25)) dir = car.uturn = -dir;
    const h = dir > 0 ? 0 : Math.PI, dl = dOf(me.z) - (odAt(m) - dir * LANE), e = turnTo(car.hd, h + clamp(dl * .16 * dir, -.7, .7)); st1 = e * 1.6; target = car.uturn ? 4 : VC; car.v += clamp(target - car.v, -7 * dt, 3.5 * dt); if (car.uturn && Math.abs(e) < .1) car.uturn = 0;
    if (car.uturn) car.hd += Math.sign(e) * Math.min(Math.abs(e), dt * 1.1);
  } else { const br = f && Math.sign(f) !== Math.sign(car.v) && Math.abs(car.v) > .5; car.v += f * (br ? 13 : f > 0 ? 7.5 : 4) * grip * dt; car.v -= car.v * (.045 + Math.abs(car.v) * .0009) * dt + (f ? 0 : clamp(car.v, -1.2 * dt, 1.2 * dt)); car.v = clamp(car.v, -9, 75); st1 = r * .62; }
  car.steer += (clamp(st1, -.62, .62) - car.steer) * Math.min(1, dt * 7);
  const lim = Nf * 1.05 / Math.max(car.v * car.v, 1), k = clamp(Math.tan(car.steer) / 2.7, -lim, lim); if (!car.uturn) car.hd += car.v * k * dt;
  const S = me.S + car.v * Math.cos(car.hd) * dt, z = me.z + car.v * Math.sin(car.hd) * dt, sg = Math.sign(car.v) * 1.9, S2 = S + Math.cos(car.hd) * sg, z2 = z + Math.sin(car.hd) * sg, q = mapOf(S2), d2 = dOf(z2);
  if (!car.demo && !car.cruise && (bAt(q.m, d2, .75) || spokeNear(S2, z2, .8) || Math.abs(z2) > dm.W / 2 - 1 || !dry(q.m, d2))) { car.v *= -.3; if (Math.abs(car.v) < 1) car.v = -Math.sign(sg) * 1; } else { me.S = S; me.z = clamp(z, -dm.W / 2 + 1.2, dm.W / 2 - 1.2); }
  if (!car.demo && !car.cruise) for (const o of traffic) { const x = wrapTo(o.S - me.S, C), y = o.z - me.z, a = x * c + y * s, b = -x * s + y * c; if (Math.abs(a) < 4.7 && Math.abs(b) < 1.8 && a * car.v > 0) { const ov = o.v * Math.cos(o.y - car.hd); if ((car.v - ov) * Math.sign(a) > 0) car.v = ov * .9 - Math.sign(a) * .6; } }
  me.vs = car.v * Math.cos(car.hd); me.vz = car.v * Math.sin(car.hd); me.vh = 0;
  if (jump && felt > 0) { me.air = true; me.vh = 2.1; me.h = 1e-3; floatT = 13; } jump = false; wrapS();
}

// ---------- camera ----------
const M3 = (a, b, c) => [a, b, c], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
const ear = { lag: [0, 0, 0], e: [0, 0, 0], on: false };
let fov = 72, chase = 0;
function camera(dt) {
  if (st.view === 'out') { const D = orb.d * R, c = Math.cos(orb.el), s = Math.sin(orb.el), f = [0, c, -s], r = [1, 0, 0], u = cross(r, f); return { S: 0, h: R - D * c, z: D * s, B: [r, u, f.map(x => -x)], fov: 48 }; }
  const T = touring() ? tour : null; let yaw = me.yaw + (T ? T.ly : 0), pitch = clamp(me.pitch + (T ? T.lp : 0), -1.5, 1.5), S = me.S, z = me.z, h, fv = fov;
  if (st.view === 'drive') {
    if (!ptr.size && !(T && (T.mode === 'pause' || T.scrub)) && Math.abs(car.v) > 3 && performance.now() - car.t > 2500) { const k = Math.exp(-dt * 1.1); car.look *= k; car.lookP *= k; } if (!T) chase += turnTo(chase, car.hd) * Math.min(1, dt * 4.5); yaw = chase + car.look; pitch = -.10 + car.lookP; let b = 7.2; const cp = Math.cos(pitch);
    for (; b > 2.6; b -= .8) { const q = mapOf(me.S - Math.cos(yaw) * b); if (!bAt(q.m, dOf(me.z - Math.sin(yaw) * b), .5) && Math.abs(me.z - Math.sin(yaw) * b) < dm.W / 2 - .6) break; }
    S -= Math.cos(yaw) * b * cp; z -= Math.sin(yaw) * b * cp; const drop = me.h - (b * b) / (2 * R); h = Math.max(.5, drop + (b * b) / (R) * .5 + 1.25 - Math.sin(pitch) * b * 1.05); h = Math.min(h, roofAt(z) - .5); fv = fov - 6 + Math.min(14, Math.abs(car.v) * .28); me.yaw = yaw; me.pitch = Math.max(pitch, -.1) + .1;
  }
  const cp = Math.cos(pitch), f = [cp * Math.cos(yaw), Math.sin(pitch), cp * Math.sin(yaw)], r = [-Math.sin(yaw), 0, Math.cos(yaw)]; let B = [r, cross(r, f), f.map(x => -x)];
  if (st.ear) { // the canals adapt to steady spin, then report the change as tumbling when the head turns
    const O = B.map(b => b[2] * w); if (!ear.on) { ear.lag = O.slice(); ear.on = true; } const k = 1 - Math.exp(-dt / 6);
    for (let i = 0; i < 3; i++) { const s = O[i] - ear.lag[i]; ear.lag[i] += s * k; ear.e[i] += (s * .75 - ear.e[i] * .9) * dt; }
    const a = Math.hypot(...ear.e); if (a > 1e-5) { const n = ear.e.map(x => x / a), Wv = n.map((x, i) => B[0][i] * n[0] + B[1][i] * n[1] + B[2][i] * n[2]), ca = Math.cos(a), sa = Math.sin(a); B = B.map(b => { const x = cross(Wv, b), d = dot(Wv, b) * (1 - ca); return b.map((v, i) => v * ca + x[i] * sa + Wv[i] * d); }); }
  } else ear.on = false;
  if (h === undefined) { const d = dOf(me.z), sh = st.view === 'foot' && !me.air ? shore(mapOf(me.S).m, d) : 9, wade = sh < 0 && (d <= 0 || roadIn(mapOf(me.S).m, d) < 0) ? Math.min(.95, -sh * .12) : 0; eyeDip += (wade - eyeDip) * Math.min(1, dt * 6); h = me.h + (st.view === 'lift' ? 1.65 * (1 - liftT) : st.view === 'fly' ? 1.2 * (1 - me.h / R) : 1.65 - eyeDip); }
  return { S, h, z, B, fov: fv };
}

// ---------- light: day, sunset and night ----------
const LOOK = {
  L: [[0, .80, .60], norm([.46, .25, -.85]), norm([-.25, .72, .50])], uSunC: [[1.95, 1.80, 1.54], [1.10, .42, .22], [.085, .11, .20]], uAmbU: [[.39, .47, .62], [.25, .165, .30], [.050, .052, .115]], uAmbD: [[.27, .27, .28], [.21, .105, .155], [.050, .030, .055]],
  uAirC: [[.52, .72, .82], [.80, .30, .30], [.060, .034, .095]], uAirT: [[.10, .30, .66], [.20, .10, .34], [.012, .014, .050]], uAirS: [[.55, .48, .36], [.80, .34, .10], [.02, .02, .04]], uLit: [0, .82, 1], uDusk: [0, 1, 0], uDim: [.55, .45, 1], uTint: [0, .92, .26], uWet: [0, .72, 1], uLamp: [0, .75, 1], blo: [.08, .26, .36], cut: [.95, .78, .66], gr: [.35, .8, 1]
};
const MOODS = ['day', 'sunset', 'night'];
function look() { const k = st.lk, m = v => Array.isArray(v[0]) ? v[0].map((_, i) => v[0][i] * k[0] + v[1][i] * k[1] + v[2][i] * k[2]) : v[0] * k[0] + v[1] * k[1] + v[2] * k[2], o = {}; for (const n in LOOK) o[n] = m(LOOK[n]); o.uL = norm(o.L); return o; }

// ---------- drawing ----------
let scale = 1, slow = 0, fast = 0, FB = null;
const view = $('view'); function fit() { const d = Math.min(devicePixelRatio || 1, 1.5) * scale, a = Math.max(8, Math.round(view.clientWidth * d)), b = Math.max(8, Math.round(view.clientHeight * d)); if (cv.width !== a || cv.height !== b || !FB) { cv.width = a; cv.height = b; screens(a, b); } }
function screens(a, b) {
  if (FB) { for (const f of FB.f) gl.deleteFramebuffer(f); for (const r of FB.r) gl.deleteRenderbuffer(r); for (const t of FB.t) gl.deleteTexture(t); }
  const s = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), rb = fmt => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, fmt, a, b); return r; }, c = rb(gl.RGBA8), z = rb(gl.DEPTH24_STENCIL8), ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, z);
  const T = [], F = []; let x = a, y = b; for (let i = 0; i < 6; i++) { const t = tex(9, Math.max(1, x), Math.max(1, y)); T.push(t); F.push(target(t)); x >>= 1; y >>= 1; } FB = { ms, T, F, f: [ms, ...F], r: [c, z], t: T.map(q => q.t) }; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
let refit = true; const sizeWatch = new ResizeObserver(() => refit = true); sizeWatch.observe(view); // resizing clears the canvas, so it waits for the next frame
const toCam = (S, h, z, Sc, ey) => { const a = (S - Sc) / R, s = Math.sin(a / 2); return [(R - h) * Math.sin(a), 2 * R * s * s + h * Math.cos(a) - ey[1], z - ey[2]]; };
function ribbon(out, pts, col, wd, dash) {
  let Q, len = 0; const E = []; for (const p of pts) { if (Q) len += Math.hypot(p[0] - Q[0], p[1] - Q[1], p[2] - Q[2]); E.push([p, len]); Q = p; }
  for (let i = 0; i < E.length - 1; i++) { const a = E[i][0], b = E[i + 1][0]; if (dash && (E[i][1] / dash) % 1 > .5) continue; const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = v => { const c = cross(t, v), l = Math.hypot(...c) || 1, D = Math.hypot(...v), k = clamp(wd, D * .0015, D * .0042) / l; return c.map(x => x * k); }, na = n(a), nb = n(b), q = (p, m, s) => out.push(p[0] + m[0] * s, p[1] + m[1] * s, p[2] + m[2] * s, ...col); q(a, na, 1); q(a, na, -1); q(b, nb, 1); q(a, na, -1); q(b, nb, -1); q(b, nb, 1); }
}
// walkers in linen and pastels, on both pavements and the boardwalk
const PEOPLE = Array.from({ length: 78 }, (_, i) => ({ o: hs(i, 1, 1) * 260, d: hs(i, 2, 1) < .5 ? -1 : 1, v: 1.0 + .5 * hs(i, 3, 1), way: i % 5 < 2 ? 0 : i % 5 < 4 ? 1 : 2, l: hs(i, 5, 1) - .5, s: .9 + .16 * hs(i, 6, 1), c: PASTEL[Math.floor(hs(i, 7, 1) * 7)], run: hs(i, 8, 1) > .9 }));
let traffic = [], roadSet = { S: 1e9, z: 0, r: [] };
function moveTraffic(Sc, dc, hc) {
  traffic = []; const od = odRange(), { m: mc, c } = mapOf(Sc), rel = (m, j) => { const x = m - mc + j * P; return N === 1 ? wrapTo(x, C) : x; };
  if (od.L > 60) { const n = Math.max(2, Math.round(od.L / 41)), gap = od.L / n; for (const dir of [1, -1]) for (let i = 0; i < n; i++) { const m = od.a + ((i * gap + (hs(i, dir + 5, 4) - .5) * gap * .5 + dir * VC * time) % od.L + od.L) % od.L, x = rel(m, 0); if (Math.abs(x) > 700) continue; traffic.push({ S: Sc + x, z: zOf(odAt(m) - dir * LANE), y: dir > 0 ? 0 : Math.PI, v: VC, k: i * 2 + (dir > 0), dir }); } }
  if (dm.W - dm.sea > 60 && hc < 900) {
    if (Math.hypot(wrapTo(Sc - roadSet.S, C), dc - roadSet.d) > 60 || roadSet.D !== st.D) { const s = new Map(), n = 11; for (const j of N === 1 ? [0] : [-1, 0, 1]) for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { let m = mc - j * P + a * RC; if (N === 1) m = M0 + (((m - M0) % P) + P) % P; if (m < M0 || m >= M0 + P) continue; for (const [r] of rGrid.get(gridKey(Math.floor(m / RC), Math.floor(dc / RC) + b)) || []) { const q = ROAD[r]; if (q.name !== 'Ocean Drive' && q.len > 130 && q.hw > 4.2) s.set(r * 4 + j + 1, [r, j]); } } roadSet = { S: Sc, d: dc, D: st.D, r: [...s.values()] }; }
    const dm1 = dm.W - dm.sea - 2; for (const [ri, j] of roadSet.r) { const r = ROAD[ri], fast = r.hw > 6.4, gap = fast ? 62 : 95, n = Math.floor(r.len / gap), v = fast ? 15 : 9; for (let i = 0; i < n; i++) for (const sd of [1, -1]) { if (hs(i, ri, sd + 9) > .75) continue; const l = ((i * gap + sd * v * time + 40 * hs(i, ri, 3)) % r.len + r.len) % r.len, a = roadAt(r, l), o = r.hw * .42 * sd, m = a[0] + a[3] * o * -1, d = a[1] + a[2] * o; if (m < M0 || m >= M0 + P || d > dm1 || d < 1) continue; const x = rel(m, j); if (Math.hypot(x, d - dc) > 640) continue; traffic.push({ S: Sc + x, z: zOf(d), y: Math.atan2(-a[3] * sd, a[2] * sd), v, k: ri * 31 + i * 2 + (sd > 0) }); } }
  }
}
function boats(Sc) { const o = [], w0 = dm.sea - dm.sand; if (w0 < 13) return o; const n = Math.max(1, Math.round(C / 300)), gap = C / n, k0 = Math.round(Sc / gap); for (let i = -2; i <= 2; i++) for (const dir of [1, -1]) { const k = k0 + i, id = ((k % n) + n) % n; if (n < 4 && Math.abs(i) > n / 2) continue; const v = 13 + 7 * hs(id, dir + 1, 51), x = wrapTo(((id + .5 * (dir > 0)) * gap + dir * v * time) - Sc, C), z = dm.zB + dm.sand + w0 * (dir > 0 ? .42 : .74) + 2 * Math.sin(time * .2 + id); o.push({ x, z, dir, id, y: .06 * Math.sin(time * 2.1 + id) }); } return o; }
const roofD = () => dm.W - dm.sea;
function draw(dt) {
  const cam = camera(dt), out = st.view === 'out', now = performance.now(), Lk = look();
  const thC = out ? orb.az : 0, Sc = out ? wrapTo((thC - spin) * R, C) : cam.S, A = out ? thC : cam.S / R + spin, here = mapOf(Sc), mc = here.m, dc = clamp(dOf(out ? 0 : cam.z), -dm.sea, DT + 3000);
  if (geoDirty) { buildSheets(); geoDirty = false; }
  const mv = Math.hypot(wrapTo(Sc - gen.S, C), dOf(cam.z) - gen.d); if (instDirty || gen.out !== out || (!out && (mv > 20 + cam.h * .15 || Math.abs(cam.h - gen.h) > 30 + gen.h * .3) && now - gen.t > 120)) { plant(Sc, out ? 0 : cam.z, out ? 0 : Math.max(0, cam.h - 2), out); instDirty = false; }
  if (!out && cam.h < 25 && dm.sand > 3 && Math.hypot(wrapTo(Sc - tuftAt.S, C), cam.z - tuftAt.z) > 3) tufts(Sc, cam.z); if (out || cam.h >= 25) PV.tuft.c = 0;
  if (!out || C < 4000) nearMap(N === 1 && P < NW.w ? M0 + P / 2 : clamp(mc, M0, M0 + P), out ? 60 : Math.max(dc, 0));
  const as = cv.width / cv.height, ty = Math.tan(cam.fov * Math.PI / 360) * (as < 1 ? 1.12 : 1), tx = ty * as, [r, u, b] = cam.B;
  const VP = new Float32Array([r[0] / tx, u[0] / ty, 0, -b[0], r[1] / tx, u[1] / ty, 0, -b[1], r[2] / tx, u[2] / ty, 0, -b[2], 0, 0, 0, 0]), ey = [0, cam.h, cam.z], Ls = norm([.5, -.2, .84]), ca = Math.cos(A), sa = Math.sin(A);
  const oi = new Int32Array(8), of = new Float32Array(8); K.forEach((k, i) => { const x = Sc / k.l, f = Math.floor(x); oi[i * 2] = f; oi[i * 2 + 1] = k.N; of[i * 2] = x - f; of[i * 2 + 1] = 1 / k.l; });
  const ribL = C / Math.max(6, Math.round(C / clamp(.55 * dm.H, 7, 500))), wet = !out && cam.h < 60 ? Lk.uWet * ss(60, 25, cam.h) : 0, bR = out ? (C < 9000 ? 1e6 : 0) : ((touch ? 700 : 1400) + cam.h * 1.5) * ss(9000, 5000, cam.h);
  UN = { ...Lk, uVP: VP, uEye: ey, uLo: [Ls[0] * ca + Ls[1] * sa, -Ls[0] * sa + Ls[1] * ca, Ls[2]], uLs: Ls, uR: R, uW: dm.W, uH: dm.H, uHw: dm.Hw, uDS: 0, uT: time % 3600, uOut: out ? 1 : 0, uMir: 0, uOff: 0, uOi: oi, uOf: of, uCl: ss(200, 700, dm.H) * (1 - .35 * st.lk[1]), uMap: [mc, M0, P, dm.zB], uSea: [dm.sand, LT, DT, out ? 0 : dc], uFD: 1, uFC: 2, uND: 3, uNC: 4, uNW: [NW.x, NW.y, 1 / NW.w, 1 / NW.h], uBR: Math.max(bR, 1), uWet: wet,
    uB: new Float32Array([...r, ...u, ...b]), uTan: [tx, ty], uA: A, uPix: 2 * ty / cv.height, uPx: cv.height / (2 * ty), uLift: 0, uPan: sheets.panel, uHub: 0, uPl: 0, uRad: out ? 1.4 * Math.sqrt(R / 60) : dm.rs, uTop: R - dm.rh, uRib: [(Sc / ribL) % 256, 1 / ribL], uSpin: Sc, uEng: 1, uTx: 6, uName: [...SIGN.ship, Math.max(3, Math.round(C / (dm.W * .40 * SIGN.ship[2] * 2.2)))], uAt: SIGN.at, uShade: .46 * st.lk[0] };
  for (const [i, T] of [[1, farT.D], [2, farT.C], [3, nearT.D], [4, nearT.C]]) bind(i, T);
  gl.bindFramebuffer(gl.FRAMEBUFFER, FB.ms); gl.viewport(0, 0, cv.width, cv.height); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  use(PR.sky, { uMir: wet > 0 ? 1 : 0 }); full(); gl.enable(gl.DEPTH_TEST);
  const sheet = (Q, k, e) => { use(Q, e); gl.bindVertexArray(sheetV); gl.drawElements(gl.TRIANGLES, sheets[k][1], gl.UNSIGNED_INT, sheets[k][0] * 4); }, inst = (Q, v, n, c, e) => { if (!c) return; use(Q, e); gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLES, 0, n, c); };
  // everything that moves
  moveTraffic(Sc, out ? 0 : dOf(cam.z), out ? 1e9 : cam.h); const pe = [], bl = [], near = [...gen.pa], far = [...gen.pf], gx = wrapTo(gen.S - Sc, C), gsh = l => l.map(q => { const c = q.slice(); c[0] += gx; return c; }), au = gsh(near), fa = gsh(far), drive = st.view === 'drive';
  for (const t of traffic) { const x = t.S - Sc; if (drive && Math.hypot(wrapTo(t.S - me.S, C), t.z - me.z) < (car.cruise || car.demo || me.h > 0 ? (t.dir ? Math.abs(turnTo(t.y, car.hd)) < 1 ? 12 : 4 : 5) : 2.2)) continue; (Math.hypot(x, t.z - cam.z, cam.h) < 75 ? au : fa).push([x, 0, t.z, 0, t.y, 1, 0, ...PAINT[Math.floor(hs(t.k, 1, 8) * 9)]]); }
  if (!out && cam.h < 400) for (const p of PEOPLE) { const S = Sc + wrapTo(p.o + p.d * p.v * (p.run ? 2.4 : 1) * time - Sc, 260 > C ? C : 260), m = mapOf(S).m, d = p.way === 2 ? -dm.sand * .34 + p.l * 1.2 : p.way ? odAt(m) + 7.2 + p.l * 1.1 : odAt(m) - 7.4 + p.l * 1.1, z = zOf(d); if (d > roofD() - 1 || p.way && p.way < 2 && bAt(m, d, .25)) continue; const dz = z - cam.z, nr = cam.h < 3 ? ss(9, 3, Math.hypot(S - Sc, dz)) * Math.max(0, 1.7 - Math.abs(dz)) : 0; pe.push([S - Sc, 0, z + (dz < 0 ? -nr : nr), 0, p.d < 0 ? Math.PI : 0, p.s, time * p.v * (p.run ? 7 : 4.4) + p.o, ...p.c]); }
  for (const o of balls) bl.push([o.S - Sc, o.h, o.z, 0, 0, 1, 0, 1, 1, 1]); const bo = out ? [] : boats(Sc); props('person', pe); props('ball', bl); props('auto', au); props('far', fa); props('boat', bo.map(q => [q.x, q.y - .1, q.z, 0, q.dir > 0 ? 0 : Math.PI, 1, 0, 1, 1, 1])); props('ride', out ? [] : [drive ? [me.S - Sc, me.h, me.z, 0, car.hd, 1, 0, 1, 1, 1] : [wrapTo(ride.S - Sc, C), 0, ride.z, 0, ride.y, 1, 0, 1, 1, 1]]);
  // which blocks of buildings are in reach
  const pass = [], js = N === 1 ? [0] : N === 2 ? [0, mc > M0 + P / 2 ? 1 : -1] : [-1, 0, 1], dMax = roofD(); if (!out || C < 9000) for (const j of js) for (const q of GRP) { if (q.s1 < M0 || q.s0 > M0 + P || q.d0 > dMax) continue; const hw = (q.s1 - q.s0) / 2, x = Math.abs(N === 1 ? wrapTo((q.s0 + q.s1) / 2 - mc, C) : (q.s0 + q.s1) / 2 - mc + j * P), gs = Math.max(0, x - hw), gd = Math.max(0, q.d0 - dc, dc - q.d1), e = gs + Math.max(0, gd - bR * .3); if (e > (q.tall && !out ? 9000 : bR)) continue; pass.push([q, j, gs + gd]); } pass.sort((a, b) => a[2] - b[2]);
  const offs = j => j * P - mc, DS = { uDS: gx }, D0 = {};
  const city = (s, lim, e = {}) => { for (const [k, Q, nk, vk] of [['wall', PR['wall' + s], 'nw', 'wv'], ['roof', PR['roof' + s], 'nr', 'rv']]) { use(Q, e); let lj = null; for (const [q, j, g] of pass) { if (g > lim) break; if (j !== lj) { gl.uniform1f(Q.u.uOff[0], offs(j)); lj = j; } gl.bindVertexArray(q[vk]); gl.drawArraysInstanced(gl.TRIANGLES, 0, k === 'wall' ? 6 : 3, q[nk]); } } };
  const green = (s, e = {}, from = 0) => { for (const p of plants) p.s.forEach((m, i) => { if (i % 3 >= from) inst(PR[m.kind + s], s === 'S' && i === 0 ? pS(p.s[0]) : m.v, s === 'S' && i === 0 ? plants[0].s[1].n : m.n, m.c, { uOff: offs(p.j), ...e }); }); };
  const things = (s, e = {}, only) => { for (const k of only || Object.keys(PV)) if (k !== 'tuft') inst(PR['prop' + s], PV[k].v, PV[k].n, PV[k].c, { ...(STILL.has(k) ? DS : D0), ...e }); };
  const signs = e => { if (!SIGN.n) return; for (const j of js) inst(PR.sign, SIGN.v, 6, SIGN.n, { uTx: 5, uOff: offs(j), ...e }); };
  if (wet > 0) { const e = { uMir: 1 }; city('', 170, e); things('', e, ['lamp', 'person', 'auto', 'ride']); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); signs(e); gl.depthMask(true); sheet(PR.ground, 'ground'); gl.disable(gl.BLEND); } else sheet(PR.ground, 'ground');
  if (st.lk[0] > .03) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); city('S', out ? 1e9 : 900); green('S'); things('S'); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.disable(gl.BLEND); }
  city('', 1e9); green(''); things(''); inst(PR.prop, PV.tuft.v, PV.tuft.n, PV.tuft.c, DS);
  fill(spI, new Float32Array(Array.from({ length: SPOKES }, (_, i) => [wrapTo(i * C / SPOKES - Sc, C), spokeZ(), 0, 0]).flat())); inst(PR.spoke, spV, spB.length / 2, SPOKES, D0);
  sheet(PR.hull, 'hull');
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); signs();
  const rb = []; for (const q of bo) for (const sd of [-1, 1]) { const pts = []; for (let i = 0; i < 14; i++) pts.push(toCam(Sc + q.x - q.dir * (4 + i * 3.4), .07, q.z + sd * (.7 + i * .42), Sc, ey)); wake(rb, pts, .34); }
  for (const o of balls) { const f = p => toCam(p[0], p[1], p[2], Sc, ey); if (o.gh.length > 1) ribbon(rb, o.gh.filter((_, i) => i % 3 === 0 || i === o.gh.length - 1).map(f), [.35, .98, .92, .8], .016, .5); ribbon(rb, [...o.tr, [o.S, o.h, o.z]].map(f), [1, .16, .52, .95], .026); }
  if (rb.length) { fill(ribB, new Float32Array(rb)); use(PR.rib); gl.bindVertexArray(ribV); gl.drawArrays(gl.TRIANGLES, 0, rb.length / 7); }
  if (UN.uCl > .01) sheet(PR.cloud, 'ground', { uLift: dm.H * .62 });
  sheet(PR.glass, 'hub', { uPan: 3 / (2 * dm.Lh), uHub: 12 / TAU }); sheet(PR.glass, 'canopy'); gl.depthMask(true); gl.disable(gl.BLEND);
  film(Lk);
  if (out) { const px = 2 * orb.d * R * ty / view.clientHeight, raw = px * 130, p = 10 ** Math.floor(Math.log10(raw)), n = [1, 2, 5, 10].reduce((a, c) => Math.abs(c * p - raw) < Math.abs(a * p - raw) ? c : a) * p; $('bar').style.width = n / px + 'px'; setText('barT', dist(n)); }
}
const STILL = new Set(['lamp', 'shade', 'tower', 'bird']), shV = new Map(), pS = m => { if (!shV.has(m)) shV.set(m, vao([[palmLow, 9, [[0, 3, 0], [1, 3, 3], [2, 3, 6]]], [m.i, 5, [[3, 4, 0], [4, 1, 4]], 1]])); return shV.get(m); }, palmLow = buf(palm(5, 3, 12, 3));
function wake(out, pts, a) { for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], f = a * (1 - i / pts.length), g = a * (1 - (i + 1) / pts.length), wa = .16 + i * .05, v = (o, z, k) => out.push(o[0], o[1], o[2] + z, .95, .97, 1, k); v(p, -wa, f); v(p, wa, f); v(q, wa, g); v(p, -wa, f); v(q, wa, g); v(q, -wa, g); } }
function film(Lk) { // resolve, bloom, grade
  const { T, F } = FB, n = T.length; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, FB.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F[0]); gl.blitFramebuffer(0, 0, T[0].a, T[0].b, 0, 0, T[0].a, T[0].b, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST);
  const go = (Q, i, e) => { gl.bindFramebuffer(gl.FRAMEBUFFER, i < 0 ? null : F[i]); const t = i < 0 ? T[0] : T[i]; gl.viewport(0, 0, t.a, t.b); use(Q, e); full(); };
  for (let i = 1; i < n; i++) { bind(9, T[i - 1]); go(PR.down, i, { uTx: 9, uPxl: [.5 / T[i - 1].a, .5 / T[i - 1].b].map(v => v * 2), uCut: i === 1 ? Lk.cut : 0 }); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = n - 1; i > 1; i--) { bind(9, T[i]); go(PR.up, i - 1, { uTx: 9, uPxl: [1 / T[i].a, 1 / T[i].b], uK: .85 }); } gl.disable(gl.BLEND);
  bind(9, T[0]); bind(10, T[1]); go(PR.film, -1, { uTx: 9, uBl: 10, uRes: [T[0].a, T[0].b], uBlo: Lk.blo, uGr: Lk.gr, uVhs: st.vhs ? 1 : 0 });
}

// ---------- loop ----------
let last = 0, hud = 0, avg = 16; const ride = { S: 0, z: 0, y: 0 };
function step(dt) { { const g = MOODS.indexOf(st.mood), k = dt / 1.8; let t = 0; st.lk = st.lk.map((v, i) => { const u = v + clamp((i === g ? 1 : 0) - v, -k, k); t += u; return u; }).map(v => v / t); }
  if (touring()) return stepTour(dt); time += dt; if (!st.still) spin = (spin + w * dt) % TAU;
  if (tween) { tween.t += dt / tween.dur; const u = ss(0, 1, tween.t), last = tween.t >= 1; st.x = mix(tween.x0, tween.x1, u); const T = tween; resize(last ? T.end : Math.exp(mix(T.a, T.b, u))); if (last) tween = null; }
  if (st.view !== 'out') { const n = Math.ceil(dt / .012); for (let i = 0; i < n; i++) stepMe(dt / n); } balls.forEach(o => stepBall(o, dt)); }
function tick(t) {
  const raw = t - last, dt = clamp(raw / 1000, .001, .05); last = t; if (refit) { refit = false; fit(); } edgeTurn(dt); step(dt); draw(dt);
  if (raw < 200) { avg += (raw - avg) * .05; if (avg > 26 && ++slow > 40 && scale > .6) { scale *= .85; slow = 0; refit = true; } else if (avg < 17.6 && scale < 1 && ++fast > 400) { scale = Math.min(1, scale * 1.1); fast = 0; refit = true; } }
  if (t - hud > 90) { hud = t; const o = st.view === 'out', dr = st.view === 'drive'; setText('mG', o ? num(st.x ** 2, 2) + ' g' : num(felt, 2) + ' g'); setText('mGl', o ? 'Gravity at the floor' : me.air ? 'You feel, in mid-air' : 'Gravity you feel'); $('mHw').hidden = o || st.view === 'foot' && !me.air; setText('mHl', dr ? 'Car' : 'Height'); setText('mH', dr ? num(Math.abs(car.v) * 2.23694) + ' mph' : dist(Math.max(me.h, 0))); setText('where', o ? 'The Magic City from outside' : placeName()); $('dot').hidden = !held || dr || touring(); if (tour) tourHud(); if (t > say0 && !touring()) $('say').classList.remove('on'); }
  requestAnimationFrame(tick);
}

// ---------- controls ----------
const HELP = touch ? { foot: 'Drag to look. Use the pad to walk.', drive: 'The pad steers. Drag to look around.', lift: 'Drag to look around on the way up.', fly: 'Drag to look. The pad flies where you look.', out: 'Drag to orbit. Pinch to zoom.', tour: 'Drag to look around.' }
  : { foot: 'W A S D to walk, Shift to run, Space to jump', drive: 'W and S for gas and brake, A and D to steer, Space to hop', lift: '', fly: 'W A S D to fly, E and Q for up and down, Shift for speed', out: 'Drag to orbit. Scroll to zoom.', tour: 'J, K and L to rewind, pause and fast-forward, W A S D to take over' };
function setHelp() { const v = tour ? 'tour' : st.view, t = HELP[v]; if (touch || v === 'out') return setText('help', t); setText('help', held ? [t, v === 'foot' ? 'click to throw, G to drop' : '', 'Esc to free the mouse.'].filter(Boolean).join(', ') : `Click to look around with the mouse.${t ? ' ' + t + '.' : ''}`); }
function parkRide() { const m = clamp(HEART + 22, M0, M0 + P); ride.S = m - HEART; ride.z = zOf(odAt(m) - LANE); ride.y = 0; }
function setView(v, quiet) {
  const was = st.view; if (v === 'lift' && was === 'lift') liftDir = -liftDir; else if (v === 'lift') { liftT = 0; liftDir = 1; me.S = 0; me.yaw = -.5; me.pitch = .05; }
  st.view = v; auto = null; car.demo = false; floatT = 0; if (v !== was) me.air = false;
  if (v === 'foot') { if (was === 'lift' || was === 'fly' && me.h > 60) { me.S = was === 'lift' ? 6 : me.S; me.z = was === 'lift' ? zOf(PATH) : me.z; } if (was === 'drive') { ride.S = me.S; ride.z = me.z; ride.y = car.hd; me.z += 1.8 * Math.cos(car.hd); me.S -= 1.8 * Math.sin(car.hd); } me.h = 0; me.air = false; me.vs = me.vh = me.vz = 0; me.z = clamp(me.z, -dm.W / 2 + 1, dm.W / 2 - 1); if (was !== 'foot') me.pitch = clamp(me.pitch, -.2, .35); clearSpot(); }
  if (v === 'drive' && was !== 'drive') { const m = clamp(mapOf(me.S).m, odRange().a + 30, odRange().b - 30), near = was === 'foot' && Math.hypot(wrapTo(ride.S - me.S, C), ride.z - me.z) < 60; if (near && Math.abs(dOf(ride.z) - odAt(mapOf(ride.S).m)) < 6) { me.S = ride.S; } else me.S = N > 1 ? wrapTo(m - HEART, C) : m - HEART; car.hd = Math.cos(me.yaw) >= 0 ? 0 : Math.PI; me.z = zOf(odAt(mapOf(me.S).m) - (car.hd ? -1 : 1) * LANE); me.h = 0; me.air = false; car.v = 0; car.cruise = true; car.uturn = 0; car.look = car.lookP = 0; car.t = 0; chase = car.hd; $('cruise').setAttribute('aria-pressed', true); }
  if (v === 'fly' && was !== 'fly') { me.h = Math.max(me.h, Math.min(dm.H * .55, 160)); me.pitch = Math.min(me.pitch, -.05); }
  for (const b of $('views').children) b.setAttribute('aria-pressed', b.dataset.v === v); setText('liftL', v === 'lift' && liftDir > 0 ? 'Back down' : 'Ride to the hub'); setHelp(); document.body.classList.toggle('outside', v === 'out'); if (v === 'out') release(); $('scale').hidden = v !== 'out'; $('pad').hidden = !touch || v === 'out' || v === 'lift'; for (const k of ['throw', 'drop', 'spdw']) $(k).hidden = v === 'out'; $('jump').hidden = v !== 'foot'; $('cruise').hidden = v !== 'drive'; if (!quiet) cutIn();
}
function cutIn() { if (calm) return; cv.classList.remove('cut'); void cv.offsetWidth; cv.classList.add('cut'); }
function clearSpot() { // set down on the nearest open, dry ground
  const ok = (S, z) => { const m = mapOf(S).m, d = dOf(z); return Math.abs(z) < dm.W / 2 - 1.5 && !bAt(m, d, .8) && dry(m, d) && !spokeNear(S, z, .6); }; if (ok(me.S, me.z)) return;
  for (let r = 2; r < 1500; r += 2 + r * .06) for (let i = 0; i < 20; i++) { const S = me.S + r * Math.cos(i * TAU / 20), z = me.z + r * Math.sin(i * TAU / 20); if (ok(S, z)) { me.S = wrapTo(S, C); me.z = z; return; } }
  me.S = 0; me.z = zOf(PATH);
}
function setMood(v) { st.mood = v; for (const b of $('moods').children) b.setAttribute('aria-pressed', b.dataset.m === v); }
$('views').onclick = e => { const b = e.target.closest('button'); if (b) { leaveTour(); setView(b.dataset.v); } };
$('moods').onclick = e => { const b = e.target.closest('button'); if (b) setMood(b.dataset.m); };
$('dia').oninput = e => { leaveTour(); tween = null; resize(t2d(+e.target.value), !$('hold').checked); };
$('spn').oninput = e => { leaveTour(); tween = null; let x = +e.target.value; for (const g of [.1654, .3794, 1]) if (Math.abs(x - Math.sqrt(g)) < .012) x = Math.sqrt(g); st.x = x; w = x * Math.sqrt(G / R); balls.length = 0; if (!x) say('No spin, no gravity. Jump and you keep going.'); labels(); };
$('sizes').onclick = e => { const b = e.target.closest('button'); if (b) { leaveTour(); const s = SIZES[+b.id.slice(4)]; goTo(s.D, s.g, 3.2); } };
$('throw').onclick = () => { leaveTour(); throwBall(); }; $('drop').onclick = () => { leaveTour(); dropBall(); }; $('jump').onclick = () => { leaveTour(); jump = true; };
$('spd').oninput = e => { st.throwV = +e.target.value; setText('spdO', st.throwV + ' m/s'); };
const tog = (id, f) => { $(id).onclick = () => { const v = $(id).getAttribute('aria-pressed') !== 'true'; $(id).setAttribute('aria-pressed', v); f(v); }; };
tog('ear', v => { st.ear = v; if (v) say('Now turn your head quickly. The faster the spin, the more the world seems to tumble.', 8000); }); tog('still', v => st.still = v); $('still').setAttribute('aria-pressed', st.still); tog('vhs', v => st.vhs = v); tog('cruise', v => { leaveTour(); $('cruise').setAttribute('aria-pressed', v); car.cruise = v; if (v) { const { m } = mapOf(me.S), o = odRange(); if (m < o.a || m > o.b || Math.abs(dOf(me.z) - odAt(m)) > 9) setView('foot', true), setView('drive'); } });
tog('music', v => { try { Music.play(v); } catch { $('music').setAttribute('aria-pressed', false); say('This browser would not start the sound.'); } });
$('more').onclick = () => { const o = document.body.classList.toggle('open'); $('more').setAttribute('aria-expanded', o); };
$('full').onclick = () => { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); p?.catch?.(() => say('Full screen is not allowed here.')); };
// ---------- tours ----------
// A tour runs on its own clock. Walking, driving and balls are simulated in fixed steps and every step is kept,
// so the tour can be paused, wound back, wound on or scrubbed and always shows the same moment at the same time.
const TDT = 1 / 60; let tour = null; // tour.mode: play, pause, wind (tour.k times speed, negative for back), live (over, and the world runs on)
const touring = () => !!tour && tour.mode !== 'live';
const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function sizeTo(D, g) { const x = Math.sqrt(g); if (st.D === D && st.x === x) return; st.D = D; st.x = x; setRing(); $('dia').value = d2t(D); $('spn').value = x; labels(); }
const growD = t => Math.exp(mix(Math.log(120), Math.log(120000), ss(3, 33, t))), growT = D => { let a = 3, b = 33; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; growD(m) < D ? a = m : b = m; } return a; };
const CRUISE0 = 2640, passing = name => (MAP.h.find(h => h[0].includes(name))[1] - CRUISE0) / VC - 1.2; // a moment before the car draws level
const ease = (a, b, t0, t1, t) => mix(a, b, ss(t0, t1, t));
const TOURS = {
  cruise: { D: 1800, g: 1, mood: 'sunset', dur: 114, end: 'End of the tour. The car is still cruising, and the wheel is yours.',
    init() { me.S = CRUISE0 - HEART; me.yaw = 0; setView('drive', true); },
    caps: () => [[0, 'North on Ocean Drive from 6th Street, at about 20 mph.'], [9, 'Driving with the spin adds to it, so you weigh 1.2 g in here.'], [passing('The Colony'), 'The Colony, on the left.'], [33, 'The road climbs ahead because the ring is 1.8 km across. Drive 5.7 km and you are back where you started.', 10], [passing('Breakwater'), 'The Breakwater, between 9th and 10th Streets.'], [passing('Clevelander'), 'The Clevelander, just past 10th Street.'], [passing('Casuarina'), 'Villa Casa Casuarina, just past 11th Street.'], [88, 'That sunset is painted on the roof glass.'], [passing('Carlyle'), 'The Carlyle, just before 13th Street.', 4.4], [passing('Cardozo') + .2, 'And the Cardozo, just after it.']] },
  float: { D: 120, g: 1, dur: 36, end: 'End of the tour. The car is yours.',
    init() { me.S = 0; me.yaw = Math.PI; setView('drive', true); car.cruise = false; car.demo = true; },
    caps: () => [[0, 'Driving against the spin. At 54 mph the car will cancel it completely.', 4.2], [4.5, 'Weightless. The car is standing still in space, and the road is sliding past beneath it.', 8], [13, 'Everyone on the street is being carried round. You have stopped going round.', 4.4], [18, 'Back on the road, the car slows down and its weight returns.', 8]] },
  orbit: { D: 120, g: .168, dur: 46, end: 'End of the tour. The ball will keep going round. Throw another.',
    init() { me.S = -8; me.z = zOf(PATH); me.yaw = Math.PI; me.pitch = .02; launch(-w * (R - 1.55), 0, 0); balls[balls.length - 1].gh = []; },
    go(t) { me.yaw = t < 30 ? ease(Math.PI, 0, 21, 26, t) : ease(0, -Math.PI, 37, 38.8, t); me.pitch = ease(.02, .12, 2, 9, t) - ease(0, .10, 21, 26, t); me.z = zOf(PATH) + ease(0, 1.5, 16, 19, t); },
    caps: () => [[0, 'A ball thrown against the spin, at exactly the floor’s speed.', 5], [6, 'It is standing still in space while the ring turns under it, so it never lands.', 8], [16, 'Step aside, and turn round.', 5], [26, 'Here it comes from the other way, still at the height it was thrown.', 8], [37.6, 'One full lap of the ring in 38 seconds.']] },
  run: { D: 120, g: .05, dur: 27, end: 'End of the tour. You will drift until the roof or the street meets you.',
    init() { me.S = -8; me.z = zOf(PATH); me.yaw = Math.PI; me.pitch = .05; auto = { t: 60 }; },
    go(t) { if (!me.air && t > 2 && felt < .002) { auto = null; me.air = true; me.vs = -w * R; me.vz = 0; me.vh = .9; me.h = 1e-3; } me.pitch = ease(.05, -.5, 11, 17, t); },
    caps: () => [[0, 'Running against the spin, on a ring with a twentieth of Earth’s gravity.', 4], [4.2, 'Every stride cancels a little more of the spin, so you keep getting lighter.', 3.8], [8.4, 'Weightless. The last step sends you drifting off the street.', 7], [17, 'The city slides past below at 12 mph, and nothing pulls you back down to it.', 8]] },
  grow: { D: 120, g: 1, dur: 41, end: 'End of the tour. The whole city is yours to explore.',
    init() { me.S = 0; me.z = zOf(PATH); },
    at(t) { let D = growD(t); if (calm) D = SIZES.filter(s => s.g === 1 && s.D <= D * 1.001).pop().D; sizeTo(t >= 33 ? 120000 : D, 1); me.S = 0; me.z = zOf(PATH); me.h = 0; me.yaw = -.12; me.pitch = ease(.40, .26, 22, 33, t); felt = 1; },
    caps: () => [[0, 'Three blocks of Ocean Drive, wrapped round a ring 120 m across.', 5], [growT(450), '450 m across, and ten blocks aboard.', 3.4], [growT(1800), '1.8 km. The size of the Stanford torus, from a 1975 NASA design study.', 4], [growT(4400), '4.4 km. The whole mapped coast now fits once round.', 3], [growT(9000), '9 km, a little wider than an O’Neill cylinder.', 4], [growT(50000), 'Now the bay and downtown are coming aboard.', 4], [33.4, '120 km. You weighed 1 g all the way, while the spin fell from 3.9 rpm to 0.12.', 7.6]] },
  arch: { D: 120000, g: 1, mood: 'night', dur: 34, end: 'End of the tour. Fly up for a closer look.',
    init() { },
    at(t) { me.S = 190; me.z = zOf(-dm.sand * .5); me.h = 0; me.yaw = -.05; me.pitch = ease(.08, 1.40, 5, 27, t); felt = 1; },
    caps: () => [[0, 'Night on the beach, on a ring 120 km across.', 5], [6.5, 'Follow the lights north. The city climbs into the sky.', 8], [23, 'Straight overhead, the far side of Miami hangs 120 km up.', 9]] }
};
const BALLK = ['S', 'h', 'z', 'vs', 'vh', 'vz', 't', 'live', 'n'];
const snap = () => ({ me: { ...me }, hd: car.hd, v: car.v, steer: car.steer, cruise: car.cruise, demo: car.demo, uturn: car.uturn, chase, felt, floatT, auto: auto && { ...auto }, balls: balls.map(o => { o.all = o.tr; const s = { o, n: o.tr.length }; for (const k of BALLK) s[k] = o[k]; return s; }) });
function load(s) {
  Object.assign(me, s.me); for (const k of ['hd', 'v', 'steer', 'cruise', 'demo', 'uturn']) car[k] = s[k]; chase = s.chase; felt = s.felt; floatT = s.floatT; auto = s.auto && { ...s.auto };
  balls.length = 0; for (const b of s.balls) { for (const k of BALLK) b.o[k] = b[k]; b.o.tr = b.n === b.o.all.length ? b.o.all : b.o.all.slice(0, b.n); balls.push(b.o); }
}
function record(n) { // simulate up to step n, picking up from the last step kept
  const r = tour.rec; if (r.length > n) return; load(r[r.length - 1]); sim = true;
  try { while (r.length <= n) { tour.def.go?.(r.length * TDT); stepMe(TDT / 2); stepMe(TDT / 2); for (const o of balls) stepBall(o, TDT); if (st.view === 'drive') chase += turnTo(chase, car.hd) * Math.min(1, TDT * 4.5); r.push(snap()); } } finally { sim = false; }
}
function show(t) { // put the world where the tour has it at time t
  const T = tour, d = t - T.t; T.t = t; time = T.T0 + t; if (T.def.at) T.def.at(t);
  else {
    const i = Math.floor(t / TDT), u = t / TDT - i; record(i + 1); const a = T.rec[i], b = T.rec[i + 1]; load(a);
    me.S += wrapTo(b.me.S - a.me.S, C) * u; for (const k of ['z', 'h', 'pitch']) me[k] = mix(a.me[k], b.me[k], u); me.yaw += turnTo(a.me.yaw, b.me.yaw) * u; car.hd += turnTo(a.hd, b.hd) * u; car.v = mix(a.v, b.v, u); chase += turnTo(a.chase, b.chase) * u; felt = mix(a.felt, b.felt, u);
    a.balls.forEach((p, k) => { const q = b.balls[k]; if (q && q.o === p.o) { p.o.S += wrapTo(q.S - p.S, C) * u; p.o.h = mix(p.h, q.h, u); p.o.z = mix(p.z, q.z, u); } });
  }
  if (!st.still) spin = ((spin + w * d) % TAU + TAU) % TAU;
}
function stepTour(dt) {
  const T = tour, k = T.scrub || T.mode === 'pause' ? 0 : T.mode === 'wind' ? T.k : 1; show(clamp(T.t + dt * k, 0, T.dur));
  if (T.t >= T.dur && k > 0) { mode('live'); me.yaw += T.ly; me.pitch = clamp(me.pitch + T.lp, -1.5, 1.5); T.ly = T.lp = 0; say(T.def.end, 9000); } else if (T.t <= 0 && k < 0) mode('pause');
}
function startTour(id) {
  const def = TOURS[id]; tween = null; tour = null; for (const k in key) key[k] = false; pad.x = pad.y = 0; say0 = 0;
  setView('foot', true); sizeTo(def.D, def.g); parkRide(); balls.length = 0; me.S = 0; me.h = me.vs = me.vh = me.vz = 0; me.air = false; if (def.mood) { setMood(def.mood); st.lk = MOODS.map(m => m === def.mood ? 1 : 0); }
  def.init(); if (st.view === 'drive') chase = car.hd;
  tour = { id, def, dur: def.dur, caps: def.caps(), t: 0, T0: time, mode: 'play', k: 1, ly: 0, lp: 0, rec: def.at ? null : [snap()], scrub: false };
  setText('tName', document.querySelector(`#tries [data-t=${id}]`).textContent); $('tSeek').max = def.dur; mode('play'); show(0); cutIn(); $('tPlay').focus({ preventScroll: true });
}
function leaveTour() { // hand over at this very moment
  if (!tour) return; if (touring() && st.view !== 'drive') { me.yaw += tour.ly; me.pitch = clamp(me.pitch + tour.lp, -1.5, 1.5); } tour = null; auto = null; car.demo = false; say0 = 0; $('cruise').setAttribute('aria-pressed', !!car.cruise); tourUi();
}
function mode(m, k = 1) { const T = tour; if (!T) return; if (T.mode === 'live' && m !== 'live') { say0 = 0; if (m === 'play' && T.t >= T.dur) { T.t = 0; } } T.mode = m; T.k = k; tourUi(); }
const playPause = () => { if (tour) mode(tour.mode === 'play' ? 'pause' : 'play'); };
function wind(s) { if (!tour) return; const T = tour, same = T.mode === 'wind' && Math.sign(T.k) === s; if (s > 0 && T.mode === 'live' || s < 0 && T.t <= 0) return; mode('wind', s * (same ? { 2: 4, 4: 8, 8: 2 }[Math.abs(T.k)] : 2)); }
function seek(t) { if (!tour) return; if (tour.mode === 'live' || tour.mode === 'wind') mode('play'); show(clamp(t, 0, tour.dur - .01)); tourHud(); }
const ICON = { play: 'M7 4l13 8-13 8z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z', again: 'M12 5V1L6 6l6 5V7.4a5.3 5.3 0 1 1-5.3 5.3H4.2A7.8 7.8 0 1 0 12 5z' };
function tourUi() {
  const T = tour, on = touring(); $('player').hidden = !T; document.body.classList.toggle('touring', !!T); $('pad').hidden = !touch || on || st.view === 'out' || st.view === 'lift'; setHelp(); if (!T) return;
  const i = T.mode === 'play' ? 'pause' : T.mode === 'live' ? 'again' : 'play', n = { pause: 'Pause', again: 'Watch again', play: 'Play' }[i]; $('tIcon').setAttribute('d', ICON[i]); $('tPlay').setAttribute('aria-label', n); $('tPlay').title = n + ' (K)';
  $('tRew').setAttribute('aria-pressed', T.mode === 'wind' && T.k < 0); $('tFf').setAttribute('aria-pressed', T.mode === 'wind' && T.k > 0); setText('tEnd', on ? 'Take over' : 'Close'); tourHud();
}
function tourHud() {
  const T = tour; if (!T) return; if (!T.scrub) $('tSeek').value = T.t; const at = `${clock(T.t)} / ${clock(T.dur)}`; setText('tTime', T.mode === 'wind' ? `${T.k > 0 ? 'Forward' : 'Back'} ${Math.abs(T.k)}×   ${at}` : T.mode === 'pause' ? `Paused   ${at}` : at); $('tSeek').setAttribute('aria-valuetext', `${clock(T.t)} of ${clock(T.dur)}`);
  if (touring() && performance.now() > say0) { let c = null; for (const q of T.caps) if (q[0] <= T.t + 1e-6) c = q; const v = c && T.t < c[0] + (c[2] || 6.5); if (v) setText('say', c[1]); $('say').classList.toggle('on', !!v); }
}
const TRY = {}; for (const id in TOURS) TRY[id] = () => startTour(id);
$('tPlay').onclick = playPause; $('tRew').onclick = () => wind(-1); $('tFf').onclick = () => wind(1); $('tEnd').onclick = () => { leaveTour(); cv.focus({ preventScroll: true }); };
{ const s = $('tSeek'); s.addEventListener('pointerdown', () => { if (tour) tour.scrub = true; }); for (const n of ['pointerup', 'pointercancel', 'change', 'blur']) s.addEventListener(n, () => { if (tour) tour.scrub = false; }); s.oninput = () => seek(+s.value); s.addEventListener('keydown', e => { const k = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.code]; if (k && tour) { e.preventDefault(); seek(tour.t + k); } }); }
$('tries').onclick = e => { const b = e.target.closest('button'); if (b) { TRY[b.dataset.t](); if (innerWidth < 900) { document.body.classList.remove('open'); $('more').setAttribute('aria-expanded', false); } } };
const MOVE = /^(Key[WASD]|Arrow(Up|Down|Left|Right))$/;
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const inp = e.target.matches?.('input'), btn = e.target.matches?.('button'), k = e.code;
  if (k === 'Escape' && held === 'soft') release(); if (inp && /^Arrow/.test(k)) return; if (btn && (k === 'Space' || k === 'Enter')) return;
  if (/^Arrow|Space/.test(k)) e.preventDefault(); if (tour && !e.repeat) { if (k === 'KeyK' || k === 'Space' && touring()) return playPause(); if (k === 'KeyJ') return wind(-1); if (k === 'KeyL') return wind(1); if (MOVE.test(k) || k === 'KeyF' || k === 'KeyG' || k === 'Space') leaveTour(); }
  key[k] = true; if (k === 'Space') jump = true; if (e.repeat) return;
  if (k === 'KeyF') throwBall(); if (k === 'KeyG') dropBall(); if (k === 'KeyN') setMood(MOODS[(MOODS.indexOf(st.mood) + 1) % 3]); if (k === 'KeyM') $('music').click(); if (k === 'KeyH') document.body.classList.toggle('bare');
});
addEventListener('keyup', e => key[e.code] = false); addEventListener('blur', () => { for (const k in key) key[k] = false; if (held === 'soft') release(); });
// The mouse turns your head, as in a first-person game. One click and the browser hands the mouse over until Esc.
// Where a browser refuses, moving over the view still turns it, and resting near the left or right edge keeps turning.
let held = '', canLock = false, retry = 0; const edge = { x: 0, y: 0 };
function hold(v) { held = v; edge.x = edge.y = 0; document.body.classList.toggle('held', !!v); setHelp(); }
function release() { if (held === 'lock') document.exitPointerLock?.(); if (held) hold(''); }
function refused() { if (held) return; if (!canLock) return hold('soft'); if (!retry) retry = setTimeout(() => { retry = 0; if (!held && st.view !== 'out') lock(); }, 1300); } // browsers make you wait a moment after Esc
function lock() { if (!cv.requestPointerLock) return refused(); try { cv.requestPointerLock()?.catch?.(refused); } catch { refused(); } }
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === cv) { canLock = true; clearTimeout(retry); retry = 0; hold('lock'); } else if (held === 'lock') hold(''); });
document.addEventListener('pointerlockerror', refused);
function turn(right, up) { // radians
  if (st.view === 'drive') { car.look += right; car.lookP = clamp(car.lookP + up, -.6, 1.2); car.t = performance.now(); }
  else if (touring()) { tour.ly += right; tour.lp = clamp(me.pitch + tour.lp + up, -1.5, 1.5) - me.pitch; }
  else { me.yaw += right; me.pitch = clamp(me.pitch + up, -1.5, 1.5); }
}
document.addEventListener('mousemove', e => {
  if (!held || held === 'soft' && e.target !== cv || st.view === 'out') return; const k = .0023 * fov / 72; turn(clamp(e.movementX, -300, 300) * k, -clamp(e.movementY, -300, 300) * k);
  if (held === 'soft') { const r = cv.getBoundingClientRect(); edge.x = (e.clientX - r.left) / r.width * 2 - 1; edge.y = (e.clientY - r.top) / r.height * 2 - 1; }
});
cv.addEventListener('mouseleave', () => edge.x = edge.y = 0);
function edgeTurn(dt) { if (held === 'soft') { const f = v => Math.sign(v) * Math.max(0, Math.abs(v) - .7) / .3; if (f(edge.x) || f(edge.y)) turn(f(edge.x) * 2.4 * dt, -f(edge.y) * .8 * dt); } }
const ptr = new Map(); let pin = 0;
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && st.view !== 'out') { cv.focus({ preventScroll: true }); if (e.button) return; if (!held) lock(); else if (touring()) playPause(); else { leaveTour(); throwBall(); } return; }
  cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); pin = 0; cv.focus({ preventScroll: true });
});
cv.addEventListener('contextmenu', e => { if (held) e.preventDefault(); });
cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) zoom((pin - d) * 3); pin = d; return; } const k = 2.1 / view.clientHeight; if (st.view === 'out') { orb.az -= dx * k; orb.el = clamp(orb.el + dy * k, -1.45, 1.45); } else turn(-dx * k, dy * k); });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { ptr.delete(e.pointerId); pin = 0; });
function zoom(d) { if (st.view === 'out') orb.d = clamp(orb.d * Math.exp(d * .001), 1.25, 9); else if (st.view === 'fly') { flyK = clamp(flyK * Math.exp(-d * .001), .1, 8); say(`Flying speed ${num(flyK, 1)}×`, 1200); } else fov = clamp(fov + d * .03, 24, 95); }
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY); }, { passive: false });
{ const p = $('pad'), n = $('nub'); const mvp = e => { const r = p.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } pad.x = x; pad.y = y; n.style.transform = `translate(${x * 34}px,${y * 34}px)`; }; p.addEventListener('pointerdown', e => { p.setPointerCapture(e.pointerId); mvp(e); }); p.addEventListener('pointermove', e => { if (p.hasPointerCapture(e.pointerId)) mvp(e); }); for (const t of ['pointerup', 'pointercancel']) p.addEventListener(t, () => { pad.x = pad.y = 0; n.style.transform = ''; }); }

// ---------- start ----------
const keep = () => ({ D: st.D, x: st.x, mood: st.mood, view: st.view === 'lift' ? 'foot' : st.view, S: me.S, z: me.z, yaw: me.yaw, pitch: me.pitch });
function start(d) {
  let s = d && d.D ? d : null; if (!s) try { s = JSON.parse(localStorage.getItem('ring') || 'null'); } catch { }
  if (s && s.D) { st.D = clamp(+s.D || 450, DMIN, DMAX); st.x = clamp(+s.x, 0, 1.5) || 0; if (MOODS.includes(s.mood)) st.mood = s.mood; }
  st.lk = MOODS.map(m => m === st.mood ? 1 : 0); setMood(st.mood); setRing(); me.S = 0; me.z = zOf(PATH); me.yaw = -.42; me.pitch = .10; if (d && d.D) { me.S = +d.S || 0; me.z = +d.z || me.z; me.yaw = +d.yaw || 0; me.pitch = +d.pitch || 0; } parkRide();
  $('dia').value = d2t(st.D); $('spn').value = st.x; labels(); setView(d?.view || 'foot', true); fit(); $('boot').hidden = true;
  requestAnimationFrame(t => { last = t; tick(t); });
}
setInterval(() => { try { localStorage.setItem('ring', JSON.stringify({ D: st.D, x: st.x, mood: st.mood })); } catch { } }, 2000);
paintNames(); Promise.race([Promise.all(['62px Yellowtail', '50px Limelight', '500 52px Jost'].map(f => document.fonts.load(f, 'MAGIC CITY'))), new Promise(r => setTimeout(r, 6000))]).then(paintNames, () => { });
window.ring = { st, me, car, balls, step, resize, setView, setMood, TRY, get tour() { return tour; }, get held() { return held; }, get facts() { return { R, w, C, P, N, M0, scale, felt }; } }; // handy in the console
const hot = window.claude?.hot; hot?.snapshot?.(keep); hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
})().catch(e => { const b = document.getElementById("boot"); if (b) { b.hidden = false; b.textContent = "Something went wrong while building the station. Try reloading the page."; } console.error(e); });
