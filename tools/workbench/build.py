"""Builds workbench.html: Form Coach in the Workbench style.

The counting, coaching, saving and sync code comes straight from index.html, so both pages always behave the same.
This file changes only how it looks: colours, drawings and a few bits of markup. Run it again after changing index.html:

    python tools/workbench/build.py
"""
import pathlib, re
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]
s = (ROOT / 'index.html').read_text()

def sub(a, b, n=1):
    global s
    assert s.count(a) == n, f'expected {n} of {a[:70]!r}, found {s.count(a)}'
    s = s.replace(a, b)

def span(a, b, swaps):  # colour swaps inside one stretch of the script
    global s
    assert s.count(a) == 1 and s.count(b) == 1, (a, b, s.count(a), s.count(b)); i, j = s.index(a), s.index(b); assert i < j, (a, b); t = s[i:j]
    for x, y in swaps: t = t.replace(x, y)
    s = s[:i] + t + s[j:]

# ---- page ----
sub('<meta name="theme-color" content="#0f1412">', '<meta name="theme-color" content="#f6eedd">')
sub('content="black-translucent"', 'content="default"')
sub('content="Form Coach"', 'content="Workbench"')
sub('manifest.webmanifest', 'workbench.webmanifest')
sub('<title>Form Coach</title>', '<title>Form Coach – Workbench</title>')
sub('family=Barlow:wght@400;600&display=swap', 'family=Barlow+Semi+Condensed:wght@400;500;600;700&family=JetBrains+Mono:wght@500&display=swap')
sub('</head>', '<style>\n' + (HERE / 'style.css').read_text() + '</style>\n</head>')
sub('<h1>Form <b>Coach</b></h1>', '<h1>Form Coach</h1><svg class="trace" viewBox="0 0 300 48" aria-hidden="true"><path d="M0 40h70l22-22h84l14-14h40"/><path d="M92 40h36l12-12h60"/><circle cx="234" cy="4" r="3.5"/><circle cx="204" cy="28" r="3.5"/><path class="px" d="M252 14h8v8h-8zM263 24h8v8h-8zM263 10h5v5h-5z"/></svg>')
sub('<div class="sport gym"><header><div><h2>Gym</h2>', '<div class="sport gym"><header><div><h2 id="hName">Gym</h2>')
sub('<button id="hOther" hidden>Choose another workout</button><button id="hJump" hidden>Jump back into last workout</button><div id="hFive"></div></div>',
    '<div id="hRoute"></div><button id="hOther" hidden>Choose another workout</button><button id="hJump" hidden>Jump back into last workout</button></div>\n  <div class="sport"><div id="hFive"></div></div>')
i, j = s.index('<div id="wo">'), s.index('<p id="loadMsg"'); s = s[:i] + (HERE / 'wo.html').read_text() + s[j:]  # the workout you're in

# ---- colours over the camera picture: brighter, on dark ----
sub("const GOOD = '#c6ff3d', BAD = '#ff5a4e', WARN = '#ffb020', INK = '#eef3ef', ACOL = '#7cc4ff';", "const GOOD = '#63dccd', BAD = '#ff7361', WARN = '#ffbd66', INK = '#fbf5e9', ACOL = '#9db7f5';")
sub('stroke="#c6ff3d"', 'stroke="#63dccd"', 2)
sub("g.fillStyle = '#0b0f0d'; g.fillRect(0, 0, w, h);", "g.fillStyle = '#1b2440'; g.fillRect(0, 0, w, h);")
sub("'rgba(198,255,61,.08)'", "'rgba(251,245,233,.09)'")

# ---- colours on paper: same charts, new ink ----
paper = [('${GOOD}', 'var(--go)'), ("'#7cc4ff'", "'var(--left)'"), ("'#f08a5d'", "'var(--right)'"), ('#7cc4ff', 'var(--left)'), ('#f08a5d', 'var(--right)'), ('#cfd8d2', 'var(--even)'), ('#ffffff08', 'var(--well)'), ('#eef3ef', 'var(--ink)'), ('#fff"', 'var(--ink)"'), ('#18201d', 'var(--panel)'), ('#2a3430', 'var(--line)')]
span('// a small chart: one column per set', 'const miniSet = r =>', paper)
span('function balanceChart(ex, items)', '/* =============== analysis of sets', paper)
sub("const BLUE = '#3987e5', MUTE = '#9aa8a1';", "const BLUE = '#46559a', MUTE = '#5f5d5e';")
span('function hexagon(a, b, top)', 'function ovDetail(mx)', [("'#1f2925', '#26312c', '#1f2925'", "'#efe4cf', '#e8dac0', '#efe4cf'"), ('#c6ff3d', 'var(--go)'), ('stroke="#fff"', 'stroke="var(--ink)"'), ('#ffffff16', '#1b244014')])
span('function drawTrace()', '  let scrub = false;', [('rgba(124,196,255,.28)', 'rgba(70,85,154,.28)'), ('rgba(154,168,161,.18)', 'rgba(27,36,64,.10)'), ('rgba(255,176,32,.2)', 'rgba(216,120,40,.24)'), ('rgba(198,255,61,.18)', 'rgba(43,127,128,.20)'), ('strokeStyle = INK', "strokeStyle = '#1b2440'"), ('fillStyle = GOOD', "fillStyle = '#2b7f80'")])
span('  // tile: now, and the change since', '  body.innerHTML = `<p class="mute" style="margin:0 0 8px">', [('GOOD : BAD', "'var(--go)' : 'var(--bad)'")])

