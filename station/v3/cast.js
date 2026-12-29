// ---------- sculpted cars and people, carved ahead of time and unpacked here ----------
const MODEL = await (async () => {
  const s = atob($('models').textContent.trim()), z = Uint8Array.from(s, c => c.charCodeAt(0)); $('models').remove(); const a = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), jl = new DataView(a.buffer).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(a.subarray(4, 4 + jl))); let o = 4 + jl; const C = J.len.map(n => { const c = a.subarray(o, o + n); o += n; return c; }), [cP, cN, cA, cM, cB, cW, cT] = C, hp = cP.length / 2, ht = cT.length / 2, un = (c, h, i) => { const v = c[i] | c[h + i] << 8; return v >> 1 ^ -(v & 1); }, out = {}; let v = 0, w = 0, t = 0;
  for (const k in J.head) { const [n, nt, sk] = J.head[k], S = sk ? 20 : 12, b = new ArrayBuffer(n * S), D = new DataView(b), T = n > 65535 ? new Uint32Array(nt) : new Uint16Array(nt);
    for (let c = 0; c < 3; c++) { let q = 0, r = 0; for (let i = 0; i < n; i++) { q = q + un(cP, hp, v * 3 + c * n + i) << 16 >> 16; r = r + cN[v * 3 + c * n + i] << 24 >> 24; D.setInt16(i * S + c * 2, q, true); D.setInt8(i * S + 8 + c, r); } }
    for (let i = 0; i < n; i++) { D.setUint8(i * S + 6, cA[v + i]); D.setUint8(i * S + 7, cM[v + i]); if (sk) for (let c = 0; c < 3; c++) { D.setUint8(i * S + 12 + c, cB[w * 3 + c * n + i]); D.setUint8(i * S + 16 + c, cW[w * 3 + c * n + i]); } }
    let top = 0; for (let i = 0; i < nt; i++) { const e = top + 1 - un(cT, ht, t + i); T[i] = e; if (e === top) top++; } out[k] = { n, nt, S, b, T }; v += n; if (sk) w += n; t += nt; }
  return { m: out, spec: J.spec };
})();
// join several meshes into one buffer
function cut(...names) { const L = names.map(n => MODEL.m[n]), S = L[0].S, n = L.reduce((a, m) => a + m.n, 0), V = new Uint8Array(n * S), I = new (n > 65535 ? Uint32Array : Uint16Array)(L.reduce((a, m) => a + m.nt, 0)); let v = 0, t = 0; for (const m of L) { V.set(new Uint8Array(m.b), v * S); for (let i = 0; i < m.nt; i++) I[t + i] = m.T[i] + v; v += m.n; t += m.nt; } gl.bindVertexArray(null); const i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); return { b: buf(V), i, n: I.length, S, ix: n > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT }; }
function cast(w, ib, fl, at) { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, w.b); const A = (l, n, t, nm, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, w.S, o); }; A(0, 3, gl.SHORT, false, 0); A(1, 3, gl.BYTE, true, 8); A(2, 2, gl.UNSIGNED_BYTE, false, 6); if (w.S > 12) { A(3, 3, gl.UNSIGNED_BYTE, false, 12); A(4, 3, gl.UNSIGNED_BYTE, true, 16); } gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (const [l, n, o] of at) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, fl * 4, o * 4); gl.vertexAttribDivisor(l, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, w.i); gl.bindVertexArray(null); a.ix = w.ix; return a; }

// ---- cars
// finishes: 0 paint, 1 black trim, 2 chrome, 3 headlamp, 4 tail lamp, 5 amber, 6 seats, 7 cabin, 8 plate, 9 loose glass, 10 tyre, 11 alloy, 12 disc, 13 underside, 15 grille, 16 paint without panel lines, 17 mirror
const carVS = sh => COMMON + `
in vec3 aP,aN;in vec2 aM;in vec4 iA;in vec3 iB,iC;uniform float uWheel;${sh ? CAST : 'out float vWc,vA;out vec3 vE,vI,vN,vV,vFp,vL,vK,vC;flat out float vM,vG;flat out vec2 vS;' + VTAIL}
void main(){vec3 q=aP/8192.,n=aN;${sh ? '' : 'vL=q;vK=n;'}
  if(uWheel>.5){float c=cos(iB.z),s=sin(iB.z);q.z*=iA.w;n.z*=iA.w;mat2 w=mat2(c,-s,s,c);q.xy=w*q.xy;n.xy=w*n.xy;}
  float a=iB.x;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));q.xz=r*q.xz;n.xz=r*n.xz;q.y+=iA.y;q.z+=iA.z;
  ${sh ? 'sunv(iA.x+q.x,q.y,q.z);' : 'vFp=vec3(iA.x+uDS+q.x,q.y,q.z-uEye.z);vec3 p=place(iA.x,q);vN=n;vC=iC;vA=aM.x/255.;vM=aM.y;vG=uWheel>.5?1.:iB.z;vS=vec2(iA.w,fract(dot(iC,vec3(12.7,31.1,7.9))*43.7+iB.y*7.3));fogOf(p,vE,vI);vV=unturn(iA.x,p);emit(p);'}}`;
