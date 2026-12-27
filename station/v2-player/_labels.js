function labels() {
  const n = rpm(), g = st.x * st.x; setText('dOut', dist(st.D)); setText('sOut', rpmText(n)); setText('sG', num(g, 2) + ' g at the floor'); setText('dLike', likeText(st.D));
  setText('mSpin', rpmText(n)); setText('mRim', w * R >= 1000 ? num(w * R / 1000, 2) + ' km/s' : num(w * R, w * R < 10 ? 1 : 0) + ' m/s');
  $('dia').setAttribute('aria-valuetext', dist(st.D)); $('spn').setAttribute('aria-valuetext', `${rpmText(n)}, ${num(g, 2)} g`);
  document.querySelectorAll('#sizes button').forEach((b, i) => b.setAttribute('aria-pressed', Math.abs(st.D / SIZES[i].D - 1) < .004 && Math.abs(st.x ** 2 - SIZES[i].g) < .012)); facts();
}
const SIZES = [{ n: 'Small wheel', D: 120, g: 1 }, { n: '2001’s Station V', D: 300, g: .168 }, { n: 'Easy spin', D: 450, g: 1 }, { n: 'Stanford torus', D: 1800, g: 1 }, { n: 'O’Neill cylinder', D: 8000, g: 1 }, { n: 'City ring', D: 120000, g: 1 }, { n: 'Bishop ring', D: 2e6, g: 1 }];
$('sizes').innerHTML = SIZES.map((s, i) => `<button id="size${i}" type="button">${s.n}<small>${dist(s.D)}</small></button>`).join('');

