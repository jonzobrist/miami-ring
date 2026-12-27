// ---------- shaders ----------
// World frame: origin on the floor under the camera, x spinward, y toward the axis, z along the axis.
// Every position is made relative to the camera, so a 1 m bench and a 2,000 km ring share one float format.
const COMMON = `#version 300 es
precision highp float;precision highp int;
uniform mat4 uVP;uniform vec3 uEye,uL,uLo;uniform float uR,uW,uH,uDay,uDS,uT,uOut;
const vec3 BETA=vec3(5.8,12.5,28.)*1.5e-6+4e-6;
vec3 place(float s0,vec3 q){float a=(s0+uDS)/uR,sa=sin(a),ca=cos(a),sh=sin(a*.5);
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
vec3 airlight(vec3 d){float m=max(dot(d,uL),0.);
  return (vec3(.74,.86,1.)*1.25+vec3(1.,.86,.62)*(pow(m,6.)*.5+pow(m,60.)*1.2))*uDay+vec3(.012,.016,.03);}
void fogOf(vec3 p,out vec3 e,out vec3 i){float D=length(p);vec3 d=p/max(D,1e-4);e=exp(-BETA*airLen(d,D));i=airlight(d)*(1.-e);}
vec3 tone(vec3 c){c=max(c,0.)*.82;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 sun(){return vec3(1.,.92,.79)*1.95*uDay;}
vec3 amb(float up){return mix(vec3(.20,.21,.18),vec3(.34,.41,.52),up*.5+.5)*uDay+vec3(.034,.045,.080)*1.5;}
float hs(int x,int y,int k){uint h=uint(x)*374761393u+uint(y)*668265263u+uint(k)*1103515245u;h=(h^(h>>13))*1274126177u;h^=h>>16;return float(h)/4294967296.;}
`;
const VTAIL = `void emit(vec3 p){gl_Position=uVP*vec4(p,1.);vWc=gl_Position.w;gl_Position.z=0.;}`;
const FDEPTH = `gl_FragDepth=log2(1.+max(vWc,0.))*.0376;`;

// The land. The same integer hash and noise run in JavaScript, so buildings stand on the lots painted here.
const LAND = `
uniform ivec2 uOi[10];uniform vec2 uOf[10];uniform vec4 uRv,uRk,uHm;uniform float uSc,uLake,uRs,uCl,uHomeR;
int wr(int i,int n){int h=n/2;i=(i+h)%n;if(i<0)i+=n;return i-h;}
float vn(int k,float s,float z,int sd){float x=uOf[k].x+s*uOf[k].y,y=z*uOf[k].y,fx=floor(x),fy=floor(y);
  int n=uOi[k].y,j=int(fy),i=uOi[k].x+int(fx),a=wr(i,n),b=wr(i+1,n),q=k*7+sd;
  vec2 f=vec2(x-fx,y-fy);f=f*f*(3.-2.*f);
  return mix(mix(hs(a,j,q),hs(b,j,q),f.x),mix(hs(a,j+1,q),hs(b,j+1,q),f.x),f.y);}
float vf(int k,float s,float z,int sd,float fp){float w=smoothstep(1.,.35,fp*uOf[k].y);return w<=0.?.5:mix(.5,vn(k,s,z,sd),w);}
float vo(int k,float s,float z,int sd,int m){float M=float(m),x=(uOf[k].x+s*uOf[k].y)*M,y=z*uOf[k].y*M,fx=floor(x),fy=floor(y);
  int n=uOi[k].y*m,j=int(fy),i=uOi[k].x*m+int(fx),a=wr(i,n),b=wr(i+1,n),q=k*7+sd+m*13;vec2 f=vec2(x-fx,y-fy);f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hs(a,j,q),hs(b,j,q),f.x),mix(hs(a,j+1,q),hs(b,j+1,q),f.x),f.y);}
float home(float s){float a=s+uSc,C=6.2831853*uR;if(a>C*.5)a-=C;if(a<-C*.5)a+=C;a/=uHomeR;return exp(-a*a);}
float river(float s,float z){float p=uRv.x+s*uRk.x,q=uRv.y+s*uRk.y,c=uW*(.2*sin(p)+.07*sin(q)),m=uW*(.2*cos(p)*uRk.x+.07*cos(q)*uRk.y);
  float d=abs(z-c)/sqrt(1.+m*m)-uRv.z*(1.+.3*sin(q+1.));
  if(uLake>0.)d=min(d,(vn(0,s,z,3)+home(s)-.26*uLake)/uOf[0].y*.5);
  return d;}
float cloud(float s,float z,float fp,int oct){float t=uT*5.,l=1./uOf[1].y;s+=t;
  vec2 w=vec2(vo(1,s,z,1,2),vo(1,s,z,2,2))-.5,v=oct>4?vec2(vo(1,s,z,3,7),vo(1,s,z,4,7))-.5:vec2(0.);s+=l*(w.x*.8+v.x*.16);z+=l*(w.y*.8+v.y*.16)+s*.13;
  float a=.5,n=0.;int m=1;for(int i=0;i<oct;i++){float k=smoothstep(1.,.4,fp*uOf[1].y*float(m));n+=a*(k>0.?mix(.5,vo(1,s,z,5+i,m),k):.5);a*=.5;m*=2;}
  return smoothstep(.47,.70,n+.008)*uCl;}
`;

