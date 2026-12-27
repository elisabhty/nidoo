"""Les widgets des démonstrations (src/lib/demos.ts), avant et après le toucher.

La galerie (ci/galerie, pages 60 à 71, 75 pour les nuits, 83 et 84 pour les deux maisons, 165 et 166 pour le mois de la maison, 87 et 90 pour « avec qui partager ») les dessine sur un iPhone simulé ; ici, on les découpe dans ses captures en pleine
taille, et on note où se pose le doigt. À refaire quand un widget change d'allure :
    1. .github/workflows/ios.yml, lancé sur ces pages (« 60 61 … 71 ») ;
    2. son artefact « widgets », déplié : les captures en pleine taille sont dans captures-hd ;
    3. python3 scripts/demo_widgets.py <dossier> [fr en es pt it de] [NidooNuits …] (sans langue : le français ; sans nom : tous)
Dans une autre langue que le français : ios.yml avec « langue », et les images vont dans demos/<langue>/ (src/lib/demosLangue.ts).
"""
import json
import os
import sys

from PIL import Image

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
LANGUES = ('fr', 'en', 'es', 'pt', 'it', 'de')
HAUT = {'p': 510, 'm': 510, 'g': 1146}  # petit, moyen, grand, en pixels
# chaque page, de haut en bas (« pp » : deux petits côte à côte)
PAGES = {60: 'm m pp', 61: 'm m pp', 62: 'g g', 63: 'g g', 64: 'pp pp m m', 65: 'm m m m', 66: 'g g', 67: 'm m m m', 68: 'g g', 69: 'pp m m pp', 70: 'm m pp pp', 71: 'g g', 75: 'pp pp m m', 83: 'pp pp m m', 84: 'm m m m', 165: 'pp pp m m', 166: 'pp m m', 87: 'g g', 90: 'g g', 131: 'm m m m', 138: 'pp m m', 139: 'g g'}
# le widget : ses images (page, rang), et le doigt (de 0 à 1) sur chacune
FILMS = {
    'NidooMaison-moyen': [((60, 0), (.735, .74)), ((60, 1), None)], 'NidooMaison-petit': [((60, 2), (.33, .84)), ((60, 3), None)],
    'NidooFamille-moyen': [((61, 0), (.314, .47)), ((61, 1), None)], 'NidooFamille-grand': [((62, 0), (.1, .443)), ((62, 1), None)],
    'NidooCompagnon-petit': [((61, 2), (.385, .832)), ((61, 3), None)], 'NidooCompagnon-moyen': [((65, 2), (.314, .774)), ((65, 3), None)],
    'NidooGestes-moyen': [((70, 0), (.78, .57)), ((70, 1), None)], 'NidooGestes-petit': [((70, 2), (.5, .83)), ((70, 3), None)],
    'NidooPhoto-petit': [((64, 0), (.84, .16)), ((64, 1), (.85, .84)), ((70, 4), None)], 'NidooPhoto-grand': [((63, 0), (.829, .285)), ((63, 1), (.758, .59)), ((71, 0), None), ((87, 0), (.35, .865)), ((90, 0), (.836, .748))],
    'NidooHumeur-petit': [((64, 2), (.27, .43)), ((64, 3), (.835, .184)), ((69, 5), None)], 'NidooHumeur-moyen': [((64, 4), (.147, .37)), ((64, 5), None)],
    'NidooAFaire-moyen': [((65, 0), (.073, .33)), ((65, 1), None)],
    'NidooBudget-petit': [((138, 0), (.83, .175)), ((138, 1), None)], 'NidooBudget-moyen': [((131, 2), (.935, .77)), ((131, 3), None)], 'NidooBudget-grand': [((139, 0), (.18, .74)), ((139, 1), None)],
    'NidooBudgetMois-petit': [((165, 0), None), ((165, 1), None), ((165, 2), None)], 'NidooBudgetMois-moyen': [((166, 2), None), ((166, 3), None)],
    'NidooBudgetMochi-petit': [((165, 3), None), ((166, 0), None)], 'NidooBudgetNoter-moyen': [((165, 4), (.908, .21)), ((165, 5), None)],
    'NidooRepas-moyen': [((69, 2), (.55, .75))], 'NidooRepas-grand': [((66, 0), (.073, .792)), ((66, 1), None)],
    'NidooSondage-moyen': [((67, 0), (.4, .575)), ((67, 1), None)], 'NidooSondage-grand': [((68, 0), (.36, .51)), ((68, 1), None)],
    'NidooDates-petit': [((69, 0), None), ((69, 1), (.5, .82))], 'NidooDates-moyen': [((67, 2), None), ((67, 3), (.208, .82))],
    'NidooNuits-petit': [((75, 0), (.5, .82)), ((75, 1), None)], 'NidooNuits-moyen': [((75, 4), (.38, .8)), ((75, 5), None)],
    'NidooDeux-petit': [((83, 0), None), ((83, 2), None), ((83, 1), None)], 'NidooDeux-moyen': [((83, 4), None), ((84, 0), None), ((83, 5), None)],
    'NidooUrgences-petit': [((69, 4), (.5, .36))], 'NidooUrgences-moyen': [((69, 3), (.265, .58))],
}


def boites(rangs):
    """Les cadres d'une page : la colonne est centrée (y = 1476), 16 points entre deux."""
    hauts = [HAUT[r[0]] for r in rangs]
    y, out = 1476 - (sum(hauts) + 48 * (len(hauts) - 1)) / 2, []
    for r, h in zip(rangs, hauts):
        y0 = round(y)
        out += [(114, y0, 1206, y0 + h)] if r in 'mg' else [(114, y0, 624, y0 + h), (696, y0, 1206, y0 + h)]
        y += h + 48
    return out


def main(dossier, l, seuls):
    sortie = os.path.join(RACINE, 'public/art/demo' if l == 'fr' else f'demos/{l}')
    fichier = os.path.join(RACINE, 'src/lib/demosPlans.json') if l == 'fr' else f'{sortie}/plans.json'
    plans = json.load(open(fichier)) if os.path.exists(fichier) else {}
    for nom, film in FILMS.items():
        if seuls and nom.split('-')[0] not in seuls:
            continue
        petit, x = nom.endswith('petit'), {}
        os.makedirs(f'{sortie}/{nom}', exist_ok=True)
        for i, ((page, rang), doigt) in enumerate(film, 1):
            im = Image.open(f"{dossier}/page-{page}{'' if l == 'fr' else f'-{l}'}.png").convert('RGB').crop(boites(PAGES[page].split())[rang])
            ratio, large = round(im.height / im.width, 4), 510 if petit else 860
            im.resize((large, round(im.height * large / im.width)), Image.LANCZOS).save(f'{sortie}/{nom}/{i}.webp', quality=80, method=6)
            x[str(i)] = {'img': str(i), **({'doigt': list(doigt)} if doigt else {})}
        plans[nom] = {'format': 'widget-petit' if petit else 'widget', 'ratio': ratio, 'plans': x}
    with open(fichier, 'w') as f:
        f.write(json.dumps(plans, ensure_ascii=False, separators=(',', ':')) + '\n')


reste = sys.argv[2:]
for langue in [x for x in reste if x in LANGUES] or ['fr']:
    main(sys.argv[1], langue, [x for x in reste if x not in LANGUES])
