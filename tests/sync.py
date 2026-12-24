"""Two devices sharing one pretend GitHub repo. Checks that sets, edits, deletes and conflicts end up the same on both.
Run: python tests/sync.py"""
import base64, gzip, hashlib, http.server, json, os, re, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FILES, LOG, MODE = {}, [], {'private': True, 'fail': None, 'race': None}
CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*'}
sha = lambda b: hashlib.sha1(b).hexdigest()

def github(route):
    q = route.request; path = re.sub(r'^https://api\.github\.com/repos/[^/]+/[^/?]+', '', q.url).split('?')[0]
    out = lambda code, body: route.fulfill(status=code, headers=CORS, content_type='application/json', body=body if isinstance(body, bytes) else json.dumps(body))
    if q.method == 'OPTIONS': return out(204, b'')
    LOG.append((q.method, path))
    if MODE['fail']: return route.abort() if MODE['fail'] == 'offline' else out(MODE['fail'], {'message': 'no'})
    if q.headers.get('authorization') != 'Bearer ' + 'k' * 30: return out(401, {})
    if path == '': return out(200, {'private': MODE['private']})
    if path.startswith('/git/trees'): return out(200, {'tree': [{'path': p, 'sha': sha(b)} for p, b in FILES.items()]}) if FILES else out(409, {})
    if path.startswith('/git/blobs/'): return out(200, next(b for b in FILES.values() if sha(b) == path.split('/')[-1]))
    p = path.replace('/contents/', ''); d = json.loads(q.post_data)
    if MODE['race'] and p in FILES: FILES[p] = MODE['race'](FILES[p]); MODE['race'] = None
    if p in FILES and d.get('sha') != sha(FILES[p]): return out(409, {})
    FILES[p] = base64.b64decode(d['content']); out(200, {'content': {'sha': sha(FILES[p])}})

MAKE = """async L => { const T = window.__fc; let k = 0; for (const [ex, seed, kg] of L) { await T.selectExercise(ex); const sc = FCSim.scenario(ex, seed, { noise: 1, fps: 30, setup: false, halfRate: 0, reps: 6 });
  T.setWH(sc.W, sc.H); const b = performance.now() + 1e6 * ++k; T.cur.kg = kg; sc.frames.forEach(f => T.processFrame(f.lm, f.wl, b + f.t)); await T.endSet(false); const s = T.saved.at(-1); s.reps[0].key.img = 'data:image/jpeg;base64,PHOTO'; await T.DB.put(s); } }"""
SEE = "() => window.__fc.saved.map(s => [s.id, s.ex, s.kg ?? null, s.note || '', s.reps.length, s.rec.frames.length]).sort()"