const CAR_FS = COMMON + LIGHT + PAINTS + `in float vWc,vA;in vec3 vE,vI,vN,vV,vFp,vL,vK,vC;flat in float vM,vG;flat in vec2 vS;out vec4 o;
uniform vec4 uDq[4],uSd[8],uTs[8],uWs,uGw,uFl,uWb;uniform float uPass,uFar,uWheel,uOpen;
float rmx(float a,float b,float r){vec2 u=max(vec2(a,b)+r,0.);return min(-r,max(a,b))+length(u);}
float edge(vec2 p,vec2 a,vec2 b){vec2 e=b-a;return dot(p-a,vec2(e.y,-e.x))/length(e);}
float pane(vec2 p,vec4 a,vec4 b){return rmx(rmx(rmx(edge(p,a.xy,a.zw),edge(p,a.zw,b.xy),.035),edge(p,b.xy,b.zw),.035),edge(p,b.zw,a.xy),.035);}
vec2 seg(vec2 p,vec4 s){vec2 a=p-s.xy,b=s.zw-s.xy;return a-b*clamp(dot(a,b)/dot(b,b),0.,1.);}
const int DIG[10]=int[10](31599,11415,29671,29647,23497,31183,31215,29330,31727,31695);
void main(){float LT=uLit*vG;vec3 n=normalize(vN),V=normalize(vV),k=normalize(vK),L=vL;float az=abs(L.z),al=1.,fw=max(max(fwidth(L.x),fwidth(L.y)),max(fwidth(L.z),1e-5)),m=vM,gl=9.,A=vA;
  bool back=dot(n,V)>0.;if(back)n=-n;bool body=m<.5,cab=m>5.5&&m<7.5;
  if((body||cab)&&uOpen<.5&&L.y>uGw.z-.06){
    if(abs(k.z)>.60)gl=min(pane(L.xy,uDq[0],uDq[1]),pane(L.xy,uDq[2],uDq[3]));
    else if(abs(k.x)>.20&&(L.x>.15||L.x<-.55)){float h=mix(uGw.x,uGw.y,(L.y-uGw.z)/(uGw.w-uGw.z))-.068;vec2 y=L.x>0.?uWs.xy:uWs.zw;gl=rmx(az-h,abs(L.y-(y.x+y.y)*.5)-(y.y-y.x)*.5,.05);}}
  bool loose=m>8.5&&m<9.5;
  if(uPass>.5){if(back||!(body&&gl<.004||loose))discard;}else if(loose)discard;else if(uFar<.5&&gl<9.){al=clamp(gl/fw+.5,0.,1.);if(al<.02)discard;}
  float d0=dot(n,uL),s=d0>0.?sunAt(vFp,n):0.;vec3 am=ambAt(n)*A,lm=lampAt(vFp,n)*(.4+.6*A),R=reflect(V,n),c;float f=pow(1.-clamp(-dot(n,V),0.,1.),5.),up=mix(.35,1.,smoothstep(-.45,.15,R.y))*mix(.35,1.,A),sp=max(dot(R,uL),0.);
  #define ENV(l) (uEnvK>0.?envAt(R,l):mix(uAirC,uAirT,clamp(R.y*1.4+.2,0.,1.))*.6)
  #define LIT(c) ((c)*(uSunC*max(d0,0.)*s+am+lm))
  if(uPass>.5||uFar>.5&&gl<0.){ // glass: tinted, and it mirrors the street
    float F=.055+.945*f;vec3 g=ENV(.2)*F*up+uSunC*s*F*pow(sp,1200.)*120.;
    if(uPass>.5){float a=clamp(loose?.10:.30,0.,1.);a=mix(a,1.,F);a*=loose?1.:clamp(-gl/fw+.5,0.,1.);o=vec4(tone(g*vE+vI)*min(1.,a*4.)*(loose?1.:clamp(-gl/fw+.5,0.,1.)),a);${FDEPTH}return;}
    c=g+vec3(.012,.013,.014)*(am+uSunC*.4)*(1.+2.*step(.93,L.y)*step(L.y,1.1));o=vec4(tone(c*vE+vI),1.);${FDEPTH}return;}
  if(body||m>15.5&&m<16.5){vec3 b=vC;vec2 g=vec2(9.);float gd=9.;
    if(vS.x>1.5&&body){float t=abs(L.y-.60)<.045&&abs(k.z)>.6?step(.5,fract(floor((L.y-.555)/.045)*.5+floor(L.x/.045)*.5)):2.;b=t<1.5?mix(vec3(.015),vec3(.75,.73,.66),t):b;}
    if(body&&L.y<uGw.z+.02||body&&k.y>.5&&L.y<uGw.z+.06){
      if(abs(k.z)>.6){for(int i=0;i<8;i++){vec2 q=seg(L.xy,uSd[i]);float e=dot(q,q);if(e<gd){gd=e;g=q;}}gd=sqrt(gd);vec2 q=L.xy-uFl.xy;vec2 e=abs(q)-uFl.z+.02;float fd=abs(length(max(e,0.))+min(max(e.x,e.y),0.)-.02);if(L.z>0.&&fd<gd){gd=fd;g=normalize(q)*fd;}n=normalize(n);
        float bv=smoothstep(.012,.003,gd)*smoothstep(.02,.004,fw);n=normalize(n+(vec3(0.,g.y,0.)/max(gd,1e-4))*-.35*bv);}
      else if(k.y>.5){for(int i=0;i<8;i++){vec2 q=seg(vec2(L.x,az),uTs[i]);float e=dot(q,q);if(e<gd){gd=e;}}gd=sqrt(gd);}}
    float gap=(1.-smoothstep(.0021,.0021+max(fw,.0012),gd))*min(1.,.0052/max(fw,.0008));
    R=reflect(V,n);sp=max(dot(R,uL),0.);d0=max(dot(n,uL),0.);
    // colour coat with a little metal in it, under clear lacquer that carries the reflections
    float met=.35+.5*fract(vS.y*13.),fk=mix(.5,vn(L.xy*900.+L.z*700.),smoothstep(.0016,.0005,fw));vec3 b2=b*(1.-.35*met);
    c=b2*(uSunC*d0*s+am+lm)+b*met*(ENV(3.4)*.50*up+uSunC*s*pow(sp,14.)*(.40+1.1*pow(fk,5.)));
    float F=.045+.955*f;c+=F*ENV(.25)*up+uSunC*s*(coat(n,-V,uL,.045)+.010*pow(sp,60.));
    c+=lampShine(vFp,n,-V,.085)*A;
    c*=1.-.93*gap;c*=1.-.30*smoothstep(.42,.16,L.y)*(1.-.5*A);c=mix(c,LIT(vec3(.20,.17,.14)),.16*smoothstep(.38,.18,L.y));
    if(body&&uOpen<.5&&gl<.03){float r=(1.-smoothstep(.013,.013+fw,gl));vec3 rb=LIT(vec3(.018))+ENV(3.)*.05*up;c=mix(c,rb,r);}
    if(m>15.5&&uWb.w>0.&&abs(L.y-uWb.w)<.022&&abs(L.x)>1.7){float r=1.-smoothstep(.016,.016+fw,abs(L.y-uWb.w));c=mix(c,LIT(vec3(.025))+ENV(3.)*.03*up,r);}}
  else if(m<1.5||m>12.5&&m<13.5)c=LIT(m<1.5?vec3(.028):vec3(.012))+(m<1.5?ENV(3.)*(.03+.4*f)*up+uSunC*s*pow(sp,24.)*.05:vec3(0.));
  else if(m<2.5||m>10.5&&m<11.5||m>16.5){bool w=m>10.;vec3 F=w&&m<12.?vec3(.52,.52,.54):vec3(.60,.61,.64);F+=(1.-F)*f;if(m>16.5)F=vec3(.8);c=LIT(vec3(w&&m<12.?.16:.03))*A+F*ENV(w&&m<12.?2.4:.6)*up*mix(.5,1.,A)+uSunC*s*F*(w&&m<12.?pow(sp,40.)*.8:pow(sp,500.)*24.);}
  else if(m<3.5){float fl=.5+.5*cos(L.z*6.2832/.018),q=smoothstep(.2,0.,abs(L.y-.62)*0.);c=ENV(1.2)*mix(.35,.9,fl)*up+LIT(vec3(.30))*(.6+.4*fl);c+=(.05+.95*f)*ENV(.2)+uSunC*s*(.05+f)*pow(sp,900.)*60.;float ce=exp(-pow((fract((az-.40)/.19)-.5)*2.6,2.)-0.);c+=vec3(1.,.86,.62)*LT*(1.2+5.*ce)*smoothstep(-.3,.6,-dot(V,vec3(0.,0.,0.)+n));}
  else if(m<5.5){bool t=m<4.5;vec3 b=t?vec3(.52,.012,.018):vec3(.75,.24,.02);if(uWheel>.5){c=LIT(vec3(.42,.05,.03));}else{float ri=.75+.25*cos(L.y*6.2832/.011)*smoothstep(.006,.002,fw),se=t?smoothstep(.0,.004+fw,abs(fract((az-.30)/.17)-.5)*.17-.0):1.;c=LIT(b)*ri+(.05+.95*f)*ENV(.4)*up+uSunC*s*(.05+f)*pow(sp,600.)*40.;c+=b*LT*(t?3.6:1.2)*ri*(.55+.45*se);}}
  else if(m<6.5){float h=fract(vS.y*5.);vec3 b=uOpen>.5?vec3(.62,.56,.47):h<.35?vec3(.36,.25,.16):h<.6?vec3(.05,.05,.055):h<.8?vec3(.30,.31,.33):vec3(.30,.05,.05);float r=smoothstep(.012,.0,abs(fract(L.z/.062)-.5)*.062)*smoothstep(.01,.002,fw)*step(.35,L.y);b*=(.90+.12*vn(L.yz*60.))*(1.-.35*r);c=LIT(b)+ENV(4.)*b*.10*up+uSunC*s*pow(sp,18.)*.04;}
  else if(m<7.5){vec3 b=mix(vec3(.045,.043,.042),vec3(.30,.22,.15),step(.35,fract(vS.y*5.))*step(fract(vS.y*5.),.0)+.0)*(.9+.2*vn(L.xz*90.));c=LIT(b)+ENV(4.)*.03*up;if(LT>0.&&L.x>.3&&L.y>.75&&k.x<-.4)c+=vec3(.15,.9,.6)*LT*.35*step(abs(L.z+.37),.15)*step(abs(L.y-.88),.030);}
  else if(m<8.5){vec2 u=vec2(L.z/.156,(L.y-.725)/.075);if(uGw.z<.85)u.y=(L.y-.50)/.075;vec3 b=mix(vec3(.82,.84,.80),vec3(.55,.75,.62),smoothstep(-.2,-1.,u.y));vec2 q=vec2((u.x+.86)/1.72*6.,(u.y+.52)/1.0);if(q.y>0.&&q.y<1.&&q.x>0.&&q.x<6.){int ci=int(q.x);float e=fract(q.x);ivec2 g=ivec2(int(floor((e-.12)/.76*3.)),int(floor((1.-q.y)*5.)));if(e>.12&&e<.88&&fract(q.x)>.0){int v=DIG[int(fract(vS.y*(7.3+float(ci)*3.7))*9.99)];if((v>>(14-(g.y*3+g.x))&1)==1)b=vec3(.02,.12,.10);}}b=mix(b,vec3(.95,.45,.12),step(length((u-vec2(0.,.0))*vec2(2.1,1.)),.32)*step(abs(q.x-3.),.42));c=LIT(b)+ENV(3.)*.04;c+=b*LT*.35;}
  else if(m<10.5){float r=length(L.xy);vec3 b=vec3(.022,.022,.023);float a=atan(L.y,L.x),t=smoothstep(.006,.002,fw);b*=1.+t*(.5*step(.92,cos(r*6.2832/.013))*step(r,.300)*step(.075,az)+.7*step(.0,sin(a*46.))*step(abs(r-.262),.011)*step(.07,az)*step(.2,sin(a*2.)));b=mix(b,vec3(.10,.09,.075),.35*smoothstep(.29,.325,r));c=LIT(b)+ENV(4.)*(.02+.18*f)*up;}
  else if(m<12.5){c=LIT(vec3(.14))+vec3(.45)*ENV(2.)*up+uSunC*s*pow(sp,60.)*.6;}
  else {float t=fract(L.y/.021);c=LIT(vec3(.016))*(.4+.6*t)+vec3(.35)*ENV(2.5)*smoothstep(.70,.86,t)*up*.35;if(uGw.z<.85&&L.x<-1.9&&L.y>.6&&az>.40&&az<.70)c+=vec3(1.,.03,.02)*LT*3.*smoothstep(.3,.6,t);}
  o=vec4(tone(c*vE+vI),al);${FDEPTH}}`;
