// Pick the actual ribbon in camera space. The saved launch stays independent
// of the moving ball, including after a bounce, a lap or a change of view.
const Throws = (() => {
  const lab = $('lab'), note = $('traceNote'), ink = $('traceInk'), arc = $('arc');
  const components = ['vs', 'vh', 'vz'], radial = o => R - o.h;
  const tangent = o => w * radial(o) + o.vs;
  const fall = o => tangent(o) ** 2 / radial(o);
  const eligible = o => o && (!touring() || tour.id === 'orbit') && !tween && st.view !== 'out' && !DOCK.on() &&
    o.start.h >= .16 && o.start.h <= roofAt(o.start.z) - .2 && Math.abs(o.start.z) <= dm.W / 2 - .3;
  let left = false, screen, selected, original, shot, space, flight, base, map, drag, playing, elapsed, slowMotion;
  // Each trail sample carries its time and the last collision, if any.
  // Re-evaluate free flight at the selected time instead of averaging speeds.
  let marker, newest, pinned = false, expires = 0, leg, picked;
  const isPinned = o => pinned && marker?.ball === o;

  // Measure to the nearest segment of the pink path in 3D. Using ring
  // coordinates transformed about the player also handles the seam and hub.
  function lifetime(o) {
    const outside = st.view === 'out', eye = outside ? camera(0) : me;
    const S = outside ? (orb.az - spin) * R : eye.S, pos = [0, eye.h, eye.z];
    const first = o.tr[0];
    let a = toCam(first[0], first[1], first[2], S, pos), seconds = 60;
    if (dot(a, a) < 100) return 300;
    for (let i = 1; i <= o.tr.length; i++) {
      const p = o.tr[i], b = p ? toCam(p[0], p[1], p[2], S, pos) : toCam(o.S, o.h, o.z, S, pos);
      const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2];
      const u = clamp(-(a[0] * x + a[1] * y + a[2] * z) / (x * x + y * y + z * z || 1), 0, 1);
      const d2 = (a[0] + u * x) ** 2 + (a[1] + u * y) ** 2 + (a[2] + u * z) ** 2;
      if (d2 < 100) return 300;
      if (d2 <= 900) seconds = 180;
      a = b;
    }
    return seconds;
  }
  // Spend a fraction of the lifetime each step. Crossing a distance boundary
  // changes the rate without making a trail jump in brightness or reappear.
  function age(o, dt) {
    if (o.trailAge >= 1 || (!sim && isPinned(o))) return;
    o.trailAge += dt / lifetime(o);
    if (o.trailAge >= 1 - 1e-10) {
      o.trailAge = 1;
      // Keep the launch for P. Recorded tours share the samples across frames.
      if (!sim) { o.tr = []; o.gh = []; }
    }
  }
  const opacity = o => 1 - ss(.15, 1, o.trailAge);

  const origin = (ball, leg) => {
    if (!leg) return { ...ball.start };
    const { ds, t, ...state } = leg;
    return { ...state, S: ball.start.S + ds };
  };
  const numbers = q => '(' + num(w * radial(q), 2) + (q.vs < 0 ? ' − ' : ' + ') +
    num(Math.abs(q.vs), 2) + ')² / ' + num(radial(q), 2);
  const acceleration = q => num(fall(q) / G, 3) + ' g';
  function reveal() {
    expires = performance.now() + 5000;
    note.classList.remove('fading'); ink.classList.remove('fading');
  }
  function pinPoint(on) {
    pinned = on;
    for (const id of ['tracePin', 'labPin']) {
      $(id).setAttribute('aria-pressed', on);
      $(id).title = on ? 'Unpin formula' : 'Pin formula to trail';
    }
    reveal();
  }
  function mark(ball, leg, t, auto = false) {
    const q = fly(origin(ball, leg), t, w, R);
    marker = { ball, leg, t, auto, ds: q.S - ball.start.S, h: q.h, z: q.z };
    setText('traceNumbers', numbers(q));
    setText('traceValue', acceleration(q) + ' · ' + num(t + (leg?.t || 0), 2) + ' s · ' + dist(q.h) + ' high');
    reveal();
  }
  $('tracePin').onclick = () => pinPoint(!pinned);
  $('labPin').onclick = () => {
    playing = false; scrub(elapsed);
    picked = elapsed;
    pinPoint(!pinned);
  };
  function project(Sc, ey, [right, up, back], tx, ty) {
    const last = balls.findLast(eligible);
    if (marker && !balls.includes(marker.ball)) { marker = null; pinPoint(false); }
    if (!last) {
      note.hidden = true; ink.setAttribute('hidden', '');
      screen = null; newest = null; return;
    }
    const W = view.clientWidth, H = view.clientHeight;
    screen = p => {
      const q = toCam(p[0], p[1], p[2], Sc, ey), z = -dot(back, q);
      return z > .05 ? [(1 + dot(right, q) / (tx * z)) * W / 2, (1 - dot(up, q) / (ty * z)) * H / 2, z] : null;
    };
    if (touring() || document.body.classList.contains('bare')) {
      note.hidden = true; ink.setAttribute('hidden', ''); return;
    }
    if (!marker || (last !== newest && !pinned)) mark(last, null, 0, true);
    newest = last;
    if (marker.ball.trailAge >= 1) {
      note.hidden = true; ink.setAttribute('hidden', ''); return;
    }
    // Follow a short stretch of a fresh throw before settling on a point.
    if (!pinned && marker.auto && marker.ball === last && !last.leg && marker.t < .3 && last.t > marker.t)
      mark(last, null, Math.min(last.t, .3), true);
    const now = performance.now();
    if (!pinned && note.contains(document.activeElement) && document.activeElement.matches(':focus-visible')) reveal();
    if (!pinned && now >= expires) {
      if (note.hidden) return;
      note.classList.add('fading'); ink.classList.add('fading');
      if (calm || now >= expires + 600) { note.hidden = true; ink.setAttribute('hidden', ''); return; }
    }
    const p = screen([marker.ball.start.S + marker.ds, marker.h, marker.z]);
    const anchor = p && p[0] > 0 && p[0] < W && p[1] > 0 && p[1] < H ? p : null;
    note.hidden = false;
    setText('traceCue', held ? 'P · Explore throw' : anchor ? (touch ? 'Tap path to explore' : 'Click path to explore') : 'Explore throw');
    const a = note.offsetWidth, b = note.offsetHeight;
    const [x, y] = anchor || [W, H / 2];
    // Leave a little room around the crosshair so the label doesn't flip
    // sides each time a throw crosses the middle of the screen.
    if (Math.abs(x - W / 2) > 20) left = x > W / 2;
    const bottom = Math.max(8, H - b - (W <= 640 ? 88 : 122));
    const Y = W <= 640 ? Math.min(bottom, 128) : clamp(y - b - 42, Math.min(bottom, 76), bottom);
    const minX = !$('pad').hidden && Y + b > H - 162 ? 138 : 8;
    const X = clamp(left ? x - a - 60 : x + 60, minX, W - a - 8);
    note.style.transform = 'translate(' + Math.round(X) + 'px,' + Math.round(Y) + 'px)';
    ink.toggleAttribute('hidden', !anchor);
    if (anchor) {
      const end = X + (x < X + a / 2 ? 14 : a - 14);
      $('pin').setAttribute('cx', x); $('pin').setAttribute('cy', y);
      $('leader').setAttribute('d', 'M' + x + ' ' + y + ' L' + end + ' ' + (Y + b - 3));
    }
  }
  function pick(e) {
    if (!screen) return false;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = e.pointerType === 'mouse' ? 10 : 20, match;
    for (const o of balls.slice().reverse()) {
      if (!eligible(o) || o.trailAge >= 1) continue;
      let a, prev;
      for (const p of [...o.tr, [o.S, o.h, o.z, o.t, o.leg]]) {
        const b = screen(p);
        if (a && b) {
          const dx = b[0] - a[0], dy = b[1] - a[1];
          const u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
          const d = Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy);
          if (d < best) {
            // Undo perspective before interpolating the trail timestamps.
            const f = u * a[2] / mix(b[2], a[2], u), t = mix(prev[3], p[3], f);
            const leg = p[4] && t >= p[4].t ? p[4] : prev[4];
            best = d; match = { o, leg, t: t - (leg?.t || 0) };
          }
        }
        a = b; prev = p;
      }
    }
    if (match) open(match.o, match.leg, match.t);
    return !!match;
  }

  // Same free flight as the game. Stop the lesson at the first contact
  // because a reflected ball has a different starting velocity.
  function forecast(o, horizon = 12) {
    const contact = q => q.h <= .16 ? 'Floor' : q.h >= roofAt(q.z) - .2 ? 'Roof' :
      Math.abs(q.z) >= dm.W / 2 - .3 ? 'Side wall' : '';
    let end = horizon, event = 'Preview', lo = 0;
    for (let i = 1; i <= horizon * 120; i++) {
      let hi = i / 120;
      const hit = contact(fly({ ...o }, hi, w, R));
      if (hit) {
        for (let k = 0; k < 14; k++) {
          const t = (lo + hi) / 2;
          if (contact(fly({ ...o }, t, w, R))) hi = t; else lo = t;
        }
        end = hi; event = hit; break;
      }
      lo = hi;
    }
    return { end, event };
  }
  // Side view in the spin plane, in metres from release. The axial
  // component still matters for a collision with the curved roof or walls.
  function point(o, t) {
    const r = radial(o), x = tangent(o) * t, y = o.vh * t;
    if (space) return [x, y];
    const c = Math.cos(w * t), s = Math.sin(w * t);
    return [x * c + (y - r) * s, r + (y - r) * c - x * s];
  }
  // The point fixed to the ring where the ball was released.
  const site = t => [radial(shot) * Math.sin(w * t), radial(shot) * (1 - Math.cos(w * t))];
  const samples = (o, end) => Array.from({ length: 121 }, (_, i) => point(o, i * end / 120));
  const move = (id, [x, y]) => { $(id).setAttribute('cx', x); $(id).setAttribute('cy', y); };
  const changed = () => components.some(k => original[k] !== shot[k]);
  function plot() {
    const W = arc.clientWidth, H = arc.clientHeight, trail = samples(shot, flight.end);
    const old = changed() ? samples(original, base.end) : [];
    if (!drag) {
      const sites = space ? trail.map((_, i) => site(i * flight.end / 120)) : [];
      const all = trail.concat(old, sites), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
      const l = Math.min(...xs, -.3), r = Math.max(...xs, .3), b = Math.min(...ys, Math.max(-2, .16 - shot.h)), t = Math.max(...ys, .3);
      const scale = Math.min((W - 60) / (r - l), (H - 84) / (t - b));
      map = ([x, y]) => [W / 2 + (x - (l + r) / 2) * scale, H / 2 - (y - (b + t) / 2) * scale];
      map.scale = scale;
    }
    const path = pts => pts.map((p, i) => (i ? 'L' : 'M') + map(p).join(' ')).join('');
    $('curve').setAttribute('d', path(trail)); $('originalArc').setAttribute('d', path(old));
    move('releasePoint', map([0, 0]));
    const [cx, cy] = map([0, radial(shot)]);
    const radius = R * map.scale;
    // A whole Bishop ring can be millions of pixels across. Draw only the
    // visible floor here to avoid loss of precision in SVG arc rendering.
    const floor = radius > 4 * W ? Array.from({ length: 65 }, (_, i) => {
      const x = i * W / 64;
      return (i ? 'L' : 'M') + x + ' ' + (cy + Math.sqrt(radius ** 2 - (x - cx) ** 2));
    }).join('') : `M${cx - radius} ${cy}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0`;
    $('arcFloor').setAttribute('d', floor);
    $('site').toggleAttribute('hidden', !space);
    $('siteKey').hidden = !space;
    setText('labCompare', old.length ? '┄ Original' : '');
    setText('labEvent', leg ? 'Bounce at ' + num(leg.t, 2) + ' s' : flight.event + ' · ' + num(flight.end, 2) + ' s');
    scrub(elapsed);
  }
  function scrub(t) {
    elapsed = clamp(t, 0, flight.end);
    if (elapsed >= flight.end) playing = false;
    const q = fly({ ...shot }, elapsed, w, R);
    if (space) move('site', map(site(elapsed)));
    move('marble', map(point(shot, elapsed)));
    $('labTime').value = elapsed / flight.end * 1000;
    setText('labClock', num(elapsed, 2) + ' / ' + num(flight.end, 2) + ' s');
    setText('labDistance', 'Height ' + dist(q.h));
    setText('labNumbers', space ? num(tangent(shot), 2) + ' × ' + num(elapsed, 3) : numbers(q));
    setText('labResult', space ? num(tangent(shot) * elapsed, 2) + ' m along tangent' : acceleration(q) + ' · ' + num(fall(q), 2) + ' m/s² down');
    setText('labPlay', playing ? 'Pause' : elapsed === flight.end ? 'Replay' : 'Play');
  }
  function explain() {
    const v = tangent(shot), still = Math.hypot(v, shot.vh, shot.vz) < 1e-8;
    const spin = w * radial(shot);
    setText('labMath', space ? 'x = v₀ₓ t' : 'a↓ = (ωr + vₛ)² / r');
    const drop = !shot.vs && !shot.vh && !shot.vz && flight.event === 'Floor';
    const drift = drop ? shot.S - fly({ ...shot }, flight.end, w, R).S : 0;
    setText('labWhy', still ? (w ? 'The throw cancels the spin. The ball stays still in space as the floor turns beneath it.' : 'No spin and no launch speed. The ball stays where you let go.') :
      space ? 'The ball flies straight. The gold dot follows the release point on the ring. x measures distance along the initial tangent.' :
      !w ? 'With no spin the ball travels straight. The curved floor can still meet it.' :
      drop ? 'The ball lands ' + dist(drift) + ' behind the release point. As it moves away from the axis, its angle changes more slowly than the floor’s.' :
      Math.abs(v) > spin ? 'The ball moves faster around the axis than a dropped ball. Its height curves downward more sharply. Try reducing Spinward.' :
      Math.abs(v) < spin ? 'Throwing against the spin reduces the initial downward acceleration of the ball’s height. Try Stop in space.' :
      'Even a dropped ball keeps the ring’s sideways speed. It flies straight in space while the floor curves up to meet it.');
    setText('labTerms', (space ? 'v₀ₓ is the initial speed along the tangent, including spin. t is time in seconds.' :
      'At this point, ωr is the ring speed and vₛ the ball’s spinward speed relative to it (m/s). r is distance to the axis (m). a↓ measures how fast upward speed decreases.') +
      ' Across is perpendicular to this view.');
    $('labPin').disabled = changed() || selected.trailAge >= 1;
    $('labPin').title = $('labPin').disabled ? 'Throw in 3D to pin this path' : pinned ? 'Unpin formula' : 'Pin formula to trail';
  }
  function update() {
    flight = changed() ? forecast(shot) : base;
    for (const k of components) {
      const input = $(k + 'Lab'), limit = Math.max(40, Math.ceil(Math.abs(shot[k])), Math.ceil(Math.abs(original[k])), +input.max);
      input.min = -limit; input.max = limit; input.value = shot[k];
      setText(k + 'Out', num(shot[k], 1) + ' m/s');
    }
    $('labRing').setAttribute('aria-pressed', !space); $('labSpace').setAttribute('aria-pressed', space);
    explain(); plot();
  }
  function open(o, from, at) {
    if (!eligible(o) || lab.open) return;
    clearTimeout(retry); retry = 0; release();
    selected = o; leg = from;
    original = origin(o, leg); shot = { ...original }; base = forecast(original, Math.max(12, Math.ceil(at || 0)));
    picked = at == null ? null : clamp(at, 0, base.end);
    setText('labTitle', leg ? 'Bounce lab' : 'Throw lab');
    space = false; playing = picked == null && !calm; elapsed = picked || 0; drag = null;
    for (const k of components) $(k + 'Lab').max = 40;
    slowMotion = base.end < 1;
    $('labSlow').setAttribute('aria-pressed', slowMotion);
    lab.showModal(); update(); lab.scrollTop = 0;
  }
  const latest = () => open(balls.findLast(eligible));
  $('traceOpen').onclick = () => { if (marker) open(marker.ball, marker.leg, marker.t); };
  lab.onclose = () => {
    if (lab.open || !balls.includes(selected)) return;
    if (picked != null) { newest = balls.findLast(eligible); mark(selected, leg, picked); }
    else reveal();
  };
  $('labClose').onclick = () => lab.close();
  $('labFire').onclick = () => {
    lab.close(); leaveTour();
    const index = balls.indexOf(selected);
    if (index < 0) return;
    balls.splice(index, 1);
    $('say').classList.remove('on');
    castBall({ ...shot, drop: !changed() && original.drop });
  };
  $('labSlow').onclick = () => { slowMotion = !slowMotion; $('labSlow').setAttribute('aria-pressed', slowMotion); };
  $('labPlay').onclick = () => { playing = !playing; scrub(elapsed >= flight.end ? 0 : elapsed); };
  $('labTime').oninput = e => { playing = false; scrub(flight.end * e.target.value / 1000); if (!changed()) picked = elapsed; };
  $('labReset').onclick = () => { shot = { ...original }; playing = false; elapsed = 0; update(); };
  $('labStill').onclick = () => { shot.vs = -w * radial(shot); shot.vh = shot.vz = 0; playing = false; elapsed = 0; update(); };
  $('labRing').onclick = () => { space = false; update(); };
  $('labSpace').onclick = () => { space = true; update(); };
  for (const k of components) $(k + 'Lab').oninput = e => {
    shot[k] = +e.target.value; playing = false; elapsed = 0; update();
  };
  // At fixed time the inverse of the frame rotation turns a screen drag
  // into a velocity change. Keep the scale fixed until the pointer lifts.
  arc.onpointerdown = e => {
    if (drag || e.button) return;
    const rect = arc.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top;
    let near = 26, index = -1;
    samples(shot, flight.end).forEach((p, i) => {
      const [a, b] = map(p), d = Math.hypot(a - x, b - y);
      if (d <= near) { near = d; index = i; }
    });
    if (index < 0) return;
    playing = false; scrub(flight.end * index / 120);
    if (!changed()) picked = elapsed;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Math.max(elapsed, flight.end / 10), vs: shot.vs, vh: shot.vh };
    arc.setPointerCapture(e.pointerId);
  };
  arc.onpointermove = e => {
    if (!drag || drag.id !== e.pointerId) return;
    const angle = space ? 0 : w * drag.t, c = Math.cos(angle), s = Math.sin(angle);
    const dx = (e.clientX - drag.x) / (map.scale * drag.t), dy = (drag.y - e.clientY) / (map.scale * drag.t);
    const limit = k => Math.max(40, Math.abs(drag[k]));
    shot.vs = clamp(drag.vs + dx * c - dy * s, -limit('vs'), limit('vs'));
    shot.vh = clamp(drag.vh + dx * s + dy * c, -limit('vh'), limit('vh'));
    elapsed = drag.t; update();
  };
  arc.onlostpointercapture = () => { drag = null; if (lab.open) plot(); };
  new ResizeObserver(() => { if (lab.open) plot(); }).observe(arc);
  return { age, opacity, isPinned, project, pick, latest, active: () => lab.open, tick(dt) { if (playing) scrub(elapsed + dt * (slowMotion ? .25 : 1)); } };
})();
