import fs from 'fs';const h=fs.readFileSync('dist/index.html','utf8');const a=h.indexOf('const Phys = '),b=h.indexOf('// ---------- shaders');fs.writeFileSync('dist-phys.js',h.slice(a,b));
