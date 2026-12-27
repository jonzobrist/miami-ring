// ---------- balls ----------
const balls = []; let say0 = 0;
function say(t, ms = 6500) { setText('say', t); $('say').classList.add('on'); say0 = performance.now() + ms; }
function launch(vs, vh, vz, drop) {
  if (st.view === 'out') return say('Go inside to throw things.'); if (balls.length > 5) balls.shift();
  const h = me.h + (drop ? 1.66 : 1.55), f = drop ? .7 : .45, z = me.z + Math.sin(me.yaw) * f, S = me.S + Math.cos(me.yaw) * f * R / Math.max(R - me.h, 1);
  const o = { S, h, z, vs: vs + me.vs, vh: vh + me.vh, vz: vz + me.vz, t: 0, live: true, n: 0, tr: [[S, h, z]], S0: S, drop }; balls.push(o);
  // the path instinct expects: the same throw under steady, straight-down gravity
  const g = w * w * R, gh = []; if (g > .01) { let t = 0; const dt = .01, rho = R - h; let x = 0, y = 0; while (t < 60) { x = o.vs * t; y = o.vh * t - g * t * t / 2; const r = Math.hypot(x, y - rho); if (r > R) break; gh.push([S + Math.atan2(x, rho - y) * R, R - r, z + o.vz * t]); t += dt; } o.gS = S + Math.atan2(x, rho - y) * R; o.gz = z + o.vz * t; } o.gh = gh;
}
function throwBall() { const v = st.throwV, c = Math.cos(me.pitch); launch(v * c * Math.cos(me.yaw), v * Math.sin(me.pitch), v * c * Math.sin(me.yaw)); }
const dropBall = () => launch(0, 0, 0, true);
function stepBall(o, dt) {
  if (!o.live) return; o.t += dt; const n = Math.max(1, Math.ceil(dt / .004)), d = dt / n;
  for (let i = 0; i < n; i++) {
    fly(o, d, w, R);
    if (o.h < .16) {
      if (!o.n++) { const k = o.S - o.gS, a = Math.abs(k); if (o.gS !== undefined) say(`${o.drop ? 'Dropped ball' : 'Ball'} landed ${dist(a)} ${k > 0 ? 'spinward' : 'anti-spinward'} of where instinct says, after ${num(o.t, 1)} s.`, 9000); }
      o.h = .16; const vh = o.vh; o.vh = Math.abs(vh) * .55; o.vs *= .8; o.vz *= .8; if (Math.abs(vh) < .5) { o.vh = 0; o.vs *= .9; o.vz *= .9; o.h = .1601; if (Math.hypot(o.vs, o.vz) < .15) { o.live = false; break; } }
    }
    const top = roofAt(o.z) - .2; if (o.h > top && o.h < dm.H * 1.2) { o.h = top; o.vh = -Math.abs(o.vh) * .5; }
    if (Math.abs(o.z) > dm.W / 2 - .3) { o.z = Math.sign(o.z) * (dm.W / 2 - .3); o.vz *= -.5; }
  }
  const p = o.tr[o.tr.length - 1], gap = Math.max(.12, o.t * .02); if (Math.hypot(o.S - p[0], o.h - p[1], o.z - p[2]) > gap && o.tr.length < 1500) o.tr.push([o.S, o.h, o.z]); if (o.t > 180) o.live = false;
}

