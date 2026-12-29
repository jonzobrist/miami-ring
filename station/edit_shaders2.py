p='v3/shaders.js';t=open(p).read()
def r(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:110]); t=t.replace(a,b)
# ---- walls
a=t.index("const WALL_FS = ");b=t.index("const roofVS")
rest=t[a:b];tail=rest[rest.index("o=vec4(tone(col*vE+vI),1.);${FDEPTH}}`;")+len("o=vec4(tone(col*vE+vI),1.);${FDEPTH}}`;"):]
WALL=r'''const PAINTS = `vec3 paint(float g){g=fract(g);return g<.17?vec3(.82,.42,.44):g<.32?vec3(.42,.70,.60):g<.45?vec3(.84,.72,.40):g<.58?vec3(.40,.62,.74):g<.71?vec3(.86,.56,.38):g<.80?vec3(.62,.50,.72):vec3(.78,.76,.71);}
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
  else if(tower){float slab=1.-smoothstep(.10,.13+fq.y,f.y),k0=fract(g*17.),pw=L/max(1.,floor(L/(6.+5.*k0)+.5)),pe=.5-abs(fract(u/pw)-.5);vec3 pr=mix(vec3(.80,.78,.74),vec3(.62,.50,.44),step(.7,fract(g*29.)));c=mix(c,vec3(.78,.77,.74),mix(slab,.12,lod));lit=.34;
    if(k0<.62){float pi=clamp((.55+.5*k0-pe*pw)/fu+.5,0.,1.);c=mix(c,pr,pi);win*=1.-pi;}else{float bd=step(.72,fract(w.y/float(4+int(k0*9.)))+0.);c=mix(c,pr,bd);win*=1.-bd*.6;}
    vec3 nc=neon(g*5.1);float k=fract(g*13.);if(k<.6)em+=tube(nc,bar(y-(H-.8),.32,fy))*.6+nc*smoothstep(H*.80,H,y)*.36*step(k,.32);if(k>.34&&k<.78)em+=tube(nc,bar(abs(cu)-L*.5+.4,.16,fu))*.76;
    if(k>.6&&H>24.){float pitch=fl*(4.+floor(g*5.));
      float band=mod(H-y,pitch)-1.1;
      em+=tube(nc,bar(band,.105,fy))*(1.-smoothstep(1.,5.,fy))*.68;}}
  ivec2 ic=ivec2(floor(w));if(tower)ic.x/=3;float r=hs(ic.x+int(L*13.),ic.y,int(g*9999.)),h2=hs(ic.x+int(L*7.),ic.y+91,int(g*9999.));
  vec3 lamp=mix(vec3(1.,.62,.28),r>.93?vec3(.95,.25,.6):r>.86?vec3(.25,.75,.85):vec3(1.,.74,.44),step(.7,r));if(gd>.5)lamp=mix(vec3(1.,.56,.22),neon(g*3.7),.3+.65*step(.40,h2))*(.32+.8*h2);
  else if(!tower)lamp=mix(lamp,neon(g*3.7+.41),.72*step(.58,h2));
  float on=mix(max(step(1.-lit,r),gd),tower?lit*(.12+1.9*pow(hs(int(floor(w.x/6.)),int(floor(w.y/3.)),int(g*9999.)),2.)):lit,lod)*uLit,nl=max(dot(nw,uL),0.),sn=dot(n,uL)>-.2?sunAt(vFp,n):0.;vec3 am=ambAt(nw),lm=lampAt(vFp,nw);
  vec3 col=c*(uSunC*nl*sn+am+lm+neon(g*3.7)*uLit*.17*exp(-max(y,0.)*.16)*smoothstep(400.,40.,vF.z));
  if(win>0.){ // set the panes back into the wall, then look through them
    float k=max(-dot(n,V),.10),dp=tower?.05:.17;vec2 s=vec2(dot(V,tg),V.y)/k,f2=f+s*dp/cs,q2=max(fq,vec2(.004)),fs=f2+vec2(dot(uL,tg),uL.y)/max(dot(n,uL),.12)*dp/cs;
    float in2=mix(MASK(f2,q2),1.,lod),sh=mix(MASK(fs,(q2+.01)),.8,lod);
    vec2 a=(f2-lo)*cs,b=(hi-f2)*cs,z=(hi-lo)*cs;float ed=min(min(a.x,b.x),min(a.y,b.y)),mu=tower?1e3:min(abs(a.x-z.x*.5),gd>.5?abs(a.y-z.y*.78):deco?abs(a.y-z.y*.5):1e3),ff=max(fw,.002),fr=max(clamp((.055-ed)/ff+.5,0.,1.),clamp((.022-mu)/ff+.5,0.,1.))*(1.-smoothstep(.03,.14,fw));
    vec3 day=uSunC*.55*max(dot(n,uL),0.)*sn+am*1.4,pv=n;pv=normalize(n+(vec3(tg)*(h2-.5)+vec3(0.,1.,0.)*(r-.5))*(tower?.035:.012)*(1.-lod));
    vec3 inn=mix((tower?vec3(.07,.15,.19):vec3(.08,.085,.09))*day,lamp*.62,clamp(max(on,gd*.30),0.,1.));
    if(lod<1.&&fw<.35){vec3 d=normalize(vec3(s,1.));vec2 pin=vec2(tower?mod(u,bw*3.)+s.x*dp:f2.x*bw,f2.y*fl);vec3 box=vec3(tower?bw*3.:bw,fl,gd>.5?5.5:3.2+2.*h2);
      vec3 rm=room(clamp(pin,vec2(.02),box.xy-.02),box,d,h2,gd>.5?max(uLit,.42):step(1.-lit,r)*uLit,lamp,gd,day);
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
  col+=em*(uLit*1.15+.05);
  if(uMir>.5)col*=exp(-y*.045);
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
  col+=em*(uLit*1.15+.05);o=vec4(tone(col*vE+vI),1.);${FDEPTH}}`;'''
