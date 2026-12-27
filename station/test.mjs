import fs from 'fs';
const Phys = new Function(fs.readFileSync(process.argv[2]||'phys.js','utf8')+';return Phys')();
const {G,fly,dropOffset,feltOnFloor}=Phys; let bad=0;
const ok=(n,a,b,tol)=>{const p=Math.abs(a-b)<=tol;if(!p)bad++;console.log(p?'ok  ':'FAIL',n,a.toPrecision(8),'vs',b.toPrecision(8))};
// Independent check: integrate centrifugal + Coriolis in a fixed-in-the-ring Cartesian frame with RK4.
function ode(o,T,w,R,n=20000){let y=[0,-(R-o.h),o.vs,o.vh];const f=([x,y,u,v])=>[u,v,w*w*x+2*w*v,w*w*y-2*w*u];const dt=T/n;
 for(let i=0;i<n;i++){const a=f(y),b=f(y.map((q,j)=>q+a[j]*dt/2)),c=f(y.map((q,j)=>q+b[j]*dt/2)),d=f(y.map((q,j)=>q+c[j]*dt));y=y.map((q,j)=>q+dt/6*(a[j]+2*b[j]+2*c[j]+d[j]))}
 return {S:o.S+Math.atan2(y[0],-y[1])*R,h:R-Math.hypot(y[0],y[1])}}
for(const [R,v] of [[60,[8,5]],[60,[-8,5]],[224,[0,9]],[900,[12,12]],[60000,[20,20]],[1e6,[-20,25]]]){
 const w=Math.sqrt(G/R),o={S:0,h:1.6,z:0,vs:v[0],vh:v[1],vz:0},T=1.1,q=ode({...o},T,w,R);
 const one=fly({...o},T,w,R); const many={...o};for(let i=0;i<200;i++)fly(many,T/200,w,R);
 ok(`R=${R} S one-step vs ODE`,one.S,q.S,1e-3);ok(`R=${R} h one-step vs ODE`,one.h,q.h,1e-3);ok(`R=${R} S 200 steps vs one`,many.S,one.S,1e-6);
}
{const R=60,w=Math.sqrt(G/R),o={S:0,h:1.5,z:0,vs:0,vh:0,vz:0};let t=0;while(o.h>0){fly(o,1e-5,w,R);t+=1e-5}ok('drop 1.5 m at 120 m ring',o.S,dropOffset(1.5,w,R),1e-3)}
ok('rpm for 1 g at 120 m',Math.sqrt(G/60)*30/Math.PI,3.861,.001);
ok('rpm for 1 g at 1.8 km (Stanford torus ~1)',Math.sqrt(G/900)*30/Math.PI,.997,.001);
ok('rpm for 1 g at 8 km (O\'Neill ~0.47)',Math.sqrt(G/4000)*30/Math.PI,.473,.001);
ok('300 m at 1 rpm is lunar g',(Math.PI/30)**2*150/G,.168,.001);
{const R=60,w=Math.sqrt(.17*G/R),h=1.6,o={S:0,h,z:0,vs:-w*(R-h),vh:0,vz:0};for(let i=0;i<5000;i++)fly(o,.01,w,R);ok('ball at minus rim speed hovers',o.h,h,1e-6);ok('...and laps the ring',o.S,-w*50*R,1e-6*R)}
{const R=60,w=Math.sqrt(.05*G/R);ok('running at rim speed is weightless',feltOnFloor(w,R,-w*R),0,1e-12)}
console.log(bad?`${bad} FAILED`:'all passed');process.exit(bad?1:0);
