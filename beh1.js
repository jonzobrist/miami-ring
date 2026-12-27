const {st,me,car,balls,resize,setView,TRY}=ring,o={},S=(t,f)=>{for(let i=0;i<t*100;i++){ring.step(.01);if(f&&f(i/100))return i/100}return t},K=T.key,rst=()=>{for(const k in K)K[k]=false;setView('foot',true);me.air=false;me.h=me.vs=me.vh=me.vz=0;st.x=1;resize(450);me.S=0;me.z=T.zOf(T.PATH);me.yaw=0;me.pitch=0};
rst();K.KeyW=true;S(3);o.walk3s=+me.S.toFixed(2);rst();
let top=0,s0;dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));S(1.2,()=>{top=Math.max(top,me.h);return 0});o.jump1g=+top.toFixed(2);rst();
st.x=Math.sqrt(.1654);resize(450);top=0;dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));S(5,()=>{top=Math.max(top,me.h);return 0});o.jumpMoon=+top.toFixed(2);rst();
document.getElementById('drop').click();const b=balls[0];S(2,()=>b.n>0);o.drop=[+((b.S-b.S0)*100).toFixed(1),document.getElementById('fDrop').textContent];rst();
me.yaw=-Math.PI/2;K.KeyW=true;S(14);{const q=T.mapOf(me.S);o.hotelStops={d:+T.dOf(me.z).toFixed(1),inside:!!T.bAt(q.m,T.dOf(me.z),0)}}rst();
const w0=ring.facts.w;resize(900,true);o.holdRpm=+(ring.facts.w/w0).toFixed(4);resize(60000,true);o.spinCap=+(st.x**2).toFixed(2);rst();
setView('lift',true);S(27);o.hub=[+(me.h/ring.facts.R).toFixed(3),+ring.facts.felt.toFixed(3)];setView('lift',true);S(27);o.liftDown=+me.h.toFixed(2);rst();
o.corner=[120,1800,8000,120000,2e6,300,450].map(D=>{resize(D);const q=T.mapOf(me.S);return [+(q.m-2920).toFixed(2),+T.dOf(me.z).toFixed(2)]});
rst();me.S=300;resize(1800);resize(8000);resize(1800);o.keepS=+(T.mapOf(me.S).m).toFixed(1);rst();
resize(120);st.x=Math.sqrt(.05);resize(120);me.S=-8;me.yaw=Math.PI;K.KeyW=K.ShiftLeft=true;o.runZeroG=+S(20,()=>ring.facts.felt<.003).toFixed(1);rst();
resize(120);st.x=Math.sqrt(.168);resize(120);me.S=-8;T.launch(-ring.facts.w*(60-1.55),0,0);const c=balls[0];let lo=9,hi=0;S(40,()=>{lo=Math.min(lo,c.h);hi=Math.max(hi,c.h);return 0});o.orbit=[+lo.toFixed(2),+hi.toFixed(2),c.n];rst();return o
