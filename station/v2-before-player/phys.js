const Phys = (() => {
  const G = 9.80665;
  // Station proportions, scaled gently with radius so small rings are cosy and big ones are landscapes.
  const dims = R => {
    const k = R / 60, W = 44 * k ** 0.73, H = 20 * k ** 0.55, sea = Math.min(.36 * W, 100 + .1 * W), sand = Math.min(sea * .5, 110);
    return { W, H, Hw: Math.max(1.2, 0.06 * H), T: 4 * k ** 0.55, rs: Math.min(1.4 * k ** 0.5, 14), rh: 5 * k ** 0.8, Lh: 0.6 * W, sea, sand, zB: W / 2 - sea };
  };
  // Free flight, exact for any dt. In the non-spinning frame the object just goes straight;
  // we turn that straight line back into ring coordinates.
  // S = distance along the floor (spinward +), h = height above floor, z = along the axis,
  // vs, vh, vz = velocity as seen by someone standing on the ring.
  function fly(o, dt, w, R) {
    const rho = R - o.h, vx = o.vs + w * rho, vy = o.vh;
    const px = vx * dt, py = -rho + vy * dt, r = Math.hypot(px, py), f = Math.atan2(px, -py);
    const c = Math.cos(f), s = Math.sin(f);
    o.vs = vx * c + vy * s - w * r;
    o.vh = -vx * s + vy * c;
    o.S += (f - w * dt) * R;
    o.h = R - r;
    o.z += o.vz * dt;
    return o;
  }
  // Where a ball let go at height h touches down, relative to the point below the hand.
  const dropOffset = (h, w, R) => { if (!w) return 0; const wt = Math.sqrt((R / (R - h)) ** 2 - 1); return R * (Math.atan(wt) - wt); };
  const rimSpeed = (w, R) => w * R;
  const feltOnFloor = (w, R, vs) => (w * R + vs) ** 2 / R;   // m/s², running spinward adds to the spin
  return { G, dims, fly, dropOffset, rimSpeed, feltOnFloor };
})();
