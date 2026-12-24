"""The live widget against a pretend GitHub: turning on, sending after a change, bad key, offline, same page with a new key.
Run: python tests/live.py"""
import json
from common import *
G,LOG,MODE={},[],{'fail':None}
def github(r):
    q=r.request;C={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'}
    out=lambda c,b:r.fulfill(status=c,headers=C,content_type='application/json',body=json.dumps(b))
    if q.method=='OPTIONS':return out(200,{})
    LOG.append((q.method,q.url))
    if MODE['fail']:return r.abort()
    if q.headers.get('authorization') not in('Bearer '+'k'*30,'Bearer '+'n'*30):return out(401,{})
    if q.method=='GET':return out(200,list(G.values()))
    d=json.loads(q.post_data);i=q.url.split('/gists')[1].strip('/') or 'abc123'
    if q.method=='PATCH' and i not in G:return out(404,{})
    G[i]={'id':i,'owner':{'login':'me'},'public':d['public'],'description':d['description'],'files':d['files']};out(200,G[i])
now=lambda:json.loads(G['abc123']['files']['form-coach.json']['content'])
def t(n,ok,m=''):print('ok  ' if ok else 'BUG ',n,'' if ok else m)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);g=seed(b,402,780,has_touch=True);er=[];g.on('pageerror',lambda e:er.append(str(e)))
    g.context.route('https://api.github.com/**',github);g.evaluate("window.__fc.LIVE.start();window.__fc.showPage('home')");g.wait_for_timeout(1800);t('sends nothing until it is on',not LOG,LOG)
    g.click('[data-live]');g.wait_for_timeout(200);g.screenshot(path='/tmp/live1.png');g.fill('#liveKey','x'*30);g.click('#liveD .go');g.wait_for_timeout(300);t('wrong key says so','wrong' in g.inner_text('#liveErr'),g.inner_text('#liveErr'))
    g.fill('#liveKey','k'*30);g.click('#liveD .go');g.wait_for_timeout(400);g.screenshot(path='/tmp/live2.png');d=now();t('unlisted page made',G['abc123']['public'] is False)
    t('five numbers and the last workout only',set(d)=={'at','five','recent','start','end','sets'} and len(d['five'])==5 and len(d['sets'])==6,d)
    t('address for the widget',g.evaluate("window.__fc.LIVE.conf().url")=='https://gist.githubusercontent.com/me/abc123/raw/form-coach.json');g.click('[data-l=x]')
    n=len(LOG);g.evaluate("async()=>{const T=window.__fc,s=T.saved.at(-1);s.trueCount=11;await T.DB.put(s)}");g.wait_for_timeout(3600);t('a corrected set goes out by itself',now()['sets'][-1]['reps']==11 and len(LOG)==n+1,(now()['sets'][-1],LOG[n:]))
    n=len(LOG);g.evaluate("window.__fc.LIVE.later(10)");g.wait_for_timeout(300);t('nothing new, nothing sent',len(LOG)==n)
    MODE['fail']=1;g.evaluate("async()=>{const T=window.__fc,s=T.saved.at(-1);s.trueCount=12;await T.DB.put(s)}");g.wait_for_timeout(3600);t('offline is shown','Offline' in g.inner_text('[data-live]'),g.inner_text('[data-live]'));MODE['fail']=None
    g.evaluate("dispatchEvent(new Event('online'))");g.wait_for_timeout(1500);t('goes out when back online',now()['sets'][-1]['reps']==12)
    g.evaluate("window.__fc.deleteSets([window.__fc.saved.at(-1).id])");g.wait_for_timeout(3600);t('a deleted set leaves',len(now()['sets'])==5)
    g.evaluate("window.__fc.LIVE.off()");g.evaluate("window.__fc.LIVE.turnOn('n'.repeat(30))");g.wait_for_timeout(400);t('new key, same page',len(G)==1 and g.evaluate("window.__fc.LIVE.conf().id")=='abc123')
    g.screenshot(path='/tmp/live3.png',full_page=True);t('no page errors',not er,er)
