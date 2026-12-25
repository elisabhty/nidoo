"""La police des textes de l'appli (Plus Jakarta Sans, licence libre OFL), en fichiers fixes pour les widgets : une extension
d'iOS ne lit pas celles du site.

    python3 scripts/widgets_polices.py <PlusJakartaSans[wght].ttf>

(github.com/google/fonts, dossier ofl/plusjakartasans ; il faut fonttools.)
Chaque ligne a la hauteur de celle d'Apple (1,195 fois la taille) et la lettre y est centrée : changer de police ne déplace
rien dans les widgets.
"""
import os
import sys

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SORTIE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ios/App/NidooWidgets/Polices')
LIGNE = 1.195


def faire(source, style, poids, famille='NidooTexte', espace=0.235):
    f = instancer.instantiateVariableFont(TTFont(source), {'wght': poids})
    em, cap = f['head'].unitsPerEm, f['OS/2'].sCapHeight
    bas = round((LIGNE * em - cap) / 2)
    haut = round(LIGNE * em) - bas
    f['hhea'].ascent, f['hhea'].descent, f['hhea'].lineGap = haut, -bas, 0
    o = f['OS/2']
    o.sTypoAscender, o.sTypoDescender, o.sTypoLineGap, o.usWinAscent, o.usWinDescent = haut, -bas, 0, haut, bas
    o.usWeightClass = poids
    # l'espace de Plus Jakarta Sans est très étroite : à 11 points, les mots se touchaient (« Sortirles poubelles »)
    for g in {f.getBestCmap()[c] for c in (0x20, 0xA0)}: f['hmtx'][g] = (round(espace * em), 0)
    # ni ligature (« fi »), comme dans l'appli
    for r in f['GSUB'].table.FeatureList.FeatureRecord:
        if r.FeatureTag == 'liga': r.Feature.LookupListIndex, r.Feature.LookupCount = [], 0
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


def main(latin, etendu):
    """L'écriture à la main des légendes de « Photos et dessins » (Elisa, 25 déc. : « une petite légende manuscrite sous la
    photo ») : Caveat gras, licence libre OFL, des fichiers de @fontsource/caveat (npm). Les lignes sont serrées, comme au
    dos d'un vrai tirage : 0,98 fois la taille."""
    from fontTools.merge import Merger
    import tempfile
    d = tempfile.mkdtemp()
    ttf = []
    for i, x in enumerate((latin, etendu)):
        f = TTFont(x)
        f.flavor = None
        f.save(f'{d}/{i}.ttf')
        ttf.append(f'{d}/{i}.ttf')
    f = Merger().merge(ttf)
    em = f['head'].unitsPerEm
    haut, bas = round(0.76 * em), round(0.22 * em)
    f['hhea'].ascent, f['hhea'].descent, f['hhea'].lineGap = haut, -bas, 0
    o = f['OS/2']
    o.sTypoAscender, o.sTypoDescender, o.sTypoLineGap, o.usWinAscent, o.usWinDescent = haut, -bas, 0, haut, bas
    for c in f['cmap'].tables:
        if c.isUnicode() and 0xA0 in c.cmap: c.cmap.setdefault(0x202F, c.cmap[0xA0])
    n = f['name']
    for i, v in ((1, 'NidooMain'), (2, 'Bold'), (3, 'NidooMain-Bold'), (4, 'NidooMain Bold'), (6, 'NidooMain-Bold')):
        n.removeNames(nameID=i)
        n.setName(v, i, 3, 1, 0x409)
    for i in (16, 17): n.removeNames(nameID=i)
    f.save(f'{SORTIE}/NidooMain-Bold.ttf')
    m = f.getBestCmap()
    manque = [c for c in "abcxyzABCÉÈÊÀÇÔŒœéèêëàâçîïôûùüÿñ’'«»…!?.,;:0123456789 -–—" if ord(c) not in m]
    print('NidooMain-Bold', os.path.getsize(f'{SORTIE}/NidooMain-Bold.ttf') // 1024, 'Ko', 'manque', manque)


# python3 scripts/widgets_polices.py --main caveat-latin-700-normal.woff2 caveat-latin-ext-700-normal.woff2
if sys.argv[1] == '--main':
    main(*sys.argv[2:])
else:
    for style, poids in (('Medium', 500), ('SemiBold', 600), ('Bold', 700), ('ExtraBold', 800)):
        faire(sys.argv[1], style, poids)