const SHEET_VS = COMMON + `
in vec3 aQ,aN;uniform float uLift;out float vS,vZ,vH,vU,vWc;out vec3 vP,vN;${VTAIL}
void main(){vec3 p=place(aQ.x,vec3(0.,aQ.y+uLift,aQ.z));vS=aQ.x;vH=aQ.y;vZ=aQ.z;vU=aN.x;vN=vec3(0.,aN.y,aN.z);vP=p;emit(p);}`;
const SHEET_IN = `in float vS,vZ,vH,vU,vWc;in vec3 vP,vN;out vec4 o;`;

const GROUND_FS = COMMON + LAND + SHEET_IN + `
vec3 roofCol(float h){return h<.3?vec3(.52,.20,.11):h<.5?vec3(.62,.60,.55):h<.72?vec3(.20,.30,.11):h<.86?vec3(.16,.19,.24):vec3(.44,.28,.17);}
void main(){
  float s=vS,z=vZ,fs=length(vec2(dFdx(s),dFdy(s))),fz=length(vec2(dFdx(z),dFdy(z)));
  float fp=max(min(fs,fz),.4*max(fs,fz)),near=smoothstep(1.2,.05,fp);
  float n0=vn(0,s,z,0),n1=vn(1,s,z,0),n2=vf(2,s,z,0,fp),n3=vf(3,s,z,0,fp),n4=vf(4,s,z,0,fp),n5=vf(5,s,z,0,fp);
  float grain=1.;{float g=smoothstep(.03,.004,fp);if(g>0.){vec2 q=vec2(uOf[5].x+s*uOf[5].y,z*uOf[5].y)*22.;ivec2 k=ivec2(floor(q))+ivec2(uOi[5].x*22,0);grain=mix(1.,.80+.4*hs(k.x,k.y,99),g);}}
  float hm=home(s),T=n1*.65+n0*.35+hm*.2,dens=smoothstep(.5,.68,T),dR=river(s,z),em=0.,L6=1./uOf[6].y;
  float dry=smoothstep(0.,L6,dR);
  // meadow
  vec3 c=mix(vec3(.054,.100,.027),vec3(.132,.142,.052),clamp(n3*.7+n2*.5-.1,0.,1.));
  c*=(.78+.44*n4)*(.66+.68*n5)*grain;
  // hill shading for the wide landscapes
  float hsd=smoothstep(200.,1200.,uW)*(vf(2,s,z+.35/uOf[2].y,0,fp)-n2+.6*(vf(3,s,z+.35/uOf[3].y,0,fp)-n3));
  // patchwork of crops
  float agr=smoothstep(.52,.36,T)*.9;
  {float x=uOf[8].x+s*uOf[8].y,y=z*uOf[8].y;int i=wr(uOi[8].x+int(floor(x)),uOi[8].y),j=int(floor(y));vec2 f=fract(vec2(x,y));
   float h=hs(i,j,81),g=hs(i,j,82),l8=1./uOf[8].y,e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*l8;
   vec3 k=g<.3?vec3(.42,.33,.10):g<.55?vec3(.13,.24,.045):g<.75?vec3(.20,.125,.06):g<.9?vec3(.27,.33,.08):vec3(.33,.20,.36);
   float row=mix(1.,.8+.4*smoothstep(.3,.7,abs(fract((h>.5?f.x:f.y)*l8/1.4)-.5)*2.),near);
   float in8=step(h,agr)*smoothstep(.02*l8,.04*l8+fp,e);
   float m=mix(in8,agr*.85,smoothstep(.35,.9,fp*uOf[8].y));
   c=mix(c,mix(k*row*(.8+.4*n4),vec3(.24,.24,.09),smoothstep(.35,.9,fp*uOf[8].y)),m*dry);}
  // woods
  float F=(smoothstep(.46,.72,n2*.62+(1.-n1)*.38)*(1.-dens*.75)+.05)*dry;
  {float x=uOf[7].x+s*uOf[7].y,y=z*uOf[7].y;int i=wr(uOi[7].x+int(floor(x)),uOi[7].y),j=int(floor(y));vec2 f=fract(vec2(x,y))-.5;
   float h=hs(i,j,71),disc=smoothstep(.62,.35,length(f+(vec2(hs(i,j,72),hs(i,j,73))-.5)*.7))*step(h,F);
   float far=smoothstep(.3,.8,fp*uOf[7].y);
   c=mix(c,mix(vec3(.040,.085,.022),vec3(.062,.115,.028),n3)*(.75+.5*h*(1.-far)),mix(disc*.8,F*.92,far));}
  // streets and lots
  {float x=uOf[6].x+s*uOf[6].y,y=z*uOf[6].y;int i0=uOi[6].x+int(floor(x)),i=wr(i0,uOi[6].y),j=int(floor(y));vec2 f=fract(vec2(x,y));
   float hw=L6*.085,ex=min(f.x,1.-f.x)*L6,ez=min(f.y,1.-f.y)*L6,town=smoothstep(.10,.30,dens)*step(abs(z)+hw,uW*.5-1.);
   int ei=f.x<.5?i:i+1,ej=f.y<.5?j:j+1;
   float rx=((ei&1)==0?1.:0.)*smoothstep(hw+fs,hw-fs*.5,ex),rz=((ej&1)==0?1.:0.)*smoothstep(hw+fz,hw-fz*.5,ez);
   float farR=smoothstep(.25,.7,fp*uOf[6].y),rd=mix(max(rx*step(-1e4,dR),rz*dry),.13,farR)*town;
   c=mix(c,vec3(.155,.155,.16)*(.85+.3*n4),rd);
   if(farR<1.&&hs(i,j,61)<dens*1.3+.25){
    vec2 q=(vec2(.5)-f)*L6;float cs=s+q.x,cz=(float(j)+.5)*L6;
    float dc=smoothstep(.5,.68,vn(1,cs,cz,0)*.65+vn(0,cs,cz,0)*.35+home(cs)*.2);
    float a=s+uSc,C=6.2831853*uR;if(a>C*.5)a-=C;if(a<-C*.5)a+=C;
    float occ=step(hs(i,j,61),dc-1e-6)*step(abs(cz)+L6*.36,uW*.5-.8)*step(uRv.w+uRk.w+L6*.36+.5,river(cs,cz))*step(uHm.z+L6*.5,length(vec2(a+q.x-uHm.x,cz-uHm.y)));
    float sp=C/6.,k=a+q.x-sp*floor((a+q.x)/sp+.5);occ*=1.-step(abs(k),uRs+L6*.5)*step(abs(cz),uRs+L6*.5);
    vec2 hf=L6*(.22+.13*vec2(hs(i,j,62),hs(i,j,63))),dd=abs(q)-hf;float d=max(dd.x,dd.y);
    float g=hs(i,j,64);
    c=mix(c,vec3(.33,.31,.27)*(.85+.3*n5),occ*(1.-farR)*smoothstep(2.+fp,1.,d)*.7);
    c*=1.-.45*occ*(1.-farR)*smoothstep(2.2,0.,d);
    c=mix(c,roofCol(g),occ*(1.-farR)*smoothstep(fp*.6,-fp*.6,d));
    em+=occ*(1.-farR)*smoothstep(4.,0.,max(d,0.))*.22*step(.25,g);
   }
   vec3 av=mix(vec3(.36,.29,.23),vec3(.20,.21,.13),.45);
   c=mix(c,av,farR*dens*.55*dry);em+=farR*dens*dry*(.10+2.2*n2*n2*n3)+rd*(1.-farR)*.14;}
  // riverside path and the home plaza
  {float d=abs(dR-uRv.w)-uRk.w,p=smoothstep(fp,-fp*.5,d)*step(0.,dR);
   c=mix(c,vec3(.36,.295,.21)*(.74+.26*n4+.26*n5)*grain,p*.95);em+=p*mix(.10,.26*pow(abs(fract((s+uSc)/17.)-.5)*2.,3.)+.03,near);
   float a=s+uSc,C=6.2831853*uR;if(a>C*.5)a-=C;if(a<-C*.5)a+=C;
   vec2 q=vec2(a-uHm.x,z-uHm.y);float r=length(q);
   float ring=abs(fract(r/uHm.z*3.)-.5)*2.,ang=abs(fract(atan(q.y,q.x)*12./6.2831853)-.5)*2.;
   float jt=smoothstep(.0,.06+fp*2.,min(ring,ang*r*.5));
   float m=smoothstep(uHm.z+fp,uHm.z-fp,r)*step(0.,dR);
   c=mix(c,mix(vec3(.30,.26,.21),mix(vec3(.55,.48,.38),vec3(.50,.27,.19),step(.62,r/uHm.z)*step(r/uHm.z,.80)),jt)*(.9+.2*n5),m);em+=m*.10;}
  vec3 nrm=vec3(0.,1.,0.);
  float shade=1.-.55*(uCl>0.?cloud(s,z-uH*.45,fp,3):0.),df=clamp(uL.y+hsd*1.5,.15,1.4);
  vec3 col=c*(sun()*df*shade+amb(1.));
  // water
  float w=smoothstep(fp*.6+.05,-fp*.6-.05,dR);
  if(w>0.){vec3 v=unturn(s,normalize(vP));float rp=near*.05+.012;
    vec3 n=normalize(vec3((vf(4,s+uT*.5,z+uT*.3,4,fp)-.5)*rp*2.+(vf(5,s-uT*.4,z+uT*.5,5,fp)-.5)*rp,1.,(vf(4,s-uT*.3,z,6,fp)-.5)*rp*2.+(vf(5,s,z-uT*.6,7,fp)-.5)*rp));
    vec3 r=reflect(v,n);r.y=abs(r.y);float fr=.03+.97*pow(1.-clamp(-dot(v,n),0.,1.),5.);
    vec3 sky=airlight(r)*(1.-exp(-BETA*min(uH/max(r.y,.02),uW*2.)))+vec3(.10,.13,.13)*uDay;
    vec3 wc=mix(vec3(.020,.075,.085),vec3(.05,.13,.11),smoothstep(-1.5,0.,dR))*(sun()*.42*shade+amb(1.));
    wc=mix(wc,sky,fr)+vec3(1.,.93,.8)*pow(max(dot(r,uL),0.),260.)*7.*uDay*shade;
    col=mix(col,wc,w);em*=1.-w;}
  col+=vec3(1.,.60,.26)*em*(1.-uDay)*(2.2+5.*c);
  // parapet contact shadow
  col*=.7+.3*smoothstep(0.,uH*.05,uW*.5-abs(z));
  vec3 e,i;fogOf(vP,e,i);o=vec4(tone(col*e+i),1.);${FDEPTH}}`;