def main():

    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(s, *a): super().__init__(*a, directory=str(ROOT))
        def log_message(s, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{srv.server_port}/index.html'; errs = []; bad = 0
    def check(name, ok, more=''):
        nonlocal bad; bad += not ok; print('ok  ' if ok else 'FAIL', name, '' if ok else more)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
        def device(w):
            c = b.new_context(viewport={'width': w, 'height': 800}, service_workers='block'); g = c.new_page(); g.on('pageerror', lambda e: errs.append(str(e)))
            c.route('https://api.github.com/**', github); g.goto(url); g.add_script_tag(path=str(ROOT / 'tests/sim.js')); g.wait_for_timeout(400); return g
        mac, ph = device(1200), device(393)
        def sync(g):
            for _ in range(3): g.evaluate("async () => { await window.__fc.SYNC.run(); }"); g.wait_for_timeout(50)
            return g.evaluate("window.__fc.SYNC.state")
        def link(g, key='k' * 30):
            g.click('#pHome [data-sync]'); g.fill('#syncKey', key); g.click('#syncD .go'); g.wait_for_timeout(900)
        mac.evaluate(MAKE, [['squat', 12, 80], ['bench', 40, 60]])
        MODE['private'] = False; link(mac); check('public repo refused', 'public' in mac.inner_text('#syncErr') and not FILES); MODE['private'] = True
        mac.screenshot(path='/tmp/sy_d.png')
        mac.fill('#syncKey', 'x' * 30); mac.click('#syncD .go'); mac.wait_for_timeout(500); check('wrong key explained', 'wrong' in mac.inner_text('#syncErr'), mac.inner_text('#syncErr')); check('wrong key not kept', mac.evaluate("window.__fc.SYNC.conf()") is None)
        mac.fill('#syncKey', 'k' * 30); mac.click('#syncD .go'); mac.wait_for_timeout(1500); check('first upload', len(FILES) >= 2, FILES.keys())
        raw = b''.join(gzip.decompress(v) for v in FILES.values()); check('no photos leave the device', b'PHOTO' not in raw and b'data:image' not in raw); print('     bytes per set', [len(v) for v in FILES.values()])
        ph.screenshot(path='/tmp/sy_h.png'); link(ph); check('phone has the same sets', ph.evaluate(SEE) == mac.evaluate(SEE), (ph.evaluate(SEE), mac.evaluate(SEE)))
        PTS = "() => { const s = window.__fc.saved.find(s => s.ex === 'squat'); return [...s.rec.frames.slice(0, 40).flatMap(f => [...f.lm])] }"
        a, c = mac.evaluate(PTS), ph.evaluate(PTS); check('tracking points match', len(a) == len(c) and max(abs(x - y) for x, y in zip(a, c)) < 1e-4)
        [g.evaluate("() => window.__fc.showPage('home')") for g in (mac, ph)]; check('same headline', mac.inner_text('#hFive') == ph.inner_text('#hFive'), ph.inner_text('#hFive'))
        n = len(LOG); sync(mac); sync(ph); check('nothing re-sent when nothing changed', not [x for x in LOG[n:] if x[0] == 'PUT' or 'blobs' in x[1]], LOG[n:])
        ph.reload(); ph.add_script_tag(path=str(ROOT / 'tests/sim.js')); ph.wait_for_timeout(800); n = len(LOG); sync(ph); check('still quiet after a restart', not [x for x in LOG[n:] if x[0] == 'PUT'], LOG[n:]); check('kept after a restart', ph.evaluate(SEE) == mac.evaluate(SEE))
        KG = "async v => { const T = window.__fc, s = T.saved.find(s => s.ex === 'squat'); s.kg = v; await T.DB.put(s); }"
        ph.evaluate(KG, 85); sync(ph); sync(mac); check('weight changed on phone shows on Mac', [s[2] for s in mac.evaluate(SEE) if s[1] == 'squat'] == [85]); check('Mac keeps its photo', mac.evaluate("() => window.__fc.saved.find(s => s.ex === 'squat').reps[0].key.img") == 'data:image/jpeg;base64,PHOTO')
        mac.evaluate(KG, 90); ph.wait_for_timeout(20); ph.evaluate(KG, 95); sync(ph); sync(mac); sync(ph); check('both changed: newest wins', [[s[2] for s in g.evaluate(SEE) if s[1] == 'squat'] for g in (mac, ph)] == [[95], [95]])
        ph.evaluate(MAKE, [['pullup', 5, None]]); mac.evaluate(MAKE, [['dip', 21, None]]); sync(ph); sync(mac); sync(ph); check('new sets on both end up on both', len(mac.evaluate(SEE)) == 4 and mac.evaluate(SEE) == ph.evaluate(SEE))
        mac.evaluate("() => window.__fc.showPage('train')"); mac.click('#wbDone'); mac.wait_for_timeout(300); mac.evaluate("() => window.__fc.showPage('train')"); mac.click('[data-pnew="1"]'); mac.fill('#pgName', 'Full body'); mac.click('[data-add=squat] >> nth=0'); mac.click('[data-add=bench] >> nth=0'); mac.fill('[data-i="1"][data-k="0"][data-f=kg]', '62.5'); mac.click('[data-p=save]'); mac.wait_for_timeout(200); sync(mac); sync(ph)
        PR = "() => [...window.__fc.progs.values()].map(q => [q.name, q.items.map(i => [i.ex, i.plan.length, i.plan.at(-1).reps, i.plan.at(-1).kg])])"; check('program reaches the phone', ph.evaluate(PR) == mac.evaluate(PR) and ph.evaluate(PR)[0][1][1][3] == 62.5, ph.evaluate(PR))
        ph.evaluate("() => window.__fc.showPage('train')"); ph.click('[data-pedit]', timeout=3000); ph.click('[data-p=del]'); ph.wait_for_timeout(200); sync(ph); sync(mac); check('deleted program goes from both', mac.evaluate(PR) == [], mac.evaluate(PR))
        i = mac.evaluate("() => window.__fc.saved.find(s => s.ex === 'bench').id"); mac.evaluate("() => window.__fc.showPage('history')"); mac.click('#hTab [data-t=sets]'); mac.click(f'[data-del="{i}"]'); mac.wait_for_timeout(200); sync(mac); sync(ph); check('delete reaches the phone', len(ph.evaluate(SEE)) == 3 and i not in str(ph.evaluate(SEE)))
        mac.click('text=Undo'); mac.wait_for_timeout(300); sync(mac); sync(ph); check('undo brings it back on both', len(ph.evaluate(SEE)) == 4 and mac.evaluate(SEE) == ph.evaluate(SEE))
        mac.evaluate("() => window.__fc.showPage('train')"); mac.click('[data-pnew=empty]') if mac.is_visible('[data-pnew=empty]') else None; mac.click('#pickD [data-px=squat]') if mac.is_visible('#pickD') else None; mac.click('#rqNow [data-rq=""]' if mac.locator('#rqNow').count() else '#logBtn'); mac.fill('#lgN', '12'); mac.click('#logD .go'); mac.wait_for_timeout(300); sync(mac); sync(ph); TY = "() => window.__fc.saved.filter(s => s.manual).map(s => s.trueCount)"; check('typed-in set reaches the phone', ph.evaluate(TY) == [12], ph.evaluate(TY)); mac.evaluate("async () => { const T = window.__fc, s = T.saved.find(s => s.manual); await T.deleteSets?.([s.id]); }")
        MODE['fail'] = 'offline'; ph.evaluate(KG, 100); st = sync(ph); check('offline is calm', st[0] == 'wait', st); MODE['fail'] = None; sync(ph); sync(mac); check('catches up after offline', [s[2] for s in mac.evaluate(SEE) if s[1] == 'squat'] == [100])
        MODE['fail'] = 401; st = sync(ph); check('expired key explained', 'expired' in st[1], st); check('sets stay when key expires', len(ph.evaluate(SEE)) >= 4); MODE['fail'] = None
        def other(b0): o = json.loads(gzip.decompress(b0)); o['note'] = 'other device'; o['mt'] += 1; return gzip.compress(json.dumps(o).encode())
        MODE['race'] = other; ph.evaluate(KG, 105); sync(ph); ph.wait_for_timeout(2500); sync(ph); sync(mac); check('saved at the same moment: no lost set, both agree', mac.evaluate(SEE) == ph.evaluate(SEE) and [s[2] for s in mac.evaluate(SEE) if s[1] == 'squat'] == [105], ph.evaluate(SEE))
        keep = mac.evaluate(SEE); FILES.clear(); sync(mac); check('emptied repo never deletes your sets', mac.evaluate(SEE) == keep and len(FILES) >= 4)
        check('no overflow on phone', ph.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        ph.evaluate("() => window.__fc.showPage('home')"); ph.screenshot(path='/tmp/sy_h2.png', full_page=True); check('no page errors', not errs, errs); b.close()
    print('ALL OK' if not bad else f'{bad} FAILED'); raise SystemExit(bool(bad))
main()
