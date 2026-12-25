"""Ajoute un fichier Swift au projet Xcode tel qu'il est, à côté d'un fichier du même dossier : dans les mêmes cibles
(Partage : l'appli et ses widgets ; NidooWidgets : les widgets). Relancé, il ne fait rien de plus.

    python3 scripts/xcode_ajouter.py GesteDirect.swift NuitsRegles.swift NuitsDirect.swift
    python3 scripts/xcode_ajouter.py VuesDirect.swift VuesNuits.swift

(scripts/widgets_xcode.py a créé la cible des widgets, en repartant du projet d'avant : le relancer aujourd'hui enlèverait ce
qui est venu après, l'extension Siri, la photothèque, la télé, les sons des nuits.)
"""
import hashlib
import os
import re
import sys

PROJET = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ios', 'App', 'App.xcodeproj', 'project.pbxproj')


def main(modele, nouveaux):
    p = open(PROJET, encoding='utf-8').read()
    for nom in nouveaux:
        if f'/* {nom} */' in p:
            print(f'{nom} : déjà là')
            continue
        lignes, n, neufs = [], 0, {}
        for l in p.split('\n'):
            lignes.append(l)
            if f'/* {modele}' not in l:
                continue
            # la même ligne, pour le nouveau fichier : chaque identifiant du modèle a le sien, toujours le même
            def neuf(m):
                return neufs.setdefault(m[0], 'A1D0' + hashlib.md5(f'{nom}:{m[0]}'.encode()).hexdigest()[:20].upper())
            lignes.append(re.sub(r'\b[0-9A-F]{24}\b', neuf, l).replace(modele, nom))
            n += 1
        assert n, f'{modele} n’est pas dans le projet'
        p = '\n'.join(lignes)
        assert all(p.count(i) >= 2 for i in neufs.values())
        print(f'{nom} : {n} lignes, comme {modele}')
    open(PROJET, 'w', encoding='utf-8').write(p)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:])
