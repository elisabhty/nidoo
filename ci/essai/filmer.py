import json,os,re,shutil,signal,subprocess as sp,sys,time
app,films=sys.argv[1:3]; ID='com.getupworkspace.nidoo'; os.makedirs(films,exist_ok=True)
def x(*a,t=240):
    d=time.time()
    try: r=sp.run(['xcrun','simctl',*a],capture_output=True,text=True,timeout=t); s=(r.stdout+r.stderr).strip()[-160:]
    except sp.TimeoutExpired: s='TROP LONG'
    print('%5.1f s'%(time.time()-d),a[0],a[-1][-40:],'|',s if a[0] not in('list',) else '',flush=True); return s
d=json.loads(sp.run(['xcrun','simctl','list','devices','available','-j'],capture_output=True,text=True).stdout)['devices']
tel=[(v['name'],v['udid']) for k,l in sorted(d.items()) if 'iOS' in k for v in l]
grand=[u for n,u in tel if re.search(r'iPhone \d+ Pro Max$',n)][-1]; petit=([u for n,u in tel if re.search(r'iPhone (SE|\d+e)',n)] or [None])[-1]
nuit=open(app+'/public/essai-demo.js').read(); v={'nuit':nuit,'jour':nuit.replace('try{if(!localStorage',"e['nidoo.ciel']='-36.8,174.8';try{if(!localStorage",1),'premiere':''}
for U,nom,quoi in ((grand,'grand',('nuit','jour','premiere')),(petit,'petit',('nuit',))):
    if not U: continue
    x('boot',U); x('bootstatus',U,'-b',t=400); x('status_bar',U,'override','--time','9:41','--batteryState','charged','--batteryLevel','100'); time.sleep(20)
    for q in quoi:
        x('uninstall',U,ID); open(app+'/public/essai-demo.js','w').write(v[q]); x('install',U,app)
        for tour in (1,2):
            p=sp.Popen(['xcrun','simctl','io',U,'recordVideo','--codec','h264','-f',f'{films}/{nom}-{q}-{tour}.mov'],start_new_session=True,preexec_fn=lambda:signal.signal(signal.SIGINT,signal.SIG_DFL))
            time.sleep(4); x('launch',U,ID); time.sleep(16); p.send_signal(signal.SIGINT)
            try: p.wait(40)
            except sp.TimeoutExpired: p.kill(); print('film coupé',nom,q,tour,flush=True)
            x('terminate',U,ID); time.sleep(1)
    x('shutdown',U)
