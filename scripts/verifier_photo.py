"""Test local : lancer Vite en mode demo sur le port 5199, puis ce script avec Playwright.
Caméra synthétique uniquement, aucune prise de vue ni publication réelle.
"""
import os,json
from demo_ecrans import Ecran,deux
from playwright.sync_api import sync_playwright
CAMERA="""() => {
  window.__camera={opened:0,stopped:0};
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async ()=>{
    window.__camera.opened++;
    let c=document.createElement('canvas');c.width=1920;c.height=1440;
    let x=c.getContext('2d');const render=()=>{x.fillStyle='#779882';x.fillRect(0,0,1920,1440);x.fillStyle='#c89c72';x.fillRect(320,300,1200,800);x.fillStyle='#29465b';x.fillRect(680,480,500,500);};
    render();let id=setInterval(render,100);let s=c.captureStream(10);
    for(const t of s.getTracks()){const stop=t.stop.bind(t);t.stop=()=>{clearInterval(id);window.__camera.stopped++;stop();}}
    return s;
  }});
}"""
with sync_playwright() as pw:
 for w,h in [(390,844),(375,667)]:
  e=Ecran(pw,'fr',w,h,quand='2026-12-29T22:24:00+01:00')
  e.c.add_init_script('('+CAMERA+')()')
  g=deux(e,relie=False)
  e.ouvrir('',g)
  e.p.evaluate("document.documentElement.style.setProperty('--sab','34px');document.documentElement.style.setProperty('--sat','47px')")
  e.toucher('Défi du jour')
  e.p.get_by_role('button',name='Prendre la photo',exact=True).last.click()
  cam=e.p.locator('.appareil:not(.fantome)')
  cam.get_by_role('button',name='Prendre la photo',exact=True).click(timeout=15000)
  cam.get_by_role('button',name='Utiliser la photo').wait_for()
  print('camera after capture', e.p.evaluate('window.__camera'),flush=True)
  e.p.wait_for_function('window.__camera.stopped === window.__camera.opened')
  n=e.p.evaluate('window.__camera.opened')
  # la caméra ne redémarre pas tant que la photo est affichée
  e.p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
  assert e.p.evaluate('window.__camera.opened')==n
  cam.get_by_role('button',name='Reprendre').click()
  cam.get_by_role('button',name='Prendre la photo',exact=True).click(timeout=15000)
  cam.get_by_role('button',name='Utiliser la photo').wait_for()
  e.p.wait_for_function('window.__camera.stopped === window.__camera.opened')
  print('camera after retake',e.p.evaluate('window.__camera'),flush=True)
  # A chaque image du passage, l'ancien tirage ou l'éditeur déjà décodé doit être visible.
  e.p.evaluate("""() => {
    window.__handoff=[]; window.__mesurer=true;
    const mesurer=()=>{if(!window.__mesurer)return;
      const c=document.querySelector('.appareil:not(.fantome) img[alt="La photo que tu viens de prendre"]');
      const p=document.querySelector('img[alt="Aperçu de la photo"]');
      window.__handoff.push({camera:!!(c?.complete&&c.naturalWidth),photo:!!(p?.complete&&p.naturalWidth),fantome:!!document.querySelector('.appareil.fantome')});
      requestAnimationFrame(mesurer);
    }; mesurer();
  }""")
  cam.get_by_role('button',name='Utiliser la photo').click()
  e.p.wait_for_function("!document.querySelector('.appareil')")
  preview=e.p.get_by_alt_text('Aperçu de la photo')
  preview.wait_for()
  e.p.wait_for_function("document.querySelector('img[alt=\"Aperçu de la photo\"]').naturalWidth>0")
  panel=e.p.locator('[data-nidoo-sheet]').last
  print('sheet',panel.inner_text(),flush=True)
  report=panel.evaluate("""el=>{const img=el.querySelector('img[alt="Aperçu de la photo"]'), p=img.closest('.flow-root').querySelector('p');const b=el.querySelector('.nidoo-sheet-scroll');return {phrase:p.textContent,ws:getComputedStyle(p).whiteSpace,width:p.clientWidth,scrollWidth:p.scrollWidth,height:p.clientHeight,scrollHeight:p.scrollHeight,photo:img.getBoundingClientRect().toJSON(),original:[img.naturalWidth,img.naturalHeight],footer:el.querySelector('.defi-photo-envoyer').getBoundingClientRect().toJSON(),boite:[b.clientHeight,b.scrollHeight]}}""")
  print(w,h,json.dumps(report),flush=True)
  assert report['ws']=='normal' and report['scrollWidth']<=report['width'] and report['scrollHeight']<=report['height']+1
  assert max(report['original'])<=1280
  assert report['footer']['bottom']<=h
  assert e.p.locator('.appareil.fantome').count()==0
  frames=e.p.evaluate('window.__mesurer=false;window.__handoff')
  assert all((f['camera'] or f['photo']) and not f['fantome'] for f in frames), frames
  print('images du passage:',len(frames),flush=True)
  first=preview.bounding_box()
  e.p.wait_for_timeout(800)
  second=preview.bounding_box()
  assert abs(first['height']-second['height'])<=3
  if os.environ.get('SORTIE'): e.p.screenshot(path=os.path.join(os.environ['SORTIE'],f'nidoo-photo-{w}.png'))
  panel.get_by_role('button',name='Cadres',exact=True).click()
  e.p.wait_for_timeout(400)
  third=preview.bounding_box()
  assert abs(second['height']-third['height'])<=3
  panel.get_by_role('button',name='Retirer la photo').click()
  e.p.get_by_role('button',name='Prendre la photo',exact=True).last.wait_for()
  print('PASS',w,flush=True)
  e.b.close()
