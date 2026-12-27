"""Ajoute des ressources (dictionnaires, catalogues de textes) au projet Xcode : dans le groupe d'un fichier voisin, et dans les
cibles voulues. Relancé, il ne fait rien de plus.

    python3 scripts/xcode_ressources.py          (les langues de l'iPhone, 27 déc.)
"""
import hashlib, os, re

PROJET = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ios', 'App', 'App.xcodeproj', 'project.pbxproj')
CIBLES = {'appli': '504EC3021FED79650016851F', 'widgets': 'A1D0F281CA9E1995BBA4AFFA', 'siri': 'A1D04E2A4943C5635D306898', 'partager': 'A1D0AA5E0000000000000015'}
ident = lambda t: 'A1D0' + hashlib.md5(t.encode()).hexdigest()[:20].upper()


def ajouter(p, nom, genre, voisin, cibles, chemin=None):
    if f'/* {nom} */ = {{isa = PBXFileReference' in p and chemin is None:
        return p
    ref = ident(f'ref:{chemin or nom}')
    if ref in p:
        return p
    p = p.replace('/* End PBXFileReference section */', f'\t\t{ref} /* {nom} */ = {{isa = PBXFileReference; fileEncoding = 4; lastKnownFileType = {genre}; path = {nom}; sourceTree = "<group>"; }};\n/* End PBXFileReference section */')
    # dans le groupe du voisin (la ligne « ID /* voisin */, » d'un PBXGroup)
    g = p.index('/* Begin PBXGroup section */')
    m = re.compile(r'\t\t\t\t[0-9A-F]{24} /\* ' + re.escape(voisin) + r' \*/,\n').search(p, g)
    p = p[:m.end()] + f'\t\t\t\t{ref} /* {nom} */,\n' + p[m.end():]
    for c in cibles:
        b = ident(f'build:{c}:{chemin or nom}')
        p = p.replace('/* End PBXBuildFile section */', f'\t\t{b} /* {nom} in Resources */ = {{isa = PBXBuildFile; fileRef = {ref} /* {nom} */; }};\n/* End PBXBuildFile section */')
        i = p.index(f'{CIBLES[c]} /* Resources */ = {{')
        j = p.index('files = (\n', i) + len('files = (\n')
        p = p[:j] + f'\t\t\t\t{b} /* {nom} in Resources */,\n' + p[j:]
    return p


LANGUES = ['en', 'es', 'pt', 'pt-BR', 'it', 'de']


def traduit(p, nom, genre, langues):
    """Un fichier par langue (<langue>.lproj/<nom>), dans l'appli : le groupe existe déjà, ou se crée."""
    refs = {l: ident(f'ref:{l}.lproj/{nom}') for l in langues}
    for l, r in refs.items():
        if r not in p:
            n = f'"{l}"' if '-' in l else l
            c = f'"{l}.lproj/{nom}"' if '-' in l else f'{l}.lproj/{nom}'
            p = p.replace('/* End PBXFileReference section */', f'\t\t{r} /* {l} */ = {{isa = PBXFileReference; lastKnownFileType = {genre}; name = {n}; path = {c}; sourceTree = "<group>"; }};\n/* End PBXFileReference section */')
    m = re.search(r'\t\t([0-9A-F]{24}) /\* ' + re.escape(nom) + r' \*/ = \{\n\t\t\tisa = PBXVariantGroup;\n\t\t\tchildren = \(\n', p)
    if not m:
        g, b = ident(f'groupe:{nom}'), ident(f'build:appli:{nom}')
        p = p.replace('/* End PBXVariantGroup section */', f'\t\t{g} /* {nom} */ = {{\n\t\t\tisa = PBXVariantGroup;\n\t\t\tchildren = (\n\t\t\t);\n\t\t\tname = {nom};\n\t\t\tsourceTree = "<group>";\n\t\t}};\n/* End PBXVariantGroup section */')
        p = p.replace('/* End PBXBuildFile section */', f'\t\t{b} /* {nom} in Resources */ = {{isa = PBXBuildFile; fileRef = {g} /* {nom} */; }};\n/* End PBXBuildFile section */')
        i = p.index(f"{CIBLES['appli']} /* Resources */ = {{")
        j = p.index('files = (\n', i) + len('files = (\n')
        p = p[:j] + f'\t\t\t\t{b} /* {nom} in Resources */,\n' + p[j:]
        v = re.search(r'\t\t\t\t[0-9A-F]{24} /\* AppIntentVocabulary\.plist \*/,\n', p[p.index('/* Begin PBXGroup section */'):])
        k = p.index('/* Begin PBXGroup section */') + v.end()
        p = p[:k] + f'\t\t\t\t{g} /* {nom} */,\n' + p[k:]
        m = re.search(r'\t\t([0-9A-F]{24}) /\* ' + re.escape(nom) + r' \*/ = \{\n\t\t\tisa = PBXVariantGroup;\n\t\t\tchildren = \(\n', p)
    neuves = ''.join(f'\t\t\t\t{r} /* {l} */,\n' for l, r in refs.items() if f'{r} /* {l} */,' not in p)
    return p[:m.end()] + neuves + p[m.end():]


