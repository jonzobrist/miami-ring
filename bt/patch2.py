def ed(p,L):
    t=open(p).read()
    for a,b in L:
        assert t.count(a)==1,(p,t.count(a),a[:120]); t=t.replace(a,b)
    open(p,'w').write(t)
ed('v3/music.js',[
 ("zero = null, mine = false;","zero = null, mine = false, held = false;"),
 ("const cue = t => { fresh();","const cue = t => { held = false; fresh();"),
 ("const hush = () => { if (zero === null) return; zero = null;","const hush = () => { if (held) return; held = true; zero = null;"),
 ("done = () => { if (mine && pressed()) $('music').click(); mine = false; };","done = () => { if (pressed()) { if (mine) $('music').click(); else if (held) { fresh(); held = false; play(true); } } mine = false; };\n  const play = v => { on = v; zero = null; held = false; if (!v) mine = false; if (v && !ac) build(); if (!ac) return; clearInterval(timer); const n = ac.currentTime; out.gain.cancelScheduledValues(n); out.gain.setValueAtTime(out.gain.value, n); if (v) { ac.resume?.(); next = n + .08; out.gain.linearRampToValueAtTime(.62, n + .25); pump(); timer = setInterval(pump, 70); } else { out.gain.linearRampToValueAtTime(0, n + .5); setTimeout(() => { if (!on) ac.suspend?.(); }, 700); } };"),
 ("play(v) { on = v; zero = null; if (!v) mine = false; if (v && !ac) build(); if (!ac) return; clearInterval(timer); const n = ac.currentTime; out.gain.cancelScheduledValues(n); out.gain.setValueAtTime(out.gain.value, n); if (v) { ac.resume?.(); next = n + .08; out.gain.linearRampToValueAtTime(.62, n + .25); pump(); timer = setInterval(pump, 70); } else { out.gain.linearRampToValueAtTime(0, n + .5); setTimeout(() => { if (!on) ac.suspend?.(); }, 700); } }, get state() { return { on, step: stepN, ac: ac?.state }; }","play, get state() { return { on, step: stepN, ac: ac?.state, held, mine, t: zero === null || !ac ? null : ac.currentTime - zero }; }"),
 (" get off() { return zero === null ? null : ac.currentTime - zero; },",""),
 ("document.addEventListener('visibilitychange', () => { if (document.hidden && $('music').getAttribute('aria-pressed') === 'true') $('music').click(); });","let backOn = false; document.addEventListener('visibilitychange', () => { const p = $('music').getAttribute('aria-pressed') === 'true'; if (document.hidden) { backOn = p && Music.state.mine; if (p) $('music').click(); } else if (backOn && !p && car.boat) { backOn = false; Music.start(); } });"),
])
ed('v3/main.js',[
 ("  if (D !== st.D) GATE.clear();","  if (car.boat) setView('foot', true); if (D !== st.D) GATE.clear();"),
])
ed('v3/tours.js',[
 ("  arch: { D: 120000,","""  boat: { D: 150000, g: 1, mood: 'night', music: true, dur: BOAT.dur, end: touch ? 'End of the tour. The boat is yours. Use the pad to drive it.' : 'End of the tour. The boat is yours: W and S for the throttle, A and D to steer.',
    init() { Music.start(); }, sky: t => SKY0 + w * t, at: BOAT.at,
    caps() { const b = BOAT.bar, p = BOAT.run(0), q = BOAT.run(b(14)), g = (w * R + q.v * Math.cos(q.hd)) ** 2 / R / G, km = Math.hypot(p.S + HEART - 2300, dOf(p.z) - 5900) / 1000; return [[.3, `Night on Biscayne Bay, just off Miami Beach. Downtown is ${num(km, 1)} km ahead.`, 6.6], [b(4) + .1, 'Throttles open.', 3], [b(8), `100 mph, straight up the ship channel to downtown.`, 6], [b(12) + .4, 'On the right, the MacArthur Causeway. Star Island is just behind it.', 6.6], [b(16) + .4, `The channel runs across the ring, not round it, so even at this speed you weigh ${num(g, 2)} g.`, 7.4], [b(20) + .4, 'The spin holds the bay down just as it holds you, so the water stays put.', 6.6], [b(24) + 1.4, 'Off another boat’s wake, and weightless for a second.', 4], [b(26) + .6, 'The Port of Miami, with cruise ships in for the night.', 6], [b(32) + .4, 'Downtown, dead ahead. The towers stand where the real ones do. The neon is ours.', 7.6], [b(41) + .3, 'Ease off, and let the wake go by.', 5], [b(45), 'On both sides, the rest of the city climbs away into the sky.', 7]]; } },
  arch: { D: 120000,"""),
 ("const BALLK = ","const SKY0 = 0; // where the stars and Earth stand as the speedboat sets off\nconst BALLK = "),
 ("show(clamp(T.t + dt * k, 0, T.dur));\n","show(clamp(T.t + dt * k, 0, T.dur)); if (T.def.music) Music.follow(T.t, T.mode === 'play' && !T.scrub);\n"),
 ("  if (!tour) return; if (st.view === 'foot' && !me.air) me.h = 0;","  if (!tour) return; if (car.boat && tour.mode !== 'live') Music.follow(tour.t, true); if (st.view === 'foot' && !me.air) me.h = 0;"),
])
ed('v3/page.html',[
 ('<button type="button" data-t="arch">','<button type="button" data-t="boat">Race a speedboat to downtown at night, with music</button><button type="button" data-t="arch">'),
])
