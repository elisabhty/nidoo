"""Les démonstrations filmées sur un iPhone (src/lib/demos.ts) : poser un widget, à l'accueil et sur l'écran verrouillé, et
le raccourci « Note maison ».

ci/film fait vraiment les gestes sur un iPhone simulé, dans chaque langue, et photographie chaque étape ; ici, on allège les
images et on note où se pose le doigt (en points, sur 402 × 874) et ce que regarde la caméra. À refaire quand un widget change :
    1. lancer .github/workflows/film.yml avec les langues voulues ; ses photos arrivent sur les branches tmp-film-<langue> ;
    2. les déplier, et les regarder : l'iPhone se trompe parfois de bouton (marques.txt dit ce qu'il a touché) ;
    3. python3 scripts/demo_iphone.py <dossier> [langue] [widget-verrou …]
En français, les images vont dans l'appli ; dans les autres langues, dans demos/<langue>/ (src/lib/demosLangue.ts).
"""
import glob
import json
import os
import re
import sys

from PIL import Image

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
W, H, LARGE = 402, 874, 690
# le plan : (photo, doigt, hauteur regardée, zoom — 0 : tout l'écran —, le reste) ; « quoi » : ce que l'iPhone a touché là, dans
# marques.txt (le bouton n'est pas toujours au même endroit d'une langue à l'autre)
FILMS = {
    'widget-accueil': {
        '1': ('accueil', (201, 542), 437, 0, {'geste': 'appui'}), '2': ('tremble', (72, 33), 150, 1, {'quoi': 'modifier'}), '3': ('menu', (222, 93), 150, 1, {'quoi': 'ajouter'}),
        '4': ('champ', (255, 176), 260, 1, {}), '5': ('recherche', (190, 254), 260, 1, {'quoi': 'nidoo'}), '6': ('choix-0', (310, 525), 470, 1, {'vers': (110, 525)}),
        '7': ('choix-2b', (310, 791), 640, 1, {}), '8': ('pose', (330, 33), 220, 1, {'quoi': 'ok'}), '9': ('fini', (134, 170), 200, 1, {'quoi': 'mamie'}), '10': ('coeur', None, 200, 1, {'ms': 2600}),
    },
    'widget-verrou': {
        '1': ('verrou', (201, 400), 250, 1, {'geste': 'appui'}), '2': ('verrou-appui', (262, 812), 660, 1, {'quoi': 'personnaliser'}), '3': ('verrou-perso', (330, 689), 640, 1, {}),
        '4': ('verrou-galerie', (190, 771), 640, 1, {'quoi': 'nidoo'}), '5': ('verrou-choix', (201, 631), 480, 1, {'quoi': 'widget'}), '6': ('verrou-pose', (363, 421), 430, 1, {'quoi': 'fermer'}),
        '7': ('verrou-ferme', (201, 420), 500, 1, {'vers': (201, 640)}), '8': ('verrou-baisse-0', (329, 33), 200, 1, {'quoi': 'ok'}), '9': ('verrou-ok', None, 590, 1, {'ms': 2800}),
    },
    'siri-raccourci': {
        '1': ('racc-0', (364, 84), 240, 1, {'quoi': 'plus'}), '2': ('racc-2', (230, 471), 560, 1, {}), '3': ('racc-3', (300, 305), 260, 1, {'quoi': 'noter'}), '4': ('racc-4', (270, 84), 220, 1, {}),
        '5': ('racc-5', (200, 104), 220, 1, {'quoi': 'renommer'}), 'nom': ('racc-7', None, 200, 1, {'ms': 1700}), '6': ('racc-7', (351, 774), 640, 1, {}), '7': ('racc-9', None, 260, 1, {'ms': 2600}),
    },
}


def touches(dossier, test):
    """Ce que l'iPhone a touché : « touche nidoo (0.0, 218.3, 402.0, 72.0) »."""
    vus, dedans = {}, False
    debut = {'widget-accueil': 'photo 01-accueil', 'widget-verrou': 'photo 01-verrou', 'siri-raccourci': 'photo 01-racc-0'}[test]
    for x in open(f'{dossier}/marques.txt', encoding='utf-8'):
        if ' photo 01-' in x:
            dedans = debut in x
        m = re.search(r' touche~? ([\w-]+) \(([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+)\)', x)
        if dedans and m:
            a, b, l, h = map(float, m.groups()[1:])
            vus.setdefault(m[1], (a, b, l, h))
    return vus


def main(dossier, l='fr', *seuls):
    sortie = os.path.join(RACINE, 'public/art/demo' if l == 'fr' else f'demos/{l}')
    fichier = os.path.join(RACINE, 'src/lib/demosPlans.json') if l == 'fr' else f'{sortie}/plans.json'
    plans = json.load(open(fichier)) if os.path.exists(fichier) else {}
    part = lambda p: [round(p[0] / W, 4), round(p[1] / H, 4)]
    for nom, film in FILMS.items():
        if seuls and nom not in seuls:
            continue
        os.makedirs(f'{sortie}/{nom}', exist_ok=True)
        vus, x, la = {}, {}, touches(dossier, nom)
        for i, (photo, doigt, y, zoom, plus) in film.items():
            if photo not in vus:
                vus[photo] = i
                im = Image.open(glob.glob(f'{dossier}/[0-9][0-9]-{photo}.png')[0]).convert('RGB')
                im.resize((LARGE, round(im.height * LARGE / im.width)), Image.LANCZOS).save(f'{sortie}/{nom}/{i}.webp', quality=74, method=6)
            x[i] = {'img': vus[photo], 'vue': [0.5, round(y / H, 4), zoom]}
            if doigt:
                r = la.get(plus.get('quoi'))
                # une ligne entière : le doigt reste où il ne cache rien ; un bouton : en son milieu
                x[i]['doigt'] = part(doigt if not r else (doigt[0] if r[2] > 200 else r[0] + r[2] / 2, r[1] + r[3] / 2))
                # plus bas dans cette langue : la caméra descend avec
                x[i]['vue'][1] = round(x[i]['vue'][1] + x[i]['doigt'][1] - part(doigt)[1], 4)
            for k, v in plus.items():
                if k != 'quoi':
                    x[i][k] = part(v) if k == 'vers' else v
            if 'vers' in plus:
                x[i]['geste'] = 'glisse'
        plans[nom] = {'format': 'tel', 'ratio': round(2622 / 1206, 4), 'plans': x}
    with open(fichier, 'w') as f:
        f.write(json.dumps(plans, ensure_ascii=False, separators=(',', ':')) + '\n')


main(*sys.argv[1:])
