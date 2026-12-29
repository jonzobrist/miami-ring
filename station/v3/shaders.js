// ---------- the graphics context, and what it can do ----------
const cv = document.getElementById('c'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { document.getElementById('nogl').hidden = false; document.getElementById('boot').hidden = true; throw new Error('WebGL2 is not available'); }
const HDR = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'), CLIP = gl.getExtension('EXT_clip_control');
if (CLIP) CLIP.clipControlEXT(CLIP.LOWER_LEFT_EXT, CLIP.ZERO_TO_ONE_EXT); // reversed float depth: exact from a neon tube to a 2,000 km ring, and hidden surfaces cost nothing
const REV = !!CLIP, SMN = matchMedia('(pointer: coarse)').matches ? 1024 : 2048;

// ---------- shaders ----------
// World frame: origin on the floor under the camera, x spinward (north up the beach), y toward the axis, z toward the ocean.
// Every position is made relative to the camera, so a neon tube and a 2,000 km ring share one float format.
const COMMON = `#version 300 es
precision highp float;precision highp int;
uniform mat4 uVP;uniform vec3 uEye,uL,uLo,uSunC,uAmbU,uAmbD,uAirC,uAirT,uAirS;uniform float uR,uW,uH,uHw,uLit,uOcc,uDS,uT,uOut,uMir;float sw(float h){h=fract(h)*.55;return uLit*smoothstep(h,h+.2,uLit);}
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
void fogOf(vec3 p,out vec3 e,out vec3 i){float D=length(p);vec3 d=p/max(D,1e-4);float air=airLen(d,D);e=exp(-BETA*air);i=airlight(d)*(1.-e);
  // Local humidity catches light below the canopy. Leave space clear.
  float mist=uLit*(1.-uOut)*exp(-max(uEye.y,0.)*.026)*(1.-exp(-air*.006))*.54;
  e*=1.-mist;i=mix(i,mix(vec3(.035,.064,.18),vec3(.18,.025,.13),smoothstep(-.55,.55,-d.z)),mist);}
// light is kept squeezed into 0..1 so edges against bright neon still smooth out; the film step opens it up again
vec3 tone(vec3 c){c=max(c,0.);c/=1.+max(c.r,max(c.g,c.b));return ${HDR ? 'c' : 'sqrt(c)'};}
vec3 untone(vec3 c){${HDR ? '' : 'c*=c;'}return c/(1.-min(max(c.r,max(c.g,c.b)),.985));}
vec3 amb(float up){return mix(uAmbD,uAmbU,up*.5+.5);}
float hs(int x,int y,int k){uint h=uint(x)*374761393u+uint(y)*668265263u+uint(k)*1103515245u;h=(h^(h>>13))*1274126177u;h^=h>>16;return float(h)/4294967296.;}
vec3 neon(float g){g=fract(g);return g<.34?vec3(1.,.012,.26):g<.62?vec3(.008,.80,1.):g<.78?vec3(.42,.026,1.):g<.88?vec3(1.,.22,.025):vec3(.03,.22,1.);}
`;
const VTAIL = `void emit(vec3 p){gl_Position=uVP*vec4(p,1.);vWc=gl_Position.w;gl_Position.z=${REV ? '.05' : '0.'};}`;
const FDEPTH = REV ? '' : `gl_FragDepth=log2(1.+max(vWc,0.))*.0376;`;
const line = `float ln(float x,float hw,float f){float d=(.5-abs(fract(x)-.5));return clamp((hw-d)/max(f,1e-7)+.5,0.,1.)*min(1.,2.*hw/max(f,1e-7)+step(f,2.*hw));}`;

// Sunlight is worked out on the unrolled city, where the floor is flat, so one shadow map serves the whole curve.
// f = metres along from the camera, height above the floor, metres across from the camera
const LIGHT = `
uniform highp sampler2DArrayShadow uSh;uniform mat4 uSM[3];uniform vec4 uShK;uniform samplerCube uEnv;uniform vec2 uLm,uRb;uniform float uLamp,uEnvK;
float pcf(vec3 q,float l){const float N=${SMN}.;vec2 uv=q.xy*N,b=floor(uv+.5),s=uv+.5-b;b=(b-.5)/N;
  vec3 uw=vec3(4.-3.*s.x,7.,1.+3.*s.x),vw=vec3(4.-3.*s.y,7.,1.+3.*s.y),u=vec3((3.-2.*s.x)/uw.x-2.,(3.+s.x)/7.,s.x/uw.z+2.)/N,v=vec3((3.-2.*s.y)/vw.x-2.,(3.+s.y)/7.,s.y/vw.z+2.)/N;float o=0.;
  for(int j=0;j<3;j++)for(int i=0;i<3;i++)o+=uw[i]*vw[j]*texture(uSh,vec4(b+vec2(u[i],v[j]),l,q.z));return o/144.;}
float sunAt(vec3 f,vec3 n){float r=1.;
  if(uShK.w>0.){float hh=max(uH-f.y,0.)/uL.y,x=uRb.x+(f.x+uL.x*hh)*uRb.y,w=.022,b=.02+hh*.004*uRb.y,d=.5-abs(fract(x)-.5);r=1.-.7*clamp((w-d)/b+.5,0.,1.)*min(1.,2.*w/b); // the roof's ribs cross the sun
    for(int i=0;i<3;i++){float tx=uShK[i];vec3 q=(uSM[i]*vec4(f+n*tx*1.6+uL*tx*.8,1.)).xyz;vec2 e=abs(q.xy-.5);float m=max(e.x,e.y);if(m<.485&&q.z<1.&&q.z>0.){float s=pcf(q,float(i));if(i==2)s=mix(s,1.,smoothstep(.40,.485,m));return r*mix(1.,s,uShK.w);}}}
  return r;}
vec3 envAt(vec3 r,float l){return untone(textureLod(uEnv,r,l).rgb);}
vec3 ambAt(vec3 n){return uEnvK>0.?mix(amb(n.y),envAt(n,4.6),uEnvK):amb(n.y);}
${STREET_LIGHT}
vec3 lampAt(vec3 f,vec3 n){if(uLamp<=0.)return vec3(0.);float m=uLm.x+f.x,d=uLm.y-f.z;if(d<-16.||d>44.)return vec3(0.);
  vec3 o=vec3(0.);for(int i=0;i<2;i++){vec3 l=toLamp(i,m,d,f.y);float q=max(dot(l,l),.001);
    o+=lampColor(d-l.z)*max(dot(n,l)/sqrt(q)*.85+.15,0.)*18./(q+2.);}
  return o*uLamp;}
`;
// Real Miami, unrolled. uMap = (map metre under the camera, first map metre on this ring, metres per lap, z of the city's seaward edge)
const MAPU = `uniform vec4 uMap,uSea;uniform float uOff;
float roofAt(float z){float q=2.*z/uW;return uHw+(uH-uHw)*pow(max(0.,1.-q*q),.35);}
bool gone(float s,float d){float z=uMap.w-d;return s<uMap.y||s>=uMap.y+uMap.z||z<-uW*.5+2.||d<-uSea.x+2.5;}
`;
const NOISE = `
uniform ivec2 uOi[4];uniform vec2 uOf[4];uniform float uCl,uCq;
int wr(int i,int n){int h=n/2;i=(i+h)%n;if(i<0)i+=n;return i-h;}
float vo(int k,float s,float z,int sd,int m){float M=float(m),x=(uOf[k].x+s*uOf[k].y)*M,y=z*uOf[k].y*M,fx=floor(x),fy=floor(y);
  int n=uOi[k].y*m,j=int(fy),i=uOi[k].x*m+int(fx),a=wr(i,n),b=wr(i+1,n),q=k*7+sd+m*13;vec2 f=vec2(x-fx,y-fy);f=f*f*(3.-2.*f);
  return mix(mix(hs(a,j,q),hs(b,j,q),f.x),mix(hs(a,j+1,q),hs(b,j+1,q),f.x),f.y);}
float vf(int k,float s,float z,int sd,int m,float fp){float w=smoothstep(1.,.35,fp*uOf[k].y*float(m));return w<=0.?.5:mix(.5,vo(k,s,z,sd,m),w);}
float cloud(float s,float z,float fp,int oct){int q0=int(uCq);float t=uT*5.,l=1./(uOf[0].y*uCq);s+=t;
  vec2 w=vec2(vo(0,s,z,1,2*q0),vo(0,s,z,2,2*q0))-.5,v=oct>4?vec2(vo(0,s,z,3,7*q0),vo(0,s,z,4,7*q0))-.5:vec2(0.);s+=l*(w.x*.8+v.x*.16);z+=l*(w.y*.8+v.y*.16)+s*.13;
  float a=.5,n=0.;int m=q0;for(int i=0;i<oct;i++){float k=smoothstep(1.,.4,fp*uOf[0].y*float(m));n+=a*(k>0.?mix(.5,vo(0,s,z,5+i,m),k):.5);a*=.5;m*=2;}
  return smoothstep(uCq>1.5?.53:.47,uCq>1.5?.68:.70,n+.008)*uCl;}
`;

const SHEET_VS = COMMON + `
in vec3 aQ,aN;uniform float uLift;out float vS,vZ,vH,vU,vWc;out vec3 vP,vN;${VTAIL}
void main(){vec3 p=place(aQ.x,vec3(0.,aQ.y+uLift,aQ.z));vS=aQ.x;vH=aQ.y;vZ=aQ.z;vU=aN.x;vN=vec3(0.,aN.y,aN.z);vP=p;emit(p);}`;
const SHEET_IN = `in float vS,vZ,vH,vU,vWc;in vec3 vP,vN;out vec4 o;`;

const GROUND_FS = COMMON + LIGHT + MAPU + NOISE + SHEET_IN + line + `
uniform sampler2D uFD,uFC,uND,uNC,uRf;uniform highp sampler2D uRz;uniform vec4 uNW;uniform vec3 uScr;uniform vec2 uTan;uniform float uRfK;uniform float uBR,uWet;
${ASPHALT}
void main(){
  float s=vS,z=vZ;vec2 gs=vec2(dFdx(s),dFdy(s)),gz=vec2(dFdx(z),dFdy(z));
  float fs=length(gs),fz=length(gz),fp=max(min(fs,fz),.4*max(fs,fz)),near=smoothstep(1.2,.05,fp),d=uMap.w-z,ms=uMap.y+mod(uMap.x-uMap.y+s,uMap.z),em=0.,A=1.;
  float n1=vf(1,s,z,0,1,fp),n2=vf(1,s,z,1,6,fp),n3=vf(2,s,z,0,1,fp),n4=vf(2,s,z,1,6,fp),n5=vf(3,s,z,0,1,fp),grain=1.;
  {float g=smoothstep(.035,.004,fp);if(g>0.){vec2 q=vec2(uOf[3].x+s*uOf[3].y,z*uOf[3].y)*22.;vec2 fl=floor(q),e=q-fl;e=e*e*(3.-2.*e);ivec2 k=ivec2(fl)+ivec2(uOi[3].x*22,0);float h=mix(mix(hs(k.x,k.y,99),hs(k.x+1,k.y,99),e.x),mix(hs(k.x,k.y+1,99),hs(k.x+1,k.y+1,99),e.x),e.y);grain=mix(1.,.76+.48*h,g);}}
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
    vec3 as=vec3(.060,.060,.066)*(.80+.28*n4+.22*n3)*mix(1.,grain,1.45);if(near>0.&&road>0.){float lane=abs(mod(cl,3.5)-1.75);as*=1.+.30*exp(-pow((lane-.85)/.32,2.))*near;as*=1.-.35*exp(-lane*lane*9.)*near;float cr=abs(vf(2,s,z,8,2,fp)-.5)+abs(vf(3,s,z,8,3,fp)-.5)*.35;as*=1.-.5*near*smoothstep(.022,.006,cr)*step(.52,n1);float pa=step(.70,vf(1,s,z,9,3,fp));as*=1.-.18*pa*near;}
    float mk=smoothstep(.10+fp*.7,.02,abs(cl-.14))*step(4.9,rd+cl)*(1.-smoothstep(.25,.8,fp));as=mix(as,vec3(.62,.42,.05),mk*.85);
    float ed=smoothstep(.09+fp*.7,.02,abs(rd-2.15))*step(.42,fract(ms/6.))*step(5.2,rd+cl)*(1.-smoothstep(.2,.6,fp));as=mix(as,vec3(.55),ed*.6);
    c=mix(c,as,road);c=mix(c,vec3(.44,.42,.39)*(.86+.2*n5)*(1.-.3*near*ln(s/3.,.004,fs/3.)),smoothstep(-.34-fp,-.30,rd)*smoothstep(.02+fp,-.02,rd)*(1.-smoothstep(.2,.6,fp)));wet=near*mix(.34*walk,1.,road);
    float fb=smoothstep(uBR*.8,uBR,abs(s)+max(0.,abs(d-uSea.w)-uBR*.3));
    c*=1.-.38*C.a*(1.-fb);c=mix(c,C.rgb/max(C.a,.01),C.a*max(fb,smoothstep(3.,9.,fp)));
    // lamps and neon spilling on the pavement, and the city seen from far away
    if(uLit>0.){vec3 nc=mix(vec3(1.,.16,.50),vec3(.08,.80,.86),smoothstep(.38,.62,n1*.6+n2*.4));float nr=1.-smoothstep(6.,20.,fp);
      
      glow+=nc*C.a*(1.-fb)*.35*smoothstep(330.,60.,d)+nc*exp(-abs(d-19.)*.22)*.10*uLamp*nr;
      glow+=mix(vec3(.02,.55,1.),vec3(1.,.02,.27),smoothstep(3.,18.,d))*road*(.014+.018*nr)+vec3(1.,.50,.22)*road*smoothstep(1.,6.,fp)*(1.1+2.2*n4*n2);
      glow+=mix(vec3(1.,.46,.17),nc,.45)*C.a*smoothstep(.8,3.,fp)*(.12+1.9*n4*n4*n3)*uOcc;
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
  vec3 F3=vec3(s,0.,z-uEye.z);float sun=shade*(uShK.w>0.?sunAt(F3,vec3(0.,1.,0.)):1.);vec3 gn=vec3(0.,1.,0.);if(fp<.05){float k=smoothstep(.05,.008,fp),e=d>0.?.02:.05,a=d>0.?.55:1.1;int q=d>0.?3:2;float h0=vf(q,s,z,1,6,fp);gn=normalize(vec3((h0-vf(q,s+e,z,1,6,fp))*a*k,1.,(h0-vf(q,s,z+e,1,6,fp))*a*k));}
  vec3 col=c*(uSunC*max(dot(gn,uL),0.)*sun+ambAt(vec3(0.,1.,0.))+lampAt(F3,gn));if(d>0.&&rd>0.){vec3 rr=reflect(unturn(s,normalize(vP)),gn);col+=uSunC*sun*near*(pow(max(dot(rr,uL),0.),14.)*.10+pow(max(dot(rr,uL),0.),90.)*.25);}
  float w=smoothstep(fp*.6+.05,-fp*.6-.05,sd)*(d>0.?1.-smoothstep(-.6,.1,rd):1.);
  if(w>0.){vec3 v=unturn(s,normalize(vP));float rp=near*.055+.013;
    vec2 gr=vec2(0.);float sm=0.,calm=d>0.?mix(.45,.27,uRfK):mix(.5,1.,smoothstep(0.,-20.,sd));{float x=ms+4.*n1,y=z+4.*n2+3.*n3,L=11.,an=1.9;for(int i=0;i<7;i++){float w=smoothstep(.45,.12,fp/L),k=6.2832/L;vec2 e=vec2(cos(an),sin(an));float a=(.050+.012*float(i))*(.6+.8*(i<3?n3:n4)),ph=dot(vec2(x,y),e)*k-uT*sqrt(9.8*k)*.8+float(i)*2.1;gr+=e*a*w*cos(ph)*(1.+.5*sin(ph));sm+=a*a*(1.-w);L*=.58;an+=float(i&1)*2.6-1.1;}}
    vec3 n=normalize(vec3(gr.x*calm*1.25,1.,gr.y*calm*1.25));sm*=calm*calm;
    vec3 r=reflect(v,n);r.y=abs(r.y);float fr=.03+.97*pow(1.-clamp(-dot(v,n),0.,1.),5.);
    vec3 sky=mix(uAirC,uAirT,smoothstep(.0,.6,r.y))*mix(.62,.30,smoothstep(0.,.7,r.y))+uAirS*pow(max(dot(r,uL),0.),10.)*.7;if(uEnvK>0.)sky=mix(sky,envAt(r,1.2+1.6*uRfK),.55*smoothstep(500.,60.,abs(s)));
    if(uRfK>0.){vec2 uv=gl_FragCoord.xy*uScr.xy,hv=normalize(v.xz+vec2(1e-5)),k=.5/uTan;float al=dot(n.xz,hv),cr=dot(n.xz,vec2(-hv.y,hv.x)),sg=(2.*sqrt(sm)+.012)*k.y,jt=hs(int(gl_FragCoord.x),int(gl_FragCoord.y),int(uT*60.)&63)-.5;vec4 acc=vec4(0.);float ws=0.;
      for(int i=0;i<7;i++){float q=(float(i)+jt)/3.-1.,g=exp(-q*q*1.6);vec2 p=uv+vec2(2.*cr*(-v.y+.02)*k.x,2.*min(al,.35*abs(al))*k.y+q*sg*1.5-sg*.35);vec4 t=textureLod(uRf,p,clamp(log2(sg*uScr.z*.30+1.),0.,4.));float zz=textureLod(uRz,p,0.).r,wz=${REV?'zz>0.?.05/zz:1e9':'zz<1.?exp2(zz/.0376)-1.:1e9'};t*=step(vWc*.985-.4,wz);acc+=vec4(untone(min(t.rgb/max(t.a,1e-3),vec3(.90)))*t.a,t.a)*g;ws+=g;}
      acc/=ws;acc.rgb=max(mix(vec3(dot(acc.rgb,vec3(.3,.5,.2))),acc.rgb,1.45),0.);sky=mix(sky,sky*(1.-acc.a)+acc.rgb*2.1/(1.+1.5*max(acc.r,max(acc.g,acc.b))),uRfK);fr=mix(fr,min(1.,fr*1.35+.02),uRfK);}
    float deep=smoothstep(0.,d>0.?18.:max(30.,uSea.x*.6),-sd);vec3 wc=mix(vec3(.16,.46,.43),vec3(.010,.115,.155),deep)*(uSunC*.40*sun+amb(1.));
    wc+=vec3(.02,.16,.15)*(uSunC*.5*sun+amb(1.)*.3)*clamp(dot(gr,vec2(.6,.8))*2.2+.25,0.,1.)*(1.-fr);{float e=mix(700.,45.,clamp(sm*70.,0.,1.));wc=mix(wc,sky,fr)+uSunC*(.25+e*.016)*pow(max(dot(r,uL),0.),e)*sun;}
    if(d<=0.){float f=sin(-sd*.9-uT*.8+3.*vf(1,s,z,3,2,fp));wc=mix(wc,(uSunC*.5*sun+amb(1.))*vec3(.9),smoothstep(.62,1.,f)*smoothstep(-9.,-.2,sd)*(1.-smoothstep(1.,3.,fp))*smoothstep(.30,.62,n4*.6+n5*.4+.25*smoothstep(-2.,0.,sd)));}
    if(uLit>0.)wc+=uLit*mix(vec3(1.,.20,.5),vec3(.1,.7,.8),n1)*.05*(1.-deep);
    col=mix(col,wc,w);glow*=1.-w;wet*=1.-w;}
  col+=glow*uLit*(.55+c*3.);
  col*=.75+.25*smoothstep(0.,uH*.05,uW*.5-abs(z));
  ${WET_ROAD}
  vec3 e,i;fogOf(vP,e,i);o=vec4(tone(col*e+i)*A,A);${FDEPTH}}`;

const CLOUD_FS = COMMON + NOISE + SHEET_IN + `
void main(){float fp=max(length(vec2(dFdx(vS),dFdy(vS))),length(vec2(dFdx(vZ),dFdy(vZ))))*.5;
  float a=cloud(vS,vZ,fp,6)*smoothstep(uW*.5,uW*.44,abs(vZ));if(a<.004)discard;
  bool below=uEye.y<uH*.62;vec3 v=normalize(vP),c=(uSunC*(below?.46:.92)+amb(below?.2:1.)*.8)*(below?1.15-.45*a:1.);
  c+=uSunC*pow(max(dot(v,uL),0.),10.)*(1.-a)*1.2+vec3(1.,.35,.4)*uLit*.03;
  vec3 e,i;fogOf(vP,e,i);a*=.93*smoothstep(0.,uH*.05,length(vP));o=vec4(tone(c*e+i)*a,a);${FDEPTH}}`;

// The roof glass carries the sunset: orange at the sills, magenta, then violet overhead.
const GLASS_FS = COMMON + NOISE + SHEET_IN + line + `uniform float uPan,uHub,uTint,uSpin;uniform vec2 uRib;
uniform vec3 uTa,uTb,uTc,uTg;
void main(){float x=uHub>0.?(vS+uSpin)/uR*uHub:uRib.x+vS*uRib.y,u=vU*uPan;
  float fx=length(vec2(dFdx(x),dFdy(x))),fu=length(vec2(dFdx(u),dFdy(u)));
  float cov=max(max(ln(x,.022,fx),ln(u,.022,fu)),.75*max(ln(x*4.,.022,fx*4.),ln(u*4.,.022,fu*4.)));
  vec3 n=normalize(vec3(0.,vN.yz)),v=unturn(vS,normalize(vP));if(dot(n,v)>0.)n=-n;
  vec3 c=vec3(.80,.79,.77)*(uSunC*(.18+.55*abs(dot(n,uL)))+amb(n.y)*.8);
  c+=vec3(.5,.6,.8)*max(dot(turn(vS,-n),uLo),0.)*.25*uOut;
  // Recessed light rails and joint markers follow the canopy around the ring.
  float edge=ln(u*.5,.008,fu*.5);
  vec3 rail=mix(vec3(1.,.025,.29),vec3(.025,.68,1.),step(0.,vZ));
  float joints=ln(x,.016,fx)*ln(u,.046,fu);
  c+=rail*uLit*(edge*2.3+joints*3.+.32*ln(x+.014,.003,fx));
  float fr=.035+.35*pow(1.-abs(dot(n,v)),4.);vec3 r=reflect(v,n);
  vec3 g=uAirC*.42+uSunC*2.*pow(max(dot(r,uL),0.),220.)+vec3(.01,.014,.02);
  if(uHub<=0.&&uOut<.5&&uTint>0.){float f=clamp(vH/uH,0.,1.),m=max(dot(v,uL),0.);vec3 t=f<.45?mix(uTa,uTb,f/.45):mix(uTb,uTc,(f-.45)/.55);
    t+=uTg*(pow(m,5.)*.5+pow(m,30.)*.6);float a=uTint*mix(.62,.26,f);g=mix(g,t,a/max(a+fr,1e-3));fr=max(fr,a);}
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

const SHADOW_FS = `#version 300 es
precision mediump float;void main(){}`;
const CAST = 'uniform mat4 uSV;void sunv(float s,float h,float z){gl_Position=uSV*vec4(s+uDS,h,z-uEye.z,1.);}';

// ---- buildings: every wall and roof triangle is one instance, cut to fit under this ring's roof
const wallVS = sh => COMMON + MAPU + `
in vec2 aP;in vec4 iA,iB;in float iC;${sh ? CAST : 'out float vWc;out vec3 vE,vI,vV,vN,vFp;out vec4 vB;flat out vec4 vF;' + VTAIL}
void main(){if(gone(iC,iB.w)){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec2 e=mix(iA.xy,iA.zw,aP.x);float z=max(uMap.w-e.y,-uW*.5+1.),H=min(iB.x,roofAt(z)-1.),y=aP.y<.5?(uMir>.5?0.:-1.5):H,s0=e.x+uOff,len=distance(iA.xy,iA.zw);
  ${sh ? 'sunv(s0,y,z);' : `vFp=vec3(s0,y,z-uEye.z);vec3 p=place(s0,vec3(0.,y,z));vec2 d=(iA.zw-iA.xy)/max(len,.01);vN=vec3(d.y,0.,d.x);
  vB=vec4(aP.x*len,y,len,H);vF=vec4(iB.y,iB.z,iB.w,iC);vV=unturn(s0,p);fogOf(p,vE,vI);emit(p);`}}`;
const PAINTS = `vec3 paint(float g){g=fract(g);return g<.17?vec3(.82,.42,.44):g<.32?vec3(.42,.70,.60):g<.45?vec3(.84,.72,.40):g<.58?vec3(.40,.62,.74):g<.71?vec3(.86,.56,.38):g<.80?vec3(.62,.50,.72):vec3(.78,.76,.71);}
float bar(float x,float w,float f){return clamp((w-abs(x))/max(f,1e-5)+.5,0.,1.)*min(1.,2.*w/max(f,1e-5)+.25);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);int x=int(i.x),y=int(i.y);return mix(mix(hs(x,y,5),hs(x+1,y,5),f.x),mix(hs(x,y+1,5),hs(x+1,y+1,5),f.x),f.y);}
// a glass tube: white-hot in the middle, its colour round it
vec3 tube(vec3 c,float a){return mix(c,vec3(1.),.17*a)*a*5.4;}
`;
const WALL_FS = COMMON + LIGHT + PAINTS + `in float vWc;in vec3 vE,vI,vV,vN,vFp;in vec4 vB;flat in vec4 vF;out vec4 o;
// what is behind the glass: a furnished box, lit or not. p metres into the bay, z the room's size, d the sight line (along, up, in)
vec3 room(vec2 p,vec3 z,vec3 d,float h,float on,vec3 lamp,float shop,vec3 day){
  vec3 q=vec3(d.x>0.?z.x-p.x:-p.x,d.y>0.?z.y-p.y:-p.y,z.z)/(abs(d.x)<1e-4?vec3(1e-4,d.yz):d);q=abs(q);float t=min(q.x,min(q.y,q.z));vec3 x=vec3(p,0.)+d*t;
  vec3 wc=mix(paint(h*5.3),vec3(.74,.70,.62),.55),c;float g=0.;int s=int(h*997.);
  if(t==q.z){c=wc;vec2 u=x.xy/z.xy;
    if(shop>.5){float sh=step(.12,u.y)*step(u.y,.62);vec2 k=vec2(x.x*2.6,x.y*2.3);c=mix(c,paint(hs(int(floor(k.x)),int(floor(k.y)),s))*step(.2,fract(k.x))*step(.24,fract(k.y)),sh*.85);c=mix(c,vec3(.10,.06,.05),step(u.y,.13));}
    else{vec2 a=abs(u-vec2(.32+.36*h,.56));if(max(a.x*1.5,a.y)<.14)c=paint(h*11.)*.6*step(max(a.x*1.5,a.y),.125);if(u.y<.26&&abs(u.x-.5)<.36)c=paint(h*17.+.3)*.32;if(h>.55&&abs(u.x-.86)<.09&&u.y<.62)c=vec3(.16,.09,.06);}}
  else if(t==q.y){if(d.y>0.){c=vec3(.80,.77,.72);vec2 e=vec2(x.x-z.x*.5,x.z-z.z*.45);g=exp(-dot(e,e)*(shop>.5?1.2:9.))*3.;}else c=mix(vec3(.24,.13,.07),vec3(.42,.38,.34),step(.6,h))*(.85+.3*step(.5,fract(x.z*2.+.5*floor(x.x*1.5))));}
  else c=wc*.86;
  vec3 e=x-vec3(z.x*.5,z.y-.35,z.z*.45);float l=1./(1.+dot(e,e)*.34);
  return c*(day*exp(-x.z*.40)*.85+on*lamp*(l*2.3+.10))+g*on*lamp;}
void main(){float u=vB.x,y=vB.y,L=vB.z,H=vB.w,st=vF.x,g=vF.y,fu=max(fwidth(u),1e-4),fy=max(fwidth(y),1e-4),fw=max(fu,fy),cu=u-L*.5;bool deco=st>.5&&st<1.5,tower=st>1.5&&st<2.5;
  vec3 V=normalize(vV),n=normalize(vN),tg=normalize(vec3(vN.z,0.,-vN.x));if(dot(n,V)>0.)n=-n;
  vec3 wall=paint(g*7.3),trim=vec3(.84,.82,.78),em=vec3(0.),c;float win=0.,lit=.42,fl=3.4,bay=2.9;
  if(tower){fl=3.6;bay=1.7;wall=mix(vec3(.62,.64,.66),vec3(.74,.72,.70),fract(g*3.1));}
  if(st>3.5)wall=mix(vec3(.60,.58,.54),wall,.25);
  float N=max(1.,floor(L/bay+.3)),bw=L/N;vec2 cs=vec2(bw,fl),w=vec2(u,y)/cs,f=fract(w),fq=vec2(fu,fy)/cs;float lod=smoothstep(.22,.62,max(fq.x,fq.y)),gd=deco?step(y,3.1)*step(.2,y):0.;
  vec2 lo=tower?vec2(.03,.16):deco?vec2(.13,.24):vec2(.24,.30),hi=tower?vec2(.97,.97):deco?vec2(.87,.70):vec2(.76,.74);if(gd>.5){lo=vec2(.06,.10);hi=vec2(.94,.90);}
  #define MASK(F,Q) (smoothstep(lo.x-Q.x,lo.x+Q.x,F.x)*smoothstep(hi.x+Q.x,hi.x-Q.x,F.x)*smoothstep(lo.y-Q.y,lo.y+Q.y,F.y)*smoothstep(hi.y+Q.y,hi.y-Q.y,F.y))
  float row=step(y,H-1.1)*max(step(.8,y),gd)*step(2.2,L);win=mix(MASK(f,fq),(hi.x-lo.x)*(hi.y-lo.y),lod)*row;
  float py=deco&&L>9.?clamp((1.5+g-abs(cu))/fu+.5,0.,1.):0.;vec3 pc=paint(g*7.3+.31);
  float nr=smoothstep(.06,.012,fw),pt=nr>0.?mix(.5,vn(vec2(u,y)*9.)*.5+vn(vec2(u,y)*31.)*.5,nr):.5,st2=smoothstep(.5,.05,fw)>0.?mix(.5,vn(vec2(u*2.3,y*.22)),smoothstep(.5,.05,fw)):.5;
  c=wall*(.92+.16*pt)*(1.-.22*smoothstep(.50,.86,st2)*smoothstep(0.,1.,.35+f.y))*(.70+.30*smoothstep(-.3,1.6,y+.5*st2));vec3 nw=n;
  if(nr>0.){float e=.018;vec2 q=vec2(u,y)*14.;float b=vn(q);nw=normalize(n-(tg*(vn(q+vec2(.25,0.))-b)+vec3(0.,1.,0.)*(vn(q+vec2(0.,.25))-b))*.45*nr);}
  if(deco){ // South Beach deco: eyebrows, a centre pylon, racing stripes and tubes of neon
    float eb=smoothstep(.72-fq.y,.72+fq.y,f.y)*smoothstep(.86+fq.y,.86-fq.y,f.y)*step(y,H-1.);c=mix(c,trim,mix(eb,.14,lod)*.9);
    c*=1.-.22*(1.-lod)*smoothstep(.50,.71,f.y)*step(f.y,.72);
    c=mix(c,mix(trim,pc,step(.5,fract(g*5.)))*(.86+.14*smoothstep(.2,.5,abs(fract(cu*2.2)-.5)*2.)),py);win*=1.-py*step(.35,abs(cu)/(1.5+g));
    for(int i=0;i<3;i++)c=mix(c,pc*.8,bar(y-(H-.55-float(i)*.34),.07,fy));
    vec3 nc=neon(g*3.7),n2=neon(g*3.7+.41);float hw=.045,sc=smoothstep(7.,9.,L),q=y-(H-.36);
    em+=(tube(nc,bar(q,hw,fy))+nc*exp(-abs(q)*2.2)*.42)*sc;
    if(fract(g*11.)<.72){q=(f.y-.80)*fl;float k=step(3.2,y)*step(y,H-1.);em+=(tube(n2,mix(bar(q,hw*.8,fy),.05,lod)*k)+n2*exp(-abs(q)*3.4)*.22*k*(1.-lod))*sc;}
    if(L>9.){q=abs(cu)-(1.62+g);em+=(tube(nc,bar(q,hw,fu))+nc*exp(-abs(q)*2.6)*.30)*step(1.,y);}
    // Cove lighting at shop level and twin pinstripes below the coping.
    em+=n2*gd*(.034+.36*exp(-abs(y-2.75)*3.));
    em+=tube(nc,bar(y-H+.64,.024,fy))*.48*sc*(1.-lod);
    lit=.55;}
  else if(tower){float slab=1.-smoothstep(.10,.13+fq.y,f.y),k0=fract(g*17.),pw=L/max(1.,floor(L/(6.+5.*k0)+.5)),pe=.5-abs(fract(u/pw)-.5);vec3 pr=mix(vec3(.80,.78,.74),vec3(.62,.50,.44),step(.7,fract(g*29.)));c=mix(c,vec3(.78,.77,.74),mix(slab,.12,lod));c*=1.-.45*uLit*(1.-uSunC.r);lit=.34;
    if(k0<.62){float pi=clamp((.55+.5*k0-pe*pw)/fu+.5,0.,1.);c=mix(c,pr,pi);win*=1.-pi;}else{float bd=step(.72,fract(w.y/float(4+int(k0*9.)))+0.);c=mix(c,pr,bd);win*=1.-bd*.6;}
    vec3 nc=neon(g*5.1);float k=fract(g*13.);if(k<.6)em+=tube(nc,bar(y-(H-.8),.32,fy))*.6+nc*smoothstep(H*.80,H,y)*.36*step(k,.32);if(k>.34&&k<.78)em+=tube(nc,bar(abs(cu)-L*.5+.4,.16,fu))*.76;
    if(k>.6&&H>24.){float pitch=fl*(4.+floor(g*5.));
      float band=mod(H-y,pitch)-1.1;
      em+=tube(nc,bar(band,.105,fy))*(1.-smoothstep(1.,5.,fy))*.68;}}
  ivec2 ic=ivec2(floor(w));if(tower)ic.x/=3;float r=hs(ic.x+int(L*13.),ic.y,int(g*9999.)),h2=hs(ic.x+int(L*7.),ic.y+91,int(g*9999.));
  float fs1=0.;vec3 lampF=vec3(0.);if(tower&&lod>0.){float lv=max(log2(max(fq.x/3.,fq.y)*1.7),0.),l0=floor(lv);vec2 b=vec2(w.x/3.,w.y)/exp2(l0);int sd=int(g*9999.)+int(l0)*17;ivec2 k0=ivec2(floor(b)),k1=ivec2(floor(b*.5));
    float a0=hs(k0.x+int(L*13.),k0.y,sd),a1=hs(k1.x+int(L*13.),k1.y,sd+17),dk=hs(int(floor(w.y/(5.+9.*fract(g*41.)))),int(g*997.),7);vec2 q=max(vec2(a0,a1)-.70,0.)/.30;fs1=mix(q.x*q.x,q.y*q.y,fract(lv))*3.4+.10;fs1*=mix(.35,1.,step(.28,dk));
    float z=mix(a0,a1,step(.5,fract(lv)));lampF=z>.975?vec3(.95,.25,.60):z>.95?vec3(.30,.80,.90):mix(vec3(1.,.60,.28),vec3(1.,.86,.66),fract(z*37.));}
  vec3 lamp=mix(vec3(1.,.62,.28),r>.93?vec3(.95,.25,.6):r>.86?vec3(.25,.75,.85):vec3(1.,.74,.44),step(.7,r));if(tower)lamp=mix(lamp,lampF*max(1.,fs1*1.5),lod);if(gd>.5)lamp=mix(vec3(1.,.56,.22),neon(g*3.7),.3+.65*step(.40,h2))*(.32+.8*h2);
  else if(!tower)lamp=mix(lamp,neon(g*3.7+.41),.72*step(.58,h2));
  float on=mix(max(step(1.-lit*uOcc,r),gd),(tower?min(1.,fs1):lit)*uOcc,lod)*uLit,nl=max(dot(nw,uL),0.),sn=dot(n,uL)>-.2?sunAt(vFp,n):0.;vec3 am=ambAt(nw),lm=lampAt(vFp,nw);
  vec3 col=c*(uSunC*nl*sn+am+lm+neon(g*3.7)*uLit*.17*exp(-max(y,0.)*.16)*smoothstep(400.,40.,vF.z));
  if(win>0.){ // set the panes back into the wall, then look through them
    float k=max(-dot(n,V),.10),dp=tower?.05:.17;vec2 s=vec2(dot(V,tg),V.y)/k,f2=f+s*dp/cs,q2=max(fq,vec2(.004)),fs=f2+vec2(dot(uL,tg),uL.y)/max(dot(n,uL),.12)*dp/cs;
    float in2=mix(MASK(f2,q2),1.,lod),sh=mix(MASK(fs,(q2+.01)),.8,lod);
    vec2 a=(f2-lo)*cs,b=(hi-f2)*cs,z=(hi-lo)*cs;float ed=min(min(a.x,b.x),min(a.y,b.y)),mu=tower?1e3:min(abs(a.x-z.x*.5),gd>.5?abs(a.y-z.y*.78):deco?abs(a.y-z.y*.5):1e3),ff=max(fw,.002),fr=max(clamp((.055-ed)/ff+.5,0.,1.),clamp((.022-mu)/ff+.5,0.,1.))*(1.-smoothstep(.03,.14,fw));
    vec3 day=uSunC*.55*max(dot(n,uL),0.)*sn+am*1.4,pv=n;pv=normalize(n+(vec3(tg)*(h2-.5)+vec3(0.,1.,0.)*(r-.5))*(tower?.035:.012)*(1.-lod));
    vec3 inn=mix((tower?vec3(.07,.15,.19):vec3(.08,.085,.09))*day,lamp*.62,clamp(max(on,gd*.30),0.,1.));
    if(lod<1.&&fw<.35){vec3 d=normalize(vec3(s,1.));vec2 pin=vec2(tower?mod(u,bw*3.)+s.x*dp:f2.x*bw,f2.y*fl);vec3 box=vec3(tower?bw*3.:bw,fl,gd>.5?5.5:3.2+2.*h2);
      vec3 rm=room(clamp(pin,vec2(.02),box.xy-.02),box,d,h2,gd>.5?max(uLit,.42):step(1.-lit*uOcc,r)*uLit,lamp,gd,day);
      if(gd<.5&&!tower){float cw=(.10+.30*fract(h2*7.))*z.x,cx=min(a.x+s.x*.12,b.x-s.x*.12),cu2=smoothstep(cw+.01,cw-.01,cx);vec3 cc=mix(vec3(.80,.76,.68),paint(h2*3.),.35)*(.72+.28*sin((a.x+s.x*.12)*46.));rm=mix(rm,cc*(day*.5+lamp*.55*on),cu2*(1.-smoothstep(.03,.12,fw)*.5));}
      inn=mix(rm,inn,smoothstep(.12,.35,fw));}
    vec3 rf=reflect(V,pv);float f0=tower?.16:.05,F=f0+(1.-f0)*pow(1.-clamp(-dot(pv,V),0.,1.),5.);
    vec3 sky=uEnvK>0.?envAt(rf,tower?1.:.4):mix(uAirC,uAirT,clamp(rf.y*1.6+.3,0.,1.))*.55+uAirS*.5*pow(max(dot(rf,uL),0.),8.);
    vec3 gls=inn*(tower?vec3(.62,.80,.84):vec3(.90,.95,.94))*(1.-F)+sky*F+uSunC*pow(max(dot(rf,uL),0.),700.)*14.*sn*sh;
    vec3 fc=(tower?vec3(.30,.31,.32):deco?trim*.92:vec3(.62,.60,.56))*(uSunC*nl*sn*sh+am*.8+lm);gls=mix(gls,fc,fr);
    float up=step(f2.y,lo.y+.001)+0.;vec3 rv=c*(uSunC*sn*smoothstep(0.,.22,dot(n,uL))*(up*max(uL.y,0.)*.8+(1.-up)*max(dot(f2.x<lo.x?tg:-tg,uL),0.)*.6)+am*(.42+.4*up)+lm*.6)+lamp*on*.10;
    if(gd>.5&&lod<1.){ // bronze shopfront mullions, louvres and a lit transom
      float cap=bar(a.y-z.y*.78,.045,fy);
      float frame=max(cap,bar(a.x-z.x*.5,.038,fu));
      float slats=bar(fract(a.y*7.)-.5,.16,fy*7.)*step(z.y*.79,a.y);
      gls=mix(gls,sky*.18+lm*.12+vec3(.009),max(frame,slats)*(1.-lod));
      gls+=neon(g*3.7+.41)*bar(a.y-z.y*.78+.08,.022,fy)*1.7*uLit*(1.-lod);}
    gls=mix(rv,gls,in2);col=mix(col,gls,win);}
  col+=em*(sw(g*23.)*1.15+.05);
  if(uMir>1.5)col=col*1.15+lamp*on*(tower?.62:.5)+em*uLit*1.6;else if(uMir>.5)col*=exp(-y*.045);
  o=vec4(tone(col*vE+vI),1.);${FDEPTH}}`;
// the parts of a building that stick out: eyebrows over windows, balconies, copings, a centre pylon, shop awnings
const ledgeVS = sh => COMMON + MAPU + `
in vec4 aP;in vec3 aN;in vec4 iA,iB;in float iC;uniform float uRng;${sh ? CAST : 'out float vWc;out vec3 vE,vI,vN,vFp;out vec4 vB;flat out vec4 vF;' + VTAIL}
void main(){gl_Position=vec4(2.,2.,2.,1.);if(gone(iC,iB.w))return;vec2 D=iA.zw-iA.xy;float L=length(D);vec2 d=D/max(L,.01),m=(iA.xy+iA.zw)*.5;float st=iB.y,g=iB.z,k=aP.w,z0=max(uMap.w-m.y,-uW*.5+1.),H=min(iB.x,roofAt(z0)-1.);
  float ds=length(vec3(m.x+uOff+uDS,0.,z0-uEye.z)),gr=smoothstep(uRng,uRng*.72,ds),ou=0.,drop=0.;if(gr<=0.)return;vec2 y=vec2(0.),x=vec2(0.,L);bool ok=false,deco=st>.5&&st<1.5,tower=st>1.5&&st<2.5;
  if(k<6.5){if(deco){y=vec2(k+.72,k+.845)*3.4;ou=.50;ok=L>2.2&&y.y<H-1.;}else if(st<.5&&L>7.&&fract(g*23.)<.55){float b=(k+1.)*3.4;y=vec2(b-.14,b+.90);x=vec2(.5,L-.5);ou=1.15;ok=b+2.4<H;}}
  else if(k<7.5){y=vec2(H-(tower?.5:.22),H+(tower?.5:.14));ou=tower?.12:st>2.5&&st<3.5?.45:.16;ok=true;}
  else if(k<8.5){if(deco&&L>9.){x=L*.5+vec2(-1.,1.)*(1.5+g);y=vec2(3.6,H+.13);ou=.34;ok=true;}}
  else if(deco&&L>6.&&H>3.6&&fract(g*31.+L)<.62){y=vec2(2.98,3.10);x=vec2(.25,L-.25);ou=1.35;drop=.46;ok=true;}
  if(!ok)return;float al=mix(x.x,x.y,aP.x),o=aP.z>.5?ou*gr:-.25,Y=mix(y.x,y.y,aP.y)-(aP.z>.5?drop:0.)-(drop>0.&&aP.z>.5&&aP.y<.5?.16:0.);vec2 q=iA.xy+d*al+vec2(d.y,-d.x)*o;float s0=q.x+uOff,z=max(uMap.w-q.y,-uW*.5+1.);
  ${sh ? 'sunv(s0,Y,z);' : `vec3 t=vec3(d.x,0.,-d.y),nn=vec3(d.y,0.,d.x);vN=t*aN.x+vec3(0.,aN.y,0.)+nn*aN.z;if(drop>0.&&aN.y>.5)vN=normalize(vN+nn*.33);vB=vec4(al,mix(y.x,y.y,aP.y),aP.z,k);vF=vec4(st,g,L,y.y-y.x);vFp=vec3(s0,Y,z-uEye.z);vec3 p=place(s0,vec3(0.,Y,z));fogOf(p,vE,vI);emit(p);`}}`;
const LEDGE_FS = COMMON + LIGHT + PAINTS + `in float vWc;in vec3 vE,vI,vN,vFp;in vec4 vB;flat in vec4 vF;out vec4 o;
void main(){float st=vF.x,g=vF.y,L=vF.z,k=vB.w,cu=vB.x-L*.5;vec3 n=normalize(vN),wall=paint(g*7.3),pc=paint(g*7.3+.31),trim=vec3(.84,.82,.78),c=trim,em=vec3(0.);bool deco=st>.5&&st<1.5,front=n.y<.3&&n.y>-.5;float fy=max(fwidth(vB.y),1e-4),pt=vn(vB.xy*vec2(5.,9.)),tr=0.;
  if(k<6.5){if(deco){if(front&&fract(g*11.)<.72){float q=vB.y-(k+.785)*3.4;vec3 n2=neon(g*3.7+.41);em=(tube(n2,bar(q,.04,fy))+n2*.35)*smoothstep(7.,9.,L);}}else{c=mix(trim,wall,.35);if(n.y>.5)c*=.45;if(front)c*=.9+.1*step(.12,vF.w-(vB.y-(k+1.)*3.4+.14));}}
  else if(k<7.5)c=st>1.5&&st<2.5?vec3(.55,.56,.57):st>2.5&&st<3.5?vec3(.80,.77,.70):mix(trim,wall,.2);
  else if(k<8.5){c=mix(trim,pc,step(.5,fract(g*5.)))*(.80+.20*smoothstep(.15,.45,abs(fract(cu*2.2)-.5)*2.));}
  else{c=mix(trim,mix(pc,vec3(.75,.12,.22),step(.6,fract(g*41.))),step(.5,fract(vB.x*1.1)));tr=.35;}
  c*=.90+.16*pt;float d=dot(n,uL),s=d>0.||tr>0.?sunAt(vFp,n):0.;vec3 col=c*(uSunC*(max(d,0.)+tr*max(-d,0.))*s+ambAt(n)*(n.y<-.5?.75:1.)+lampAt(vFp,n)+neon(g*3.7+.41)*uLit*.11);if(n.y<-.5)col+=c*vec3(1.,.62,.36)*uLit*(k>8.5?.8:.18);
  col+=em*(sw(g*23.)*1.15+.05);o=vec4(tone(col*vE+vI),1.);${FDEPTH}}`;
const roofVS = sh => COMMON + MAPU + `
in float aP;in vec4 iA,iB;in vec3 iC;${sh ? CAST : 'out float vWc;out vec3 vE,vI,vL,vFp;flat out vec4 vF;' + VTAIL}
void main(){if(gone(iC.z,iC.y)){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec2 e=aP<.5?iA.xy:aP<1.5?iA.zw:iB.xy;float z=max(uMap.w-e.y,-uW*.5+1.),y=min(iB.z,roofAt(z)-1.),s0=e.x+uOff;
  ${sh ? 'sunv(s0,y,z);' : 'vFp=vec3(s0,y,z-uEye.z);vec3 p=place(s0,vec3(0.,y,z));vL=vec3(e,y);vF=vec4(iB.w,iC.x,iC.yz);fogOf(p,vE,vI);emit(p);'}}`;
const roofCol = `vec3 roofCol(float st,float g){g=fract(g*17.);return st>2.5&&st<3.5?(g<.5?vec3(.50,.21,.12):g<.7?vec3(.62,.60,.56):vec3(.44,.31,.22)):g<.55?vec3(.62,.61,.58):g<.8?vec3(.48,.46,.43):vec3(.56,.50,.42);}`;
const ROOF_FS = COMMON + LIGHT + PAINTS + `in float vWc;in vec3 vE,vI,vL,vFp;flat in vec4 vF;out vec4 o;${roofCol}
void main(){vec3 c=roofCol(vF.x,vF.y);float f=max(fwidth(vL.x),fwidth(vL.y));float k=smoothstep(1.5,.3,f);vec2 q=vL.xy/3.7;ivec2 i=ivec2(floor(q));vec2 p=abs(fract(q)-.5);
  float ac=step(.90,hs(i.x,i.y,7))*step(max(p.x,p.y*1.4),.30)*k*step(vF.x,2.5);c=mix(c*(.90+.20*vn(vL.xy*.7)*k+.12*(vn(vL.xy*5.)-.5)*k)*(1.-.18*k*smoothstep(.06,.02,abs(fract(vL.x/3.2)-.5))),vec3(.34,.35,.36),ac);
  o=vec4(tone(c*(uSunC*uL.y*sunAt(vFp,vec3(0.,1.,0.))+ambAt(vec3(0.,1.,0.)))*vE+vI),1.);${FDEPTH}}`;

// ---- palms and shade trees
const palmVS = sh => COMMON + MAPU + `
in vec3 aP,aN;in vec3 aU;in vec4 iA;in float iW;${sh ? 'out vec3 vU;' + CAST : 'out float vWc;out vec3 vE,vI,vN,vU,vFp;out float vG;' + VTAIL}
void main(){float d=iA.y,h=min(iA.z,roofAt(uMap.w-d)-2.6),g=iA.w;if(gone(iA.x,d)||h<2.2){gl_Position=vec4(2.,2.,2.,1.);return;}
  float a=g*40.,b=(.03+.13*fract(g*7.))*h,t=aP.y;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));vec3 q,n=aN;float sw=sin(uT*.9+g*50.)*.05;
  if(aU.z>.5){q=vec3(aP.x*(.17+.10*pow(1.-t,3.))+b*t*t,t*h-.2,aP.z*(.17+.10*pow(1.-t,3.)));}
  else{q=aP*iW;q.x+=sw*aU.x*2.;q.y+=sw*aU.x*aU.x*3.*sin(a+aP.x);q+=vec3(b,h-.2,0.);}
  q.xz=r*q.xz;n.xz=r*n.xz;float s0=iA.x+uOff,z=uMap.w-d;
  vU=aU;${sh ? 'sunv(s0+q.x,q.y,z+q.z);' : 'vFp=vec3(s0+q.x,q.y,z+q.z-uEye.z);vec3 p=place(s0,vec3(q.xy,z+q.z));vN=n;vG=g;fogOf(p,vE,vI);emit(p);'}}`;
const PALM_SFS = `#version 300 es
precision highp float;in vec3 vU;void main(){if(vU.z<.5){float v=abs(vU.y);if(v>.07&&abs(fract(vU.x*38.-v*2.6)-.5)*2.>.86-.26*v||v>1.-.55*smoothstep(.75,1.,vU.x))discard;}}`;
const PALM_FS = COMMON + LIGHT + PAINTS + `in float vWc,vG;in vec3 vE,vI,vN,vU,vFp;out vec4 o;
void main(){vec3 n=normalize(vN),c;float tr=0.;
  float al=1.;if(vU.z>.5){float q=vU.x*34.+.35*vn(vec2(vN.x*2.5+9.,vU.x*9.+vG*50.))+.10*sin(atan(vN.z,vN.x)*3.),f=fwidth(q),e=abs(fract(q)-.5);c=mix(vec3(.27,.225,.18),vec3(.36,.31,.25),vn(vec2(atan(vN.z,vN.x)*7.+30.,vU.x*46.+vG*90.)))*(1.-.34*smoothstep(.36,.48,e)*smoothstep(1.,.3,f));c*=mix(.72,1.,smoothstep(0.,.08,vU.x));}
  else{float v=abs(vU.y),q=vU.x*38.-v*2.6,f=max(fwidth(q),1e-4),cut=1.-.30*v-smoothstep(.86,1.,vU.x)*.3,e=abs(fract(q)-.5)*2.;al=v<.07?1.:mix(clamp((cut*.86-e)/(f*2.)+.5,0.,1.),.62,smoothstep(.4,1.1,f));al*=clamp((1.-.55*smoothstep(.75,1.,vU.x)-v)/max(fwidth(v),1e-3)+.5,0.,1.);if(al<.06)discard;
    c=mix(vec3(.040,.098,.024),vec3(.150,.215,.052),vU.x*.55+.45*fract(vG*13.))*(.70+.5*v)*(.78+.3*e);c=mix(c,vec3(.25,.23,.09),smoothstep(.90,1.,vU.x)*.7);if(v<.07)c=vec3(.17,.19,.07);tr=.75;}
  float d=dot(n,uL);vec3 col=c*(uSunC*(max(d,0.)+tr*max(-d,0.)+tr*.18)*sunAt(vFp,uL*.5)+ambAt(n)+lampAt(vFp,n));col+=c*vec3(1.,.35,.55)*uLit*.30*smoothstep(40.,4.,vWc);
  o=vec4(tone(col*vE+vI),al);${FDEPTH}}`;
const treeVS = sh => COMMON + MAPU + `
in vec4 aP;in vec3 aN;in vec4 iA;in float iW;${sh ? CAST : 'out float vWc,vK,vG;out vec3 vE,vI,vN,vL,vFp;' + VTAIL}
void main(){float g=iA.w,d=iA.y,h=min(iA.z,roofAt(uMap.w-d)-.8),a=g*40.;if(gone(iA.x,d)||h<2.){gl_Position=vec4(2.,2.,2.,1.);return;}mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
  vec3 q=aP.xyz,n=aN;if(aP.w>.5)q=vec3(q.x*.032*h,q.y*h*.45-.3,q.z*.032*h);else q=vec3(q.x*iW,h*.6+q.y*h*.41,q.z*iW);
  q.xz=r*q.xz;n.xz=r*n.xz;float s0=iA.x+uOff,z=uMap.w-d;
  ${sh ? 'sunv(s0+q.x,q.y,z+q.z);' : 'vFp=vec3(s0+q.x,q.y,z+q.z-uEye.z);vK=aP.w;vG=g;vL=aP.xyz*vec3(iW,h*.42,iW);vec3 p=place(s0,vec3(q.xy,z+q.z));vN=n;fogOf(p,vE,vI);emit(p);'}}`;
const TREE_FS = COMMON + LIGHT + `in float vWc,vK,vG;in vec3 vE,vI,vN,vL,vFp;out vec4 o;
#define vV2 vec3(vFp.x,vFp.y-uEye.y,vFp.z)

