const g=T.gl,px=new Uint8Array(4),sync=()=>{g.bindFramebuffer(g.FRAMEBUFFER,null);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)},o={};
ring.step=0;const raf=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,60));
const o2=(D,m,v,f)=>{ring.resize(D);ring.setMood(m);ring.st.lk=['day','sunset','night'].map(x=>+(x===m));ring.setView(v);if(f)f();for(let i=0;i<8;i++)T.draw(.016);sync()};
// skip draws into chosen targets by wrapping the draw calls
const di=g.drawArraysInstanced.bind(g),da=g.drawArrays.bind(g),de=g.drawElements.bind(g),bf=g.bindFramebuffer.bind(g),up=g.useProgram.bind(g);let fb=null,prog=null,verts={},skip=()=>false;
const name=new Map();for(const k in T.PR)name.set(T.PR[k].p,k);
g.bindFramebuffer=(t,f)=>{fb=f;bf(t,f)};g.useProgram=p=>{prog=name.get(p)||'?';up(p)};
const F=()=>fb===null?'screen':fb===T.FB().ms?'main':T.FB().f.includes(fb)?'film':'aux';
const cnt=(n,c)=>{const k=F()+':'+prog;verts[k]=(verts[k]||0)+n*c};
g.drawArraysInstanced=(m,a,n,c)=>{cnt(n,c);if(!skip(F(),prog))di(m,a,n,c)};g.drawArrays=(m,a,n)=>{cnt(n,1);if(!skip(F(),prog))da(m,a,n)};g.drawElements=(m,n,t,x)=>{cnt(n,1);if(!skip(F(),prog))de(m,n,t,x)};
const time=()=>{let b=1e9;for(let r=0;r<5;r++){const t=performance.now();for(let i=0;i<5;i++)T.draw(.016);sync();b=Math.min(b,(performance.now()-t)/5)}return +b.toFixed(1)};
const S={all:()=>false,noShadow:(f,p)=>/S$/.test(p),noEnv:(f,p)=>f==='aux'&&!/S$/.test(p),noFilm:(f,p)=>f==='film',noLedge:(f,p)=>p==='ledge',noPalm:(f,p)=>f==='main'&&(p==='palm'||p==='tree'),noProp:(f,p)=>f==='main'&&p==='prop',noWall:(f,p)=>f==='main'&&(p==='wall'||p==='roof'),noGround:(f,p)=>f==='main'&&p==='ground',noGlass:(f,p)=>f==='main'&&(p==='glass'||p==='cloud'),noSky:(f,p)=>f==='main'&&p==='sky',noHull:(f,p)=>f==='main'&&p==='hull',noAO:(f,p)=>p==='ao'||p==='blur'||p==='ray',none:()=>true};
for(const [n,...a] of SCENES){o2(...a);verts={};T.draw(.016);const v={...verts};const r={};for(const k in S){skip=S[k];r[k]=time()}skip=()=>false;o[n]={r,v:Object.fromEntries(Object.entries(v).sort((a,b)=>b[1]-a[1]).slice(0,9).map(([k,x])=>[k,Math.round(x/1000)]))}}
o.px=[T.cv.width,T.cv.height];return o