t=t[:a]+WALL+tail+t[b:]
# ---- roofs: gravel, seams and ponding stains
r("c=mix(c*(.94+.10*hs(int(vL.x*2.),int(vL.y*2.),3)*k)","c=mix(c*(.90+.20*vn(vL.xy*.7)*k+.12*(vn(vL.xy*5.)-.5)*k)*(1.-.18*k*smoothstep(.06,.02,abs(fract(vL.x/3.2)-.5)))")
r("const ROOF_FS = COMMON + LIGHT + `","const ROOF_FS = COMMON + LIGHT + PAINTS + `")
# ---- palms
r("""  if(vU.z>.5)c=vec3(.30,.245,.19)*(.84+.2*smoothstep(.2,.5,abs(fract(vU.x*24.)-.5)));
  else{float v=abs(vU.y),f=fwidth(vU.x*30.);if(f<.9&&v>.13&&fract(vU.x*30.-v*2.2)>.66)discard;if(v>1.-.55*smoothstep(.75,1.,vU.x))discard;
    c=mix(vec3(.050,.115,.030),vec3(.155,.215,.060),vU.x*.6+.4*fract(vG*13.));tr=.55;}""",
"""  float al=1.;if(vU.z>.5){float q=vU.x*34.+.35*vn(vec2(vN.x*2.5+9.,vU.x*9.+vG*50.))+.10*sin(atan(vN.z,vN.x)*3.),f=fwidth(q),e=abs(fract(q)-.5);c=mix(vec3(.27,.225,.18),vec3(.36,.31,.25),vn(vec2(atan(vN.z,vN.x)*7.+30.,vU.x*46.+vG*90.)))*(1.-.34*smoothstep(.36,.48,e)*smoothstep(1.,.3,f));c*=mix(.72,1.,smoothstep(0.,.08,vU.x));}
  else{float v=abs(vU.y),q=vU.x*38.-v*2.6,f=max(fwidth(q),1e-4),cut=1.-.30*v-smoothstep(.86,1.,vU.x)*.3,e=abs(fract(q)-.5)*2.;al=v<.07?1.:mix(clamp((cut*.86-e)/(f*2.)+.5,0.,1.),.62,smoothstep(.4,1.1,f));al*=clamp((1.-.55*smoothstep(.75,1.,vU.x)-v)/max(fwidth(v),1e-3)+.5,0.,1.);if(al<.06)discard;
    c=mix(vec3(.040,.098,.024),vec3(.150,.215,.052),vU.x*.55+.45*fract(vG*13.))*(.70+.5*v)*(.78+.3*e);c=mix(c,vec3(.25,.23,.09),smoothstep(.90,1.,vU.x)*.7);if(v<.07)c=vec3(.17,.19,.07);tr=.75;}""")