const CLOUD_FS = COMMON + LAND + SHEET_IN + `
void main(){float fp=max(length(vec2(dFdx(vS),dFdy(vS))),length(vec2(dFdx(vZ),dFdy(vZ))))*.5;
  float a=cloud(vS,vZ,fp,6)*smoothstep(uW*.5,uW*.44,abs(vZ));if(a<.004)discard;
  bool below=uEye.y<uH*.62;vec3 v=normalize(vP);
  vec3 c=vec3(1.)*(sun()*(below?.46:.92)+amb(below?.2:1.)*.8)*(below?1.15-.45*a:1.);
  c+=sun()*pow(max(dot(v,uL),0.),10.)*(1.-a)*1.2;
  vec3 e,i;fogOf(vP,e,i);a*=.93*smoothstep(0.,uH*.05,length(vP));o=vec4(tone(c*e+i)*a,a);${FDEPTH}}`;

const line = `float ln(float x,float hw,float f){float d=(.5-abs(fract(x)-.5));return clamp((hw-d)/max(f,1e-7)+.5,0.,1.)*min(1.,2.*hw/max(f,1e-7)+step(f,2.*hw));}`;
const GLASS_FS = COMMON + LAND + SHEET_IN + line + `uniform float uPan,uHub;
void main(){float x=uHub>0.?(vS+uSc)/uR*uHub:uOf[9].x+vS*uOf[9].y,u=vU*uPan;
  float fx=length(vec2(dFdx(x),dFdy(x))),fu=length(vec2(dFdx(u),dFdy(u)));
  float a=max(ln(x,.022,fx),ln(u,.022,fu));
  float b=max(ln(x*4.,.022,fx*4.),ln(u*4.,.022,fu*4.));
  float cov=max(a,b*.75);
  vec3 n=normalize(vec3(0.,vN.yz)),v=unturn(vS,normalize(vP));if(dot(n,v)>0.)n=-n;
  vec3 c=vec3(.80,.80,.77)*(sun()*(.18+.55*abs(dot(n,uL)))+amb(n.y)*.8);
  c+=vec3(.5,.6,.8)*max(dot(turn(vS,-n),uLo),0.)*.25*uOut;
  float fr=.035+.35*pow(1.-abs(dot(n,v)),4.);vec3 r=reflect(v,n);
  vec3 g=vec3(.55,.68,.75)*uDay*.55+vec3(1.,.95,.85)*pow(max(dot(r,uL),0.),220.)*5.*uDay+vec3(.01,.014,.02);
  float A=max(cov,fr);vec3 e,i;fogOf(vP,e,i);
  o=vec4(tone(mix(g,c,cov/max(A,1e-4))*e+i)*A,A);${FDEPTH}}`;