const CAR = (() => {
  const PA2 = ['aP', 'aN', 'aM', 'aX', 'aY', 'iA', 'iB', 'iC'], P = prog(carVS(0), CAR_FS, PA2), S = prog(carVS(1), SHADOW_FS, PA2), AT = [[5, 4, 0], [6, 3, 4], [7, 3, 7]], K = {}, G = {}, LV = ['hi', 'mid', 'lo'], pad = (L, n) => new Float32Array(Array.from({ length: n }, (_, i) => L[i] || [99, 99, 99, 98]).flat());
  for (const k of ['coupe', 'sedan', 'wedge', 'open']) { const s = MODEL.spec[k], q = s.dlo.length ? s.dlo : [[[9, 9], [9.1, 9], [9.1, 9.1], [9, 9.1]], [[9, 9], [9.1, 9], [9.1, 9.1], [9, 9.1]]]; K[k] = { s, u: { uDq: new Float32Array(q.flat(2)), uSd: pad(s.side, 8), uTs: pad(s.tops, 8), uWs: s.ws, uGw: [...s.gw, ...s.gy], uFl: [...s.flap, 0], uWb: [...s.wb, s.ra, k === 'sedan' ? 0 : s.bump[0]], uOpen: s.open, uWheel: 0 }, l: LV.map(l => { const w = cut(k + '_' + l), i = buf(); return { w, i, v: cast(w, i, 10, AT), c: 0 }; }) }; }
  const W = LV.map(l => { const w = cut('wheel_' + l), i = buf(); return { w, i, v: cast(w, i, 10, AT), c: 0 }; }), all = [], reach = touch ? [7, 22] : [11, 34];
  const set = (o, L) => { o.c = L.length; if (L.length) fill(o.i, new Float32Array(L.flat())); };
  // rows: [x, height, z, style, heading, steering, metres rolled, r, g, b, model]
  const place = (rows, cam, near = 1) => { const B = {}, wh = [[], [], []]; for (const k in K) B[k] = [[], [], []]; for (const r of rows) { const k = r[10], d = Math.hypot(r[0], r[1] - cam.h, r[2] - cam.z), l = d < reach[0] * near ? 0 : d < reach[1] * near ? 1 : 2, s = K[k].s; B[k][l].push([r[0], r[1], r[2], r[3], r[4], r[5], r[6] ? 1 : 0, r[7], r[8], r[9]]); if (d > 130) continue; const c = Math.cos(r[4]), n = Math.sin(r[4]); for (const wx of s.wb) for (const sd of [-1, 1]) wh[d < reach[0] * .6 * near ? 0 : l ? 2 : 1].push([r[0] + wx * c - sd * s.tz * n, r[1] + s.r, r[2] + wx * n + sd * s.tz * c, sd, r[4] + (wx > 0 ? r[5] : 0), 0, (r[6] / s.r) % TAU, 1, 1, 1]); } for (const k in K) B[k].forEach((L, i) => set(K[k].l[i], L)); wh.forEach((L, i) => set(W[i], L)); };
  const go = (Q, o, n, e) => { if (!o.c) return; use(Q, e); gl.bindVertexArray(o.v); gl.drawElementsInstanced(gl.TRIANGLES, o.w.n, o.w.ix, 0, o.c); };
  const swap = (o, w) => { const k = w.b.k || (w.b.k = Math.random()); o.z = o.z || new Map(); let v = o.z.get(k); if (!v) o.z.set(k, v = cast(w, o.i, 10, AT)); return { v, w, c: o.c }; }; // the same cars in a lighter mesh
  const draw = (pass = 0, e = {}, light = false) => { if (pass) { for (const k in K) go(P, K[k].l[0], 0, { ...K[k].u, uPass: 1, uFar: 0, ...e }); return; } for (const k in K) K[k].l.forEach((o, i) => go(P, light && i < 1 ? swap(o, K[k].l[1].w) : light && i === 1 ? swap(o, K[k].l[2].w) : o, 0, { ...K[k].u, uPass: 0, uFar: i || light ? 1 : 0, ...e })); W.forEach((o, i) => light && i > 1 ? 0 : go(P, light ? swap(o, W[2].w) : o, 0, { ...K.coupe.u, uWheel: 1, uPass: 0, uFar: 1, ...e })); };
  const shadow = lod => { for (const k in K) K[k].l.forEach((o, i) => go(S, swap(o, K[k].l[Math.max(i, lod)].w), 0, { uWheel: 0, uDS: 0 })); if (lod < 2) W.forEach((o, i) => { if (i < 2) go(S, swap(o, W[2].w), 0, { uWheel: 1, uDS: 0 }); }); };
  const far = e => { for (const k in K) go(P, K[k].l[2], 0, { ...K[k].u, uPass: 0, uFar: 1, ...e }); };
  return { P, K, W, place, draw, shadow, far };
})();