r("const PALM_FS = COMMON + LIGHT + `","const PALM_FS = COMMON + LIGHT + PAINTS + `")
r("*uLit*.55*smoothstep(40.,4.,vWc);\n  o=vec4(tone(col*vE+vI),1.);","*uLit*.30*smoothstep(40.,4.,vWc);\n  o=vec4(tone(col*vE+vI),al);")
r("(uSunC*(max(d,0.)+tr*max(-d,0.)+tr*.35)*sunAt(vFp,uL*.5)","(uSunC*(max(d,0.)+tr*max(-d,0.)+tr*.18)*sunAt(vFp,uL*.5)")
r("if(v>.13&&fract(vU.x*30.-v*2.2)>.66||","if(v>.07&&abs(fract(vU.x*38.-v*2.6)-.5)*2.>.86-.26*v||")
# ---- trees: leafy edges
r("c*=.45+1.1*m;n=normalize(n+(m-.5)*1.1);}","c*=.42+1.16*m;n=normalize(n+(m-.5)*1.3);float q=1.-abs(dot(n0,normalize(vV2)));if(w>0.){float k=n3(vL*13.);al=clamp((k-q*q*.9+.25)*6.,0.,1.);if(al<.1)discard;c*=.7+.6*k;}}")
r("void main(){vec3 n=normalize(vN),c;\n  if(vK>.5)","void main(){vec3 n=normalize(vN),n0=n,c;float al=1.;\n  if(vK>.5)")
r("in float vWc,vK,vG;in vec3 vE,vI,vN,vL,vFp;out vec4 o;","in float vWc,vK,vG;in vec3 vE,vI,vN,vL,vFp;out vec4 o;\n#define vV2 vec3(vFp.x,vFp.y-uEye.y,vFp.z)\n")
r("*(.55+.45*n.y)+lampAt(vFp,n));o=vec4(tone(col*vE+vI),1.);","*(.55+.45*n.y)+lampAt(vFp,n));o=vec4(tone(col*vE+vI),al);")
# ---- props
r("void main(){vec3 q=aP;q.x+=aM.x>9.?0.:sign(aM.x)*sin(iB.z)*.42*max(abs(aM.x)-q.y,0.);q*=iB.y;float a=iB.x;","""void main(){vec3 q=aP;
  if(aM.x<9.&&aM.x!=0.){float sg=sign(aM.x),pv=abs(aM.x),w=max(pv-q.y,0.),leg=step(pv,1.2),jn=max(pv*(leg>.5?.53:.785)-q.y,0.),b=leg>.5?-(.06+.85*max(0.,sg*cos(iB.z))):.42;q.x+=sg*sin(iB.z)*(leg>.5?.46:.36)*w+jn*b;q.y+=jn*abs(b)*.32*leg;}
  if(aM.y>10.5&&aM.y<11.5){float k=q.y*q.y*9.;q.x+=k*.10*sin(uT*1.9+iA.x*.7+iA.z*.4);q.z+=k*.06*sin(uT*1.3+iA.z*.9);}
  q*=iB.y;float a=iB.x;""")
