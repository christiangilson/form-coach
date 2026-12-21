"""Print a frame-by-frame story for one simulated set:  python tests/diag.py press 3"""
import sys, json, pathlib
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
ex, seed = sys.argv[1], int(sys.argv[2]); app = sys.argv[3] if len(sys.argv) > 3 else str(HERE.parent / 'index.html')
JS = r"""async ({ex, seed}) => { const T = window.__fc; const sc = FCSim.scenario(ex, seed);
  await T.selectExercise(ex); await T.endSet(false); T.setWH(sc.W, sc.H); window.__fcLog = [];
  const base = 1e6; const labs = [];
  sc.frames.forEach(f => { T.processFrame(f.lm, f.wl, base + f.t); labs.push(f.lab); });
  T.flush();
  return { truth: sc.truth, opt: sc.opt, counted: T.cur.reps.filter(r => !r.partial).length, reps: T.cur.reps.map(r => [Math.round(r.t0 - base), Math.round(r.t1 - base), !!r.partial]), log: window.__fcLog.map((l, i) => ({...l, t: Math.round(l.t - base), lab: labs[i]})) }; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = b.new_page()
    pg.goto(pathlib.Path(app).resolve().as_uri()); pg.add_script_tag(path=str(HERE / 'sim.js')); pg.wait_for_timeout(200)
    pg.evaluate("() => window.__fc.showPage('train')")
    d = pg.evaluate(JS, {'ex': ex, 'seed': seed}); b.close()
print('truth', d['truth'], 'counted', d['counted'], d['opt']); print('reps', d['reps'])
last = None
for l in d['log']:
    key = (l['lab'], l['armed'], l['mode'], str(l['ready']), l['inPose'])
    if l.get('ev') or key != last:
        r = l['raw']; v = l['v']
        print(f"{l['t']:>6} {l['lab']:<7} raw={'—' if r is None else f'{r:6.2f}'} v={'—' if v is None else f'{v:6.2f}'} ready={str(l['ready']):<6} in={l['inPose']!s:<5} {'ARMED '+l['mode'] if l['armed'] else 'waiting':<12} {json.dumps(l.get('ev')) if l.get('ev') else ''}")
        last = key
