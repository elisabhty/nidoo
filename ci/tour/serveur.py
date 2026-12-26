# Le Mac : donne les scènes une à une, prend la photo quand la page le demande.
import http.server,json,subprocess,sys,threading,time,os
UDID,DOSSIER,FICHIER,GRAINE=sys.argv[1:5]; os.makedirs(DOSSIER,exist_ok=True)
SC=json.load(open(FICHIER)); GR=json.load(open(GRAINE)); etat={'i':0,'depuis':time.time(),'essais':0}; res=[]
def photo(n):
    if UDID=='rien': return
    t=time.time()
    try: subprocess.run(['xcrun','simctl','io',UDID,'screenshot','--type=png',f'{DOSSIER}/{n}.png'],capture_output=True,timeout=200)
    except Exception as e: print('photo ratée',n,round(time.time()-t),flush=True)
    return time.time()-t
def relancer():
    if UDID=='rien': return
    try: subprocess.run(['xcrun','simctl','terminate',UDID,'com.getupworkspace.nidoo'],capture_output=True,timeout=60)
    except Exception: pass
    subprocess.Popen(['xcrun','simctl','launch',UDID,'com.getupworkspace.nidoo','-AppleLanguages','(fr-FR)','-AppleLocale','fr_FR'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
class H(http.server.BaseHTTPRequestHandler):
    def log_message(s,*a): pass
    def rep(s,b=b'ok'):
        s.send_response(200); s.send_header('Access-Control-Allow-Origin','*'); s.send_header('Content-Length',str(len(b))); s.end_headers(); s.wfile.write(b)
    def do_GET(s):
        if etat['i']>=len(SC): return s.rep(b'null')
        etat['depuis']=time.time(); etat['vu']=True; s.rep(json.dumps({**SC[etat['i']],'graine':GR}).encode())
    def do_POST(s):
        r=json.loads(s.rfile.read(int(s.headers['Content-Length'])))
        if etat['i']<len(SC) and r['id']==SC[etat['i']]['id']:
            r['photo']=round(photo(r['id']) or 0,1); etat['depuis']=time.time(); res.append(r); json.dump(res,open(f'{DOSSIER}/resultats.json','w'),ensure_ascii=False,indent=0)
            print(etat['i']+1,'/',len(SC),r['id'],r['photo'],r['ok'],r.get('manque',''),len(r['audit']),r['err'],flush=True); etat.update(i=etat['i']+1,depuis=time.time(),essais=0)
        s.rep()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8765),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
debut=time.time(); LIM=int(sys.argv[5]) if len(sys.argv)>5 else 2400
if UDID!='rien':
    for k in range(20): # l'iPhone simulé finit de s'installer : on attend qu'une photo soit rapide
        d=photo('chauffe'); print('chauffe',k,round(d,1),flush=True)
        if d<6 or time.time()-debut>600: break
        time.sleep(8)
    etat['depuis']=time.time(); relancer()
while etat['i']<len(SC) and time.time()-debut<LIM:
    time.sleep(1)
    if time.time()-etat['depuis']>(150 if etat.get('vu') else 300):
        n=SC[etat['i']]['id']; print('bloqué',n,flush=True); photo(n+'-bloque'); etat['essais']+=1
        if etat['essais']>1: res.append({'id':n,'ok':False,'bloque':True}); etat.update(i=etat['i']+1,essais=0)
        etat['depuis']=time.time(); relancer()
print('fin',etat['i'],'/',len(SC),round(time.time()-debut),'s')
