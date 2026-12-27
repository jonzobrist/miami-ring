// ---------- one day in a minute: a sun that crosses the sky, lamps that come on, and a street that runs fast ----------
let sunny = null; // a sky some tour is setting: { k: how much of it, o: the light itself }
const DAY = (() => {
  const H0 = 6, H1 = 24, DUR = 60, UP = 7.05, DOWN = 17.75, hour = t => mix(H0, H1, t / DUR), when = h => (h - H0) / (H1 - H0) * DUR, FAST = 8;
  const area = (a, b, t) => { const u = clamp((t - a) / (b - a), 0, 1); return (b - a) * (u ** 3 - u ** 4 / 2) + Math.max(0, t - b); }; // ground covered while easing from still to full speed
  const warp = t => calm ? t : t + (FAST - 1) * (area(.6, 3, t) - area(55.5, 59.4, t)), rate = t => calm ? 1 : 1 + (FAST - 1) * (ss(.6, 3, t) - ss(55.5, 59.4, t));
  const sun = h => { const a = (h - UP) / (DOWN - UP) * Math.PI, s = Math.sin(a), c = Math.cos(a); return norm([.10 - .30 * Math.max(s, 0) + .52 * ss(.6, 1, a / Math.PI), s * .92, c]); }; // up over the sea, down behind the city
  const lerp = (a, b, u) => a.map((v, i) => mix(v, b[i], u));
  function light(h) {
    const am = h < 12.4, L = sun(h), y = L[1], n = ss(-.05, -.25, y), d = (1 - n) * ss(.08, .42, y), s = 1 - n - d, on = ss(-.005, .10, y), moon = ss(-.26, -.42, y), E = LOOK, q = (k, a = s) => { const v = E[k]; return Array.isArray(v[0]) ? v[0].map((_, i) => v[0][i] * d + v[1][i] * a + v[2][i] * n) : v[0] * d + v[1] * a + v[2] * n; };
    const warm = lerp([1.20, .46, .20], lerp([1.62, 1.12, .70], E.uSunC[0], ss(.30, .70, y)), ss(.05, .34, y)).map(v => v * on), o = { L: y > -.255 ? L : E.L[2], uSunC: warm.map((v, i) => v + E.uSunC[2][i] * moon) };
    o.uLit = am ? ss(.05, -.16, y) : ss(.15, -.06, y); o.uLamp = am ? ss(.03, -.05, y) : ss(.05, -.05, y); o.uOcc = am ? mix(.10, .32, ss(H0, UP, h)) * ss(.12, -.02, y) : ss(.14, -.02, y) * .16 + .84 * ss(17.7, 20.6, h); o.uWet = am ? 0 : ss(17.3, 19.4, h);
    o.uDusk = s; o.uTint = 1.22 * d + s * (am ? .84 : .95) + .26 * n; o.uDim = mix(.30, 1, n); o.uCl = .68 * (1 - .75 * n) * (am ? 1 : ss(23, 20.5, h)); o.uCq = 5;
    const blend = (k, day, dawn) => lerp(lerp(day, am ? dawn : E[k][1], s / Math.max(s + d, 1e-3)), E[k][2], n); o.uTa = blend('uTa', [.62, .84, 1.05], [1.05, .56, .30]); o.uTb = blend('uTb', [.24, .54, 1.0], [.88, .34, .44]); o.uTc = blend('uTc', [.07, .27, .78], [.26, .20, .56]); o.uTg = blend('uTg', [.42, .42, .36], [1, .60, .26]); o.ray = q('ray').map(v => v * on * (am ? .55 : 1));
    if (am) { const u = s; o.uAirC = lerp(q('uAirC'), [.84, .50, .42], u * .75); o.uAirT = lerp(q('uAirT'), [.24, .24, .50], u * .75); o.uAmbU = lerp(q('uAmbU'), [.27, .23, .36], u * .7); }
    return { lk: [d, s, n], o, mood: n > .5 ? 'night' : s > .5 && !am ? 'sunset' : 'day' };
  }
  // the camera follows the sun round, from the beach up over the rooftops and back down to the neon: [seconds, map metre, metres inland, height, heading, tilt]
  const K = [[0, 2742, -56, 2.2, 1.36, .12], [6.5, 2743, -49, 3.6, 1.26, .14], [12, 2746, -36, 15.5, .86, .03], [16.5, 2752, -19, 22, .42, -.04], [21, 2760, 0, 21.5, .10, .02], [26, 2767, 10.5, 18.5, -.05, .09], [32, 2778, 16, 20, -.42, .12], [38.5, 2787, 17, 21.5, -1.02, .10], [42.5, 2790, 14, 20, -.84, .04], [47, 2795, 10.5, 13, -.34, .03], [51.5, 2804, 9.6, 7, -.06, .06], [56, 2811, 9.8, 5, 0, .12], [60, 2815, 9.8, 4.6, .02, .40]];
  const path = t => { let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], h = c[0] - b[0], u = clamp((t - b[0]) / h, 0, 1), u2 = u * u, u3 = u2 * u; return [1, 2, 3, 4, 5].map(n => { const m0 = i ? (c[n] - a[n]) / (c[0] - a[0]) * h : 0, m1 = i < K.length - 2 ? (d[n] - b[n]) / (d[0] - b[0]) * h : 0; return (2 * u3 - 3 * u2 + 1) * b[n] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[n] + (u3 - u2) * m1; }); };
  const STAND = [[0, 0], [12, 18], [30, 32], [44, 52]]; // for anyone who has asked for less movement: four still views instead
  function at(t) {
    const h = hour(t), g = light(h); st.lk = g.lk; sunny = { k: 1, o: g.o, hold: true }; // whoever takes over keeps this hour's sky until they pick a time of day
    if (st.mood !== g.mood) setMood(g.mood);
    let c = t; if (calm) for (const [a, b] of STAND) if (t >= a) c = b; const [m, d, y, yaw, pitch] = path(c); me.S = wrapTo(m - HEART, C); me.z = zOf(d); me.h = (y - 1.2) / (1 - 1.2 / R); me.yaw = yaw; me.pitch = pitch; felt = st.x ** 2 * (R - y) / R;
  }
  const clockAt = t => { const m = Math.round(hour(t) * 12) * 5, h = Math.floor(m / 60) % 24, q = m % 60; return h === 0 && q === 0 ? 'Midnight' : h === 12 && q === 0 ? 'Noon' : `${h % 12 || 12}:${String(q).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
  // head and tail lights drawn out into streaks, the way a long exposure sees them
  function trails(rb, f, cam) { if (!on() || !sunny || calm) return; const k = sunny.o.uLit * ss(1.5, 5, rate(tour.t)); if (k < .03) return;
    for (const t of traffic) { const x = wrapTo(t.S - cam.S, C); if (Math.abs(x) > 420 || Math.abs(t.z - cam.z) > 120) continue; const c = Math.cos(t.y), s = Math.sin(t.y), len = t.v * rate(tour.t) * .62, od = t.dir ? odAt(mapOf(t.S).m) : 0;
      for (const [a, b, h, col, L] of [[-2.25, -.62, .74, [1, .07, .05], len], [-2.25, .62, .74, [1, .07, .05], len], [2.1, -.58, .64, [1, .86, .60], len * .7], [2.1, .58, .64, [1, .86, .60], len * .7]]) {
        let P = null; for (let i = 0; i <= 5; i++) { const u = i / 5, r = a - L * u, S = t.S + c * r - s * b, z = (t.dir ? t.z + zOf(odAt(mapOf(S).m)) - zOf(od) : t.z + s * r) + c * b, p = f([S, h, z]), D = Math.hypot(...p), w = clamp(.085, D * .0014, D * .004), al = k * (1 - u) ** 1.3 * ss(1.5, 6, D); if (P) { const v = (q, y, a) => rb.push(q[0], q[1] + y, q[2], ...col, a), q = P[0]; for (const [g, m] of [[4.5, .13], [1, .92]]) { const W0 = P[1] * g, W1 = w * g, a0 = P[2] * m, a1 = al * m; v(q, W0, a0); v(q, -W0, a0); v(p, W1, a1); v(q, -W0, a0); v(p, -W1, a1); v(p, W1, a1); } } P = [p, w, al]; } } } }
  const on = () => touring() && tour.def.day;
  return { at, warp, rate, hour, when, light, path, sun, clockAt, trails, on, dur: DUR, K, go: { day: when(12.4), sunset: when(17.15), night: when(20.2) } };
})();
