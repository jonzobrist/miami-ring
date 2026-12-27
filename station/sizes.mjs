import fs from 'fs';const j=[];
for(const [n,D,g] of [['120',120,1],['450',450,1],['1800',1800,1],['8k',8000,1],['120k',120000,1],['2000k',2e6,1]])j.push({out:`f${n}.jpg`,js:`document.body.classList.add('bare');ring.setView('foot',true);ring.resize(${D});ring.me.S=ring.home.go;ring.me.z=ring.pathZ(ring.me.S);ring.me.yaw=.12;ring.me.pitch=.16;return [ring.facts.nB,ring.facts.nTN,ring.facts.nTF,ring.facts.avg]`,wait:900,size:[1280,720]});
fs.writeFileSync('j2.json',JSON.stringify(j));