const HULL_FS = COMMON + LAND + SHEET_IN + line + `
void main(){float P=max(uH*.35,2.6),x=uOf[9].x+vS*uOf[9].y,u=vU/P,fx=length(vec2(dFdx(x),dFdy(x))),fu=length(vec2(dFdx(u),dFdy(u)));
  vec3 n=turn(vS,vN),v=normalize(vP);bool inside=uOut<.5&&vH>=0.;
  float h=mix(hs(int(floor(x*2.))+uOi[9].x*2,int(floor(u)),5),.5,smoothstep(.3,1.,fx*2.));
  vec3 a=mix(vec3(.60,.60,.58),vec3(.74,.73,.70),h);
  a*=1.-.45*max(ln(x*2.,.012,fx*2.),ln(u,.02,fu));
  if(!inside&&vN.y<-.5){float st=smoothstep(.45,.44,abs(vZ/uW))*smoothstep(.40,.41,abs(vZ/uW));a=mix(a,vec3(.62,.06,.08),st);}
  vec3 col=inside?a*(sun()*max(dot(vN,uL),.12)*.8+amb(vN.y)*.9):a*(vec3(1.,.96,.9)*2.6*max(dot(n,uLo),0.)+vec3(.05,.065,.10));
  if(!inside){float wx=x*8.,wu=u*3.,wf=fx*8.;float w=step(.25,fract(wx))*step(fract(wx),.75)*step(.3,fract(wu))*step(fract(wu),.62);
    float hh=hs(int(floor(wx)),int(floor(wu)),9);float lit=mix(w*step(.62,hh),.06,smoothstep(.25,.8,wf));
    col=mix(col,vec3(1.,.78,.46)*1.5,lit*step(abs(vN.y),.5));}
  vec3 e,i;fogOf(vP,e,i);o=vec4(tone(col*e+i),1.);${FDEPTH}}`;

