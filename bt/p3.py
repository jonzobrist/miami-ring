import sys;sys.path.insert(0,'bt')
from ed import ed
ed('v3/boat.js',[
 ("float f=smoothstep(1.02-k*1.06,1.34-k*.72,n+.34*(1.-m)*(1.-lod)+.05),A=clamp(f*.92+k*k*.30,0.,.94)*vV","float f=smoothstep(1.0-k*.74,1.28-k*.60,n+.30*(1.-m)*(1.-lod)),A=clamp(f*(.45+.5*k)+k*k*.10,0.,.92)*vV"),
 ("amb(1.)*(1.25+uLit*1.3))+uBg*exp(-a*2.4)*uLit;","amb(1.)*(1.25+uLit*2.4))+uBg*exp(-a*3.4)*uLit*.8;"),
 ("amb(.6)*(1.25+uLit*1.5))+uBg*vB.w*uLit;","amb(.6)*(1.25+uLit*2.3))+uBg*vB.w*uLit;"),
 ("uBg: [1.5, .22, .80]","uBg: [.42, .07, .24]"),
 # far lights keep their total light instead of piling up
 ("vC*=clamp(iA.w*uPx/(1.6*w),.25,1.);","{float e=iA.w*uPx/(1.6*w);vC*=clamp(e*(.35+.65*e),.045,1.);}"),
 # a sheet of spray all along the wetted edge
 ("throwUp(150 * q, .95,","throwUp(230 * q, .95,"),
 ("mix(-3.4, .9, h(5 + sd)), sd * 1.08, .10, p.v * .52,","mix(-4.8, 1.3, h(5 + sd)), sd * 1.02, -.02, p.v * .55,"),
])
