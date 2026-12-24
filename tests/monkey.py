"""Random taps. python tests/monkey.py index.html 9 130 [first seed] [-v]"""
import sys,random,json
from common import *
PAGE,N,STEPS=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);BASE=int(sys.argv[4]) if len(sys.argv)>4 and sys.argv[4].isdigit() else 0
CHECK=r"""async()=>{const T=window.__fc,bad=[];const vis=e=>e.offsetParent!==null;
 const txt=document.body.innerText;for(const m of txt.matchAll(/.{0,30}(NaN|undefined|\[object|Infinity|null).{0,30}/g))bad.push('text: '+m[0]);
 for(const e of document.querySelectorAll('svg *'))for(const a of e.attributes)if(/NaN|undefined|Infinity/.test(a.value)&&a.name!=='aria-label'){bad.push('svg: '+a.name+'='+a.value.slice(0,40));break}
 for(const i of document.querySelectorAll('input'))if(/NaN|undefined/.test(i.value))bad.push('input '+i.id);
 if(document.documentElement.scrollWidth>innerWidth+1)bad.push('wider than screen '+document.documentElement.scrollWidth);
 const ids=T.saved.map(s=>s.id);if(new Set(ids).size!==ids.length)bad.push('same set twice');
 for(const s of T.saved){if(!s.reps.length&&!(s.manual&&s.trueCount>0))bad.push('empty set '+s.id);if(!(s.end>=s.start))bad.push('ends before start');if(s!==T.saved.find(x=>x.id===T.cur.id)&&s.reps.some(r=>r.pending))bad.push('unscored rep');if(!s.wid)bad.push('no workout');}
 const q=T.sess();if(q){if(new Set(q.items.map(i=>i.ex)).size!==q.items.length)bad.push('exercise twice');for(const i of q.items){if(!i.plan.length||i.plan.length>40)bad.push('plan '+i.plan.length);for(const x of i.plan)if(!(x.reps>=1)||x.kg!=null&&!(x.kg>=0))bad.push('plan set '+JSON.stringify(x));}}
 return bad}"""
DBC="""async()=>{const T=window.__fc,a=await T.DB.all(),b=[...T.saved,...T.wMeta.values(),...T.progs.values()],A=new Set(a.map(x=>x.id)),B=new Set(b.map(x=>x.id));const o=[];for(const i of B)if(!A.has(i))o.push('not on disk '+i);for(const i of A)if(!B.has(i))o.push('only on disk '+i);return o}"""
SET="""([ex,seed,reps])=>{const T=window.__fc;if(T.resting||document.querySelector('#pTrain').hidden)return 'no';const sc=FCSim.scenario(T.cur.ex,seed,{noise:1,fps:30,setup:false,halfRate:.15,reps});T.setWH(sc.W,sc.H);T.skipGate();window.__off=(window.__off||performance.now())+1;const b=performance.now()-sc.frames.at(-1).t-50;try{sc.frames.forEach(f=>T.processFrame(f.lm,f.wl,b+f.t))}catch(e){return 'throw '+e.stack.slice(0,300)}return T.cur.ex}"""
found={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for sd in range(BASE,BASE+N):
        R=random.Random(sd);w,h=R.choice([(393,852),(1200,860),(320,640)]);g=seed(b,w,h,PAGE);log=[];errs=[]
        g.on('pageerror',lambda e:errs.append('ERR '+(e.stack or str(e))[:260]));g.set_default_timeout(1500)
        g.on('dialog',lambda d:d.dismiss())
        g.evaluate("()=>{HTMLAnchorElement.prototype.click=function(){};const o=navigator.mediaDevices;const T=window.__fc;document.getElementById('go').onclick=()=>{T.fakeRun(true);T.openGate();T.showPage('train')}}")
        if R.random()<.15: g.evaluate("async()=>{const T=window.__fc;await T.deleteSets(T.saved.map(s=>s.id));for(const q of [...T.progs.keys()]){T.progs.delete(q);await T.DB.del(q)}T.showPage('home')}")
        for st in range(STEPS):
            r=R.random();act=''
            try:
                if r<.12: act='SET '+str(g.evaluate(SET,['',R.randrange(1,60),R.randrange(1,7)]))
                elif r<.2:
                    act=g.evaluate("""([a,b])=>{const v=[...document.querySelectorAll('dialog[open] input:not([type=file]):not([type=password]),body:not(:has(dialog[open])) input:not([type=file]):not([type=checkbox])')].filter(e=>e.offsetParent&&!e.disabled);if(!v.length)return '-';const e=v[Math.floor(a*v.length)];e.focus();e.value=b;if(e.value!==b&&b!=='')e.value='';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return 'TYPE '+(e.id||e.dataset.f)+'='+b}""",[R.random(),R.choice(['','0','-5','7','12.5','999','1e3','<b>x</b>','82.5'])])
                else:
                    act=g.evaluate("""a=>{const d=document.querySelector('dialog[open]');const v=[...(d||document).querySelectorAll('button,[data-ov],[data-stop],li[data-i],.hitem,[role=button],summary,rect.ph')].filter(e=>(e.getClientRects().length)&&!e.disabled&&!/importBtn|voice|flip|exportBtn/.test(e.id)&&!(e.dataset.s&&e.closest('#syncD')&&e.dataset.s!=='x')&&!(e.closest('#syncD')&&e.type==='submit'&&!e.dataset.s)&&!(e.dataset.ov&&Math.random()<.85)&&!(e.matches('.ph,[data-ri],[data-stop]')&&Math.random()<.7));if(!v.length)return '-';const e=v[Math.floor(a*v.length)];const n='CLICK '+(e.id||[...e.attributes].filter(x=>x.name.startsWith('data-')).map(x=>x.name+'='+x.value).join(',').slice(0,50)||e.textContent.slice(0,25));e.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));return n}""",R.random())
                    if R.random()<.35: g.wait_for_timeout(R.choice([5,60,300]))
                    if d:=False: pass
                log.append(act);bad=g.evaluate(CHECK)
            except Exception as e: bad=['TEST '+str(e)[:200]]
            if act.startswith('SET throw'): bad.append(act)
            bad+=errs;errs.clear()
            for x in bad:
                k=x[:60]
                if k not in found: found[k]=(sd,st,x,log[-6:]);print('!!',sd,w,x,'\n     after',log[-6:],flush=True)
            if st%25==24:
                g.wait_for_timeout(500)
                for x in g.evaluate(DBC):
                    k=x[:12]
                    if k not in found: found[k]=1;print('!!',sd,'disk',x,log[-25:],flush=True)
        if '-v' in sys.argv: print(sd,w,log)
        g.context.close()
print(N*STEPS,'taps,',len(found),'kinds of problem')