const SPOKE_VS = COMMON + `
in vec2 aP;in float iS;uniform float uRad,uTop,uH0;out float vWc,vA,vHt;out vec3 vP,vN,vNl;${VTAIL}
void main(){float c=cos(aP.x),s=sin(aP.x),r=uRad*(aP.y<.25?1.5:1.);float h=aP.y<.2?uH0:aP.y<.3?uH0+uRad*2.4:aP.y<.5?uH0+uRad*2.4:uTop;
  vec3 p=place(iS,vec3(c*r,h,s*r));vP=p;vNl=vec3(c,0.,s);vN=turn(iS,vNl);vA=aP.x;vHt=h;emit(p);}`;
const SPOKE_FS = COMMON + `in float vWc,vA,vHt;in vec3 vP,vN,vNl;out vec4 o;uniform float uRad;` + line + `
void main(){float u=vHt/(uRad*2.2),f=length(vec2(dFdx(u),dFdy(u))),a=vA/6.2831853*8.,fa=min(length(vec2(dFdx(a),dFdy(a))),.5);
  vec3 c=vec3(.72,.71,.68)*(1.-.35*max(ln(u,.02,f),ln(a,.03,fa)*.7));
  float inA=smoothstep(uH*1.4,uH*.6,vHt);
  vec3 col=c*mix(vec3(1.,.96,.9)*2.4*max(dot(vN,uLo),0.)+vec3(.09,.10,.13)*(.4+uDay),sun()*max(dot(vNl,uL),0.)*.9+amb(0.),inA);
  float w=step(.3,fract(u*2.))*step(fract(u*2.),.75)*step(abs(fract(a)-.5),.22)*step(abs(fract(a/4.)-.375),.13);
  col=mix(col,mix(vec3(.05,.08,.10),vec3(1.,.75,.42)*1.6,max(1.-uDay,.35)),w*smoothstep(1.,.3,f*2.));
  vec3 e,i;fogOf(vP,e,i);o=vec4(tone(col*e+i),1.);${FDEPTH}}`;

