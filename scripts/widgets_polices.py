"""Les polices de l'appli (Plus Jakarta Sans et Bricolage Grotesque, licence libre OFL), en fichiers fixes pour les widgets :
une extension d'iOS ne lit pas celles du site.

    python3 scripts/widgets_polices.py <PlusJakartaSans[wght].ttf> <BricolageGrotesque[opsz,wdth,wght].ttf>

(github.com/google/fonts, dossiers ofl/plusjakartasans et ofl/bricolagegrotesque ; il faut fonttools.)
Chaque ligne a la hauteur de celle d'Apple (1,195 fois la taille) et la lettre y est centrée : changer de police ne déplace
rien dans les widgets.
"""
import os
import sys

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SORTIE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ios/App/NidooWidgets/Polices')
LIGNE = 1.195


def faire(source, axes, famille, style, poids, approche=0, espace=0):
    f = instancer.instantiateVariableFont(TTFont(source), axes)
    em, cap = f['head'].unitsPerEm, f['OS/2'].sCapHeight
    bas = round((LIGNE * em - cap) / 2)
    haut = round(LIGNE * em) - bas
    f['hhea'].ascent, f['hhea'].descent, f['hhea'].lineGap = haut, -bas, 0
    o = f['OS/2']
    o.sTypoAscender, o.sTypoDescender, o.sTypoLineGap, o.usWinAscent, o.usWinDescent = haut, -bas, 0, haut, bas
    o.usWeightClass = poids
    # l'espace de Plus Jakarta Sans est très étroite : à 11 points, les mots se touchaient (« Sortirles poubelles »)
    if espace:
        for g in {f.getBestCmap()[c] for c in (0x20, 0xA0)}: f['hmtx'][g] = (round(espace * em), 0)
    # ni ligature (« fi »), comme dans l'appli
    for r in f['GSUB'].table.FeatureList.FeatureRecord:
        if r.FeatureTag == 'liga': r.Feature.LookupListIndex, r.Feature.LookupCount = [], 0
    # l'approche des titres de l'appli (src/index.css, .font-rond)
    if approche:
        h, d = f['hmtx'], round(approche * em)
        for g, (l, x) in list(h.metrics.items()):
            if l: h.metrics[g] = (l + d, x)
    # l'espace fine des « ! » et des « ? » français, si la police ne l'a pas
    for c in f['cmap'].tables:
        if c.isUnicode(): c.cmap.setdefault(0x202F, c.cmap[0xA0])
    nom = f'{famille}-{style}'
    n = f['name']
    for i, v in ((1, f'{famille} {style}'), (2, 'Regular'), (3, nom), (4, f'{famille} {style}'), (6, nom), (16, famille), (17, style)):
        n.removeNames(nameID=i)
        n.setName(v, i, 3, 1, 0x409)
    for t in ('STAT', 'MVAR', 'HVAR', 'avar'):
        if t in f: del f[t]
    f.save(f'{SORTIE}/{nom}.ttf')
    print(nom, os.path.getsize(f'{SORTIE}/{nom}.ttf') // 1024, 'Ko')


jakarta, bricolage = sys.argv[1:3]
for style, poids in (('Medium', 500), ('SemiBold', 600), ('Bold', 700), ('ExtraBold', 800)):
    faire(jakarta, {'wght': poids}, 'NidooTexte', style, poids, espace=0.235)
faire(bricolage, {'wght': 800, 'opsz': 14, 'wdth': 100}, 'NidooTitre', 'ExtraBold', 800, approche=-0.02)