// ---- people
// bones: 0 pelvis 1 spine 2 chest 3 neck 4 head | 5 6 7 right arm, forearm, hand | 8 9 10 left | 11 12 13 right thigh, shin, foot | 14 15 16 left
// finishes: 0/1 face (man/woman) 2/3 eyes 4 skin 5 combed hair 6 top 8 trousers 9 shoes 10 shades 12 hat 13 jacket 14 dress 15 long hair 16 curls 17 denim
const manVS = sh => COMMON + `
in vec3 aP,aN;in vec2 aM;in vec3 aX,aY;in vec4 iA;uniform sampler2D uPose;${sh ? CAST : 'out float vWc,vA;out vec3 vE,vI,vN,vV,vFp,vL,vK;flat out float vM;flat out vec4 vS,vC1,vC2,vC3,vC4,vC5,vC6;' + VTAIL}
vec4 T(int i){return texelFetch(uPose,ivec2(i,int(iA.w+.5)),0);}
void main(){vec3 q=aP/8192.;ivec3 b=ivec3(aX+.5)*3;vec4 A=T(b.x)*aY.x+T(b.y)*aY.y+T(b.z)*aY.z,B=T(b.x+1)*aY.x+T(b.y+1)*aY.y+T(b.z+1)*aY.z,C=T(b.x+2)*aY.x+T(b.y+2)*aY.y+T(b.z+2)*aY.z,X=T(51),h=vec4(q,1.);
  ${sh ? '' : 'vL=q;vK=aN;vec3 n=vec3(dot(A.xyz,aN),dot(B.xyz,aN),dot(C.xyz,aN));n.xz=vec2(X.x*n.x-X.y*n.z,X.y*n.x+X.x*n.z);'}
  q=vec3(dot(A,h),dot(B,h),dot(C,h))*X.z;q.xz=vec2(X.x*q.x-X.y*q.z,X.y*q.x+X.x*q.z);q.y+=iA.y;q.z+=iA.z;
  ${sh ? 'sunv(iA.x+q.x,q.y,q.z);' : 'vFp=vec3(iA.x+uDS+q.x,q.y,q.z-uEye.z);vec3 p=place(iA.x,q);vN=n;vA=aM.x/255.;vM=aM.y;vS=X;vC1=T(52);vC2=T(53);vC3=T(54);vC4=T(55);vC5=T(56);vC6=T(57);fogOf(p,vE,vI);vV=unturn(iA.x,p);emit(p);'}}`;
