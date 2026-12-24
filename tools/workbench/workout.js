/* =============== seeing a workout ===============
   Every exercise is a tile like the five numbers on Home: the kit, its name, one big number, the sets.
   Big number = the heaviest weight, or the most reps when there is no weight. */
const setLine = l => { const k = [...new Set(l.map(x => x.kg || 0))], r = l.map(x => x.reps), same = r.length > 1 && r.every(x => x === r[0]); return k.length > 1 ? l.map(x => `${x.reps}×${esc(x.kg || 0)}`).join(' ') + ' kg' : (r.length === 1 ? many(r[0], 'rep') : same ? `${r.length} × ${r[0]}` : r.join(' ')) + (k[0] ? ` · ${esc(k[0])} kg` : ''); };
const pips = (d, goal) => `<span class="pips" role="img" aria-label="${d} of ${goal} sets done">${Array.from({ length: Math.max(d, goal) }, (_, i) => `<i class="${i < d ? 'on' : ''}"></i>`).join('')}</span>`;
const asPlan = s => ({ reps: setReps(s), kg: s.kg });
function tileNum(plan) { const kg = plan.map(x => x.kg || 0), top = Math.max(...kg), r = plan.map(x => x.reps), same = r.every(x => x === r[0]);
  return `<strong>${top || Math.max(...r)}</strong><small>${top ? new Set(kg).size > 1 ? 'kg top set' : 'kg' : 'reps'}</small><small class="sets">${same ? `${many(r.length, 'set')} of ${r[0]}` : r.join(' · ')}</small>`; }
const route = (items, live) => `<div class="route" style="${[3, 5, 7].map(k => `--n${k}:${Math.min(k, items.length) || 1}`).join(';')}">${items.map((i, n) => { const d = live ? doneSets(i.ex).length : 0, full = live && d >= i.plan.length, now = live && i.ex === exKey && !full;
  return `<button class="st${full ? ' done' : now ? ' now' : ''}" data-st="${i.ex}" aria-expanded="false">${ART(i.ex)}<span class="node"><i>${full ? '✓' : n + 1}</i></span><b>${esc(EX[i.ex].name)}</b>${tileNum(i.plan)}${live ? pips(d, i.plan.length) : ''}</button>`; }).join('')}</div>`;
// tap a tile: its sets side by side, with what you did last time under each. Opens under the row you tapped
document.addEventListener('click', e => { const b = e.target.closest?.('[data-st]'); if (!b) return; const r = b.closest('.route'), ex = b.dataset.st, open = b.getAttribute('aria-expanded') === 'true';
  if (r.closest('#pWorkout')) { $('wx-' + ex)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  if (sess() && r.closest('#hRoute')) { showPage('train'); pickEx(ex); return; }
  r.querySelector('.stinfo')?.remove(); r.querySelectorAll('[data-st]').forEach(x => x.setAttribute('aria-expanded', x === b && !open)); if (open) return;
  const q = r.closest('#hRoute') ? nextProg() : progs.get(r.dataset.prog), l = lastTime(ex), plan = q?.items.find(i => i.ex === ex)?.plan || l.map(asPlan), row = [...r.querySelectorAll('.st')].filter(x => x.offsetTop === b.offsetTop), box = document.createElement('div');
  box.className = 'stinfo'; box.setAttribute('role', 'status');
  box.innerHTML = `<div class="setcols">${plan.map((x, i) => `<div><span>Set ${i + 1}</span><strong>${x.reps}</strong><small>${x.kg ? `${esc(x.kg)} kg` : 'reps'}</small>${l[i] && q ? `<small class="was">last ${setReps(l[i])}${l[i].kg ? ` × ${esc(l[i].kg)}` : ''}</small>` : ''}</div>`).join('')}</div><p>${bodyIcon(ex, 28)}<span>${esc(spotText(ex))}</span></p>`;
  row[row.length - 1].after(box); });

/* The workout you're in: every exercise along the top, the one you're on opened up below. */
let stripAt = null;
function paintWo(S) {
  $('wo').hidden = !S; if (!S) { stripAt = null; return; }
  const at = S.items.findIndex(i => i.ex === exKey), d = doneSets(exKey), goal = goalOf(exKey), n = d.length + 1, over = n > goal, l = lastTime(exKey);
  $('wStrip').innerHTML = S.items.map((i, k) => { const c = doneSets(i.ex).length, full = c >= i.plan.length; return `<button class="wt${full ? ' done' : ''}" data-wo="${i.ex}" ${k === at ? 'aria-current="true"' : ''}>${ART(i.ex)}<b>${esc(EX[i.ex].name)}</b>${full ? '<span class="tick">✓</span>' : ''}${pips(c, i.plan.length)}</button>`; }).join('');
  $('curCard').hidden = at < 0; if (at < 0) return;
  $('fxPos').textContent = `Exercise ${at + 1} of ${S.items.length}`; $('fxName').textContent = EX[exKey].name;
  $('fxPrev').disabled = at === 0; $('fxNext').disabled = at === S.items.length - 1;
  $('fxSet').textContent = n; $('fxOf').textContent = over ? 'extra' : `of ${goal}`; $('rpTop').hidden = over;
  if (document.activeElement !== $('sRp')) $('sRp').value = aimReps(exKey) ?? '';
  $('fxLast').hidden = !l.length; $('fxLast').innerHTML = `Last time <b>${l.length ? setLine(l.map(asPlan)) : ''}</b>`;
  $('camSum').innerHTML = `${bodyIcon(exKey, 26)}<span>${esc(spotText(exKey))}</span>`;
  if (stripAt !== exKey) { const was = stripAt; if (was && $('wo').getBoundingClientRect().top < 0) $('wo').scrollIntoView({ behavior: 'smooth', block: 'start' }); stripAt = exKey; requestAnimationFrame(() => { const b = $('wStrip').querySelector('[aria-current]'), s = b?.closest('.wstrip'); s?.scrollTo({ left: b.offsetLeft - (s.clientWidth - b.offsetWidth) / 2, behavior: was ? 'smooth' : 'auto' }); }); }
}
const stepEx = d => { const l = sess()?.items || [], i = l.findIndex(q => q.ex === exKey), q = l[i + d]; if (i >= 0 && q) pickEx(q.ex); };
$('fxPrev').onclick = () => stepEx(-1); $('fxNext').onclick = () => stepEx(1);
// sets after this one with the same number of reps follow along, as they do when you edit a program
$('sRp').onchange = e => { const v = Math.round(+e.target.value), n = nth(exKey); if (v >= 1 && v <= 100) editItem(exKey, i => { const was = i.plan[n]?.reps; for (let k = n; k < i.plan.length && (k === n || i.plan[k].reps === was); k++) i.plan[k].reps = v; }); renderTrain(); };
{ let from = null; const c = $('curCard');
  c.addEventListener('touchstart', e => { from = e.touches.length === 1 && !e.target.closest('input,.seg,.ladder,.step') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  c.addEventListener('touchend', e => { if (!from) return; const t = e.changedTouches[0], dx = t.clientX - from[0], dy = t.clientY - from[1]; from = null; if (Math.abs(dx) > 70 && Math.abs(dy) < 45) stepEx(dx < 0 ? 1 : -1); }, { passive: true }); }