if __name__ == '__main__':
    p = open(PROJET, encoding='utf-8').read()
    for l in ['en', 'es', 'pt', 'it', 'de']:
        p = ajouter(p, f'langue-{l}.json', 'text.json', 'cerveau.js', ['appli', 'widgets', 'siri', 'partager'])
    # (27 déc.) la ville de chaque fuseau, pour le ciel des widgets (Partage/Soleil.swift ; la même que src/lib/fuseaux.json)
    p = ajouter(p, 'fuseaux.json', 'text.json', 'cerveau.js', ['appli', 'widgets'])
    p = ajouter(p, 'Localizable.xcstrings', 'text.json.xcstrings', 'SiriRaccourcis.swift', ['appli'], 'App/Localizable.xcstrings')
    p = ajouter(p, 'InfoPlist.xcstrings', 'text.json.xcstrings', 'SiriRaccourcis.swift', ['appli'], 'App/InfoPlist.xcstrings')
    # (les phrases de Siri : un fichier par langue, l'iPhone d'iOS 16 ne lit pas le catalogue)
    p = re.sub(r'.*AppShortcuts\.xcstrings.*\n', '', p)
    p = traduit(p, 'AppShortcuts.strings', 'text.plist.strings', LANGUES)
    p = traduit(p, 'AppIntentVocabulary.plist', 'text.plist.xml', LANGUES)
    p = ajouter(p, 'Localizable.xcstrings', 'text.json.xcstrings', 'VuesGestes.swift', ['widgets'], 'NidooWidgets/Localizable.xcstrings')
    p = re.sub(r'knownRegions = \([^)]*\);', 'knownRegions = (\n\t\t\t\tfr,\n\t\t\t\ten,\n\t\t\t\tes,\n\t\t\t\tpt,\n\t\t\t\t"pt-BR",\n\t\t\t\tit,\n\t\t\t\tde,\n\t\t\t\tBase,\n\t\t\t);', p)
    open(PROJET, 'w', encoding='utf-8').write(p)
    # chaque cible dit les langues qu'elle parle
    for d in ['App', 'NidooWidgets', 'NidooSiri', 'NidooPartager']:
        f = os.path.join(os.path.dirname(PROJET), '..', d, 'Info.plist')
        t = open(f, encoding='utf-8').read()
        if 'CFBundleLocalizations' not in t:
            i = t.index('<dict>') + len('<dict>\n')
            t = t[:i] + '\t<key>CFBundleLocalizations</key>\n\t<array>\n' + ''.join(f'\t\t<string>{l}</string>\n' for l in ['fr', *LANGUES]) + '\t</array>\n' + t[i:]
            open(f, 'w', encoding='utf-8').write(t)
    print('langues dans le projet')
