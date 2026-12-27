// headless Chrome over CDP: node shot.mjs out.png WxH "js to run" [waitMs] ...
import {spawn} from 'child_process';import fs from 'fs';import os from 'os';import path from 'path';
const dir=fs.mkdtempSync(path.join(process.cwd(),'prof-'));
const ch=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--hide-scrollbars','--no-first-run','--disable-features=IsolateSandboxedIframes','--autoplay-policy=no-user-gesture-required','about:blank'],{stdio:['ignore','ignore','pipe']});
const url=await new Promise(r=>{let b='';ch.stderr.on('data',d=>{b+=d;const m=b.match(/ws:\/\/\S+/);if(m)r(m[0])})});
const port=new URL(url).port,tabs=await (await fetch(`http://127.0.0.1:${port}/json`)).json(),ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const wait=new Map(),logs=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){wait.get(m.id)?.(m);wait.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')logs.push('EXC '+(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text).slice(0,900));else if(m.method==='Runtime.consoleAPICalled')logs.push(m.params.type+' '+m.params.args.map(a=>a.value??a.description).join(' ').slice(0,400));else if(m.method==='Log.entryAdded')logs.push('LOG '+m.params.entry.text.slice(0,400))};
const send=(method,params={})=>new Promise(r=>{wait.set(++id,r);ws.send(JSON.stringify({id,method,params}))}),sleep=t=>new Promise(r=>setTimeout(r,t));
await send('Runtime.enable');await send('Log.enable');await send('Page.enable');await send('Page.bringToFront');await send('Emulation.setFocusEmulationEnabled',{enabled:true});
let j_dpr=1;const size=async(w,h,m)=>send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:j_dpr,mobile:!!m});

const nav=async u=>{await send('Page.navigate',{url:u.startsWith('/')?'file://'+u:u});await sleep(3400)};
let ctx;const ev=async(js)=>{const r=await send('Runtime.evaluate',{expression:`(async()=>{${js}})()`,awaitPromise:true,returnByValue:true,...(ctx?{contextId:ctx}:{})});if(r.result?.exceptionDetails)throw new Error(r.result.exceptionDetails.exception?.description||'eval');return r.result.result.value};
const mouse=(type,x,y,o={})=>send('Input.dispatchMouseEvent',{type,x,y,...o});
const click=async(x,y)=>{await mouse('mouseMoved',x,y);await mouse('mousePressed',x,y,{button:'left',clickCount:1});await mouse('mouseReleased',x,y,{button:'left',clickCount:1});await sleep(250)};
const KC={Escape:27,Space:32};const keyDown=(code,key=code)=>send('Input.dispatchKeyEvent',{type:'keyDown',code,key,windowsVirtualKeyCode:KC[code]||key.toUpperCase().charCodeAt(0)}),keyUp=(code,key=code)=>send('Input.dispatchKeyEvent',{type:'keyUp',code,key,windowsVirtualKeyCode:KC[code]||key.toUpperCase().charCodeAt(0)});
const press=async(c,k)=>{await keyDown(c,k);await keyUp(c,k);await sleep(120)};
const snapTo=async f=>{const s=await send('Page.captureScreenshot',{format:'jpeg',quality:86});fs.writeFileSync(f,Buffer.from(s.result.data,'base64'))};
const done=async()=>{console.log(logs.length?[...new Set(logs)].slice(0,8).join('\n'):'no console output');ws.close();const gone=new Promise(r=>ch.once('exit',r));ch.kill();await gone;try{fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}process.exit(0)};