float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);ivec3 q=ivec3(i);
  #define H(a,b,c) hs(q.x+a,(q.y+b)*57+(q.z+c)*131,3)
  return mix(mix(mix(H(0,0,0),H(1,0,0),f.x),mix(H(0,1,0),H(1,1,0),f.x),f.y),mix(mix(H(0,0,1),H(1,0,1),f.x),mix(H(0,1,1),H(1,1,1),f.x),f.y),f.z);}
void main(){vec3 n=normalize(vN),n0=n,c;float al=1.;
  if(vK>.5)c=vec3(.13,.09,.06);
  else{float w=smoothstep(60.,8.,vWc),m=w>0.?mix(.5,n3(vL*2.2)*.6+n3(vL*6.)*.4,w):.5;
    c=mix(vec3(.040,.095,.026),vec3(.12,.17,.045),fract(vG*17.3));c=vG>.975?vec3(.62,.12,.05):vG>.95?vec3(.60,.10,.34):c;
    c*=.42+1.16*m;n=normalize(n+(m-.5)*1.3);float q=1.-abs(dot(n0,normalize(vV2)));if(w>0.){float k=n3(vL*13.);al=clamp((k-q*q*.9+.25)*6.,0.,1.);if(al<.1)discard;c*=.7+.6*k;}}
  vec3 col=c*(uSunC*max(dot(n,uL)*.75+.25,0.)*.95*sunAt(vFp,uL*.8)+ambAt(n)*(.55+.45*n.y)+lampAt(vFp,n));o=vec4(tone(col*vE+vI),al);${FDEPTH}}`;

// ---- people, cars, boats, umbrellas, lifeguard towers
const propVS = sh => COMMON + `
in vec3 aP,aN,aC;in vec2 aM;in vec4 iA,iB;in vec3 iC;uniform mat3 uTl;${sh ? CAST : 'out float vWc,vEm;out vec3 vE,vI,vN,vC,vV,vFp;' + VTAIL}
void main(){vec3 q=aP;
  if(aM.x<9.&&aM.x!=0.){float sg=sign(aM.x),pv=abs(aM.x),w=max(pv-q.y,0.),leg=step(pv,1.2),jn=max(pv*(leg>.5?.53:.785)-q.y,0.),b=leg>.5?-(.06+.85*max(0.,sg*cos(iB.z))):.42;q.x+=sg*sin(iB.z)*(leg>.5?.46:.36)*w+jn*b;q.y+=jn*abs(b)*.32*leg;}
  if(aM.y>10.5&&aM.y<11.5){float k=q.y*q.y*9.;q.x+=k*.10*sin(uT*1.9+iA.x*.7+iA.z*.4);q.z+=k*.06*sin(uT*1.3+iA.z*.9);}
  q*=iB.y;float a=iB.x;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));vec3 n=uTl*aN;q=uTl*q;
  q.xz=r*q.xz;n.xz=r*n.xz;q.y+=iA.y;q.z+=iA.z;float s0=iA.x;vec3 p;
  ${sh ? 'if(aM.y>1.5&&aM.y<3.5)gl_Position=vec4(2.,2.,2.,1.);else sunv(s0+q.x,q.y,q.z);' : 'vFp=vec3(s0+uDS+q.x,q.y,q.z-uEye.z);p=place(s0,q);vN=n;{int m=int(aM.y+.5);float h=fract(dot(iC,vec3(12.7,31.1,7.9))*43.7+iB.y*91.),h2=fract(h*7.3),h3=fract(h*17.9);vC=m==1||m==5?iC*(m==1?aC*0.+1.:vec3(1.)):m==7?aC*mix(vec3(.34,.29,.27),vec3(1.30,1.42,1.50),h):m==8?aC*mix(vec3(1.),vec3(5.5,4.4,2.6),step(.72,h2)*h3):m==10?mix(aC,vec3(.10,.11,.16),step(.62,h3)):m==11?iC*aC:aC;vEm=m==11?11.:m>=7&&m<=10?0.:aM.y;}fogOf(p,vE,vI);vV=unturn(s0,p);emit(p);'}}`;
const PROP_FS = COMMON + LIGHT + `in float vWc,vEm;in vec3 vE,vI,vN,vC,vV,vFp;out vec4 o;
vec3 liner(vec3 n,vec3 V){vec2 p=vC.xy*100.;float k=vC.z,dk=2.9,cb=k<.25?5.2:3.1;vec2 w=vec2(p.x/cb,p.y/dk),f=fract(w),fq=max(fwidth(w),vec2(1e-4));float lod=smoothstep(.3,.8,max(fq.x,fq.y));
  vec2 lo=k<.25?vec2(.38,.42):k<.75?vec2(.04,.30):vec2(.10,.12),hi=k<.25?vec2(.62,.70):k<.75?vec2(.96,.72):vec2(.80,.74);float m=smoothstep(lo.x-fq.x,lo.x+fq.x,f.x)*smoothstep(hi.x+fq.x,hi.x-fq.x,f.x)*smoothstep(lo.y-fq.y,lo.y+fq.y,f.y)*smoothstep(hi.y+fq.y,hi.y-fq.y,f.y);
  m=mix(m,(hi.x-lo.x)*(hi.y-lo.y),lod);if(k<.25)m*=step(4.6,p.y);float l=max(log2(max(fq.x,fq.y)*1.6),0.),l0=floor(l);ivec2 a=ivec2(floor(w/exp2(l0))),b=ivec2(floor(w/exp2(l0+1.)));float h=hs(a.x,a.y,31+int(l0)),h1=hs(b.x,b.y,32+int(l0)),z=mix(h,h1,fract(l)),on=k<.25?step(.55,z):k<.75?.62+.2*z:step(.52,z)*(.35+.9*fract(z*19.));
  vec3 c=vec3(.80,.80,.78);if(k<.25)c=mix(c,vec3(.03,.07,.16),smoothstep(3.4+fq.y*2.,3.4-fq.y*2.,p.y));if(k>.75)c*=1.-.34*(1.-lod)*smoothstep(.10+fq.y,.10-fq.y,abs(f.y-.90))-.16*(1.-lod)*smoothstep(.06+fq.x,.06-fq.x,min(f.x,1.-f.x));float st=smoothstep(.8,.5,abs(p.y-(k<.25?11.9:-9.)));c=mix(c,vec3(.80,.10,.32),st);
  float sn=sunAt(vFp,n);vec3 am=ambAt(n),col=c*(uSunC*max(dot(n,uL),0.)*sn+am+uLit*vec3(1.,.78,.52)*(k<.25?.035:k<.75?.11:.07+.05*f.y));
  vec3 gl=mix(vec3(.05,.08,.10)*(uSunC*.5+am*2.),mix(vec3(1.,.58,.26),vec3(1.,.80,.54),fract(z*7.))*(.55+.75*fract(z*13.)),on*uLit);return mix(col,gl,m);}