const SHADOW_FS = COMMON + `in float vWc;in vec3 vE;out vec4 o;void main(){o=vec4(0.,0.,0.,.5*uDay*vE.x);${FDEPTH}}`;
const castShadow = `q.z-=q.y*uL.z/uL.y;p=place(s0+q.x,vec3(0.,.03,q.z));`;

const bldVS = sh => COMMON + `
in vec3 aP;in vec4 iA,iB;out float vWc;out vec3 vE,vI;out vec3 vL,vV;flat out vec4 vB;${VTAIL}
void main(){float y=aP.y<.5?-1.5:aP.y<1.5?iB.x:iB.x+iB.y;float s0=iA.x;vec3 q=vec3(aP.x*iA.z,y,aP.z*iA.w+iA.y),p;
  vL=vec3(aP.x*iA.z,y,aP.z*iA.w);vB=iB;
  ${sh ? castShadow : 'p=place(s0,q);'}
  ${sh ? 'vE=vec3(exp(-length(p)*3e-5));vI=vE;vV=vE;' : 'vV=unturn(s0,p);fogOf(p,vE,vI);'}emit(p);}`;
const BLD_FS = COMMON + `in float vWc;in vec3 vE,vI,vL,vV;flat in vec4 vB;out vec4 o;
void main(){vec3 n=normalize(cross(dFdx(vL),dFdy(vL)));if(dot(n,vV)>0.)n=-n;
  float g=vB.z,g2=fract(g*37.7);
  vec3 wall=g2<.25?vec3(.66,.63,.57):g2<.45?vec3(.60,.50,.37):g2<.6?vec3(.52,.27,.17):g2<.75?vec3(.70,.69,.66):g2<.9?vec3(.44,.47,.49):vec3(.58,.40,.26);
  vec3 roof=g<.3?vec3(.52,.20,.11):g<.5?vec3(.62,.60,.55):g<.72?vec3(.20,.30,.11):g<.86?vec3(.16,.19,.24):vec3(.44,.28,.17);
  vec3 c;float em=0.;
  if(n.y>.3){c=roof;if(vB.y<.01){vec2 k=abs(vL.xz);c*=.9+.2*step(.5,fract(vL.x*.31))*step(.72,g);}
    else c*=.86+.14*smoothstep(.2,.5,abs(fract(vL.x*2.5)-.5));}
  else{float u=abs(n.x)>abs(n.z)?vL.z:vL.x,yy=vL.y;vec2 w=vec2(u/2.5,yy/3.1),f=fract(w),fw=fwidth(w);
    vec2 m=smoothstep(vec2(.22)-fw,vec2(.22)+fw,f)*smoothstep(vec2(.78,.80)+fw,vec2(.78,.80)-fw,f);
    float win=mix(m.x*m.y,.32,smoothstep(.4,1.,max(fw.x,fw.y)))*step(yy,vB.x-.3);
    ivec2 ic=ivec2(floor(w));float r=hs(ic.x,ic.y,int(g*9999.)+int(sign(n.x+n.z*2.)*3.));
    c=wall*(.62+.38*smoothstep(-.5,2.5,yy));
    vec3 rf=reflect(normalize(vV),n);
    c=mix(c,mix(vec3(.035,.05,.06),vec3(.30,.38,.44),pow(1.-abs(dot(n,normalize(vV))),2.)*.8+.12),win);
    em=win*mix(step(.42,r),.55,smoothstep(.4,1.,max(fw.x,fw.y)));}
  vec3 col=c*(sun()*max(dot(n,uL),0.)+amb(n.y));
  col=mix(col,vec3(1.,.60,.22)*(.55+.5*g2),em*(1.-uDay));
  o=vec4(tone(col*vE+vI),1.);${FDEPTH}}`;

