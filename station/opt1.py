import re
def load(p): return open(p).read()
t=load('v3/engine.js')
def r(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:110]); t=t.replace(a,b)
r("const PA = ['aP',","""// share identical corners, so each is worked out once
function weld(a, s) { const M = new Map(), V = [], I = []; for (let i = 0; i < a.length; i += s) { let k = ''; for (let j = 0; j < s; j++) k += Math.round(a[i + j] * 2000) + ','; let q = M.get(k); if (q === undefined) { M.set(k, q = V.length / s); for (let j = 0; j < s; j++) V.push(a[i + j]); } I.push(q); } gl.bindVertexArray(null); const i = gl.createBuffer(), wide = V.length / s > 65535; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, wide ? new Uint32Array(I) : new Uint16Array(I), gl.STATIC_DRAW); return { b: buf(new Float32Array(V)), i, n: I.length, ix: wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT }; }
const mesh = (w, s, at, ...inst) => { const v = vao([[w.b, s, at], ...inst], w.i); v.ix = w.ix; return v; };
const PA = ['aP',""")
# plants
a=t.index("const plants = (() => {");b=t.index("return [mk(palm(12, 8, 24, 8)")
t=t[:a]+"""const plants = (() => { const T = [new Float32Array([...blob(2, 0, .05, 0, .86, .34), ...blob(1, .5, -.35, .25, .52, .3), ...blob(1, -.45, -.25, -.35, .55, .3), ...trunk(6)]), new Float32Array([...blob(1, 0, 0, 0, 1, .3), ...trunk(3)]), new Float32Array(blob(0, 0, 0, 0, 1.06, .16))], W = [palm(10, 7, 24, 7), palm(5, 3, 14, 3), palm(3, 1, 8, 2)].map(m => weld(m, 9)).concat(T.map(m => weld(m, 7)));
  const set = () => W.map((w, k) => { const i = buf(); return { n: w.n, i, c: 0, kind: k < 3 ? 'palm' : 'tree', v: k < 3 ? mesh(w, 9, [[0, 3, 0], [1, 3, 3], [2, 3, 6]], [i, 5, [[3, 4, 0], [4, 1, 4]], 1]) : mesh(w, 7, [[0, 4, 0], [1, 3, 4]], [i, 5, [[2, 4, 0], [3, 1, 4]], 1]) }; }); """+t[t.index("return [{ j: 0, s: set() }"):]