r("vC=aM.y>.5&&aM.y<1.5||aM.y>4.5?iC:aC;vEm=aM.y;","""{int m=int(aM.y+.5);float h=fract(dot(iC,vec3(12.7,31.1,7.9))*43.7+iB.y*91.),h2=fract(h*7.3),h3=fract(h*17.9);vC=m==1||m==5?iC*(m==1?aC*0.+1.:vec3(1.)):m==7?aC*mix(vec3(.34,.29,.27),vec3(1.30,1.42,1.50),h):m==8?aC*mix(vec3(1.),vec3(5.5,4.4,2.6),step(.72,h2)*h3):m==10?mix(aC,vec3(.10,.11,.16),step(.62,h3)):m==11?iC*aC:aC;vEm=m==11?11.:m>=7&&m<=10?0.:aM.y;}""")
a=t.index("const PROP_FS = ");b=t.index("// ---- neon hotel names")
t=t[:a]+r'''const PROP_FS = COMMON + LIGHT + `in float vWc,vEm;in vec3 vE,vI,vN,vC,vV,vFp;out vec4 o;
void main(){vec3 n=normalize(vN),V=normalize(vV),c;if(dot(n,V)>.15&&vEm<10.)n=-n;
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

'''+t[b:]
# ---- ground: worn asphalt, concrete kerbs, cracks, sheen, puddles, rippled sand
r("vec3 as=vec3(.060,.060,.066)*(.82+.36*n4)*grain;","vec3 as=vec3(.060,.060,.066)*(.80+.28*n4+.22*n3)*mix(1.,grain,1.45);if(near>0.&&road>0.){float lane=abs(mod(cl,3.5)-1.75);as*=1.+.30*exp(-pow((lane-.85)/.32,2.))*near;as*=1.-.35*exp(-lane*lane*9.)*near;float cr=abs(vf(2,s,z,8,2,fp)-.5)+abs(vf(3,s,z,8,3,fp)-.5)*.35;as*=1.-.5*near*smoothstep(.022,.006,cr)*step(.52,n1);float pa=step(.70,vf(1,s,z,9,3,fp));as*=1.-.18*pa*near;}")
r("c=mix(c,as,road);wet=road*near;","c=mix(c,as,road);c=mix(c,vec3(.44,.42,.39)*(.86+.2*n5)*(1.-.3*near*ln(s/3.,.004,fs/3.)),smoothstep(-.34-fp,-.30,rd)*smoothstep(.02+fp,-.02,rd)*(1.-smoothstep(.2,.6,fp)));wet=near*mix(.34*walk,1.,road);")
r("vec3 col=c*(uSunC*uL.y*sun+ambAt(","vec3 gn=vec3(0.,1.,0.);if(fp<.05){float k=smoothstep(.05,.008,fp),e=d>0.?.02:.05,a=d>0.?.55:1.1;int q=d>0.?3:2;float h0=vf(q,s,z,1,6,fp);gn=normalize(vec3((h0-vf(q,s+e,z,1,6,fp))*a*k,1.,(h0-vf(q,s,z+e,1,6,fp))*a*k));}\n  vec3 col=c*(uSunC*max(dot(gn,uL),0.)*sun+ambAt(")
r("+lampAt(F3,vec3(0.,1.,0.)));\n","+lampAt(F3,gn));if(d>0.&&rd>0.){vec3 rr=reflect(unturn(s,normalize(vP)),gn);col+=uSunC*sun*near*(pow(max(dot(rr,uL),0.),14.)*.10+pow(max(dot(rr,uL),0.),90.)*.25);}\n")
r("smoothstep(.72,1.,f)*smoothstep(-9.,-.2,sd)*(1.-smoothstep(1.,3.,fp))*.8);}","smoothstep(.62,1.,f)*smoothstep(-9.,-.2,sd)*(1.-smoothstep(1.,3.,fp))*smoothstep(.30,.62,n4*.6+n5*.4+.25*smoothstep(-2.,0.,sd)));}")
# ---- water: six sets of waves, each fading out as it gets too fine to see
r("vec3 n=normalize(vec3((vf(2,s+uT*.5,z+uT*.3,4,1,fp)-.5)*rp*2.+(vf(3,s-uT*.4,z+uT*.5,5,1,fp)-.5)*rp,1.,(vf(2,s-uT*.3,z,6,1,fp)-.5)*rp*2.+(vf(3,s,z-uT*.6,7,1,fp)-.5)*rp));",
"""vec2 gr=vec2(0.);float sm=0.,calm=d>0.?.45:mix(.5,1.,smoothstep(0.,-20.,sd));{float x=ms+4.*n1,y=z+4.*n2+3.*n3,L=11.,an=1.9;for(int i=0;i<7;i++){float w=smoothstep(.45,.12,fp/L),k=6.2832/L;vec2 e=vec2(cos(an),sin(an));float a=(.050+.012*float(i))*(.6+.8*(i<3?n3:n4)),ph=dot(vec2(x,y),e)*k-uT*sqrt(9.8*k)*.8+float(i)*2.1;gr+=e*a*w*cos(ph)*(1.+.5*sin(ph));sm+=a*a*(1.-w);L*=.58;an+=float(i&1)*2.6-1.1;}}
    vec3 n=normalize(vec3(gr.x*calm*1.25,1.,gr.y*calm*1.25));sm*=calm*calm;""")
