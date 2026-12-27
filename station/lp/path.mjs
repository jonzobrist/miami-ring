import fs from 'fs';
const P=new Function(fs.readFileSync('v3/phys.js','utf8')+';return Phys')(),{G,dims,fly}=P;
for(const [D,g] of [[120,1],[300,.168],[450,1],[1800,1]]) for(const vr of [0,3,4.5]){
 const R=D/2,w=Math.sqrt(g*G/R),d=dims(R),r0=d.rh+2,top=d.H+1.65,tb=7;
 const at=t=>fly({S:0,h:R-r0,z:0,vs:0,vh:-vr,vz:0},t,w,R);
 let a=0,b=400;const f=t=>{const q=at(t);return q.h+q.vh*tb/2-top};for(let i=0;i<60;i++){const m=(a+b)/2;f(m)>0?a=m:b=m}
 const q=at(a),rr=R-q.h;
 // independent straight-line check in the frame that does not turn
 const X=t=>{const o=at(t),th=o.S/R+w*t,r=R-o.h;return [r*Math.sin(th),-r*Math.cos(th)]};let bend=0;const A=X(0),B=X(a),L=Math.hypot(B[0]-A[0],B[1]-A[1]);for(let i=1;i<50;i++){const c=X(a*i/50);bend=Math.max(bend,Math.abs((B[0]-A[0])*(c[1]-A[1])-(B[1]-A[1])*(c[0]-A[0]))/L)}
 console.log(`D${D} g${g} push ${vr} | rpm ${(w*30/Math.PI).toFixed(2)} hub r ${d.rh.toFixed(1)} weight there ${(w*w*r0/G).toFixed(3)}g | fall ${a.toFixed(1)}s speed ${(L/a).toFixed(2)} m/s turns ${(-q.S/(2*Math.PI*R)).toFixed(2)} | roof speed ${(w*rr).toFixed(1)} m/s ${(w*rr*2.23694).toFixed(0)} mph vh ${q.vh.toFixed(2)} vs ${q.vs.toFixed(1)} | roof weight ${(w*w*(R-top)/G).toFixed(2)}g H ${d.H.toFixed(0)} spokeZ ${(d.zB+d.sand*.62).toFixed(1)} rs ${d.rs.toFixed(1)} OD z ${(d.zB-10).toFixed(1)} | bend ${bend.toExponential(1)} m`);
}
