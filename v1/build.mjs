import fs from 'fs';const r=f=>fs.readFileSync(f,'utf8').trimEnd();
let p=r('page.html');for(const [k,f] of [['PHYS','phys.js'],['SHADERS','shaders.js'],['ENGINE','engine.js'],['MAIN','main.js']])p=p.replace('//@'+k,()=>r(f));
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',p+'\n');console.log('built',p.length);