void main(){vec3 n=normalize(vN),V=normalize(vV),c;if(dot(n,V)>.15&&(vEm<10.||vEm>12.5))n=-n;if(vEm>12.5){c=liner(n,V);if(uMir>.5)c*=.9;o=vec4(tone(c*vE+vI),1.);${FDEPTH}return;}
  if(vEm>1.5&&vEm<2.5)c=mix(vec3(.9,.88,.8)*(uSunC*.4+amb(0.)),mix(lampColor(uLm.y-vFp.z),vec3(1.),.24)*(4.+5.*pow(abs(dot(n,V)),2.)),uLit);
  else if(vEm>2.5&&vEm<3.5)c=vC*(.25+5.*uLit)+vec3(.9)*uLit*step(.8,vC.g);
  else{vec3 am=ambAt(n),lm=lampAt(vFp,n);
    if(vEm>10.){float s=sunAt(vFp,vec3(0.,1.,0.)),b=pow(max(dot(V,uL),0.),4.);c=vC*(uSunC*(.62*max(uL.y,.25)+.9*b)*s+amb(.8)+lampAt(vFp,vec3(0.,1.,0.)));}
    else if(vEm>3.5){float d=max(dot(n,uL),0.),s=d>0.?sunAt(vFp,n):0.;bool gl=vEm>5.5&&vEm<6.5,cr=vEm>11.;vec3 r=reflect(V,n);float v=clamp(-dot(n,V),0.,1.);vec3 F0=cr?vec3(.62,.63,.66):vec3(gl?.07:.05),F=F0+(1.-F0)*pow(1.-v,5.);
      vec3 e=uEnvK>0.?envAt(r,gl?.2:cr?1.2:.5):mix(uAirC,uAirT,clamp(r.y*1.4+.2,0.,1.))*.6;float sp=max(dot(r,uL),0.);
      c=vC*(cr?.12:1.)*(uSunC*d*s+am+lm);if(!gl&&!cr&&uEnvK>0.)c=c*.80+vC*envAt(r,3.6)*.42;c+=F*e+uSunC*s*(F*pow(sp,900.)*70.+vC*(gl?0.:.5)*pow(sp,28.));}
    else{float d=dot(n,uL),s=sunAt(vFp,n),v=clamp(-dot(n,V),0.,1.);c=vC*(uSunC*max(d*.88+.12,0.)*s+am+lm)+(uSunC*s*max(d+.3,0.)*.10+am*.16)*pow(1.-v,4.);c+=vC*vec3(1.,.4,.55)*uLit*.10;}}
  o=vec4(tone(c*vE+vI),1.);${FDEPTH}}`;
// what a car throws on the road: headlamps ahead, brake lights behind, a soft dark patch beneath
const POOL_VS = COMMON + `in vec2 aP;in vec4 iA,iB;out float vWc,vG,vH;out vec2 vU;${VTAIL}
void main(){vec2 q=vec2(mix(-7.,17.,aP.x),mix(-4.5,4.5,aP.y));vU=q;vG=iA.w;vH=iB.z;float a=iB.x;q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;vec3 p=place(iA.x+q.x,vec3(0.,.035+iA.y,iA.z+q.y));emit(p);if(iA.y>.4)gl_Position=vec4(2.,2.,2.,1.);}`;
const POOL_FS = COMMON + `in float vWc,vG,vH;in vec2 vU;out vec4 o;
void main(){vec2 q=vU;float x=q.x-2.2,k=0.;for(int i=-1;i<2;i+=2){float y=(q.y-float(i)*.5)/(.45+.15*max(x,0.));k+=smoothstep(.1,3.,x)*exp(-max(x,0.)*.22)*exp(-y*y);}k*=smoothstep(4.5,3.2,abs(q.y))*smoothstep(14.8,10.,x);
  vec3 c=vec3(1.,.84,.60)*k*.20+vec3(1.,.05,.06)*exp(-dot((q+vec2(2.9,0.))*vec2(1.1,.9),(q+vec2(2.9,0.))*vec2(1.1,.9)))*.11;c*=vH;vec2 b=max(abs(q)-vec2(1.9,.62),0.);c+=vG*vec3(1.,.10,.48)*exp(-dot(b,b)*2.6)*smoothstep(4.5,3.2,abs(q.y))*.55;float a=.62*exp(-dot(b,b)*9.)*(1.-.45*(uSunC.r>1.?1.:uSunC.r));
  float f=exp(-vWc*.006);o=vec4(tone(c*uLit*uLit)*f${HDR ? '' : '*.32'},a*f);${FDEPTH}}`;

// ---- neon hotel names
const SIGN_VS = COMMON + MAPU + `in vec2 aP;in vec4 iA,iB;flat out float vBlade;out vec2 vPanel;out vec2 vU;out float vWc,vS;out vec3 vC,vE,vI;uniform vec2 uAt;${VTAIL}
void main(){float z=uMap.w-iA.y,room=roofAt(z)-.5,hh=iA.w,y0=min(iA.z,room-hh);if(gone(iA.x,iA.y)||y0<2.5){gl_Position=vec4(2.,2.,2.,1.);return;}
  vBlade=iB.w;vPanel=aP;
  vec3 p;
  if(vBlade>.5){
    p=place(iA.x+uOff,vec3(0.,y0+aP.y*hh,z+aP.x*hh/iB.x*1.6));
    vU=vec2((1.-aP.y)*iB.x*uAt.x,(iB.y+(p.x>0.?1.-aP.x:aP.x))*uAt.y);
  }else{
    p=place(iA.x+uOff,vec3((aP.x-.5)*hh*iB.x,y0+aP.y*hh,z));
    vU=vec2(aP.x*iB.x*uAt.x,(iB.y+1.-aP.y)*uAt.y);
  }
  vC=neon(iB.z);vS=sw(iB.z*7.3+iA.x*.137);fogOf(p,vE,vI);emit(p);}`;
const SIGN_FS = COMMON + `flat in float vBlade;in vec2 vPanel;in vec2 vU;in float vWc,vS;in vec3 vC,vE,vI;out vec4 o;uniform sampler2D uTx;
void main(){vec4 t=texture(uTx,vU);float core=t.r,gl=t.g;vec3 c=mix(vC*(.25+.9*vS),mix(vC,vec3(1.),.62)*(.55+.75*vS),core);float a=clamp(core+gl*.42*vS,0.,1.);
  if(vBlade>.5){
    vec2 q=abs(vPanel-.5);
    if(length(max(vec2(q.x-.14,(q.y-.44)*6.),0.))>.36)discard;
    float trim=max(step(.37,q.x),step(.35,q.y));
    vec3 ink=mix(mix(vC,vec3(1.),.34),vC,trim);
    c=vec3(.009,.012,.025)+vC*(.04+.13*vS)+ink*t.b*(.65+5.5*vS);
    a=1.;
  }else c*=1.+1.4*vS;
  if(a<.01)discard;
  if(uMir>.5&&vBlade<.5)a*=.8;o=vec4(tone(c*vE+vI)*a,a);${FDEPTH}}`;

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
const SKY_FS = COMMON + `in vec2 vQ;out vec4 o;uniform mat3 uB;uniform vec2 uTan;uniform float uA,uPix,uDusk,uDim,uVac;uniform vec3 uLs;uniform sampler2D uPl;
${NOISE3}
vec3 stars(vec3 d){vec3 c=vec3(0.);for(int k=0;k<2;k++){float K=k==0?70.:150.;vec3 p=d*K,i=floor(p);float h=h3(i+vec3(k*91));
   if(h>.975){vec3 o3=vec3(h3(i+17.),h3(i+31.),h3(i+47.))*.6+.2;float r=length(d-normalize(i+o3)),b=pow((h-.975)/.025,4.)*1.5+.07;
     float sz=max(uPix*.8,.0004);c+=mix(vec3(1.,.78,.58),vec3(.70,.82,1.),h3(i+5.))*b*smoothstep(sz*1.7,sz*.3,r)*2.2;}}
  float g=dot(d,normalize(vec3(.42,.35,.84))),bd=exp(-g*g*16.);if(bd>.02){float f=fbm(d*5.+3.);c+=bd*vec3(.062,.046,.074)*pow(f*1.5,4.);}
  return c;}
