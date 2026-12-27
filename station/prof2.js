const R=ring;window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,60));
const gl=document.getElementById('c').getContext('webgl2'),px=new Uint8Array(4),one=()=>{const a=performance.now();R.draw(.016);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()-a},med=a=>a.sort((x,y)=>x-y)[a.length>>1],no=new Set();
const out={size:[gl.canvas.width,gl.canvas.height]};
for(const D of [1800,8000,2e6]){R.setView('foot',true);R.resize(D);R.me.S=R.home.go;R.me.z=R.pathZ(R.me.S);R.me.yaw=.12;R.me.pitch=.12;R.skip=no;
 for(let t=performance.now();performance.now()-t<600;)one();
 const A=[],o={};for(const k of ['sky','ground','cloud','glass','bld','tree','treeS']){const d=[],s=new Set([R.PR[k]]);for(let i=0;i<7;i++){R.skip=no;const a=one();A.push(a);R.skip=s;d.push(a-one())}o[k]=+med(d).toFixed(1)}
 R.skip=new Set(Object.values(R.PR));const n=[];for(let i=0;i<7;i++)n.push(one());o.all=+med(A).toFixed(1);o.none=+med(n).toFixed(1);out[D]=o}
return out
