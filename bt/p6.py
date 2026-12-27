import sys;sys.path.insert(0,'bt')
from ed import ed
ed('edit_shaders3.py',[
 ("lamp*on*(tower?1.9:1.1)+em*uLit*1.3","lamp*on*(tower?.62:.5)+em*uLit*1.6"),
 ("acc/=ws;","acc/=ws;acc.rgb=max(mix(vec3(dot(acc.rgb,vec3(.3,.5,.2))),acc.rgb,1.45),0.);"),
])
ed('v3/boat.js',[("[34, 30, 14.5], 64]","[30, 42, 15], 64]")])