const MAN_FS = COMMON + LIGHT + PAINTS + `in float vWc,vA;in vec3 vE,vI,vN,vV,vFp,vL,vK;flat in float vM;flat in vec4 vS,vC1,vC2,vC3,vC4,vC5,vC6;out vec4 o;uniform float uTm;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 seg2(vec2 p,vec2 a,vec2 b){vec2 e=b-a;p-=a;return p-e*clamp(dot(p,e)/dot(e,e),0.,1.);}
// prints for shirts and dresses: u runs round the body, v up it, both in metres
vec3 print(vec3 b,float k,vec2 u,float fw){vec3 w=vec3(.80,.77,.70),c2=mix(w,b*.30,step(.35,dot(b,vec3(.33))));
  if(k<.5)return b;
  if(k<1.5)return mix(b,c2,.85*bar(fract(u.x/.030),.36,.64)*smoothstep(.02,.004,fw));
  if(k<2.5){ // hibiscus and palm leaves
    vec3 c=b;for(int i=0;i<2;i++){vec2 p=u/(.105-.03*float(i))+float(i)*3.7,g=floor(p),f=fract(p)-.5;float r=h1(g+float(i)*17.),a=r*6.28;f-=vec2(cos(a*3.),sin(a*5.))*.14;float t=atan(f.y,f.x)+a,l=length(f);
      if(r<.55){float e=.26+.11*cos(t*5.),m=smoothstep(e,e-.03-fw*8.,l);c=mix(c,i==0?w:vec3(.75,.22,.20),m);c=mix(c,vec3(.80,.50,.08),smoothstep(.07,.05,l));}
      else{float s=cos(t),q=abs(sin(t))*l,m=smoothstep(.42,.38,l)*smoothstep(.10+.05*cos(l*60.),.05,q)*step(-.2,s);c=mix(c,mix(b*.35,vec3(.05,.22,.14),.6),m);}}
    return mix(c,mix(b,w,.25),smoothstep(.012,.05,fw));}
  if(k<3.5)return mix(b,c2,.85*bar(fract(u.y/.055),.30,.62)*smoothstep(.03,.006,fw));
  if(k<4.5){vec2 f=fract(u/.034+vec2(.5*mod(floor(u.y/.034),2.),0.))-.5;return mix(b,w,smoothstep(.20+fw*20.,.19-fw*20.,length(f))*smoothstep(.02,.004,fw));}
  vec2 p=u/.16,g=floor(p),f=fract(p);float r=h1(g),d=r<.5?f.x+f.y-1.:f.x-f.y;return mix(mix(b,c2,.5*step(.6,h1(g+7.))),vec3(.06,.42,.42),smoothstep(-.02,.02,d)*step(.45,h1(g+3.)));}
// soft folds: long ridges that run with the hang of the cloth
float fold(vec3 p){float a=vn(vec2(p.x*8.+p.z*10.,p.y*4.6)),b=vn(vec2(p.x*19.-p.z*23.+5.,p.y*12.+a*2.)),r=1.-abs(2.*a-1.),t=1.-abs(2.*b-1.);return r*r*.65+t*t*.30;}
void main(){vec3 n=normalize(vN),V=normalize(vV),k=normalize(vK),L=vL,c,b;bool back=dot(n,V)>0.;if(back)n=-n;float m=vM,A=vA,fw=max(max(fwidth(L.x),fwidth(L.y)),max(fwidth(L.z),1e-5)),seed=vS.w;
  bool fem=vC4.w>.5;float kk=fem?.945:1.,ey=fem?1.565:1.675;vec3 h=(L-vec3(0.,ey,0.))/kk;float az=abs(h.z);
  float ndv=clamp(-dot(n,V),0.,1.),f=pow(1.-ndv,5.),lit=0.;
  #define SUN(nn) (dot(nn,uL)>-.4?sunAt(vFp,nn):0.)
  if(m<1.5||m>3.5&&m<4.5){ // skin
    vec3 sk=vC1.rgb;float dk=1.-smoothstep(.05,.35,sk.r);b=sk*(.93+.10*vn(L.xy*120.+L.z*90.));float gl=1.;
    if(m<1.5&&h.y>-.14){float fr=smoothstep(.02,.055,h.x);
      b=mix(b,sk*vec3(1.05,.78,.74),.45*fr*exp(-dot(vec2(az-.045,h.y+.035),vec2(az-.045,h.y+.035))/.00030));b=mix(b,sk*vec3(1.06,.80,.76),.40*smoothstep(.100,.112,h.x));
      float eb=length(vec2(az-.0325,(h.y+.0004)*1.25));b=mix(b,sk*vec3(.70,.56,.56),.50*smoothstep(.026,.012,eb)*fr);
      if(fem)b=mix(b,sk*mix(vec3(.62,.42,.62),vec3(.55,.62,.80),step(.5,fract(seed*7.))),.35*smoothstep(.022,.010,length(vec2(az-.034,(h.y-.008)*1.6)))*fr);
      float e=length(vec2((az-.0325)/.0148,(h.y+.0004)/(fem?.0068:.0062)));b=mix(b,vec3(.012,.008,.007),(fem?.95:.60)*smoothstep(1.16+fw*60.,.98,e)*fr*smoothstep(-.004,.002,h.y+(az-.0325)*.06));if(e<.80)b=vec3(.05,.035,.03);
      float bt=clamp((az-.010)/.040,0.,1.),by=.0195+.0075*sin(bt*2.5)*(fem?1.15:.8)-.004*bt,bw=(fem?.0024:.0040)*(1.-.55*bt)+fw*.4,bm=smoothstep(bw+.0012,bw-.0008,abs(h.y-by))*smoothstep(.0085,.013,az)*smoothstep(.052,.047,az)*fr;b=mix(b,min(vC2.rgb*.55,vec3(.10)),bm*(.72+.28*vn(vec2(az*1500.,h.y*400.))));
      float ly=h.y+.0790,lw=1.-(h.z*h.z)/.00056,up=(.0100-.0018*exp(-h.z*h.z/.00001))*sqrt(max(lw,0.)),lo=.0128*sqrt(max(lw,0.)),lm=ly>0.?smoothstep(up+fw*.6,up-.0010-fw*.6,ly):smoothstep(lo+fw*.6,lo-.0014-fw*.6,-ly);lm*=step(.075,h.x)*step(0.,lw);
      vec3 lc=fem?mix(sk*vec3(.80,.36,.36),fract(seed*11.)<.4?vec3(.30,.020,.040):vec3(.34,.085,.105),.55):sk*vec3(.86,.58,.56);b=mix(b,lc,lm*(fem?.92:.70));gl+=lm*(fem?.9:.3);
      b*=1.-.55*smoothstep(.0022+fw,.0002,abs(ly+.0004-.9*h.z*h.z*(fem?2.:0.)))*step(az,.0235)*step(.075,h.x);
      { // the hairline thins out into the forehead instead of stopping dead
        vec2 H0=vec2(h.x,h.y-(fem?.010:.16*max(0.,az-.035)*fr));float hd=min(min(length(seg2(H0,vec2(.100,.064),vec2(.084,.066))),length(seg2(H0,vec2(.084,.066),vec2(.064,.050)))),min(length(seg2(H0,vec2(.064,.050),vec2(.049,.018))),length(seg2(H0,vec2(.049,.018),vec2(.034,-.018)))));b=mix(b,vC2.rgb*.8,.85*smoothstep(.0085,.0,hd+.004*vn(vec2(h.z*900.,h.x*300.+h.y*200.))));}
      if(!fem)b=mix(b,b*vec3(.60,.62,.68),vC2.w*smoothstep(-.036,-.060,h.y-.35*max(0.,.03-h.x))*smoothstep(-.128,-.112,h.y)*smoothstep(-.01,.02,h.x)*(1.-lm)*(.75+.35*vn(h.xy*900.)));
      A*=mix(1.,.72,smoothstep(.020,.010,eb)*fr);}
    n=normalize(n+.05*(vec3(vn(L.yz*600.),vn(L.zx*600.),vn(L.xy*600.))-.5)*smoothstep(.0016,.0004,fw));
    float d=dot(n,uL),s=SUN(n);vec3 w=vec3(.42,.17,.09)*(1.-.4*dk),wr=max((d+w)/(1.+w),0.);wr*=wr*(1.5-.5*wr)*.5+.5;
    c=b*(uSunC*wr*mix(vec3(s),vec3(1.,.55,.45)*sqrt(s),.18)+ambAt(n)*mix(vec3(A),vec3(1.,.72,.66)*sqrt(A)*.8+.1,.35)+lampAt(vFp,n)*(.4+.6*A));
    vec3 R=reflect(V,n),H=normalize(uL-V);float nh=max(dot(n,H),0.),F=.030+.11*f;c+=(uSunC*s*max(d,0.)*(.35*pow(nh,24.)+1.1*pow(nh,90.))*(.045+.35*pow(1.-max(dot(H,-V),0.),5.))+(uEnvK>0.?envAt(R,3.2):mix(uAirC,uAirT,.5)*.5)*F*A)*gl;}
  else if(m<3.5){ // eyes
    float sd=sign(h.z),bl=step(.965,fract(uTm*.23+seed*9.))*step(fract(seed*3.+floor(uTm*.23)),.9);vec3 e=normalize(h-vec3(.0705,-.0005,.0320*sd)),g=normalize(vec3(1.,-.02+.03*sin(floor(uTm*.7+seed*8.)*2.1),.10*sin(floor(uTm*.6+seed*9.)*3.7)-.03*sd));float a=acos(clamp(dot(e,g),-1.,1.)),t=fract(seed*17.);
    vec3 ir=t<.5?vec3(.055,.024,.010):t<.72?vec3(.13,.085,.030):t<.88?vec3(.09,.17,.24):vec3(.08,.15,.075);if(vC1.r<.5)ir=vec3(.035,.015,.008);float an=atan(e.y-g.y,e.z-g.z);
    b=mix(vec3(.66,.62,.58),vec3(.60,.34,.30),smoothstep(.55,1.05,a)*.6);b=mix(b,ir*(.7+.6*vn(vec2(an*9.,a*14.))+.8*smoothstep(.20,.42,a)),smoothstep(.50+fw*40.,.46,a));b=mix(b,ir*.18,smoothstep(.40,.47,a)*smoothstep(.54,.48,a));b=mix(b,vec3(.003),smoothstep(.20+fw*30.,.17,a));
    b*=mix(.35,1.,smoothstep(.0062,-.0010,h.y));if(bl>.5)b=vC1.rgb*vec3(.80,.68,.66);
    float d=dot(n,uL),s=SUN(n);c=b*(uSunC*max(d*.8+.2,0.)*s+ambAt(n)*max(A,.45)+lampAt(vFp,n));if(bl<.5){vec3 R=reflect(V,e),R2=reflect(V,n);c+=(uEnvK>0.?envAt(R2,1.):mix(uAirC,uAirT,.7)*.6)*(.05+.6*f)*max(A,.5)+uSunC*s*pow(max(dot(R2,uL),0.),300.)*3.;c+=(uSunC*.10+uAirT*.35+vec3(.02))*smoothstep(.992,.997,dot(n,normalize(-V+vec3(0.,.62,0.)+cross(V,vec3(0.,1.,0.))*.35)));}}
  else if(m<5.5||m>14.5&&m<16.5){ // hair
    vec3 ha=vC2.rgb,fl=m<5.5?normalize(vec3(-1.,.35-smoothstep(.0,-.10,h.x)*1.6-.6*step(.045,az),0.)):vec3(-.12,-1.,0.);vec3 T=normalize(fl-k*dot(fl,k)+1e-4);float across=dot(L,cross(k,T)),along=dot(L,T);
    float s1=vn(vec2(across*900.,along*22.)),s2=vn(vec2(across*260.+9.,along*9.));if(m>15.5){s1=vn(L.xy*230.+L.z*170.);s2=vn(L.zy*95.);}float fd=smoothstep(.004,.0008,fw);s1=mix(.5,s1,fd);
    vec3 tw=n;/* strand direction in the world, near enough: turn it with the body */vec3 t=vec3(vS.x*T.x-vS.y*T.z,T.y,vS.y*T.x+vS.x*T.z);t=normalize(t-n*dot(t,n)+n*(s1-.5)*.35);
    float d=dot(n,uL),s=SUN(n);vec3 am=ambAt(n)*A,lm=lampAt(vFp,n)*(.4+.6*A);b=ha*(.55+.9*s1*s2*2.)*(.45+.55*A);vec3 H=normalize(uL-V);float th=dot(t,H),sn=sqrt(max(1.-th*th,0.)),th2=dot(normalize(t+n*.18),H),sn2=sqrt(max(1.-th2*th2,0.));
    c=b*(uSunC*max(d*.7+.3,0.)*s+am+lm);c+=uSunC*s*max(d*.8+.2,0.)*(vec3(.035)*pow(sn,130.)+ha*.55*pow(sn2,22.))*(.4+1.2*s1)*A;vec3 R=reflect(V,normalize(n+(s2-.5)*.3));c+=(uEnvK>0.?envAt(R,3.4):mix(uAirC,uAirT,.5)*.5)*(.018+ha*.16+.04*f)*(.4+s1)*A;}
  else if(m>9.5&&m<10.5){vec3 R=reflect(V,n);float s=SUN(n);c=vec3(.006)*(ambAt(n)+uSunC*s)+(uEnvK>0.?envAt(R,.4):mix(uAirC,uAirT,clamp(R.y+.4,0.,1.))*.6)*(.09+.9*f)+uSunC*s*pow(max(dot(R,uL),0.),700.)*6.;}
  else{ // cloth, straw, leather
    vec2 u=vec2(atan(L.z,L.x+.02)*.15,L.y);float sh=.10,sp=0.;vec3 wv=vec3(0.);bool arm=abs(L.z)>.215;if(arm)u=vec2(atan(L.x+.02,(abs(L.z)-.2)*.85+(L.y-1.4)*.53)*.065,abs(L.z)*1.2);
    if(m<6.5){b=print(vC3.rgb,vC1.w,u,fw);if(vC1.w<2.6&&vC1.w>-.5&&vC3.w>.5){float bx=L.x>.04&&abs(L.z)<.008?1.:0.;vec2 q=vec2(L.z,mod(L.y-.90,.088)-.044);b=mix(b,vec3(.72,.70,.64),bx*smoothstep(.0060+fw*.5,.0055-fw*.5,length(q))*step(L.y,1.40));}}
    else if(m<8.5){b=vC4.rgb;}else if(m<9.5){b=vC5.rgb;sh=0.;sp=1.;if(L.y<(vC5.w>.5?.027:.014))b=vC5.w>.5?vec3(.62,.60,.56):vec3(.02);}
    else if(m<12.5){float r=h.y;b=vec3(.62,.53,.36)*(.85+.25*vn(vec2(atan(h.z,h.x)*60.,h.y*500.)));if(r>.0635&&r<.088&&length(h.xz)<.118)b=vec3(.03,.025,.03);}
    else if(m<13.5){b=vC6.rgb;}else if(m<14.5)b=print(vC3.rgb,vC1.w,u,fw);
    else{float tw=.5+.5*sin((L.x*.6+L.y+L.z*.8)*2600.);b=vC4.rgb*mix(1.,.80+.40*tw,smoothstep(.0014,.0004,fw))*(.80+.34*vn(L.xy*24.+L.z*20.));b=mix(b,b*1.5+.02,.45*smoothstep(.35,.95,k.x)*smoothstep(.25,.0,abs(L.y-.62)));}
    float fine=smoothstep(.0016,.0004,fw);if(sp<.5){float a1=sin(L.y*3400.),a2=sin((L.x+L.z)*3400.);b*=1.+.10*fine*(a1*a2);float sl=vn(vec2(L.y*700.,(L.x+L.z)*26.))-.5;b*=1.+.09*sl*smoothstep(.002,.0005,fw);n=normalize(n+.10*fine*vec3(a2,a1,a2)*.5);}
    if(sp<.5&&m<11.5||m>12.5){float e=.007,q=fold(L);vec3 g=vec3(fold(L+vec3(e,0.,0.)),fold(L+vec3(0.,e,0.)),fold(L+vec3(0.,0.,e)))-q;g/=e;g-=k*dot(g,k);g.xz=vec2(vS.x*g.x-vS.y*g.z,vS.y*g.x+vS.x*g.z);float am=(m>16.5?.010:m>12.5&&m<13.5?.017:.014)*smoothstep(.03,.008,fw);n=normalize(n-am*g);A*=mix(1.,.80+.32*q,smoothstep(.03,.008,fw));}
    float d=dot(n,uL),s=SUN(n),wp=sp<.5?.18:0.;c=b*(uSunC*max((d+wp)/(1.+wp),0.)*s+ambAt(n)*A+lampAt(vFp,n)*(.4+.6*A));if(back&&sp<.5)c*=.55;
    c+=b*sh*pow(1.-ndv,3.)*(ambAt(n)*2.+uSunC*s*.6)*A;if(sp>.5){vec3 R=reflect(V,n);c+=(uEnvK>0.?envAt(R,2.6):mix(uAirC,uAirT,.4)*.5)*(.04+.5*f)*A+uSunC*s*pow(max(dot(R,uL),0.),60.)*.25;}}
  o=vec4(tone(c*vE+vI),1.);${FDEPTH}}`;
