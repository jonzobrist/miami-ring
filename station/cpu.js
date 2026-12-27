const R=ring,out={};const run=ms=>new Promise(res=>{const d=[];let a=performance.now(),s=a;const f=()=>{const n=performance.now();d.push(n-a);a=n;n-s<ms?requestAnimationFrame(f):res(d)};requestAnimationFrame(f)});
const fps=d=>{d.sort((a,b)=>a-b);return [Math.round(1000*d.length/d.reduce((a,b)=>a+b)),+d[Math.floor(d.length*.95)].toFixed(1)]};
const go=D=>{R.setView('foot',true);R.resize(D);R.me.S=R.home.go;R.me.z=R.pathZ(R.me.S);R.me.yaw=.12;R.me.pitch=.12};
const gl=document.getElementById('c').getContext('webgl2');out.timer=!!gl.getExtension('EXT_disjoint_timer_query_webgl2');
for(const D of [120,120000]){go(D);await run(400);const o={full:fps(await run(1500))};R.skip=new Set(Object.values(R.PR));o.emptyScene=fps(await run(1200));R.skip=null;
 let a=performance.now();for(let i=0;i<30;i++)R.draw(.016);o.jsDrawMs=+((performance.now()-a)/30).toFixed(2);a=performance.now();for(let i=0;i<30;i++)R.step(.016);o.jsStepMs=+((performance.now()-a)/30).toFixed(2);
 a=performance.now();for(let i=0;i<6;i++){R.resize(D);R.draw(.016)}o.rebuildMs=+((performance.now()-a)/6).toFixed(1);out[D]=o}
return out
