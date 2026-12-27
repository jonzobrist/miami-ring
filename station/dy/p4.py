import sys;sys.path.insert(0,'bt')
from ed import ed
ed('v3/main.js',[
 ("  if (sunny) for (const n in sunny.o) o[n] = Array.isArray","  if (sunny) for (const n in sunny.o) o[n] = n === 'uCq' ? sunny.o[n] : Array.isArray"),
 ("if (sunny && (sunny.k -= dt / 1.8) <= 0) sunny = null;","if (sunny && !sunny.hold && (sunny.k -= dt / 1.8) <= 0) sunny = null;"),
 ("function step(dt) { { const g","function step(dt) { if (!sunny?.hold) { const g"),
 ("DAY.on() ? seek(DAY.go[v]) : setMood(v); // while the day tour runs, these jump to that time of its day","DAY.on() ? seek(DAY.go[v]) : (sunny && (sunny.hold = false), setMood(v)); // while the day tour runs, these jump to that time of its day"),
])
ed('v3/tours.js',[("balls.length = 0; me.S = 0;","balls.length = 0; sunny = null; me.S = 0;")])
ed('v3/day.js',[
 (" - .34 * ss(22, 23.6, h);",";"),
 ("o.uCl = .80 * (1 - .75 * n);","o.uCl = .68 * (1 - .75 * n) * (am ? 1 : ss(23, 20.5, h));"),
 ("sunny = { k: 1, o: g.o };","sunny = { k: 1, o: g.o, hold: true }; // whoever takes over keeps this hour's sky until they pick a time of day\n   "),
])
ed('v3/page.html',[("Nine guided tours play, pause and rewind.","Ten guided tours, one a whole day in a minute, play, pause and rewind."),
 (", with optional synth music.",", with optional music."),
 ("So is the sunset, which is painted on the roof glass.","So are the sunset and the day tour’s sky, which are painted on the roof glass.")])
import re
t=open('v3/page.html').read();s=re.search(r'claude:search" content="([^"]*)"',t).group(1);print(len(s))
