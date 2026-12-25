#!/usr/bin/env python3
"""Voir les marionnettes de l'appli (personnages et compagnons) figées en plein geste, sur une planche : leurs raccords, leurs
mains, leurs habits. Le serveur de développement doit tourner (npx vite --mode demo --port 5199).

  from marionnettes import Marionnettes
  m = Marionnettes(); m.planche('coucou', [{'a': avatar('fi7', ('robe',)), 'g': 'coucou'}, {'sp': 'panda', 'g': 'penche'}], (0.2, 0.5)); m.fin()
"""
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
from banc import avatar  # noqa: E402, F401
URL = os.environ.get('NIDOO_DEV', 'http://localhost:5199/')


class Marionnettes:
    def __init__(self, echelle=2, sortie='/tmp'):
        self.sortie = Path(sortie)
        self.pw = sync_playwright().start()
        self.b = self.pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        self.pg = self.b.new_context(viewport={'width': 1800, 'height': 1000}, device_scale_factor=echelle).new_page()
        self.erreurs = []
        self.pg.on('pageerror', lambda e: self.erreurs.append(str(e)[:200]))
        self.pg.goto(URL, wait_until='load')
        self.pg.wait_for_timeout(1500)

    def planche(self, nom, cas, moments=(0.3,), w=200, cols=6, marge=0.24, fond='#3F2590', attente=240):
        """Une image par moment : <sortie>/<nom>-<moment>.png ; rend leurs chemins."""
        self.pg.evaluate("async ([c, w, n, m, f]) => { window.MM = await import('/scripts/banc/marionnettes.tsx'); MM.monter(c, w, n, m, f) }", [cas, w, cols, marge, fond])
        for _ in range(attente * 2):
            if self.pg.evaluate('MM.prets()') >= len(cas):
                break
            self.pg.wait_for_timeout(500)
        else:
            print('pas toutes prêtes :', self.pg.evaluate('MM.prets()'), '/', len(cas))
        self.pg.wait_for_timeout(600)
        self.pg.evaluate('MM.jouer()')
        self.pg.wait_for_timeout(160)
        o = []
        for t in moments:
            self.pg.evaluate('(t) => MM.figer(t)', t)
            self.pg.wait_for_timeout(120)
            f = self.sortie / f'{nom}-{t}.png'
            self.pg.locator('#banc-marionnettes').screenshot(path=str(f), timeout=120000)
            o.append(str(f))
        if self.erreurs:
            print('erreurs', self.erreurs[:4])
        return o

    def fin(self):
        self.b.close()
        self.pw.stop()
