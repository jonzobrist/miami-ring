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
