const R=ring,out={};window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,60));const c=document.getElementById('c'),gl=c.getContext('webgl2'),X=gl.getExtension('EXT_disjoint_timer_query_webgl2');
c.width=1680;c.height=870;const nap=t=>new Promise(r=>setTimeout(r,t)),med=a=>+a.sort((x,y)=>x-y)[a.length>>1].toFixed(1);
const one=async()=>{const q=gl.createQuery();gl.beginQuery(X.TIME_ELAPSED_EXT,q);R.draw(.016);gl.endQuery(X.TIME_ELAPSED_EXT);gl.flush();for(let k=0;k<80&&!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE);k++)await nap(1);return gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6};
for(const [n,D,v] of VIEWS){R.setView('foot',true);R.resize(D);R.me.S=R.home.go;R.me.z=R.pathZ(R.me.S);R.me.yaw=.12;R.me.pitch=.12;R.setView(v,true);R.skip=null;for(let i=0;i<15;i++)await one();
 const o={},A=[];for(const k of ['sky','ground','cloud','glass','bld','bldS','tree','treeS','prop']){const d=[],s=new Set([R.PR[k]]);for(let i=0;i<7;i++){R.skip=null;const a=await one();A.push(a);R.skip=s;d.push(a-await one())}o[k]=med(d)}o.all=med(A);const f=R.facts;o.n=[f.nB,f.nTN,f.nTM,f.nTF];out[n]=o}
return out
