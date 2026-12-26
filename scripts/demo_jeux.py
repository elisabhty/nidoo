"""Les démonstrations « Comment on joue » de La tour et de la Bataille navale (src/lib/demos.ts), filmées dans la vraie appli.

À refaire quand l'écran d'un de ces jeux change :
    1. npx vite --mode demo --port 5199 --strictPort
    2. python3 scripts/demo_jeux.py [bataille] [tour]        (playwright, Pillow)
Les images vont dans public/art/demo/jeu-…, l'endroit que touche le doigt dans src/lib/demosPlans.json.
"""
import io
import json
import os
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SORTIE = os.path.join(RACINE, 'public/art/demo')
PLANS = os.path.join(RACINE, 'src/lib/demosPlans.json')
W, H = 360, 763
MAISON = """async()=>{ const m=await import('/src/lib/localBackend.ts'); const b=m.createLocalBackend();
  await b.createFamily({name:'Martin',houseType:'maison',displayName:'Elisa',avatar:'perso:k17',color:'lavande',compagnon:{species:'panda',name:'Mochi'}});
  const s=JSON.parse(localStorage.getItem('nidoo.demo.v2')); for(const f of Object.values(s.families)){ f.thoughts=[]; f.drawings=[]; } localStorage.setItem('nidoo.demo.v2',JSON.stringify(s));
  localStorage.setItem('nidoo.nid-vu','1'); localStorage.setItem('nidoo.guide.vu','1'); }"""


def ouvrir(p, jeu):
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'])
    pg = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, locale='fr-FR', has_touch=True, is_mobile=True).new_page()
    pg.goto('http://localhost:5199/')
    pg.wait_for_function('document.body.innerText.trim().length>20', timeout=60000)
    pg.evaluate(MAISON)
    pg.reload()
    pg.wait_for_function("document.body.innerText.includes('Famille Martin')", timeout=60000)
    pg.wait_for_timeout(2500)
    for _ in range(3):
        if pg.locator('[role=dialog]').count():
            pg.keyboard.press('Escape')
            pg.wait_for_timeout(600)
    pg.add_style_tag(content=':root,html,body,#root{--sat:50px !important;--sab:20px !important}')
    pg.get_by_role('button', name='Jeux').first.click()
    pg.wait_for_timeout(1200)
    t = pg.locator('.game-tile', has_text=jeu).first
    t.scroll_into_view_if_needed()
    pg.wait_for_timeout(500)
    t.click()
    pg.wait_for_timeout(1200)
    pg.locator('[role=dialog] button').filter(has_text='Jouer avec').last.click()
    pg.wait_for_timeout(1800)
    return b, pg


class Film:
    def __init__(self, nom, pg, y):
        self.nom, self.pg, self.y, self.plans = nom, pg, y, {}
        os.makedirs(f'{SORTIE}/{nom}', exist_ok=True)

    def prise(self, i, doigt=None, **plus):
        im = Image.open(io.BytesIO(self.pg.screenshot())).convert('RGB')
        im.save(f'{SORTIE}/{self.nom}/{i}.webp', quality=74, method=6)
        self.plans[i] = {'img': i, 'vue': [0.5, self.y, 1], **({'doigt': part(doigt)} if doigt else {}), **plus}

    def garder(self):
        plans = json.load(open(PLANS))
        plans[self.nom] = {'format': 'page', 'ratio': round(H / W, 4), 'plans': self.plans}
        with open(PLANS, 'w') as f:
            f.write(json.dumps(plans, ensure_ascii=False, separators=(',', ':')) + '\n')


part = lambda q: [round(q[0] / W, 4), round(q[1] / H, 4)]


def milieu(loc):
    r = loc.bounding_box()
    return r['x'] + r['width'] / 2, r['y'] + r['height'] / 2


