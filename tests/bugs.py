"""Every bug fixed so far, checked again.  python tests/bugs.py [index.html|workbench.html]"""
from common import *
import common, time
import sys
PAGE=sys.argv[1] if len(sys.argv)>1 else 'index.html'
BIG="""async()=>{const T=window.__fc;const base=T.saved[0];const out=[];for(let i=0;i<300;i++){for(let j=0;j<8;j++){const s={...base,id:'x'+i+'-'+j,wid:'wx-'+i,start:Date.now()-(i+20)*864e5+j*2e5,end:Date.now()-(i+20)*864e5+j*2e5+4e4,ex:['bench','squat','dip','row'][j%4]};out.push(s);T.saved.push(s);}}
 T.startProg('p-a');const t=performance.now();T.showPage('train');const a=performance.now()-t;const u=performance.now();for(let i=0;i<10;i++)T.allWorkouts();return {sets:T.saved.length,showTrain:Math.round(a),allWorkouts:+((performance.now()-u)/10).toFixed(1)};}"""
def t(name,ok,more=''):print('ok  ' if ok else 'BUG ',name,more)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    g=seed(b,1100,850,PAGE);errs=[];g.on('pageerror',lambda e:errs.append(str(e)[:120]))
    print(g.evaluate(BIG))
    g=seed(b,1100,850,PAGE);g.on('pageerror',lambda e:errs.append(str(e)[:120]))
    # train it button on a lift with no sets
    g.evaluate("async()=>{const T=window.__fc;await T.deleteSets(T.saved.filter(s=>s.ex==='dip').map(s=>s.id));T.showPage('home')}")
    g.click('[data-five=dip]');g.click('[data-fgo]');g.wait_for_timeout(300);t('Train it button',not errs,errs);errs.clear()
    # renamed workout
    g=seed(b,1100,850,PAGE);g.on('pageerror',lambda e:errs.append(str(e)[:120]))
    g.evaluate("async()=>{const T=window.__fc;const m={...T.wMeta.get('w-3'),name:'My renamed one'};T.wMeta.set('w-3',m);T.showPage('home')}");t('renamed workout name on Home','renamed' in g.inner_text('#gymStat'),g.inner_text('#gymStat'))
    # weight typed on the "all sets done" rest screen adds a set
    r=g.evaluate("""async()=>{const T=window.__fc;T.startProg('p-a');await new Promise(r=>setTimeout(r,200));T.editItem('bench',i=>{i.plan=[{reps:8,kg:null}]});T.showPage('train');T.fakeRun(true);const sc=FCSim.scenario('bench',40,{noise:1,fps:30,setup:false,halfRate:0,reps:6});await T.selectExercise('bench');T.setWH(sc.W,sc.H);T.skipGate();const b=performance.now()+100;sc.frames.forEach(f=>T.processFrame(f.lm,f.wl,b+f.t));await T.endSet(false);T.paintRest(true);const g0=T.goalOf('bench');const i=document.getElementById('rKg');if(!i)return 'no input';i.value=80;i.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,200));return [g0,T.goalOf('bench')];}""");t('weight on finished exercise keeps set count',r[0]==r[1],r)
    # corrected count lost on carry on
    r=g.evaluate("""async()=>{const T=window.__fc;const x=T.saved.at(-1);document.querySelector('[data-r=rp]').click();await new Promise(r=>setTimeout(r,200));const a=x.trueCount;const k=document.querySelector('[data-r=back]');k.click();await T.endSet(false);await new Promise(r=>setTimeout(r,200));return [a,T.saved.find(s=>s.id===x.id).trueCount??null];}""");t('corrected count survives "carry on"',r[0]==r[1],r)
    # fixing set 1 moves set 3
    r=g.evaluate("""async()=>{const T=window.__fc;T.fakeRun(false);T.saveSess({at:Date.now(),id:null,items:[{ex:'row',rest:90,plan:[{reps:8,kg:60},{reps:8,kg:60},{reps:8,kg:60}]}]});const w=T.allWorkouts()[0].id;for(const k of [0,1]){const o={id:'m'+k,sport:'gym',ex:'row',start:Date.now()+k,end:Date.now()+k,reps:[],rec:{W:1,H:1,frames:[]},starred:false,note:'',wid:w,kg:60,trueCount:8,manual:true};await T.DB.put(o);T.saved.push(o);}await T.selectExercise('row');document.querySelector('[data-open=m0]').click();document.getElementById('lgKg').value=50;document.querySelector('#logD .go').click();await new Promise(r=>setTimeout(r,200));return T.sess().items.find(i=>i.ex==='row').plan.map(x=>x.kg);}""");t('fixing an old set leaves later sets alone',r[2]==60,r)
    # backup keeps program link
    r=g.evaluate("""async()=>{const T=window.__fc;const f=new File([JSON.stringify({app:'form-coach',version:2,sets:[],workouts:[{id:'w-imp',kind:'workout',done:true,prog:'p-a'}],programs:[]})],'b.json');const d=new DataTransfer();d.items.add(f);const i=document.getElementById('importFile');i.files=d.files;i.dispatchEvent(new Event('change'));await new Promise(r=>setTimeout(r,300));return T.wMeta.get('w-imp')?.prog??null}""");t('backup keeps which program a workout used',r=='p-a',r)
    g=seed(b,1100,850,PAGE);g.on('pageerror',lambda e:errs.append(str(e)[:120]))
    # pending rep saved when app goes to background
    r=g.evaluate("""async()=>{const T=window.__fc;T.saveSess(null);T.showPage('train');await T.selectExercise('curl');await T.selectExercise('bench');T.fakeRun(true);const sc=FCSim.scenario('bench',40,{noise:1,fps:30,setup:false,halfRate:0,reps:3});T.setWH(sc.W,sc.H);T.skipGate();const b=performance.now()+100;let n=0;for(const f of sc.frames){T.processFrame(f.lm,f.wl,b+f.t);if(T.cur.reps.filter(r=>!r.partial).length===2&&T.cur.reps.some(r=>r.pending))break;}Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});const id=T.cur.id;window.__p=T.cur.reps.length;document.dispatchEvent(new Event('visibilitychange',{bubbles:true}));await new Promise(r=>setTimeout(r,300));const s=T.saved.find(s=>s.id===id);if(!s)return ['unsaved',window.__p,document.visibilityState];return s?s.reps.map(r=>!!r.pending):null}""");t('closing mid-rep saves a finished rep',r is not None and not any(r),r)
    # closing a replay returns to the set
    g=seed(b,1100,850,PAGE);r=g.evaluate("""async()=>{const T=window.__fc;T.openReport(T.saved[0].id);document.getElementById('rpReplay').click();await new Promise(r=>setTimeout(r,200));document.getElementById('rLive').click();await new Promise(r=>setTimeout(r,200));return document.getElementById('pReport').hidden}""");t('closing a replay goes back to the set',r is False)
    # double end
    r=g.evaluate("""async()=>{const T=window.__fc;T.showPage('train');await T.selectExercise('bench');T.fakeRun(true);const sc=FCSim.scenario('bench',40,{noise:1,fps:30,setup:false,halfRate:0,reps:3});T.setWH(sc.W,sc.H);T.skipGate();const b=performance.now()+100;sc.frames.forEach(f=>T.processFrame(f.lm,f.wl,b+f.t));const said=[];const u=speechSynthesis.speak;speechSynthesis.speak=x=>said.push(x.text);await Promise.all([T.endSet(false),T.endSet(false)]);speechSynthesis.speak=u;return said.filter(x=>/done/.test(x))}""");t('a set ends once',len(r)<=1,r)
    c=b.new_context(service_workers='block',permissions=['camera']);g=c.new_page()
    for how in ('model fails','cancelled'):
        c.unroute_all()
        if how=='cancelled': c.route('**/cdn.jsdelivr.net/**',lambda r:None)
        else: c.route('**/cdn.jsdelivr.net/**',lambda r:r.abort())
        g.goto(f'http://127.0.0.1:{srv.server_port}/{PAGE}');g.wait_for_timeout(300)
        g.evaluate("()=>{window.S=[];const o=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async k=>{const s=await o(k);S.push(s);return s};const T=window.__fc;T.editItem('bench');T.showPage('train')}")
        g.click('#go');g.wait_for_timeout(1500)
        if how=='cancelled': g.click('#wbDone');g.wait_for_timeout(400)
        t('camera is off when start '+how,g.evaluate("()=>S.length>0&&S.every(s=>s.getTracks().every(t=>t.readyState==='ended'))"),g.evaluate("()=>[S.length,document.getElementById('go').disabled,document.getElementById('loadMsg').textContent]"))
    print('page errors',errs)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    g=seed(b,1000,800,'index.html');u=f'http://127.0.0.1:{srv.server_port}/';o=g.context.new_page();o.goto(u+'workbench.html');o.wait_for_timeout(600)
    n0=o.evaluate("window.__fc.saved.length");g.evaluate("async()=>{const T=window.__fc;await T.deleteSets([T.saved.at(-1).id]);const s=T.saved[0];s.kg=123;await T.DB.put(s);await T.DB.put({...T.wMeta.get('w-1'),name:'From tab one'});T.wMeta.get('w-1').name='From tab one'}");o.wait_for_timeout(500)
    t('second page follows the first',o.evaluate("()=>{const T=window.__fc;return [T.saved.length,T.saved[0].kg,T.workoutOf('w-1').name]}")==[n0-1,123,'From tab one'])
    g.evaluate("()=>window.__fc.showPage('history')");o.evaluate("async()=>{const T=window.__fc;await T.deleteSets(T.saved.filter(s=>s.wid==='w-2').map(s=>s.id))}");g.wait_for_timeout(500);t('and the other way',g.locator('#hList .wrow').count()==2,g.locator('#hList .wrow').count())
    g=seed(b,1000,800,PAGE)
    r=g.evaluate("()=>{const T=window.__fc,s=T.saved[0].rec.frames,a=s.slice(0,5),b=s.slice(-5).map(f=>({...f,t:a[4].t+2800+f.t-s.at(-5).t}));const z=T.sampleAt([...a,...b],a[4].t+1500);return [...z.lm].some(isNaN)}");t('replay across a gap',r is False)
    r=g.evaluate("""()=>{const T=window.__fc;T.openWorkout(T.allWorkouts()[0].id);return [...document.querySelectorAll('svg *')].some(e=>[...e.attributes].some(a=>/NaN/.test(a.value)))}""");t('no broken charts',not r)
    # deep enough can't also be "not low enough"
    r=g.evaluate("async()=>{const T=window.__fc,s=T.saved.find(x=>x.ex==='bench');for(const r of s.reps)if(!r.partial){r.rom=93;r.faults=['be_depth','short','tempo']}await T.DB.put(s);return s.id}");g.reload();g.wait_for_timeout(700)
    t('a rep on target is never also too short',g.evaluate("id=>window.__fc.saved.find(s=>s.id===id).reps.filter(r=>!r.partial).every(r=>r.faults.join()==='tempo')",r))
    # a set saved with an unmeasured rep is mended on load
    r=g.evaluate("""async()=>{const T=window.__fc,s=T.saved.find(x=>x.ex==='squat'),l=s.reps.filter(r=>!r.partial).at(-1);window.__was=l.rom;delete l.rom;l.pending=true;await T.DB.put(s);return [s.id,window.__was]}""");g.reload();g.wait_for_timeout(700)
    q=g.evaluate("id=>{const l=window.__fc.saved.find(s=>s.id===id).reps.filter(r=>!r.partial).at(-1);return [!!l.pending,l.rom]}",r[0]);t('half-saved rep mended on load',not q[0] and abs(q[1]-r[1])<8,[r[1],q])
    # offline and slow
    c=b.new_context();g=c.new_page();g.goto(u+PAGE);g.evaluate("()=>navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready)");g.wait_for_timeout(800);g.reload();g.wait_for_timeout(500)
    c.set_offline(True);common.H.do_GET_=common.H.do_GET
    def dead(s):s.close_connection=True
    common.H.do_GET=dead
    for x in ('index.html','workbench.html','workbench.html?x=1'):
        g.goto(u+x);t('offline '+x,g.evaluate("()=>!!window.__fc"),g.title())
    c.set_offline(False)
    def slow(s):time.sleep(12);common.H.do_GET_(s)
    common.H.do_GET=slow;a=time.time();g.goto(u+PAGE+'?slow=1',wait_until='commit');t('slow Wi-Fi opens the saved copy',2<time.time()-a<5,round(time.time()-a,1));common.H.do_GET=common.H.do_GET_
    # phone turned: new picture shape
    b2=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']);c=b2.new_context(service_workers='block',permissions=['camera']);g=c.new_page()
    STUB="export const FilesetResolver={forVisionTasks:async()=>({})};export const PoseLandmarker={createFromOptions:async()=>({detectForVideo:()=>({landmarks:[],worldLandmarks:[]}),close(){}})};"
    c.route('**/cdn.jsdelivr.net/**',lambda r:r.fulfill(body=STUB,content_type='text/javascript',headers={'access-control-allow-origin':'*'}))
    e=[];g.on('pageerror',lambda x:e.append(str(x)));g.goto(u+PAGE);g.wait_for_timeout(300);g.evaluate("()=>{const T=window.__fc;T.editItem('bench');T.showPage('train')}");g.click('#go');g.wait_for_timeout(1500)
    a=g.evaluate("()=>[cv.width,cv.height]");g.evaluate("async()=>{const s=await navigator.mediaDevices.getUserMedia({video:{width:{exact:480},height:{exact:640}}}).catch(()=>navigator.mediaDevices.getUserMedia({video:{width:320,height:240}}));vid.srcObject=s;await vid.play()}");g.wait_for_timeout(1200)
    r=g.evaluate("()=>[cv.width,cv.height,vid.videoWidth,vid.videoHeight]");t('picture shape follows the camera',a!=r[:2] and r[:2]==r[2:],[a,r]);
    g.click('#stop',force=True) if g.is_visible('#stop') else 0;g.wait_for_timeout(500);t('camera off after finishing',g.evaluate("()=>document.getElementById('go').disabled===false"));t('no page errors',not e,e)
