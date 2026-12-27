"""Les réactions du compagnon dans son widget (Elisa, 27 déc. : « quand on lui donne à manger, il réagit pas ») : au repos, il se
régale, content d'un côté puis de l'autre, prêt à jouer. Les mêmes morceaux et les mêmes yeux fermés que dans l'appli
(public/art/vie/<espèce>.webp, src/lib/membresAnimaux.ts, src/lib/gestesAnimaux.ts), posés à la bonne place : aucun dessin
nouveau. Toutes ses poses gardent le même cadre : il ne saute pas de l'une à l'autre.
Et chacune avec ce qu'il porte (le nœud, le bandana, le bonnet, le pull de la boutique) : posé comme dans l'appli
(components/petVivant.tsx), aux mêmes endroits (src/lib/habitsAnimaux.ts).
    python3 scripts/widgets_compagnon.py"""
import io, json, os, re, shutil, subprocess
from PIL import Image
import imagequant

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ART = os.path.join(RACINE, 'public', 'art')
CAT = os.path.join(RACINE, 'ios', 'App', 'NidooWidgets', 'Assets.xcassets')
COTE, TOILE, MARGE = 300, 1000, 260   # la taille dans le widget, celle où l'on dessine, et de la place autour

# partie : (angle, x %, y %) ; le sens des angles est celui de gestesAnimaux.ts (une oreille s'ouvre vers le dehors)
POSES = {
    'mange': ({'tete': (4, 0, 4.6), 'oreilleG': (6, 0, 0), 'oreilleD': (6, 0, 0), 'queue': (12, 0, 0), 'aileG': (8, 0, 0), 'aileD': (8, 0, 0)}, 'dort'),
    'content': ({'tete': (7, 1, 0), 'oreilleG': (11, 0, 0), 'oreilleD': (11, 0, 0), 'queue': (15, 0, 0), 'aileG': (16, 0, 0), 'aileD': (16, 0, 0)}, 'rit'),
    'ravi': ({'tete': (-6, -1, 0), 'oreilleG': (6, 0, 0), 'oreilleD': (6, 0, 0), 'queue': (-13, 0, 0), 'aileG': (6, 0, 0), 'aileD': (6, 0, 0)}, 'rit'),
    'joue': ({'tete': (-5, 0, -1), 'oreilleG': (-7, 0, 0), 'oreilleD': (-7, 0, 0), 'queue': (20, 0, 0), 'aileG': (40, 0, 0), 'aileD': (40, 0, 0)}, None),
}


def membres():
    src = open(os.path.join(RACINE, 'src/lib/membresAnimaux.ts'), encoding='utf8').read()
    out = {}
    for esp, bloc in re.findall(r'^  (\w+): \{\n(.*?)^  \},', src, re.S | re.M):
        out[esp] = {n: {k: float(v) for k, v in re.findall(r'(\w+): ([-\d.]+)', p)} for n, p in re.findall(r'^    (\w+): \{(.*?)\}', bloc, re.M)}
    return out


def boites():
    """Où va chaque habit, en fractions de l'image de l'animal : les calculs de l'appli."""
    js = """const { loadTs } = await import('./tests/loadTs.mjs')
const H = await loadTs('src/lib/habitsAnimaux.ts'), { ANIMAUX } = await loadTs('src/lib/animaux.ts')
const o = {}
for (const e of Object.keys(ANIMAUX)) { o[e] = {}; for (const h of H.HABITS) { const b = H.boiteHabit(h, e); if (b) o[e][h.slice(6)] = h === 'habit:bonnet' ? b : H.boiteImage(h, b) } }
console.log(JSON.stringify(o))"""
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', js], cwd=RACINE, capture_output=True, text=True, check=True).stdout)


