"""Les démonstrations filmées sur un iPhone (src/lib/demos.ts) : poser un widget, à l'accueil et sur l'écran verrouillé, et
le raccourci « Note maison ».

ci/film fait vraiment les gestes sur un iPhone simulé, en français, et photographie chaque étape ; ici, on allège les images
et on note où se pose le doigt (en points, sur 402 × 874) et ce que regarde la caméra. À refaire quand un widget change :
    1. pousser une branche `film-…` (.github/workflows/film.yml) ; ses photos arrivent sur la branche tmp-film ;
    2. la déplier dans un dossier, et vérifier les noms ci-dessous ;
    3. python3 scripts/demo_iphone.py <dossier>
"""
import json
import os
import sys

from PIL import Image

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SORTIE = os.path.join(RACINE, 'public/art/demo')
PLANS = os.path.join(RACINE, 'src/lib/demosPlans.json')
W, H, LARGE = 402, 874, 690
# le plan : (photo, doigt, hauteur regardée, zoom — 0 : tout l'écran —, le reste)
FILMS = {
    'widget-accueil': {
        '1': ('01-accueil', (201, 542), 437, 0, {'geste': 'appui'}), '2': ('02-tremble', (72, 33), 150, 1, {}), '3': ('03-menu', (222, 93), 150, 1, {}),
        '4': ('05-champ', (255, 176), 260, 1, {}), '5': ('06-recherche', (190, 254), 260, 1, {}), '6': ('07-choix-0', (310, 525), 470, 1, {'vers': (110, 525)}),
        '7': ('11-choix-2b', (310, 791), 640, 1, {}), '8': ('12-pose', (330, 33), 220, 1, {}), '9': ('13-fini', (134, 170), 200, 1, {}), '10': ('15-coeur-1', None, 200, 1, {'ms': 2600}),
    },
    'widget-verrou': {
        '1': ('01-verrou', (201, 400), 250, 1, {'geste': 'appui'}), '2': ('02-verrou-appui', (262, 812), 660, 1, {}), '3': ('03-verrou-perso', (330, 689), 640, 1, {}),
        '4': ('04-verrou-galerie', (190, 771), 640, 1, {}), '5': ('05-verrou-choix', (201, 631), 480, 1, {}), '6': ('06-verrou-pose', (363, 421), 430, 1, {}),
        '7': ('07-verrou-ferme', (201, 420), 500, 1, {'vers': (201, 640)}), '8': ('08-verrou-baisse-0', (329, 33), 200, 1, {}), '9': ('09-verrou-ok', None, 590, 1, {'ms': 2800}),
    },
    'siri-raccourci': {
        '1': ('01-racc-0', (364, 84), 240, 1, {}), '2': ('02-racc-2', (230, 471), 560, 1, {}), '3': ('03-racc-3', (300, 305), 260, 1, {}), '4': ('04-racc-4', (270, 84), 220, 1, {}),
        '5': ('05-racc-5', (200, 104), 220, 1, {}), 'nom': ('07-racc-7', None, 200, 1, {'ms': 1700}), '6': ('07-racc-7', (351, 774), 640, 1, {}), '7': ('09-racc-9', None, 260, 1, {'ms': 2600}),
    },
}


def main(dossier):
    plans = json.load(open(PLANS))
    part = lambda p: [round(p[0] / W, 4), round(p[1] / H, 4)]
    for nom, film in FILMS.items():
        os.makedirs(f'{SORTIE}/{nom}', exist_ok=True)
        vus, x = {}, {}
        for i, (photo, doigt, y, zoom, plus) in film.items():
            if photo not in vus:
                vus[photo] = i
                im = Image.open(f'{dossier}/{photo}.png').convert('RGB')
                im.resize((LARGE, round(im.height * LARGE / im.width)), Image.LANCZOS).save(f'{SORTIE}/{nom}/{i}.webp', quality=74, method=6)
            x[i] = {'img': vus[photo], 'vue': [0.5, round(y / H, 4), zoom]}
            if doigt:
                x[i]['doigt'] = part(doigt)
            for k, v in plus.items():
                x[i][k] = part(v) if k == 'vers' else v
            if 'vers' in plus:
                x[i]['geste'] = 'glisse'
        plans[nom] = {'format': 'tel', 'ratio': round(2622 / 1206, 4), 'plans': x}
    with open(PLANS, 'w') as f:
        f.write(json.dumps(plans, ensure_ascii=False, separators=(',', ':')) + '\n')


main(sys.argv[1])
