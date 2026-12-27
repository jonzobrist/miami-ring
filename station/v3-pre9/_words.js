// ---------- words and numbers ----------
const num = (v, d = 0) => v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const dist = m => { const a = Math.abs(m); return a < .01 ? num(a * 1000, 1) + ' mm' : a < 1 ? num(a * 100, a < .1 ? 1 : 0) + ' cm' : a < 10 ? num(a, 1) + ' m' : a < 1000 ? num(a) + ' m' : a < 1e4 ? num(a / 1000, 1) + ' km' : num(a / 1000) + ' km'; };
const span = s => s < 90 ? num(s, s < 10 ? 1 : 0) + ' s' : s < 5400 ? num(s / 60, 1) + ' min' : s < 172800 ? num(s / 3600, 1) + ' h' : num(s / 86400) + ' days';
const rpm = () => w * 60 / TAU, rpmText = v => num(v, v < .1 ? 3 : 2) + ' rpm';
const LIKE = [[109, 'the length of the International Space Station'], [330, 'the height of the Eiffel Tower'], [828, 'the height of the Burj Khalifa'], [2737, 'the length of the Golden Gate Bridge'], [8849, 'the height of Everest above the sea'], [21600, 'the length of Manhattan'], [50000, 'the length of the Channel Tunnel'], [344000, 'the distance from London to Paris'], [1300000, 'the length of Great Britain, twice over']];
LIKE[LIKE.length - 1] = [3474000, 'the width of the Moon'];
function likeText(D) { const [v, n] = LIKE.reduce((a, b) => Math.abs(Math.log(b[0] / D)) < Math.abs(Math.log(a[0] / D)) ? b : a), k = D / v; return k > .93 && k < 1.07 ? `About ${n}.` : k >= 1 ? `About ${num(k, 1)} times ${n}.` : `About ${num(k * 100)}% of ${n}.`; }
const setText = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };

function facts() {
  const v = w * R, g = w * w * R, d = -dropOffset(1.5, w, R), n = rpm(), run = 5;
  setText('fDrop', w ? dist(d) : 'Never lands'); setText('fDropN', w ? 'anti-spinward of your hand, when you let go at 1.5 m' : 'with no spin there is no down');
  setText('fHead', num(170 / R, 170 / R < .1 ? 4 : 1) + '%'); setText('fRun', v ? `${num(((v + run) / v) ** 2 * 100 - 100, v > 500 ? 1 : 0)}% heavier, ${num(100 - ((v - run) / v) ** 2 * 100, v > 500 ? 1 : 0)}% lighter` : 'No change');
  setText('fWrap', wrapText()); setText('fRise', dist(Math.sqrt(2 * 1.7 * R))); setText('fTurn', w ? span(TAU / w) : 'Never'); setText('fWalk', span(C / 1.4)); setText('fRoof', dist(dm.H));
  setText('fRoofN', dm.H < 300 ? 'Too little air to scatter light, so the sky stays black by day' : dm.H < 2500 ? 'Deep enough for haze and thin cloud, with a dark blue sky' : 'Deep enough for weather and a blue sky');
  $('spinBar').style.setProperty('--p', clamp(n / 6, 0, 1) * 100 + '%');
  setText('spinTxt', n > 6 ? 'Few people would ever adapt to this.' : n > 4 ? 'Sickening at first. Trained crews might adapt.' : n > 2 ? 'Most people need days to adapt, and quick head turns feel wrong.' : n > 1 ? 'Comfortable for most people after a short while.' : n > 0 ? 'Gentle enough that almost nobody would feel the spin.' : 'Not spinning.');
  const mv = Math.log10(Math.max(v, 10)); $('matBar').style.setProperty('--p', clamp((mv - 1) / 3, 0, 1) * 100 + '%');
  setText('matTxt', v < 500 ? 'Strong steel cable could hold this rim together.' : v < 1970 ? 'Too fast for steel. Carbon fibre could hold it.' : v < 7000 ? 'Only something like carbon nanotube could hold it.' : 'No known material could hold it.');
}
