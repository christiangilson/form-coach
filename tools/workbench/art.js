/* =============== equipment drawings ===============
   Plain isometric line art, no library. x runs right and down, y runs left and down, z runs up.
   One drawing per exercise: the kit you walk up to, with an arrow where the direction is what tells two lifts apart. */
const ART = (() => {
  let bb; const E = '#1b2440', N = '#46559a', K = '#39425f', S = '#cfc6b8', W = '#f4ecdc', R = '#d8432f', T = '#2b7f80';
  const at = (x, y, z) => { const q = [(x - y) * .866, (x + y) * .5 - z]; bb[0] = Math.min(bb[0], q[0]); bb[1] = Math.min(bb[1], q[1]); bb[2] = Math.max(bb[2], q[0]); bb[3] = Math.max(bb[3], q[1]); return q; };
  const pt = p => at(...p).map(v => v.toFixed(1)).join(), hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (c, k) => { const a = hex(c), b = hex(E); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join()})`; };
  const poly = (pts, f) => `<polygon points="${pts.map(pt).join(' ')}" fill="${f}"/>`;
  const box = (x, y, z, w, d, h, c) => { const X = x + w, Y = y + d, Z = z + h; return poly([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], mix(c, .12)) + poly([[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], mix(c, .3)) + poly([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], c); };
  const line = (pts, c = S, w = 4) => `<g fill="none"><polyline points="${pts.map(pt).join(' ')}" stroke="${E}" stroke-width="${w + 2.6}"/><polyline points="${pts.map(pt).join(' ')}" stroke="${c}" stroke-width="${w}"/></g>`;
  const ring = (x, y, z, r) => [...Array(28)].map((_, i) => [x, y + r * Math.cos(i * Math.PI / 14), z + r * Math.sin(i * Math.PI / 14)]);
  const wheel = (x, y, z, r, t, c) => { const o = [poly(ring(x, y, z, r), mix(c, .35))]; for (let i = 1; i < 4; i++) o.push(`<polygon points="${ring(x + t * i / 4, y, z, r).map(pt).join(' ')}" fill="${mix(c, .35)}" stroke="none"/>`); return o.join('') + poly(ring(x + t, y, z, r), c) + poly(ring(x + t, y, z, r * .24), S); };
  // a shape in the y–z plane, pulled out along x
  const slab = (x, w, q, c) => q.map((a, i) => { const b = q[(i + 1) % q.length], ny = b[1] - a[1], nz = a[0] - b[0]; return ny + nz > 0 ? poly([[x, ...a], [x + w, ...a], [x + w, ...b], [x, ...b]], mix(c, nz > ny ? 0 : .14)) : ''; }).join('') + poly(q.map(a => [x + w, ...a]), mix(c, .3));
  const arrow = (x, y, a, b) => { const d = Math.sign(b - a), [u, v] = at(x, y, b), [p, q] = at(x, y, a); return `<path d="M${p} ${q}V${v + d * 6}M${u - 8} ${v + d * 9}L${u} ${v}L${u + 8} ${v + d * 9}" fill="none" stroke="${T}" stroke-width="4.5"/>`; };
  const shade = (x, y, w, d) => `<polygon points="${[[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]].map(pt).join(' ')}" fill="#d9c8ac" stroke="none"/>`;
  const barbell = (x, y, z, L, r = 22) => wheel(x + 6, y, z, r, 7, K) + wheel(x + 14, y, z, r * .72, 5, R) + line([[x + 20, y, z], [x + L - 20, y, z]]) + wheel(x + L - 19, y, z, r * .72, 5, R) + wheel(x + L - 13, y, z, r, 7, K) + line([[x + L - 5, y, z], [x + L, y, z]]);
  const bell = (x, y, z, r = 11) => wheel(x, y, z, r, 9, K) + line([[x + 9, y, z], [x + 24, y, z]], S, 5) + wheel(x + 25, y, z, r, 9, K);
  const trap = z => { const y = 40; return wheel(0, y, z, 22, 7, K) + wheel(8, y, z, 16, 5, R) + line([[13, y, z], [30, y, z], [48, y - 30, z], [92, y - 30, z], [110, y, z]], N, 5) + line([[56, y - 30, z], [56, y - 30, z + 12], [56, y + 30, z + 12], [56, y + 30, z]], S, 4) + line([[84, y - 30, z], [84, y - 30, z + 12], [84, y + 30, z + 12], [84, y + 30, z]], S, 4) + line([[30, y, z], [48, y + 30, z], [92, y + 30, z], [110, y, z], [127, y, z]], N, 5) + wheel(127, y, z, 16, 5, R) + wheel(133, y, z, 22, 7, K); };
  const tower = (x = 0, y = 0, pz = 116) => shade(x - 6, y + 6, 54, 52) + box(x, y, 0, 46, 42, 8, K) + box(x + 2, y + 8, 8, 6, 8, 116, N) + box(x + 13, y + 9, 8, 20, 18, 62, S) + [22, 36, 50].map(z => `<polyline points="${[[x + 13, y + 27, z], [x + 33, y + 27, z], [x + 33, y + 9, z]].map(pt).join(' ')}" fill="none"/>`).join('') + line([[x + 23, y + 18, 70], [x + 23, y + 18, 122]], S, 2) + box(x + 38, y + 8, 8, 6, 8, 116, N) + box(x, y + 4, 124, 46, 26, 9, N) + line([[x + 23, y + 32, pz + 9], [x + 23, y + 32, pz - 3]], R, 7);
  const cable = (a, b) => line([a, b], E, .1);
  const posts = (h, y = 30) => box(8, 0, 0, 9, 76, 6, K) + box(8, y, 6, 9, 9, h, N) + box(17, y + 2, h - 6, 88, 6, 8, N) + box(105, 0, 0, 9, 76, 6, K) + box(105, y, 6, 9, 9, h, N);
  const bench = () => box(48, 8, 0, 28, 8, 5, K) + box(58, 10, 5, 8, 6, 27, K) + box(48, 92, 0, 28, 8, 5, K) + box(58, 92, 5, 8, 6, 27, K) + box(48, 6, 32, 28, 98, 9, N);
  const D = {
    squat: () => shade(0, 6, 124, 78) + posts(124) + barbell(-14, 46, 92, 150),
    press: () => shade(0, 6, 124, 78) + posts(70) + barbell(-14, 46, 78, 150) + arrow(61, 46, 92, 142),
    bench: () => shade(28, 10, 66, 104) + box(34, 12, 0, 7, 7, 62, N) + box(83, 12, 0, 7, 7, 62, N) + bench() + barbell(-12, 24, 66, 150),
    incline: () => shade(30, 6, 66, 104) + box(48, 14, 0, 28, 8, 5, K) + box(58, 16, 5, 8, 6, 46, K) + box(58, 84, 0, 8, 8, 30, K) + slab(48, 28, [[62, 32], [70, 38], [24, 96], [15, 90]], N) + slab(48, 28, [[60, 30], [100, 34], [100, 43], [62, 39]], N) + bell(8, 118, 12) + bell(70, 124, 12),
    trapdl: () => shade(8, 20, 124, 62) + trap(22),
    shrug: () => shade(8, 20, 124, 62) + trap(66) + arrow(70, 40, 84, 114),
    rdl: () => shade(0, 24, 124, 26) + barbell(-8, 30, 66, 140) + arrow(58, 30, 52, 12),
    row: () => shade(0, 34, 124, 26) + barbell(-8, 30, 22, 140) + arrow(58, 30, 36, 78),
    pullup: () => shade(0, 6, 124, 78) + box(8, 0, 0, 9, 76, 6, K) + box(8, 30, 6, 9, 9, 138, N) + box(105, 0, 0, 9, 76, 6, K) + box(105, 30, 6, 9, 9, 138, N) + line([[2, 42, 146], [30, 40, 146], [92, 40, 146], [120, 42, 146]], S, 6) + line([[34, 40, 146], [48, 40, 146]], R, 7) + line([[74, 40, 146], [88, 40, 146]], R, 7),
    kneeraise: () => shade(0, 6, 124, 78) + box(8, 0, 0, 9, 76, 6, K) + box(8, 30, 6, 9, 9, 138, N) + box(105, 0, 0, 9, 76, 6, K) + box(105, 30, 6, 9, 9, 138, N) + line([[4, 40, 146], [118, 40, 146]], S, 6) + [44, 78].map(x => line([[x, 40, 144], [x - 7, 40, 112], [x + 7, 40, 112], [x, 40, 144]], R, 4)).join('') + arrow(61, 40, 40, 88),
    dip: () => shade(14, 4, 84, 96) + box(20, 6, 0, 8, 84, 6, K) + box(20, 14, 6, 8, 8, 58, N) + box(20, 74, 6, 8, 8, 58, N) + line([[24, 4, 68], [24, 96, 68]], S, 6) + box(28, 14, 20, 52, 6, 6, N) + box(80, 6, 0, 8, 84, 6, K) + box(80, 14, 6, 8, 8, 58, N) + box(80, 74, 6, 8, 8, 58, N) + line([[84, 4, 68], [84, 96, 68]], S, 6) + line([[24, 74, 68], [24, 96, 68]], R, 7) + line([[84, 74, 68], [84, 96, 68]], R, 7),
    pushup: () => shade(-4, 8, 128, 66) + box(0, 0, 0, 124, 62, 6, N) + [14, 44].map(y => line([[86, y - 9, 6], [86, y - 9, 20], [86, y + 9, 20], [86, y + 9, 6]], R, 6)).join(''),
    curl: () => shade(6, 30, 110, 24) + wheel(6, 34, 34, 18, 7, K) + line([[13, 34, 34], [34, 34, 34], [44, 34, 26], [56, 34, 36], [68, 34, 36], [80, 34, 26], [90, 34, 34], [108, 34, 34]], S, 5) + wheel(108, 34, 34, 18, 7, K) + arrow(62, 34, 50, 92),
    fly: () => tower(-34, 34, 96) + tower(96, -96, 96) + cable([-11, 66, 96], [40, 40, 58]) + cable([119, -64, 96], [66, 14, 58]) + line([[36, 46, 58], [44, 38, 58]], R, 7) + line([[62, 20, 58], [70, 12, 58]], R, 7),
    latraise: () => tower(0, 0, 18) + cable([23, 34, 16], [23, 92, 56]) + line([[15, 92, 56], [31, 92, 56]], R, 7) + arrow(23, 92, 70, 104),
    revfly: () => tower(0, 0, 84) + cable([23, 34, 84], [23, 100, 80]) + line([[23, 100, 88], [23, 100, 72]], R, 7),
    sapd: () => tower() + cable([23, 34, 114], [23, 84, 88]) + line([[-10, 84, 88], [56, 84, 88]], R, 6) + arrow(23, 84, 74, 32),
    pushdown: () => tower() + cable([23, 34, 114], [23, 74, 84]) + line([[12, 74, 58], [23, 74, 84], [34, 74, 58]], W, 5) + arrow(23, 74, 48, 14),
    bayes: () => tower(0, 0, 18) + cable([23, 34, 16], [23, 104, 34]) + line([[14, 104, 34], [32, 104, 34]], R, 7) + arrow(23, 104, 48, 86),
  };
  const kept = {};
  return (ex, cls = '') => { if (!kept[ex]) { bb = [1e9, 1e9, -1e9, -1e9]; const s = (D[ex] || D.squat)(), m = 5, w = bb[2] - bb[0] + 2 * m, h = bb[3] - bb[1] + 2 * m; kept[ex] = [`${(bb[0] - m).toFixed(0)} ${(bb[1] - m).toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}`, s]; }
    return `<svg class="art ${cls}" viewBox="${kept[ex][0]}" preserveAspectRatio="xMidYMax meet" stroke="#1b2440" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${kept[ex][1]}</svg>`; };
})();
/* A workout as the stations you walk round, in order. Tap one for what you did last time. */
// sets in one line: 8 8 6 · 80 kg, or 8×60 6×70 5×80 kg when the weight changes
const setLine = l => { const k = [...new Set(l.map(x => x.kg || 0))]; return k.length > 1 ? l.map(x => `${x.reps}×${esc(x.kg || 0)}`).join(' ') + ' kg' : l.map(x => x.reps).join(' ') + (k[0] ? ` · ${esc(k[0])} kg` : ''); };
const route = (items, live) => `<div class="route">${items.map((i, n) => { const d = live ? doneSets(i.ex) : [], full = live && d.length >= i.plan.length, now = live && i.ex === exKey && !full;
  return `<button class="st${full ? ' done' : now ? ' now' : ''}" data-st="${i.ex}" aria-expanded="false">${ART(i.ex)}<span class="node"><i>${full ? '✓' : n + 1}</i></span><b>${esc(EX[i.ex].name)}</b><small>${d.length ? `<em>${setLine(d.map(s => ({ reps: setReps(s), kg: s.kg })))}</em>` : ''}${d.length < i.plan.length ? setLine(i.plan.slice(d.length)) : ''}</small></button>`; }).join('')}</div>`;
document.addEventListener('click', e => { const b = e.target.closest?.('[data-st]'); if (!b) return; const r = b.closest('.route'), open = b.getAttribute('aria-expanded') === 'true';
  if (sess() && r.closest('#hRoute')) { showPage('train'); pickEx(b.dataset.st); return; }
  r.nextElementSibling?.classList.contains('stinfo') && r.nextElementSibling.remove(); r.querySelectorAll('[data-st]').forEach(x => x.setAttribute('aria-expanded', x === b && !open)); if (open) return;
  const ex = b.dataset.st, l = lastTime(ex), box = document.createElement('div'); box.className = 'stinfo'; box.setAttribute('role', 'status');
  box.innerHTML = `<b>${esc(EX[ex].name)}</b><span>Last time</span><b>${l.length ? setLine(l.map(s => ({ reps: setReps(s), kg: s.kg }))) : 'Not done yet'}</b><span class="cam">${bodyIcon(ex, 26)} ${esc(spotText(ex))}</span>`; r.after(box); });
