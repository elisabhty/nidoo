"""La famille d'exemple qui fait coucou, pour essayer « Notre maison » sur le Mac (ci/galerie, ci/film) : lui le bras levé, son
avant-bras, et où est son coude. Les mêmes personnages que les silhouettes pied-ex-1 à pied-ex-6.

    npx vite --mode demo --port 5199 --strictPort
    python3 scripts/coucous_exemple.py
"""
import base64, json, os
from playwright.sync_api import sync_playwright

ICI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ci', 'galerie')
GENS = {'ex-1': ('f17', 1), 'ex-2': ('gf2', 1), 'ex-3': ('h02', 1), 'ex-4': ('fi2', 0.82), 'ex-5': ('gi2', 0.82), 'ex-6': ('h13', 0.82)}
FAIRE = """async([id,e])=>{const S=await import('/src/lib/scenesVivantes.ts');const P=await import('/src/lib/persos.ts');const K=await import('/src/lib/look.ts');
  for(let k=1;k<=P.PERSOS.length;k++){const a='perso:k'+k;if(P.persoOf(K.lookOf(a,'x')).id===id)return await S.imageCoucou({avatar:a,graine:'x'},e)}return null}"""

with sync_playwright() as p:
    b = p.chromium.launch()
    g = b.new_page()
    g.goto('http://localhost:5199/banc.html')
    g.wait_for_timeout(1500)
    # (tout d'abord, puis on écrit : la page se recharge dès qu'un fichier du dossier change)
    vues = {nom: g.evaluate(FAIRE, [perso, taille]) for nom, (perso, taille) in GENS.items()}
    b.close()
coudes = {}
for nom, v in vues.items():
    assert v, nom
    coudes[nom] = v['coude']
    for quoi, cle in (('coucou', 'corps'), ('main', 'main')):
        d = os.path.join(ICI, 'Galerie.xcassets', f'{quoi}-{nom}.imageset')
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, f'{quoi}-{nom}.png'), 'wb').write(base64.b64decode(v[cle].split(',')[1]))
        json.dump({'images': [{'filename': f'{quoi}-{nom}.png', 'idiom': 'universal'}], 'info': {'author': 'xcode', 'version': 1}}, open(os.path.join(d, 'Contents.json'), 'w'), indent=2)
lignes = ',\n'.join(f'        "{n}": UnitPoint(x: {x:.4f}, y: {y:.4f})' for n, (x, y) in coudes.items())
open(os.path.join(ICI, 'Coudes.swift'), 'w').write(f'import SwiftUI\n\n// Fabriqué par scripts/coucous_exemple.py : où est le coude de chacun de la famille d\'exemple.\nenum NidooCoudes {{\n    static let tous: [String: UnitPoint] = [\n{lignes},\n    ]\n}}\n')
print(coudes)