const treeVS = sh => COMMON + `
in vec4 aP;in vec3 aN;in vec4 iA;in float iW;out float vWc,vK,vG;out vec3 vE,vI,vN,vL;${VTAIL}
void main(){float g=iA.w,s0=iA.x,h=iA.z,con=step(g,.2)*step(iW,h),a=g*40.;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
  vec3 q=aP.xyz,n=aN;vK=aP.w;vG=g;vL=q*vec3(iW,h*.42,iW);
  if(aP.w>.5)q=vec3(q.x*.032*h,q.y*h*.45-.3,q.z*.032*h);
  else{float t=(q.y+1.)*.5;q.xz*=mix(1.,(1.-t*.95)*1.15,con);q=vec3(q.x*iW,h*mix(.6,.56,con)+q.y*h*mix(.41,.46,con),q.z*iW);n=normalize(n/vec3(iW,h*.42,iW)*iW);}
  q.xz=r*q.xz;n.xz=r*n.xz;q.z+=iA.y;vN=n;vec3 p;
  ${sh ? castShadow : 'p=place(s0,q);'}
  ${sh ? 'vE=vec3(exp(-length(p)*3e-5));vI=vE;' : 'fogOf(p,vE,vI);'}emit(p);}`;
const TREE_FS = COMMON + `in float vWc,vK,vG;in vec3 vE,vI,vN,vL;out vec4 o;
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);ivec3 q=ivec3(i);
  #define H(a,b,c) hs(q.x+a,(q.y+b)*57+(q.z+c)*131,3)
  return mix(mix(mix(H(0,0,0),H(1,0,0),f.x),mix(H(0,1,0),H(1,1,0),f.x),f.y),mix(mix(H(0,0,1),H(1,0,1),f.x),mix(H(0,1,1),H(1,1,1),f.x),f.y),f.z);}
void main(){vec3 n=normalize(vN),c;
  if(vK>.5)c=vec3(.13,.09,.06);
  else{float w=smoothstep(60.,8.,vWc),m=w>0.?mix(.5,n3(vL*2.2)*.6+n3(vL*6.)*.4,w):.5;
    c=mix(vec3(.045,.10,.022),vec3(.14,.20,.045),fract(vG*17.3));
    c=vG>.965?vec3(.46,.24,.27):vG>.93?vec3(.36,.20,.05):c;
    c*=.45+1.1*m;n=normalize(n+(m-.5)*1.1);}
  float d=dot(n,uL);
  vec3 col=c*(sun()*(max(d*.75+.25,0.)*.95)+amb(n.y)*(.55+.45*n.y));
  o=vec4(tone(col*vE+vI),1.);${FDEPTH}}`;

const propVS = sh => COMMON + `
in vec3 aP,aN,aC;in vec2 aM;in vec4 iA,iB;in vec3 iC;out float vWc,vEm;out vec3 vE,vI,vN,vC;${VTAIL}
void main(){vec3 q=aP;q.x+=aM.x>9.?0.:sign(aM.x)*sin(iB.z)*.42*max(abs(aM.x)-q.y,0.);q*=iB.y;float a=iB.x;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));vec3 n=aN;
  q.xz=r*q.xz;n.xz=r*n.xz;q.y+=iA.y;q.z+=iA.z;float s0=iA.x;vec3 p;vN=n;vC=aM.y>.5&&aM.y<1.5?iC:aC;vEm=step(1.5,aM.y);
  ${sh ? castShadow : 'p=place(s0,q);'}
  ${sh ? 'vE=vec3(exp(-length(p)*3e-5));vI=vE;' : 'fogOf(p,vE,vI);'}emit(p);}`;
const PROP_FS = COMMON + `in float vWc,vEm;in vec3 vE,vI,vN,vC;out vec4 o;
void main(){vec3 n=normalize(vN),c=vC*(sun()*max(dot(n,uL)*.85+.15,0.)+amb(n.y));
  c=mix(c,mix(vec3(.9,.88,.8)*(sun()*.4+amb(0.)),vec3(1.,.74,.42)*3.2,1.-uDay),vEm);o=vec4(tone(c*vE+vI),1.);${FDEPTH}}`;

const RIB_VS = COMMON + `in vec3 aP;in vec4 aC;out vec4 vC;out float vWc;${VTAIL}void main(){vC=aC;emit(aP);}`;
const RIB_FS = COMMON + `in vec4 vC;in float vWc;out vec4 o;void main(){o=vec4(vC.rgb*vC.a,vC.a);${FDEPTH}}`;
const DOT_VS = COMMON + `in vec3 aP;uniform float uPx;out float vWc;${VTAIL}void main(){emit(aP);gl_PointSize=clamp(.11*uPx/max(vWc,.1),1.5,26.);}`;
const DOT_FS = COMMON + `in float vWc;out vec4 o;void main(){vec2 q=gl_PointCoord-.5;float a=smoothstep(.5,.2,length(q))*.75;
  vec3 c=vec3(.80,.90,.96)*(sun()*.45+amb(1.));o=vec4(tone(c)*a,a);${FDEPTH}}`;