const CROWD = (() => {
  const PA3 = ['aP', 'aN', 'aM', 'aX', 'aY', 'iA'], P = prog(manVS(0), MAN_FS, PA3), S = prog(manVS(1), SHADOW_FS, PA3), AT = [[5, 4, 0]], rig = MODEL.spec.headm1.rig, lift = MODEL.spec.headm1.lift, ROWS = 128, WD = 64;
  const WHO = [ // who is about: [sex, head, hair, clothes...]
    ['m', 'headm1', 'slick', 'bodym', 'vest', 'jacket', 'slacks', 'loafer'], ['m', 'headm2', 'full', 'bodym', 'shirt', 'slacks', 'loafer'], ['m', 'headm3', 'crop', 'bodym', 'shirt', 'shorts', 'legsm', 'sneaker'], ['m', 'headm3', 'crop', 'bodym', 'tee', 'jeans', 'sneaker'], ['m', 'headm2', 'crop', 'hat', 'bodym', 'shirt', 'slacks', 'loafer'], ['m', 'headm3', 'crop', 'shadesm', 'bodym', 'vest', 'jacket', 'slacks', 'loafer'], ['m', 'headm1', 'full', 'bodym', 'tee', 'shorts', 'legsm', 'sneaker'],
    ['f', 'headf1', 'long', 'bodyf', 'dress', 'legsf', 'flat'], ['f', 'headf2', 'tail', 'bodyg', 'ftee', 'fshorts', 'legsf', 'fsneaker'], ['f', 'headf3', 'bob', 'bodyf', 'dress', 'legsf', 'flat'], ['f', 'headf2', 'long', 'shadesf', 'bodyg', 'ftee', 'fjeans', 'flat'], ['f', 'headf3', 'tail', 'bodyg', 'ftee', 'fjeans', 'fsneaker'], ['f', 'headf1', 'bob', 'shadesf', 'bodyf', 'dress', 'legsf', 'flat']];
  const K = WHO.map(([g, ...l]) => ({ g, wear: l, l: ['hi', 'mid', 'lo'].map(q => { const w = cut(...l.map(n => n + '_' + q).filter(n => MODEL.m[n])), i = buf(); return { w, i, v: cast(w, i, 4, AT), c: 0 }; }) }));
  // looks: skin, hair and clothes for one person
  const SKIN = [[.66, .40, .29], [.56, .33, .22], [.47, .27, .175], [.36, .195, .12], [.21, .105, .062], [.105, .053, .034]], HR = [[.009, .007, .006], [.026, .014, .009], [.070, .034, .017], [.30, .175, .075], [.12, .034, .014], [.24, .23, .22]], CO = { tee: [[.62, .61, .58], [.05, .36, .38], [.72, .34, .38], [.02, .02, .024], [.62, .55, .16], [.30, .48, .62], [.46, .10, .14]], shirt: [[.07, .32, .36], [.70, .32, .34], [.72, .69, .60], [.12, .22, .42], [.62, .44, .16], [.36, .56, .46], [.52, .10, .14]], dress: [[.70, .30, .36], [.72, .68, .58], [.12, .42, .44], [.62, .10, .13], [.70, .54, .20], [.42, .36, .62], [.05, .06, .11]], leg: [[.68, .65, .58], [.52, .45, .34], [.36, .35, .34], [.62, .60, .57], [.10, .115, .15], [.42, .33, .24]], denim: [[.060, .105, .20], [.14, .22, .34], [.035, .055, .10]], jacket: [[.62, .60, .56], [.58, .52, .41], [.62, .40, .40], [.36, .52, .50], [.33, .40, .51], [.48, .46, .46]] }, at = (l, r) => l[Math.floor(r * l.length) % l.length];
  const dress = i => { const h = j => hs(i, j, 31), sk = Math.floor(h(1) * 6), hr = h(2) < (sk > 2 ? .85 : .25) ? HR[0] : at(HR, h(3)), run = h(8) > .9, man = h(4) < .5, k = run ? (man ? 6 : 8) : man ? [0, 1, 2, 3, 4, 5, 0, 1][Math.floor(h(5) * 8)] : [7, 9, 10, 11, 12, 7, 8][Math.floor(h(5) * 7)], w = K[k].wear, has = n => w.includes(n), pr = has('shirt') ? [0, 1, 2, 2, 5, 2][Math.floor(h(6) * 6)] : has('dress') ? [0, 2, 4, 0, 2][Math.floor(h(6) * 5)] : has('jacket') ? 0 : [0, 3, 0, 0][Math.floor(h(6) * 4)], den = has('jeans') || has('fjeans') || has('fshorts'), sn = has('sneaker') || has('fsneaker');
    return { k, g: K[k].g, seed: h(9), tex: [...SKIN[sk], pr, ...hr, h(10) < .5 ? .15 : .75, ...at(has('shirt') ? CO.shirt : has('dress') ? CO.dress : CO.tee, h(7)), has('shirt') ? 1 : 0, ...at(den ? CO.denim : CO.leg, h(11)), man ? 0 : 1, ...(sn ? [.66, .65, .62] : at([[.05, .025, .014], [.22, .11, .05], [.62, .58, .50], [.018, .016, .016]], h(12))), sn ? 1 : 0, ...at(CO.jacket, h(13)), 0] }; };
  // joint angles through one stride, in degrees, from published gait curves (heel strike at 0)
  const tab = k => { const n = k.length, f = x => { let i = 0; while (i < n - 1 && k[i + 1][0] <= x) i++; const g = j => { const w = Math.floor(j / n), q = k[j - w * n]; return [q[0] + w, q[1]]; }, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), t = (x - b[0]) / (c[0] - b[0]), h = c[0] - b[0], m = (c[1] - a[1]) / (c[0] - a[0]) * h, o = (d[1] - b[1]) / (d[0] - b[0]) * h; return b[1] * (2 * t ** 3 - 3 * t * t + 1) + m * (t ** 3 - 2 * t * t + t) + c[1] * (3 * t * t - 2 * t ** 3) + o * (t ** 3 - t * t); }, T = Float32Array.from({ length: 129 }, (_, i) => f((i / 128) % 1) * Math.PI / 180); return x => { x = (x - Math.floor(x)) * 128; const i = Math.floor(x); return T[i] + (T[i + 1] - T[i]) * (x - i); }; };
  const GAIT = { walk: { hip: tab([[0, 27], [.10, 23], [.30, 5], [.50, -11], [.58, -7], [.72, 17], [.86, 32], [.95, 29]]), knee: tab([[0, 4], [.13, 17], [.28, 9], [.42, 4], [.52, 14], [.62, 42], [.72, 61], [.84, 35], [.95, 3]]), foot: tab([[0, 1], [.07, -5], [.25, 5], [.45, 10], [.54, 2], [.63, -17], [.74, -5], [.86, 2]]), st: [.08, .46] }, run: { hip: tab([[0, 36], [.12, 26], [.30, -4], [.42, -13], [.55, 8], [.72, 44], [.86, 50], [.95, 42]]), knee: tab([[0, 16], [.14, 38], [.28, 24], [.38, 18], [.52, 62], [.66, 104], [.80, 74], [.93, 22]]), foot: tab([[0, 4], [.15, 20], [.28, 8], [.38, -20], [.52, -12], [.70, 0], [.90, 6]]), st: [.05, .33] } };
  const data = new Float32Array(ROWS * WD * 4), tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE16); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, WD, ROWS); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST); gl.activeTexture(gl.TEXTURE0);
  const G = Array.from({ length: 17 }, () => new Float64Array(12)), sub = (a, b) => a.map((v, i) => v - b[i]), J = {}; for (const g of ['m', 'f']) { const r = rig[g], n = a => [a[0], a[1], -a[2]], j = [r.pelvis, r.spine, r.chest, r.neck, r.head, r.sh, r.el, r.wr, n(r.sh), n(r.el), n(r.wr), r.hip, r.kn, r.an, n(r.hip), n(r.kn), n(r.an)], up = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15]; J[g] = { j, d: j.map((q, i) => up[i] < 0 ? [0, 0, 0] : sub(q, j[up[i]])), up }; }
  // turn joint i: a swings forward, b tips toward -z, c twists
  const bend = (S, i, a, b = 0, c = 0) => { const o = G[i], d = S.d[i], ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c), r0 = cc * ca, r1 = -cc * sa * cb + sc * sb, r2 = cc * sa * sb + sc * cb, r4 = sa, r5 = ca * cb, r6 = -ca * sb, r8 = -sc * ca, r9 = sc * sa * cb + cc * sb, r10 = -sc * sa * sb + cc * cb; if (S.up[i] < 0) { o[0] = r0; o[1] = r1; o[2] = r2; o[4] = r4; o[5] = r5; o[6] = r6; o[8] = r8; o[9] = r9; o[10] = r10; o[3] = o[7] = o[11] = 0; return; } const p = G[S.up[i]]; for (let k = 0; k < 12; k += 4) { const x = p[k], y = p[k + 1], z = p[k + 2]; o[k] = x * r0 + y * r4 + z * r8; o[k + 1] = x * r1 + y * r5 + z * r9; o[k + 2] = x * r2 + y * r6 + z * r10; o[k + 3] = x * d[0] + y * d[1] + z * d[2] + p[k + 3]; } };
  // lowest point of the two soles, from the hips
  const SOLE = [[-.078, 0], [.128, 0], [.196, .012]], low = S => { let m = 9; const k = S === J.f ? .87 : 1; for (const i of [13, 16]) { const f = G[i], h = S.j[i][1]; for (const [x, y] of SOLE) m = Math.min(m, f[4] * x * k + f[5] * (y - h) + f[7]); } return m; };
  const CLIFT = Math.cos(lift), SLIFT = Math.sin(lift);
  const write = (row, S, y, sc, yaw, D) => { let o = row * WD * 4; for (let i = 0; i < 17; i++) { const g = G[i], j = S.j[i], arm = i > 4 && i < 11, s = i < 8 ? 1 : -1, sh = S.j[i < 8 ? 5 : 8]; for (let k = 0; k < 12; k += 4) { let a = g[k], b = g[k + 1], c = g[k + 2], t = g[k + 3] - a * j[0] - b * j[1] - c * j[2] + (k === 4 ? y : 0); if (arm) { const u = SLIFT * s, b2 = b * CLIFT + c * u, c2 = -b * u + c * CLIFT; t += b * sh[1] + c * sh[2] - b2 * sh[1] - c2 * sh[2]; b = b2; c = c2; } data[o++] = a; data[o++] = b; data[o++] = c; data[o++] = t; } } data[o++] = Math.cos(yaw); data[o++] = Math.sin(yaw); data[o++] = sc; data[o++] = D.seed; data.set(D.tex, o); };
  const walk = (S, g, ph, run, e, look, n) => { const q = GAIT[run ? 'run' : 'walk'], a = run ? 1 : e, w = Math.sin(TAU * ph), c = Math.cos(TAU * ph), tw = (run ? .13 : .09) * a, fem = g === 'f'; bend(S, 0, run ? -.12 : -.02, (fem ? .055 : .035) * Math.sin(TAU * (ph + .08)), tw * c); bend(S, 1, run ? -.05 : .0, -.04 * w, -tw * .8 * c); bend(S, 2, run ? -.04 : .0, -.02 * w, -tw * 1.3 * c); bend(S, 3, run ? .08 : -.03, .02 * w, tw * .6 * c - look * .35); bend(S, 4, run ? .12 : .03 + .012 * Math.sin(TAU * 2 * ph), .01 * w, tw * .5 * c - look * .5);
    [[5, 11, 1, 0], [8, 14, -1, .5]].forEach(([A, H, s, o]) => { const f = ph + o, sw = -Math.cos(TAU * (f - .03)); bend(S, A, run ? .62 * sw - .15 : (.32 * a + .05 * n) * sw + .05, -s * (run ? .16 : fem ? .10 : .12), 0); bend(S, A + 1, run ? 1.62 + .25 * sw : .28 + .20 * a * (sw * .5 + .5), 0, s * .12); bend(S, A + 2, .05, s * .06, 0); bend(S, H, q.hip(f) * a, s * (fem ? .035 : -.005), 0); bend(S, H + 1, -q.knee(f) * (.35 + .65 * a)); bend(S, H + 2, q.foot(f), -s * (fem ? .03 : 0), -s * .08); }); };
  // ground covered in one stride, measured from the feet themselves so shoes do not slide
  const STEP = {}; for (const g of ['m', 'f']) for (const r of [0, 1]) for (const e of [.8, 1.1]) { const S = J[g], [a, b] = GAIT[r ? 'run' : 'walk'].st, X = p => { walk(S, g, p, r, e, 0, 0); return G[13][3] + G[13][0] * .03; }; STEP[g + r + e] = (X(a) - X(b)) / (b - a); }
  const stand = (S, g, t, seed, kind, look) => { const s1 = Math.sin(t * .55 + seed * 9), sl = seed < .5 ? 1 : -1, br = .012 * Math.sin(t * 1.5 + seed * 7), ge = kind ? Math.max(0, Math.sin(t * .8 + seed * 20)) : 0, wv = Math.sin(t * 2.9 + seed * 5); bend(S, 0, 0, sl * .055 + .012 * s1, .05 * s1); bend(S, 1, .02 + br * .5, -sl * .045, 0); bend(S, 2, -.02 + br, -sl * .025, -.05 * s1); bend(S, 3, -.04, 0, -look * .35 + .05 * s1); bend(S, 4, .05 + .035 * ge * wv, .03 * Math.sin(t * .7 + seed * 4), -look * .5);
    const hip = kind === 2; bend(S, 5, .06 + .42 * ge, -.10 - .10 * ge, .1); bend(S, 6, .25 + 1.25 * ge + .20 * ge * wv, 0, .25 * ge); bend(S, 7, .1, .1 * ge * wv, .3 * ge); if (hip) { bend(S, 8, -.42, .62, 0); bend(S, 9, 1.55, -.35, -.95); bend(S, 10, .3, .3, 0); } else { bend(S, 8, .04, .09, 0); bend(S, 9, .28, 0, 0); bend(S, 10, .1, 0, 0); }
    for (const [H, s] of [[11, 1], [14, -1]]) { const free = s !== sl; bend(S, H, free ? .16 : -.01, -s * .05 - sl * .05, 0); bend(S, H + 1, free ? -.30 : -.03); bend(S, H + 2, free ? .13 : .04, s * .05 , -s * .22); } };
  const sit = (S, rec, steer, look) => { bend(S, 0, rec); bend(S, 1, -.05); bend(S, 2, -.06); bend(S, 3, -rec * .45, 0, -look * .4); bend(S, 4, -rec * .40, 0, -look * .5); for (const [A, H, s] of [[5, 11, 1], [8, 14, -1]]) { bend(S, A, .62 - rec * .3 + s * steer * .25, -s * .16, 0); bend(S, A + 1, .95 - s * steer * .15, s * .10, s * .32); bend(S, A + 2, -.1, 0, 0); bend(S, H, 1.42 - rec * .5, -s * .10, 0); bend(S, H + 1, -.95); bend(S, H + 2, .2); } };
  const SEAT = { sedan: [-.10, .515, .24, .95], coupe: [-.18, .435, .36, .92], open: [-.15, .505, .22, .97], wedge: [-.20, .300, .62, .86], boat: [0, 0, .06, .9] };
  const looks = Array.from({ length: 200 }, (_, i) => dress(i)), hero = (() => { const d = { ...dress(3) }; return { k: 0, g: 'm', seed: .37, tex: [...SKIN[1], 0, ...HR[2], .75, .05, .36, .38, 0, ...CO.leg[0], 0, .22, .11, .05, 0, ...CO.jacket[0], 0] }; })();
  const reach = touch ? [4, 14] : [6.5, 20]; let rows = 0;
  // list: [{x, h, z, yaw, s, i, mode: 'walk' | 'stand' | 'sit', ...}]
  const place = (L, cam, time, near = 1) => { const B = K.map(() => [[], [], []]); rows = 0; for (const p of L) { if (rows >= ROWS) break; const D = p.hero ? hero : looks[p.i % 200], S = J[D.g], d = Math.hypot(p.x, p.h + 1.2 - cam.h, p.z - cam.z), l = d < reach[0] * near ? 0 : d < reach[1] * near ? 1 : 2; let y; let bk = Math.atan2(cam.z - p.z, -p.x) - p.yaw; bk = Math.atan2(Math.sin(bk), Math.cos(bk)); const look = p.look !== undefined ? p.look : Math.abs(bk) < 1.5 ? clamp(bk, -.95, .95) * ss(6.5, 2.5, d) * (D.seed > .35 ? 1 : 0) : 0;
      if (p.mode === 'sit') { const q = SEAT[p.car]; sit(S, q[2], p.steer || 0, look); y = 0; } else if (p.mode === 'stand') { stand(S, D.g, time, D.seed, p.kind || 0, look); y = -low(S); } else { const e = p.run ? 1.1 : clamp(.45 + .45 * p.v, .8, 1.1), w = (e - .8) / .3, a = STEP[D.g + (p.run ? 1 : 0) + .8], b = STEP[D.g + (p.run ? 1 : 0) + 1.1], len = (a + (b - a) * w) * p.s; const ph = p.dist / len + D.seed; walk(S, D.g, ph, p.run, e, look, D.seed); y = -low(S); if (p.run) { const f = (ph * 2) % 1 / 2; if (f > .34) { const t = (f - .34) / .16, u = 1 - t; walk(S, D.g, Math.floor(ph * 2) / 2 + .34, 1, e, look, D.seed); const y0 = -low(S); walk(S, D.g, Math.floor(ph * 2) / 2 + .5, 1, e, look, D.seed); const y1 = -low(S); walk(S, D.g, ph, 1, e, look, D.seed); y = Math.max(y0 * u + y1 * t + .17 * t * u, y); } } }
      write(rows, S, y, p.s, p.yaw, D); if (p.still > .01) { const o = rows * WD * 4, was = data.slice(o, o + 204), u = Math.min(1, p.still); stand(S, D.g, time, D.seed, 0, look); write(rows, S, -low(S), p.s, p.yaw, D); for (let i = 0; i < 204; i++) data[o + i] = mix(was[i], data[o + i], u); } let { x, h, z } = p; if (p.mode === 'sit') { const q = SEAT[p.car], c = Math.cos(p.yaw), s = Math.sin(p.yaw); const sd = p.tilt ? 0 : .37; x += c * q[0] + s * sd; z += s * q[0] - c * sd; h += q[1]; } if (p.tilt) for (let i = 0, o = rows * WD * 4; i < 17; i++, o += 12) for (let k = 0; k < 4; k++) { const a = data[o + k], b = data[o + 4 + k], e = data[o + 8 + k], T = p.tilt; for (let r = 0; r < 3; r++) data[o + r * 4 + k] = T[r] * a + T[3 + r] * b + T[6 + r] * e; } B[D.k][l].push([x, h, z, rows]); rows++; }
    if (rows) { gl.activeTexture(gl.TEXTURE16); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, WD, rows, gl.RGBA, gl.FLOAT, data.subarray(0, rows * WD * 4)); gl.activeTexture(gl.TEXTURE0); } K.forEach((k, i) => k.l.forEach((o, l) => { o.c = B[i][l].length; if (o.c) fill(o.i, new Float32Array(B[i][l].flat())); })); };
  const go = (Q, o, w, e) => { if (!o.c) return; let v = o.v; if (w !== o.w) { o.z = o.z || new Map(); v = o.z.get(w); if (!v) o.z.set(w, v = cast(w, o.i, 4, AT)); } use(Q, { uPose: 16, ...e }); gl.bindVertexArray(v); gl.drawElementsInstanced(gl.TRIANGLES, w.n, w.ix, 0, o.c); };
  const draw = (e = {}, least = 0) => K.forEach(k => k.l.forEach((o, i) => go(P, o, k.l[Math.max(i, least)].w, e))), shadow = least => K.forEach(k => k.l.forEach((o, i) => go(S, o, k.l[Math.max(i, least)].w, {})));
  return { P, K, WHO, place, draw, shadow, STEP, looks, walk, low, J, G, get rows() { return rows; } };
})();
