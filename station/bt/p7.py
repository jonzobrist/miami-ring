import sys;sys.path.insert(0,'bt')
from ed import ed
ed('v3/tours.js',[
 ("const SKY0 = 0;","const AUTO_MUSIC = false; // music stays off until someone presses Music or M; set true and the speedboat tour starts it by itself\nconst SKY0 = 0;"),
 ("init() { Music.start(); }, sky:","init() { if (AUTO_MUSIC) Music.start(); }, sky:"),
])
ed('v3/page.html',[("Race a speedboat to downtown at night, with music","Race a speedboat to downtown at night")])