# ---- drawings ----
sub('/* =============== train UI =============== */', (HERE / 'art.js').read_text() + (HERE / 'workout.js').read_text() + '\n/* =============== train UI =============== */')
sub('<div class="rows">${q.items.map(planRow).join(\'\')}</div>', '${route(q.items).replace(\'class="route"\', `class="route" data-prog="${esc(q.id)}"`)}')
sub('<div class="rows">${w.groups.map(g => planRow(newItem(g.ex, g.sets))).join(\'\')}</div>', '${route(w.groups.map(g => newItem(g.ex, g.sets)))}')
sub("${inn.has(k) ? 'in' : ''}\">${bodyIcon(k, 24)}", "${inn.has(k) ? 'in' : ''}\">${ART(k)}")
i = s.index('function paintWo(S) { // the workout'); j = s.index("$('wo').addEventListener('click'", i); s = s[:i] + s[j:]  # redrawn in workout.js
sub('<div class="ptop">${bodyIcon(q.ex)}', '<div class="ptop">${ART(q.ex)}')
sub('<h2>${esc(EX[exKey].name)}</h2><div class="res">Set ${n}', '${ART(exKey, \'hero\')}<h2>${esc(EX[exKey].name)}</h2><div class="res">Set ${n}')
sub('<div class="wex"><header><div><h3>', '<div class="wex" id="wx-${g.ex}"><header>${ART(g.ex)}<div><h3>')
sub('<div class="wrow" style="margin-top:8px">${timeline(w)}</div>', '${w.groups.length > 1 ? `<div class="wrow" style="margin-top:8px">${route(w.groups.map(g => ({ ex: g.ex, plan: g.sets.map(asPlan) })))}</div>` : ""}<div class="wrow" style="margin-top:8px">${timeline(w)}</div>')
sub('style="--c:${EX_COL[r.ex]}"><b>', 'style="--c:${EX_COL[r.ex]}">${ART(r.ex)}<b>')
sub("${k === nx ? ' class=\"on\"' : ''}>${bodyIcon(k)}", "${k === nx ? ' class=\"on\"' : ''}>${ART(k)}")
sub('<div class="row">${nx ? `<button class="big" data-r="next"', '${nx ? ART(nx, "nxt") : ""}<div class="row">${nx ? `<button class="big" data-r="next"')
sub('  paintStart(S); paintWo(S);\n', "  paintStart(S); paintWo(S); if ($('curArt').dataset.ex !== exKey) { $('curArt').dataset.ex = exKey; $('curArt').innerHTML = ART(exKey); }\n")
sub('aria-expanded="${fivePick === f[0]}"><span>${f[1]}</span>', 'aria-expanded="${fivePick === f[0]}">${ART(f[0])}<span>${f[1]}</span>')
sub("$('hOther').hidden = !nx;", """$('hOther').hidden = !nx;
  { const S = sess(), l = on ? S.items : nx ? nx.items : w ? w.groups.map(g => newItem(g.ex, g.sets)) : []; $('hName').textContent = on ? activeProg()?.name || 'Your workout' : nx ? nx.name : w ? 'Last workout' : 'Gym'; $('hRoute').innerHTML = l.length ? route(l, on) : ''; }""")
sub('`START ${esc(nx.name.toUpperCase())}<small>', '`START<small>')
sub("on ? 'CONTINUE WORKOUT'", "on ? 'CONTINUE'")

(ROOT / 'workbench.html').write_text(s.replace('<!DOCTYPE html>\n', '<!DOCTYPE html>\n<!-- Built from index.html by tools/workbench/build.py. Change those, then build again. -->\n', 1))
print('workbench.html', len(s))