const SKY_VS = `#version 300 es
in vec2 aP;out vec2 vQ;void main(){vQ=aP;gl_Position=vec4(aP,0.,1.);}`;
const NOISE3 = `float h3(vec3 p){ivec3 q=ivec3(p);return hs(q.x,q.y,q.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
// The planet is painted once into a texture: colour, plus city lights in alpha.
const PLANET_FS = COMMON + `in vec2 vQ;out vec4 o;${NOISE3}
void main(){float lo=vQ.x*3.14159265,la=vQ.y*1.57079633;vec3 n=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo)),q=n*1.55;float w=fbm(q*1.6+vec3(4.2,1.,8.));
  float land=smoothstep(.500,.516,w+.22*(fbm(q*6.)-.48)),lat=abs(n.y+.12);
  vec3 g=mix(vec3(.030,.062,.022),vec3(.20,.145,.080),smoothstep(.40,.66,fbm(q*3.+9.)+.10*(1.-abs(lat-.4)*4.)))*(.6+.8*fbm(q*14.));
  g=mix(g,vec3(.75,.80,.85),smoothstep(.80,.88,lat+.1*w));vec3 c=mix(vec3(.010,.040,.105),g,land);
  float cl=smoothstep(.44,.74,fbm(q*vec3(2.6,4.4,2.6)+2.2*vec3(fbm(q*2.1+3.),fbm(q*2.1+11.),0.)));
  o=vec4(sqrt(mix(c,vec3(.80,.83,.86),cl*.95)),land*(1.-cl)*pow(n3(q*95.)*n3(q*21.+2.),2.5)*2.2);}`;
const SKY_FS = COMMON + `in vec2 vQ;out vec4 o;uniform mat3 uB;uniform vec2 uTan;uniform float uA,uPix;uniform vec3 uLs;uniform sampler2D uPl;
${NOISE3}vec3 stars(vec3 d){vec3 c=vec3(0.);for(int k=0;k<2;k++){float K=k==0?70.:150.;vec3 p=d*K,i=floor(p);float h=h3(i+vec3(k*91));
   if(h>.975){vec3 o3=vec3(h3(i+17.),h3(i+31.),h3(i+47.))*.6+.2;float r=length(d-normalize(i+o3)),b=pow((h-.975)/.025,4.)*1.5+.07;
     float sz=max(uPix*.8,.0004);c+=mix(vec3(1.,.78,.58),vec3(.70,.82,1.),h3(i+5.))*b*smoothstep(sz*1.7,sz*.3,r)*2.2;}}
  float g=dot(d,normalize(vec3(.42,.35,.84))),bd=exp(-g*g*16.);if(bd>.02){float f=fbm(d*5.+3.);c+=bd*vec3(.055,.052,.066)*pow(f*1.5,4.);}
  return c;}
vec3 space(vec3 d){
  vec3 pc=normalize(vec3(.45,.66,-.60));const float sr=.30;float b=dot(d,pc),ds=b*b-1.+sr*sr,rim=acos(clamp(b,-1.,1.))-asin(sr);
  float m=max(dot(d,uLs),0.);
  if(ds<0.||b<0.){vec3 c=stars(d);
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
void main(){vec3 d=normalize(uB*vec3(vQ*uTan,-1.));float ca=cos(uA),sa=sin(uA);
  vec3 c=space(vec3(d.x*ca-d.y*sa,d.x*sa+d.y*ca,d.z))*mix(1.,mix(1.35,.62,uDay),1.-uOut);
  float A=airLen(d,1e9);vec3 e=exp(-BETA*A);c=c*e+airlight(d)*(1.-e);
  if(uOut<.5){float m=max(dot(d,uL),0.);c+=vec3(1.,.95,.84)*uDay*(smoothstep(.99962,.99974,m)*14.+pow(m,1400.)*1.6+pow(m,90.)*.16);
    c+=vec3(.75,.82,1.)*(1.-uDay)*(smoothstep(.99962,.99974,m)*.5);}
  o=vec4(tone(c),1.);}`;
