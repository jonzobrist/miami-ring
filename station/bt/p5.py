import sys;sys.path.insert(0,'bt')
from ed import ed
ed('edit_shaders3.py',[
 ("acc.rgb*1.7,uRfK);","acc.rgb*2.1/(1.+1.5*max(acc.r,max(acc.g,acc.b))),uRfK);"),
 ("r(\"calm=d>0.?.45","r(\"if(uMir>.5)col*=exp(-y*.045);\",\"if(uMir>1.5)col=col*1.15+lamp*on*(tower?1.9:1.1)+em*uLit*1.3;else if(uMir>.5)col*=exp(-y*.045);\")\nr(\"calm=d>0.?.45"),
])
ed('v3/_f2.js',[("const e = { uMir: 1, uEnvK: 0,","const e = { uMir: 2, uEnvK: 0,")])
ed('v3/boat.js',[
 (".03, [1, .95, .85], .9); if (!p.air)",".02, [1, .95, .85], .55); if (!p.air)"),
 ("  const LEFT = d =>","""  for (let m = 1980; m < 3000; m += 42) for (let d = 5100; d < 6050; d += 6) if (shore(m, d) < 0 && shore(m, d + 6) >= 0) { if (roadIn(m, d) < -20) LAMPS.push([m, d + 9, 6.2, .62, m % 126 ? [1, .74, .42] : [.95, .30, .62]]); break; } // the bayfront walk, below downtown
  const LEFT = d =>"""),
 ("[-13, -6, 2.0], [60, 4, 14], [-10, -9, 1.7], [24, 40, 21], 70]","[-13, -6, 2.0], [60, 4, 13], [-11, -9.5, 1.8], [34, 30, 14.5], 64]"),
])
