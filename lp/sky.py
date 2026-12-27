p='v3/tours.js';s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r("leap: { D: 450, g: 1, mood: 'sunset', dur: 66","leap: { D: 450, g: 1, mood: 'day', dur: 66")
r("feel(t) { const e = .04,","sky: -2.78 - (S0 + q.S) / R - w * t2, feel(t) { const e = .04,")
r("    at(t) { // look out, look down","    sky(t) { return this.p.sky + w * t; }, // you leave the turning city, so the stars and Earth hold still\n    at(t) { // look out, look down")
r("  if (!st.still) spin = ((spin + w * d) % TAU + TAU) % TAU;","  if (T.def.sky || !st.still) spin = ((T.def.sky ? T.def.sky(t) : spin + w * d) % TAU + TAU) % TAU;")
open(p,'w').write(s)