def bataille(p):
    b, pg = ouvrir(p, 'Bataille navale')
    f = Film('jeu-bataille', pg, 0.6)
    melanger, pret = pg.get_by_role('button', name='Mélanger'), pg.get_by_role('button', name='Prêt !')
    f.prise('0', milieu(melanger))
    melanger.click()
    pg.wait_for_timeout(700)
    f.prise('1', milieu(pret))
    pret.click()
    pg.wait_for_timeout(1500)
    # où sont ses bateaux : on tire jusqu'à en toucher un, pour montrer les deux issues
    case = lambda c: pg.locator('.mer').first.locator('.mer-case').nth(c)
    attendre = lambda: pg.wait_for_function("document.querySelector('.game-status').innerText.includes('Tire sur')", timeout=20000)
    for n, c in enumerate((27, 36, 21, 42, 11)):
        attendre()
        pg.wait_for_timeout(1300)
        f.prise('4' if n == 0 else '8', milieu(case(c)))
        case(c).click()
        pg.wait_for_timeout(420)
        eau = 'eau' in pg.locator('.annonce-jeu').first.inner_text()
        if n == 0:
            # le premier dans l'eau, un des suivants au but : sinon on recommence une partie
            assert eau, 'premier tir au but'
            f.prise('4x')
            pg.wait_for_function("document.querySelector('.game-status').innerText.includes('vise ta flotte')", timeout=9000)
            pg.wait_for_function("document.querySelector('.annonce-jeu')", timeout=9000)
            pg.wait_for_timeout(500)
            f.prise('5')
        elif not eau:
            f.prise('8x')
            f.garder()
            b.close()
            return
        else:
            pg.wait_for_function("document.querySelector('.game-status').innerText.includes('vise ta flotte')", timeout=9000)
    raise AssertionError('rien de touché')


def tour(p):
    b, pg = ouvrir(p, 'La tour')
    f = Film('jeu-tour', pg, 0.66)
    lacher, droite = pg.get_by_role('button', name='Lâcher'), pg.get_by_role('button', name='Tourner vers la droite')
    boite = pg.locator('.tour-boite').bounding_box()
    centre = (boite['x'] + boite['width'] / 2, boite['y'] + boite['height'] * 0.6)

    def glisser(dx):
        pg.mouse.move(*centre)
        pg.mouse.down()
        pg.mouse.move(centre[0] + dx, centre[1], steps=8)
        pg.mouse.up()
        pg.wait_for_timeout(250)

    a_moi = lambda: (pg.wait_for_function("document.querySelector('.game-status').innerText.includes('À toi')", timeout=30000), pg.wait_for_timeout(1300))
    f.prise('1', centre, geste='glisse', vers=part((centre[0] + 28, centre[1])))
    glisser(28)
    f.prise('rot', milieu(droite))
    droite.click()
    pg.wait_for_timeout(300)
    f.prise('2', milieu(lacher))
    lacher.click()
    pg.wait_for_timeout(2600)
    f.prise('3')
    a_moi()
    f.prise('4', centre, geste='glisse', vers=part((centre[0] - 16, centre[1])))
    glisser(-16)
    f.prise('5', milieu(lacher))
    lacher.click()
    pg.wait_for_timeout(2600)
    assert not pg.get_by_text('Patatras !').count(), 'tombée trop tôt'
    f.prise('6')
    a_moi()
    # posée trop au bord : elle tombe
    glisser(66)
    f.prise('8', milieu(lacher))
    lacher.click()
    pg.wait_for_timeout(750)
    f.prise('9')
    pg.get_by_text('Patatras !').first.wait_for(timeout=9000)
    pg.wait_for_timeout(300)
    f.prise('20')
    f.garder()
    b.close()


if __name__ == '__main__':
    for nom in sys.argv[1:] or ['bataille', 'tour']:
        for essai in range(12):
            with sync_playwright() as p:
                try:
                    {'bataille': bataille, 'tour': tour}[nom](p)
                    print(nom, 'filmé, prise', essai + 1)
                    break
                except Exception as e:
                    print(nom, 'à refaire :', str(e).split('\n')[0][:80])