r("+uAirS*pow(max(dot(r,uL),0.),10.)*.7;","+uAirS*pow(max(dot(r,uL),0.),10.)*.7;if(uEnvK>0.)sky=mix(sky,envAt(r,1.2),.55*smoothstep(500.,60.,abs(s)));")
r("wc=mix(wc,sky,fr)+uSunC*3.4*pow(max(dot(r,uL),0.),220.)*sun;","wc+=vec3(.02,.16,.15)*(uSunC*.5*sun+amb(1.)*.3)*clamp(dot(gr,vec2(.6,.8))*2.2+.25,0.,1.)*(1.-fr);{float e=mix(700.,45.,clamp(sm*70.,0.,1.));wc=mix(wc,sky,fr)+uSunC*(.25+e*.016)*pow(max(dot(r,uL),0.),e)*sun;}")
open(p,'w').write(t)
p='v3/frame.js';t=open(p).read()
r("  const signs = e =>","  const ledges = (s, lim) => { const Q = PR['ledge' + s]; use(Q, { uRng: lim }); let lj = null; for (const [q, j, g] of pass) { if (g > lim) break; if (q.tall && !s && g > lim * .5) continue; if (j !== lj) { gl.uniform1f(Q.u.uOff[0], offs(j)); lj = j; } gl.bindVertexArray(q.lv); gl.drawArraysInstanced(gl.TRIANGLES, 0, LEDN, q.nw); } };\n  const pools = () => { if (!poolN) return; if (!plV.v) plV.v = vao([[poolB, 2, [[0, 2, 0]]], [poolI, 10, [[1, 4, 0], [2, 3, 4]], 1]]); inst(PR.pool, plV.v, 72, poolN, D0); }, LR = out || cam.h > 160 ? 0 : (hi ? 150 : 70) * (touch ? .5 : 1);\n  const signs = e =>")
r("green('S', {}, i); things('S'","if (i < 2 && LR) ledges('S', Math.min(LR, i ? 80 : 45)); green('S', {}, i); things('S'")
r("  city('', 1e9); things(''); BOAT.hullDraw(PR.prop); DOCK.draw(Sc, cam); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); CAR.draw(); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); CROWD.draw({ uTm: time, ...(dk ? DOCK.lamp : {}) }); if (!out) GATOR.draw(); green(''); inst(PR.prop","  city('', 1e9); if (LR) ledges('', LR); things(''); BOAT.hullDraw(PR.prop); DOCK.draw(Sc, cam); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); CROWD.draw({ uTm: time, ...(dk ? DOCK.lamp : {}) }); if (!out) GATOR.draw(); CAR.draw(); green(''); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); inst(PR.prop")
r("gl.depthMask(false); if (!out) CAR.draw(1); signs();\n","gl.depthMask(false); if (!out) { pools(); CAR.draw(1); } signs();\n")
r("SMAT = new Float32Array(48);","SMAT = new Float32Array(48), plV = {}, RIDE = { roll: 0 }, poolI = buf(), poolB = buf(new Float32Array(Array.from({ length: 12 }, (_, i) => [i, 0, i + 1, 0, i, 1, i + 1, 0, i + 1, 1, i, 1].map((v, j) => j % 2 ? v : v / 12)).flat()));")
open(p,'w').write(t)
