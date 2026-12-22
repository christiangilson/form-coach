"""Rep-counting benchmark.

Runs simulated sets (tests/sim.js) through the app's real counting code in headless Chrome
and compares the count with the truth.

    python tests/bench.py                      # benchmark index.html
    python tests/bench.py --app old.html       # benchmark another copy of the app
    python tests/bench.py --sets 30 --json out.json

Needs: pip install playwright, and Chrome/Chromium.
"""
import argparse, json, os, pathlib, statistics, sys
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
EXERCISES = ['squat', 'pushup', 'curl', 'press', 'trapdl', 'shrug', 'bench', 'rdl', 'pullup', 'dip', 'bayes', 'pushdown', 'incline', 'fly', 'latraise', 'revfly', 'sapd', 'row', 'kneeraise']

head, legs, toes = list(range(11)), list(range(25, 33)), list(range(29, 33))
# --cropped: everything the setup text says can be left out of the picture
OUT = {'squat': head + toes, 'trapdl': head + toes, 'rdl': head + toes, 'curl': head + legs, 'press': [23, 24] + legs,
       'shrug': list(range(13, 33)), 'pushup': head + legs, 'bench': head + legs, 'pullup': [23, 24] + legs, 'dip': head + legs, 'bayes': head + legs, 'pushdown': head + legs, 'incline': head + legs, 'fly': [23, 24] + legs, 'latraise': head + legs, 'revfly': [23, 24] + legs, 'sapd': head + legs, 'row': head + legs, 'kneeraise': list(range(11)) + list(range(27, 33))}

RUN = r"""
async ({ex, seed, over}) => {
  const T = window.__fc;
  const sc = FCSim.scenario(ex, seed, over || {});
  const chip = document.querySelector(`.chip[data-k="${ex}"]`);
  if (T.selectExercise) await T.selectExercise(ex);
  else if (!chip.getAttribute('aria-pressed') || chip.getAttribute('aria-pressed') === 'false') { chip.click(); await new Promise(r => setTimeout(r, 30)); }
  await T.endSet(false);
  T.setWH(sc.W, sc.H);
  const base = performance.now() + 1e6 * Math.random();
  for (const f of sc.frames) T.processFrame(f.lm, f.wl, base + f.t);
  // two seconds of nobody in view so anything pending is settled
  const tEnd = base + sc.frames[sc.frames.length - 1].t;
  for (let i = 1; i <= 60; i++) T.processFrame(null, null, tEnd + i * 33);
  if (T.flush) T.flush(tEnd + 2100);
  const reps = T.cur.reps;
  const counted = reps.filter(r => !r.partial).length;
  return { ex, seed, truth: sc.truth, counted, half: reps.length - counted, opt: sc.opt };
}
"""

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--app', default=str(HERE.parent / 'index.html'))
    ap.add_argument('--sets', type=int, default=24, help='simulated sets per exercise')
    ap.add_argument('--start', type=int, default=1, help='first seed (use a fresh range to test on sets the code was not tuned on)')
    ap.add_argument('--only', default='', help='comma-separated exercises')
    ap.add_argument('--json', default='')
    ap.add_argument('--near', action='store_true', help='shrugs only: camera close, head and shoulders fill the picture')
    ap.add_argument('--from-go', action='store_true', help='start in position, as after the 3-2-1, instead of walking in')
    ap.add_argument('--cropped', action='store_true', help='hide every body part that is allowed out of the picture')
    ap.add_argument('--chrome', default=os.environ.get('CHROME', '/usr/bin/google-chrome'))
    a = ap.parse_args()
    exs = a.only.split(',') if a.only else EXERCISES
    rows = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=a.chrome if os.path.exists(a.chrome) else None, args=['--no-sandbox'])
        pg = b.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(pathlib.Path(a.app).resolve().as_uri())
        pg.add_script_tag(path=str(HERE / 'sim.js'))
        pg.wait_for_timeout(300)
        pg.evaluate("() => window.__fc.showPage('train')")
        for ex in exs:
            for seed in range(a.start, a.start + a.sets):
                rows.append(pg.evaluate(RUN, {'ex': ex, 'seed': seed, 'over': {**({'hide': OUT[ex]} if a.cropped else {}), **({'near': True} if a.near else {}), **({'setup': False} if a.from_go else {})}}))
        if errs:
            print('Page errors:', errs[:5], file=sys.stderr)
        b.close()
    print_table(rows, exs)
    if a.json:
        json.dump(rows, open(a.json, 'w'))

def print_table(rows, exs):
    print(f"{'exercise':<10}{'sets':>5}{'exact':>8}{'±1':>7}{'avg err':>9}{'over':>6}{'under':>6}")
    tot = []
    for ex in exs:
        r = [x for x in rows if x['ex'] == ex]
        if not r: continue
        e = [x['counted'] - x['truth'] for x in r]; tot += e
        print(f"{ex:<10}{len(r):>5}{100*sum(v == 0 for v in e)/len(e):>7.0f}%{100*sum(abs(v) <= 1 for v in e)/len(e):>6.0f}%"
              f"{statistics.mean(abs(v) for v in e):>9.2f}{sum(v > 0 for v in e):>6}{sum(v < 0 for v in e):>6}")
    print(f"{'ALL':<10}{len(tot):>5}{100*sum(v == 0 for v in tot)/len(tot):>7.0f}%{100*sum(abs(v) <= 1 for v in tot)/len(tot):>6.0f}%"
          f"{statistics.mean(abs(v) for v in tot):>9.2f}{sum(v > 0 for v in tot):>6}{sum(v < 0 for v in tot):>6}")

if __name__ == '__main__':
    main()
