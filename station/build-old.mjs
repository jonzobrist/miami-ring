import fs from 'fs';const r=f=>{const p='v2-player/'+f;return fs.existsSync(p)?fs.readFileSync(p,'utf8').trimEnd():''},test=process.argv[2]==='test',out=test?'dist/old-test.html':'dist/old.html';
let p=r('page.html');for(const [k,f] of [['MAP','map.b64'],['PHYS','phys.js'],['SHADERS','shaders.js'],['ENGINE','engine.js'],['MUSIC','music.js'],['MAIN','main.js'],['FRAME','frame.js'],['TOURS','tours.js']])p=p.replace('//@'+k,()=>r(f));
p=p.replace('//@HOOKS\n',test?'Object.assign(window,{T:{gl,cv,PR,FB:()=>FB,mapOf,dOf,zOf,odAt,bAt,roadIn,shore,dry,placeName,draw,orb,goTo,launch,traffic:()=>traffic,gen:()=>gen,GRP,BLD,ROAD,SIGN,Music,look,plants,PV,PATH,odRange,key,stepMe,camera,TOURS,seek,wind,playPause,mode,setRing,time:()=>time,dm:()=>dm,roofAt,MAP}});\n':'');
if(/\/\/@[A-Z]+/.test(p.replace(/\/\/@HOOKS/,'')))throw new Error('placeholder left');
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync(out,p+'\n');console.log('built',out,p.length);
