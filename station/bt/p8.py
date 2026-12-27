import sys;sys.path.insert(0,'bt')
from ed import ed
ed('v3/music.js',[
 ("stepN = Math.max(0, Math.ceil(t / S16 - 1e-6)); next = ac.currentTime + .06 + stepN * S16 - t; zero = ac.currentTime + .06 - t;","const lag = Math.min(.2, ac.outputLatency || ac.baseLatency || 0); zero = ac.currentTime - t; stepN = Math.max(0, Math.ceil((t + lag + .012) / S16)); next = zero + stepN * S16 - lag;"),
])