def pose(planche, M, parties, yeux, espece, habit=None, boite=None, pull=None):
    c = TOILE + 2 * MARGE
    vide = lambda: Image.new('RGBA', (c, c), (0, 0, 0, 0))

    def morceau(nom, planche=planche):
        q, t = M[nom], vide()
        im = planche.crop((int(q['sx']), int(q['sy']), int(q['sx'] + q['sw']), int(q['sy'] + q['sh'])))
        im = im.resize((round(q['w'] * TOILE), round(q['h'] * TOILE)), Image.LANCZOS)
        t.alpha_composite(im, (MARGE + round(q['l'] * TOILE), MARGE + round(q['t'] * TOILE)))
        return t

    def tourne(t, nom):
        a, x, y = parties.get(nom, (0, 0, 0))
        if nom in ('oreilleG', 'aileD'):
            a = -a
        if nom.startswith('aile') and espece == 'hibou':
            a *= 0.5
        if not (a or x or y):
            return t
        q = M[nom]
        # (alpha prémultiplié : aucun liseré clair autour des poils)
        t = t.convert('RGBa').rotate(-a, Image.BICUBIC, center=(MARGE + q['px'] * TOILE, MARGE + q['py'] * TOILE), translate=(x * TOILE / 100, y * TOILE / 100))
        return t.convert('RGBA')

    def pose_sur(t):
        im = Image.open(os.path.join(ART, f'habit-{habit}{"-" + espece if habit == "bonnet" else ""}.webp')).convert('RGBA')
        im = im.convert('RGBa').resize((round(boite['w'] * TOILE), round(boite['h'] * TOILE)), Image.LANCZOS).convert('RGBA')
        t.alpha_composite(im, (MARGE + round(boite['l'] * TOILE), MARGE + round(boite['t'] * TOILE)))

    corps = vide()
    # (en pull, les ailes sont dans les manches ; un bonnet tient ses oreilles)
    for nom in ('queue', 'corps') if pull else ('queue', 'corps', 'aileG', 'aileD'):
        if nom in M:
            corps.alpha_composite(morceau('pull', pull) if pull and nom == 'corps' else tourne(morceau(nom), nom))
    tete = vide()
    for nom in ('oreilleG', 'oreilleD'):
        if nom in M:
            tete.alpha_composite(morceau(nom) if habit == 'bonnet' else tourne(morceau(nom), nom))
    tete.alpha_composite(morceau('tete'))
    if yeux:
        tete.alpha_composite(morceau(yeux))
    corps.alpha_composite(tourne_tete(morceau('mentonPull', pull) if pull else morceau('menton'), M, parties))
    if habit == 'bonnet':
        pose_sur(tete)
    elif boite:
        pose_sur(corps)
    corps.alpha_composite(tourne_tete(tete, M, parties))
    return corps


def tourne_tete(t, M, parties):
    a, x, y = parties.get('tete', (0, 0, 0))
    if not (a or x or y):
        return t
    q = M['tete']
    return t.convert('RGBa').rotate(-a, Image.BICUBIC, center=(MARGE + q['px'] * TOILE, MARGE + q['py'] * TOILE), translate=(x * TOILE / 100, y * TOILE / 100)).convert('RGBA')


def ranger(nom, im):
    d = os.path.join(CAT, f'{nom}.imageset')
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d)
    imagequant.quantize_pil_image(im, dithering_level=0.9, max_colors=256, min_quality=0, max_quality=100).save(os.path.join(d, f'{nom}.png'), optimize=True)
    json.dump({'images': [{'idiom': 'universal', 'filename': f'{nom}.png'}], 'info': {'author': 'xcode', 'version': 1}}, open(os.path.join(d, 'Contents.json'), 'w'), indent=2)
    return os.path.getsize(os.path.join(d, f'{nom}.png'))