# models at two levels of detail
r("const tube = (S, n, mat, m) => { const o = [],","let FINE = 1; const tube = (S, n, mat, m) => { n = Math.max(5, Math.round(n * FINE)); const o = [],")
r("for (let i = 0; i <= 10; i++) X.push(w - ra * Math.cos(Math.PI * i / 10))","for (let i = 0; i <= 8; i++) X.push(w - ra * Math.cos(Math.PI * i / 8))")
r("const CX = [-2.26, -2.22, -2.16, -2.08, -1.98, -1.86, -.9, -.75, -.6, -.45, -.3, -.15, 0, .15, .3, .45, .6, .75, .9, 1.9, 2.0, 2.1, 2.18, 2.24, 2.29, 2.32];","const CX = [-2.26, -2.21, -2.12, -1.98, -1.84, -.8, -.4, 0, .4, .8, 1.9, 2.05, 2.18, 2.27, 2.32];")
r("for (let i = 0; i <= 26; i++) X.push(a + (b - a) * i / 26)","for (let i = 0; i <= 16; i++) X.push(a + (b - a) * i / 16)")
r("[.60 * r, w * .8]], 26, rubber","[.60 * r, w * .8]], 20, rubber");r("[.655 * r, s * w * .86]], 26, chrome","[.655 * r, s * w * .86]], 18, chrome")
a=t.index("const PM = {\n");b=t.index("const PV = {};")
pm=t[a:b]
t=t[:a]+pm.replace("const PM = {\n","const figures = () => ({\n",1).split("  lamp: [")[0].rstrip().rstrip(',')+"\n});\nconst PM = {\n  ...figures(),\n  lamp: ["+pm.split("  lamp: [",1)[1]+"FINE = .45; { const L = figures(); PM.personL = L.person; PM.dameL = L.dame; }\n"+t[b:]
a=t.index("const PV = {};");b=t.index("const props = (k, list)")
t=t[:a]+"""const PV = {}, PAT = [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 2, 9]], PIN = i => [i, 10, [[4, 4, 0], [5, 3, 4], [6, 3, 7]], 1]; for (const k in PM) { const i = buf(), w = weld(PM[k], 11); PV[k] = { n: w.n, w, i, c: 0, v: mesh(w, 11, PAT, PIN(i)) }; }
for (const [k, l] of [['auto', 'far'], ['ride', 'far'], ['person', 'personL'], ['dame', 'dameL']]) PV[k].low = { v: mesh(PV[l].w, 11, PAT, PIN(PV[k].i)), n: PV[l].n }; // lighter stand-ins for casting shadows
"""+t[b:]
r("< 60 ? pa : pf)","< 45 ? pa : pf)")
open('v3/engine.js','w').write(t)
t=load('v3/main.js')
r("shV.set(m, vao([[palmLow, 9, [[0, 3, 0], [1, 3, 3], [2, 3, 6]]], [m.i, 5, [[3, 4, 0], [4, 1, 4]], 1]]))","shV.set(m, mesh(palmLow, 9, [[0, 3, 0], [1, 3, 3], [2, 3, 6]], [m.i, 5, [[3, 4, 0], [4, 1, 4]], 1]))")
r("palmLowA = palm(5, 3, 24, 3), palmLow = buf(palmLowA);","palmLow = weld(palm(5, 3, 24, 3), 9);")
open('v3/main.js','w').write(t)
t=load('v3/_f1.js')
r("low ? palmLowA.length / 9 : m.n","low ? palmLow.n : m.n")
r("gl.drawArraysInstanced(gl.TRIANGLES, 0, n, c); };\n","v.ix ? gl.drawElementsInstanced(gl.TRIANGLES, n, v.ix, 0, c) : gl.drawArraysInstanced(gl.TRIANGLES, 0, n, c); };\n")
r("inst(PR['prop' + s], PV[k].v, PV[k].n, PV[k].c,","{ const m = s === 'S' && PV[k].low || PV[k]; inst(PR['prop' + s], m.v, m.n, PV[k].c,");r("{ ...(STILL.has(k) ? DS : D0), ...e }); };","{ ...(STILL.has(k) ? DS : D0), ...e }); } };")
r("cam.h) < 75 ? au : fa)","cam.h) < 45 ? au : fa)")
# cascades refreshed in turn; between refreshes they are slid along with the camera
a=t.index("    gl.viewport(0, 0, SMN, SMN); gl.depthFunc(gl.LEQUAL);");b=t.index("    [15 + hh * .7,")
t=t[:a]+"""    const begin = () => { gl.viewport(0, 0, SMN, SMN); gl.depthFunc(gl.LEQUAL); gl.clearDepth(1); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); }; SH.tick++;
"""+t[b:]
r("].forEach((rad, i) => {\n","].forEach((rad, i) => {\n      const W = SH.was[i], dS = W ? wrapTo(Sc - W.S, C) : 0, dz = W ? cam.z - W.z : 0, keep = W && W.D === st.D && dot(W.L, L) > .99999 && Math.abs(W.rad - rad) < rad * .04 && Math.hypot(dS, dz) < rad * .08 && dot(W.F, F) > .985 * fl * Math.hypot(...W.F) && (SH.tick + i) % [1, 2, 5][i];\n      const col = rows => [0, 1, 2, 3].flatMap(n => [...rows.map(v => v[n]), n === 3 ? 1 : 0]);\n      if (keep) { SMAT.set(col(W.rows.map(v => [v[0], v[1], v[2], v[3] + v[0] * dS + v[2] * dz])), i * 16); tx.push(W.t); return; } begin();\n")
r("      const col = [0, 1, 2, 3].flatMap(n => [x[n], y[n], z[n], n === 3 ? 1 : 0]); SMAT.set(col, i * 16);","      SMAT.set(col([x, y, z]), i * 16); SH.was[i] = { S: Sc, z: cam.z, D: st.D, L, F, rad, t, rows: [x, y, z] };")
r("return { t, f }; })();\nconst ENVN","return { t, f, was: [], tick: 0 }; })();\nconst ENVN")
# reflections: one side every other frame
r("n = far ? 6 : 1; if (far)","n = far ? 6 : (ENV.beat = !ENV.beat) ? 1 : 0; if (far)")
# sky last, only where nothing else is
r("clear(); gl.disable(gl.DEPTH_TEST); use(PR.sky, { uMir: wet > 0 ? 1 : 0 }); full(); gl.enable(gl.DEPTH_TEST);\n  if (wet > 0) {","clear(); const late = REV && !(wet > 0); if (!late) { gl.disable(gl.DEPTH_TEST); use(PR.sky, { uMir: wet > 0 ? 1 : 0 }); full(); gl.enable(gl.DEPTH_TEST); }\n  if (wet > 0) {")
r("sheet(PR.ground, 'ground'); sheet(PR.hull, 'hull');\n  gl.enable(gl.BLEND)","sheet(PR.ground, 'ground'); sheet(PR.hull, 'hull'); if (late) { use(PR.sky); full(); }\n  gl.enable(gl.BLEND)")
open('v3/_f2.js','w').write(t)
