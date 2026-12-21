"""How shaky is the 3D body, and how close is it to the true movement?
Films simulated lifters with realistic tracking errors, then compares three versions with the known true pose:
  points = copying the tracked 3D points (the old way), live = lift model during a set, replay = lift model in replays.
  error = average angle between each drawn limb and the true limb. shake = fast tremble that isn't real movement, in degrees measured against
  the same movement filmed with perfect tracking (so delay counts as error, not shake)."""
import argparse, pathlib
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser(); ap.add_argument('--seeds', type=int, default=6); ap.add_argument('--start', type=int, default=300); A = ap.parse_args()
root = pathlib.Path(__file__).resolve().parent.parent
JS = r"""({ex, seed}) => { const T = window.__fc, D = 180 / Math.PI;
  const seg = { shin: ['kn', 'an'], thigh: ['hip', 'kn'], torso: ['hip', 'sh'], upper: ['sh', 'el'], fore: ['el', 'wr'] };
  const idx = { sh: [11, 12], el: [13, 14], wr: [15, 16], hip: [23, 24], kn: [25, 26], an: [27, 28] };
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const truth = (f, k, s) => { const S = s ? 'R' : 'L', a = f.truth[seg[k][0] + S], b = f.truth[seg[k][1] + S]; return unit([b.x - a.x, b.y - a.y, b.z - a.z]); };
  const base = f => { const a = f.truth.hipL, b = f.truth.hipR; return unit([a.x - b.x, 0, a.z - b.z]); };
  const film = noise => { const sc = FCSim.scenario(ex, seed, { setup: false, fps: 30, noise });
  T.setWH(sc.W, sc.H); T.setEx(ex); T.liftLive.ex = null;
  const fr = sc.frames.filter(f => f.lm && f.wl), cam = sc.right, away = [cam.z, 0, -cam.x];
  const toWorld = d => [d.x * cam.x + d.z * away[0], -d.y, d.x * cam.z + d.z * away[2]];
  const est = { points: [], live: [], replay: [] };
  const set = { ex, rec: { W: sc.W, H: sc.H, frames: fr.map(f => ({ t: f.t, lm: T.packLm(f.lm), wl: Float32Array.from(f.wl.flatMap(p => [p.x, p.y, p.z])) })) } };
  const mirror = p => [0, 1].map(s => k => { const d = p[k === 'torso' ? k : k + 'lr'[s]]; return unit([d.x * (s ? -1 : 1), d.y, d.z]); });
  for (const f of fr) {
    const [, swl] = T.smoothLive(f.lm, f.wl, f.t), w = T.rigidBones(swl, T.liveBoneLengths(swl));
    est.points.push([0, 1].map(s => k => { const a = w[idx[seg[k][0]][s]], b = w[idx[seg[k][1]][s]]; return unit(toWorld({ x: b.x - a.x, y: b.y - a.y, z: b.z - a.z })); }));
    est.live.push(mirror(T.liftPoseLive(f.lm, f.wl, ex, f.t))); est.replay.push(mirror(T.liftPoseReplay(set, f.t)));
  }
  return { fr, est }; };
  const N = film(1), P = film(0), { fr, est } = N, clean = new Map(P.fr.map((f, i) => [f.t, i]));
  const out = {}, body = (f, v) => { const l = base(f), z = [-l[2], 0, l[0]]; return [dot(v, l), v[1], dot(v, z)]; };
  for (const m in est) { let e = 0, q = 0, n = 0, c = 0;
    for (const k in seg) for (const s of [0, 1]) {
      const D3 = fr.map((f, i) => { const tr = m === 'points' ? truth(f, k, s) : body(f, truth(f, k, s)), v = est[m][i][s](k); return [v[0] - tr[0], v[1] - tr[1], v[2] - tr[2]]; });
      for (let i = 20; i < fr.length - 5; i++) { e += 2 * Math.asin(Math.min(1, Math.hypot(...D3[i]) / 2)) * D; n++;
        const E = j => { const c = clean.get(fr[j].t); if (c == null) return null; const x = est[m][j][s](k), y = P.est[m][c][s](k); return [x[0] - y[0], x[1] - y[1], x[2] - y[2]]; };
        const w = []; for (let j = -4; j <= 4; j++) w.push(E(i + j)); if (w.some(x => !x || !isFinite(x[0] + x[1] + x[2]))) continue;
        for (let a = 0; a < 3; a++) q += ((w[4][a] - w.reduce((g, x) => g + x[a] / 9, 0)) * D) ** 2; c++; } }
    out[m] = [e / n, c > 100 ? Math.sqrt(q / c) : null]; }
  return out; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto((root / 'index.html').as_uri()); pg.add_script_tag(path=str(root / 'tests/sim.js')); pg.wait_for_timeout(400)
    tot = {}; print(f"{'':10}" + ''.join(f'{m:>18}' for m in ['points', 'live', 'replay'])); print(f"{'':10}" + '     error   shake' * 3)
    for ex in ['squat', 'pushup', 'curl', 'press', 'trapdl', 'shrug', 'bench', 'rdl', 'pullup']:
        rs = [pg.evaluate(JS, {'ex': ex, 'seed': A.start + i}) for i in range(A.seeds)]; line = f'{ex:10}'
        for m in ['points', 'live', 'replay']:
            e, q = (sum(v) / max(1, len(v)) for v in ([r[m][i] for r in rs if r[m][i] is not None] for i in (0, 1))); tot.setdefault(m, []).append((e, q)); line += f'{e:9.1f}°{q:6.2f}° '
        print(line)
    print(f"{'ALL':10}" + ''.join(f'{sum(x[0] for x in tot[m]) / 9:9.1f}°{sum(x[1] for x in tot[m]) / 9:6.2f}° ' for m in tot)); print('page errors:', errs); b.close()
