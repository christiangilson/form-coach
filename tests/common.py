"""Shared by bugs.py and monkey.py: a local copy of the app, filled with three made-up workouts and two programs."""
import sys, http.server, threading, pathlib
from playwright.sync_api import sync_playwright
R=str(pathlib.Path(__file__).resolve().parents[1])
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a):super().__init__(*a,directory=R)
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
SEED="""async()=>{const T=window.__fc;let k=0;const mk=async(L,days,wid,prog)=>{let off=0;for(const [ex,seed,kg] of L){await T.selectExercise(ex);const sc=FCSim.scenario(ex,seed,{noise:1,fps:30,setup:false,halfRate:0,reps:8});T.setWH(sc.W,sc.H);const b=performance.now()+1e6*++k;T.cur.kg=kg;sc.frames.forEach(f=>T.processFrame(f.lm,f.wl,b+f.t));const n=T.saved.length;await T.endSet(false);if(T.saved.length===n)continue;const s=T.saved.at(-1);const len=40000;s.start=Date.now()-days*864e5-36e5+off;s.end=s.start+len;off+=150000;s.wid=wid;await T.DB.put(s);}
 const m={id:wid,kind:'workout',done:true,prog};T.wMeta.set(wid,m);await T.DB.put(m);};
 const P=[['p-a','Push day',[['bench',80],['incline',24],['fly',15],['dip',null],['pushdown',30]]],['p-b','Pull and legs',[['squat',100],['trapdl',120],['pullup',null],['row',60],['curl',30],['kneeraise',null]]]];
 for(const [id,name,it] of P){const q={id,kind:'program',name,items:it.map(([ex,kg])=>({ex,rest:120,plan:[8,8,6].map(r=>({reps:r,kg}))}))};T.progs.set(id,q);await T.DB.put(q);}
 await mk([['squat',12,95],['squat',13,95],['trapdl',14,115],['pullup',15,null],['row',16,55]],9,'w-1','p-b');
 await mk([['bench',40,75],['bench',41,77.5],['incline',42,22],['dip',43,null],['fly',44,15]],5,'w-2','p-a');
 await mk([['squat',22,100],['squat',23,100],['trapdl',24,120],['pullup',25,null],['row',26,60],['curl',27,30]],1,'w-3','p-b');
 localStorage.removeItem('fc_sess');}"""
def seed(b,w,h,page='workbench.html',**k):
    c=b.new_context(viewport={'width':w,'height':h},service_workers='block',**k);g=c.new_page();g.on('pageerror',lambda e:print('ERR',e));g.goto(f'http://127.0.0.1:{srv.server_port}/{page}');g.add_script_tag(path=R+'/tests/sim.js');g.wait_for_timeout(300);g.evaluate(SEED);g.reload();g.wait_for_timeout(700);g.add_script_tag(path=R+'/tests/sim.js');return g