await size(1280,800);
const mode=process.argv[2],here=path.resolve('dist/test.html');
if(mode==='direct')await nav(here);
else{ // a frame like an artifact viewer's, with or without permission to capture the mouse
 fs.writeFileSync('frame-'+mode+'.html',`<body style="margin:0"><iframe style="border:0;width:100vw;height:100vh" sandbox="allow-scripts${mode==='locked'?' allow-pointer-lock':''}" allow="fullscreen" src="dist/test.html"></iframe>`);
 const cs=[];const old=ws.onmessage;ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.executionContextCreated')cs.push(m.params.context);old(e)};
 await nav(path.resolve('frame-'+mode+'.html'));for(const c of cs.reverse()){ctx=c.id;try{if(await ev('return !!window.ring'))break}catch{}}
}
const o={mode};await ev('window.lk=[];document.addEventListener("pointerlockerror",()=>lk.push("error event"));const c=document.getElementById("c"),q=c.requestPointerLock.bind(c);c.requestPointerLock=()=>{const p=q();p&&p.catch(e=>lk.push(e.name+": "+e.message));return p}');const S=()=>ev('return {held:ring.held,yaw:+ring.me.yaw.toFixed(3),pitch:+ring.me.pitch.toFixed(3),help:document.getElementById("help").textContent,balls:ring.balls.length,cur:getComputedStyle(document.getElementById("c")).cursor,dot:!document.getElementById("dot").hidden}');
o.before=await S();await click(500,250);await sleep(400);o.clicked=await S();
const y0=(await S()).yaw,p0=(await S()).pitch;for(let i=1;i<=10;i++)await mouse('mouseMoved',500+i*12,250);await sleep(150);const a=await S();for(let i=1;i<=6;i++)await mouse('mouseMoved',620,250-i*12);await sleep(150);const b=await S();
o.right120px=+(a.yaw-y0).toFixed(3);o.up72px=+(b.pitch-p0).toFixed(3);
await click(620,180);o.clickThrows=(await S()).balls;
await keyDown('KeyW','w');await sleep(500);await keyUp('KeyW','w');o.walked=await ev('return +Math.hypot(ring.me.vs,ring.me.vz).toFixed(2)');
if(mode==='refused'){const y=(await S()).yaw;await mouse('mouseMoved',1262,180);await sleep(700);const z=(await S()).yaw;await mouse('mouseMoved',640,180);await sleep(100);const q=(await S()).yaw;await sleep(400);o.edgeKeepsTurning=[+(z-y).toFixed(2),'stops',Math.abs((await S()).yaw-q)<.01]}
await press('Escape','Escape');await sleep(200);if((await S()).held==='lock')await ev('document.exitPointerLock()');await sleep(200);o.afterEsc=(await S()).held;
await click(500,250);await sleep(300);const h1=(await S()).held;await sleep(1500);o.regrab=[h1,(await S()).held];await ev('document.exitPointerLock()');await press('Escape','Escape');await sleep(200);
// a tour, by its real buttons
await ev('document.getElementById("more").click();document.querySelector("#tries [data-t=cruise]").click()');await sleep(1500);
const at=async id=>{const r=await ev(`const r=document.getElementById("${id}").getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]`);return r},T=()=>ev('const t=ring.tour;return t?[t.mode,t.k,+t.t.toFixed(1),document.getElementById("tTime").textContent,document.getElementById("tPlay").getAttribute("aria-label")]:null');
o.tour=[await T()];await click(...await at('tFf'));await click(...await at('tFf'));await sleep(1000);o.tour.push(await T());await click(...await at('tRew'));await sleep(600);o.tour.push(await T());
await click(...await at('tPlay'));o.tour.push(await T());await click(...await at('tPlay'));await sleep(300);o.tour.push(await T());
{const r=await ev('const r=document.getElementById("tSeek").getBoundingClientRect();return [r.left,r.top+r.height/2,r.width]');await click(r[0]+r[2]*.5,r[1]);o.scrubHalf=await T()}
await press('KeyL','l');o.keyL=(await T()).slice(0,2);await press('KeyJ','j');o.keyJ=(await T()).slice(0,2);await press('KeyK','k');o.keyK=(await T())[0];await press('KeyK','k');o.paused=(await T())[0]==='pause'||await T();
await click(500,250);await sleep(400);const L0=await ev('return ring.car.look');await mouse('mouseMoved',560,250);await sleep(100);await mouse('mouseMoved',620,250);await sleep(150);o.lookWhilePaused=+((await ev('return ring.car.look'))-L0).toFixed(3);o.stillPaused=(await T())?.[0];await click(620,250);await sleep(200);o.clickToggles=(await T())?.[0];
await snapTo('play-'+mode+'.jpg');
await keyDown('KeyW','w');await sleep(400);await keyUp('KeyW','w');o.takeOver=await ev('return [ring.tour===null,document.getElementById("player").hidden,ring.st.view,+ring.car.v.toFixed(1),ring.car.cruise]');
o.lock=await ev('return lk');console.log(JSON.stringify(o,null,0));await done();