vec3 space(vec3 d){
  vec3 pc=normalize(vec3(.45,.66,-.60));const float sr=.30;float b=dot(d,pc),ds=b*b-1.+sr*sr,rim=acos(clamp(b,-1.,1.))-asin(sr);
  float m=max(dot(d,uLs),0.);
  if(ds<0.||b<0.){vec3 c=uMir>.5?vec3(0.):stars(d)*mix(1.-.86*uLit,1.,max(uOut,uVac));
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
    c+=uSunC*.5*(1.-uDusk)*(smoothstep(.99962,.99974,m)*14.+pow(m,1400.)*1.6+pow(m,90.)*.16*(1.-uVac));
    if(uDusk*(1.-uVac)>0.){float k=smoothstep(.99886,.99896,m);vec3 sc=mix(vec3(1.7,.22,.42),vec3(1.9,1.25,.42),smoothstep(-.045,.045,d.y-uL.y));c=mix(c,sc*1.35,k*uDusk*(1.-uVac));c+=vec3(1.,.42,.22)*uDusk*(1.-uVac)*(pow(m,260.)*.55+pow(m,24.)*.22);}}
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
precision highp float;in vec2 vQ;uniform sampler2D uTx,uBl,uAo,uRy;uniform vec2 uRes;uniform vec3 uRayC;uniform float uBlo,uGr,uVhs,uWind,uT,uAoK,uExp,uNight;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 un(vec3 c){${HDR ? '' : 'c*=c;'}return c/(1.-min(max(c.r,max(c.g,c.b)),.985));}
vec3 lens(vec2 u){vec3 c=un(texture(uTx,u).rgb);float a=mix(1.,texture(uAo,u).r,uAoK);a=mix(a,1.,smoothstep(.7,2.2,max(c.r,max(c.g,c.b))));
  return c*mix(vec3(a),pow(vec3(a),vec3(.86,1.,.94)),.8);}
vec3 film(vec3 c){c*=.80*uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
void main(){vec2 u=vQ*.5+.5;vec3 c;float wb=0.,tape=0.;
  if(uVhs>.5){float y=floor(u.y*240.),t=floor(uT*24.),j=(h(vec2(y,t))-.5)*.0016,tr=smoothstep(.06,.0,abs(fract(u.y*1.+uT*.07)-.5)-.0)*(h(vec2(y,t+3.))-.5)*.012;u.x+=j+tr+.0015*sin(u.y*30.+uT*3.);if(uWind>.5){float q=abs(fract(u.y*1.5+uT*.11)-.5);wb=smoothstep(.05,.0,q);u.x+=wb*(h(vec2(y,t+5.))-.35)*.07+smoothstep(.16,.0,q)*.006;}}
  vec3 bl=texture(uBl,u).rgb*uBlo+uRayC*texture(uRy,u).r;
  // A thin horizontal streak around bright signs, from the existing bloom.
  if(uNight>0.){
    vec2 dx=vec2(12./uRes.x,0.);
    vec3 streak=texture(uBl,u-dx).rgb+texture(uBl,u+dx).rgb;
    bl+=uNight*uBlo*.15*streak;}
  if(uVhs>.5){float y=floor(u.y*240.),t=floor(uT*24.);vec3 a=film(lens(u)+bl),b=film(lens(u+vec2(.0022,0.))+bl),d=film(lens(u-vec2(.0030,0.))+bl),e=film(lens(u+vec2(.0045,0.))+bl);float Y=dot(mix(a,(b+d)*.5,.45),vec3(.3,.59,.11));vec3 q=(b+d+e)/3.;q-=dot(q,vec3(.3,.59,.11));c=vec3(Y)+q*1.25;
    c+=(h(vec2(u.x*640.,y+t*7.))-.5)*.075;c*=.93+.07*sin(u.y*uRes.y*3.14159*.5);c=c*.93+.035;c=mix(c,vec3(step(.62,h(vec2(floor(u.x*150.),y+t)))),wb*.42);}
  else{vec2 px=1./uRes;vec3 m=lens(u);vec3 n=(un(texture(uTx,u+vec2(px.x,0.)).rgb)+un(texture(uTx,u-vec2(px.x,0.)).rgb)+un(texture(uTx,u+vec2(0.,px.y)).rgb)+un(texture(uTx,u-vec2(0.,px.y)).rgb))*.25;
    c=film(m+bl);vec3 s=film(n+bl);c=clamp(c+(c-s)*.35,min(c,s)*.92,max(c,s)*1.06+.01);}
  float Y=dot(c,vec3(.3,.59,.11));c=mix(c,c*mix(vec3(.90,.98,1.10),vec3(1.06,.985,.95),smoothstep(.1,.75,Y))+vec3(.012,.0,.020)*(1.-Y),uGr);c=mix(vec3(Y),c,1.+.10*uGr);
  // Deepen the midtones but let lamps and lettering roll off to white.
  vec3 printColor=c*mix(vec3(.61,.78,1.03),vec3(1.09,1.,1.),smoothstep(.16,.84,Y));
  c=mix(c,mix(vec3(Y),printColor,1.+.28*(1.-smoothstep(.55,.95,Y))),uNight);
  c*=1.-.16*dot(vQ*vec2(.8,.7),vQ*vec2(.8,.7));o=vec4(c+(h(gl_FragCoord.xy+fract(uT)*61.)-.5)*.014,1.);}`;