# la brosse et la gamelle de l'appli (compagnonScene.tsx, care.tsx), avec un peu de relief : à côté de lui, en feutrine
BROSSE = '''<defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E9B98A"/><stop offset="1" stop-color="#C88850"/></linearGradient></defs>
<g transform="rotate(-38 24 24)">''' + ''.join(f'<path d="M{19.4 + i * 4.3} 27 v7.6" stroke="#6E9BE8" stroke-width="2.5" stroke-linecap="round"/>' for i in range(6)) + '''
<path d="M2.6 21.4c0-2 1.5-3.4 3.4-3.4h8.4c2 0 3.2-1.8 5.6-1.8h19c4 0 6.8 2.6 6.8 6s-2.8 6-6.8 6H20c-2.4 0-3.6-1.9-5.6-1.9H6c-1.9 0-3.4-2.2-3.4-4.9z" fill="url(#b)"/>
<path d="M18.4 26h21.8c1.8 0 3.2-.6 4.2-1.7-.6 2.4-3 4-5.6 4H20c-1.3 0-2.2-.6-3.1-1.1z" fill="#A8693A" opacity="0.5"/>
<path d="M22 19.2h15.5" stroke="#fff" stroke-opacity="0.55" stroke-width="1.7" stroke-linecap="round"/><circle cx="6.8" cy="21.7" r="1.3" fill="#A8693A"/></g>'''
CROQUETTES = [(12.6, 17.8, 3.1), (18.2, 15.6, 3.3), (24.4, 14.7, 3.5), (30.4, 15.8, 3.2), (35.6, 18, 3), (15.8, 19.6, 3.1), (21.6, 18.6, 3.4), (27.8, 18.8, 3.4), (33, 20.2, 2.9)]
GAMELLE = '''<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF8FA8"/><stop offset="1" stop-color="#E4567A"/></linearGradient>
<radialGradient id="k" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#DDA05F"/><stop offset="1" stop-color="#96602C"/></radialGradient></defs>
<ellipse cx="24" cy="20.6" rx="19" ry="5.6" fill="#FFB9C9"/><ellipse cx="24" cy="20.9" rx="16.8" ry="4.5" fill="#7E4E22"/>''' + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#k)"/>' for x, y, r in CROQUETTES) + '''
<path d="M5 20.6c0 3.1 8.5 5.6 19 5.6s19-2.5 19-5.6l2.4 13.2c.6 3.2-8.6 5.9-21.4 5.9S2 37 2.600 33.800z" fill="url(#g)"/>
<g fill="#fff" fill-opacity="0.92"><ellipse cx="24" cy="34.300" rx="3.300" ry="2.600"/><circle cx="19.700" cy="31.300" r="1.450"/><circle cx="22.500" cy="29.500" r="1.450"/><circle cx="25.700" cy="29.500" r="1.450"/><circle cx="28.400" cy="31.300" r="1.450"/></g>'''


def dessin(svg, cote):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 480, 'height': 480})
        pg.set_content(f'<body style="margin:0;background:transparent"><svg viewBox="0 0 48 48" width="480" height="480" xmlns="http://www.w3.org/2000/svg">{svg}</svg></body>')
        im = Image.open(io.BytesIO(pg.screenshot(omit_background=True))).convert('RGBA')
        b.close()
    im = im.crop(im.getbbox())
    im.thumbnail((cote, cote), Image.LANCZOS)
    return im


if __name__ == '__main__':
    total, ou = 0, boites()
    for esp, M in membres().items():
        planche = Image.open(os.path.join(ART, 'vie', f'{esp}.webp')).convert('RGBA')
        repos = Image.new('RGBA', (TOILE + 2 * MARGE,) * 2, (0, 0, 0, 0))
        repos.alpha_composite(Image.open(os.path.join(ART, f'pet-{esp}.webp')).convert('RGBA').resize((TOILE, TOILE), Image.LANCZOS), (MARGE, MARGE))
        cadre_nu = None
        for habit in (None, 'noeud', 'bandana', 'pull', 'bonnet'):
            pull = Image.open(os.path.join(ART, 'vie', f'{esp}-pull.webp')).convert('RGBA') if habit == 'pull' else None
            dessine = lambda p, y: pose(planche, M, p, y, esp, habit, ou[esp].get(habit), pull)
            l = {'': dessine({}, None) if habit else repos, **{f'-{n}': dessine(p, y) for n, (p, y) in POSES.items()}}
            b = [im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox() for im in l.values()]
            # (les pieds restent sur la même ligne : celle du repos)
            cadre = (min(x[0] for x in b), min(x[1] for x in b), max(x[2] for x in b), b[0][3])
            if not habit:
                cadre_nu = cadre
            elif habit != 'bonnet':
                # habillé, il garde sa taille ; un bonnet dépasse : lui et son bonnet rapetissent ensemble, comme dans l'appli
                cadre = tuple(f(x, y) for f, x, y in zip((min, min, max, max), cadre, cadre_nu))
            for n, im in l.items():
                im = im.crop(cadre)
                im.thumbnail((COTE, COTE), Image.LANCZOS)
                total += ranger(f'pet-{esp}{"-" + habit if habit else ""}{n}', im)
    for n in ('balle', 'pelote', 'souris', 'os', 'plumeau'):
        im = Image.open(os.path.join(ART, f'jeu-{n}.webp')).convert('RGBA')
        im = im.crop(im.getbbox())
        im.thumbnail((132, 132), Image.LANCZOS)
        total += ranger(f'jouet-{n}', im)
    total += ranger('gamelle', dessin(GAMELLE, 150)) + ranger('brosse', dessin(BROSSE, 160))
    # la main de la famille d'exemple ; en vrai, l'appli envoie celle de mon personnage (« ma-main », src/lib/widgets.tsx)
    im = Image.open(os.path.join(ART, 'main-2.webp')).convert('RGBA')
    im = im.crop(im.getbbox())
    im.thumbnail((190, 190), Image.LANCZOS)
    total += ranger('main-exemple', im)
    print(total // 1024, 'ko')
