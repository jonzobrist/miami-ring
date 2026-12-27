const {me,car,balls}=ring,o={},cap=()=>document.getElementById('say').classList.contains('on')?document.getElementById('say').textContent:'';
const st8=()=>[me.S,me.z,me.h,me.yaw,me.pitch,car.v,car.hd,ring.facts.felt,ring.facts.R,T.time()-ring.tour.T0,...balls.flatMap(b=>[b.S,b.h,b.z,b.tr.length])].map(x=>+x.toFixed(6));
for(const id in T.TOURS){const r=o[id]={};let t0=performance.now();ring.TRY[id]();const tr=ring.tour,dur=tr.dur;
 // play forward with uneven frames, keep samples
 const keep=new Map();let n=0,maxF=0;let k=0;while(ring.tour.mode==='play'&&n++<20000){const f=performance.now();ring.step([.016,.021,.05,.0083][n%4]);maxF=Math.max(maxF,performance.now()-f);if(n%97===0)keep.set(tr.t,st8())}
 r.end=[ring.tour.mode,+tr.t.toFixed(2),dur];r.maxFrameMs=+maxF.toFixed(1);
 // wind back to the start: same states on the way?
 let worst=0;const diff=(a,b)=>a.length!==b.length?999:Math.max(...a.map((v,i)=>i===0?Math.abs(v-b[i])%ring.facts.C:Math.abs(v-b[i])));
 T.wind(-1);n=0;while(ring.tour.mode==='wind'&&n++<20000)ring.step(.03);r.rewound=[ring.tour.mode,tr.t];
 for(const [t,s] of [...keep].reverse()){T.seek(t);worst=Math.max(worst,diff(s,st8()))}r.seekDiff=worst;
 // fresh start, jump straight to one late moment
 const late=[...keep.keys()].pop();ring.TRY[id]();t0=performance.now();T.seek(late);r.jumpMs=Math.round(performance.now()-t0);r.freshDiff=diff(keep.get(late),st8());
 // pause holds everything
 T.mode('pause');const a=JSON.stringify(st8());for(let i=0;i<50;i++)ring.step(.02);r.pauseHolds=a===JSON.stringify(st8());
 r.caps=ring.tour.caps.map(c=>{T.seek(c[0]+.3);return `${c[0].toFixed(1)}s ${ring.facts.felt.toFixed(2)}g h${me.h.toFixed(1)} v${car.v.toFixed(0)} m${(T.mapOf(me.S).m).toFixed(0)} D${Math.round(ring.facts.R*2)} | ${T.placeName()} | ${cap().slice(0,60)}`})}
return o
