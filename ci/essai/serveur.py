"""Le serveur des essais : la famille d'exemple, comme la base la rend aux widgets (widget_etat, widget_agir…)."""
import json, sys, time, uuid
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

T0 = datetime.now(timezone.utc)
q = lambda m: (T0 - timedelta(minutes=m)).isoformat()
jour = lambda n: (datetime.now() + timedelta(days=n)).strftime('%Y-%m-%d')
E = {
    'v': 1, 'maintenant': q(0), 'jour': jour(0), 'moi': 'moi', 'famille': {'id': 'f', 'n': 'Les Martin', 'm': 'maison', 'e': 128},
    'membres': [{'id': i, 'n': n, 'a': 'perso:x', 'c': c, 'h': h, 'tel': i != 'tom'} for i, n, c, h in [
        ('moi', 'Elisa', 'lavande', 'heureux'), ('mamie', 'Mamie', 'rose', 'serein'), ('papa', 'Papa', 'ciel', 'motive'), ('lea', 'Léa', 'peche', 'fete'), ('tom', 'Tom', 'mousse', None)]],
    'recues': [{'id': 'g0', 'de': 'mamie', 'k': 'calin', 'm': None, 'q': q(4), 'vu': False}, {'id': 'g1', 'de': 'lea', 'k': 'bisou', 'm': None, 'q': q(25), 'vu': False}],
    'envoyees': [], 'recues_jour': 2,
    'dates': [{'id': 'd1', 't': 'Anniversaire de Léa', 'k': 'anniversaire', 's': None, 'j': jour(5), 'f': jour(5), 'h': None, 'l': None, 'v': None, 'ya': False, 'an': True},
              {'id': 'd2', 't': 'Repas chez Mamie', 'k': 'repas', 's': None, 'j': jour(8), 'f': jour(8), 'h': '12:30', 'l': 'Chez Mamie', 'v': None, 'ya': True, 'an': False}],
    'liste': [], 'parties': [], 'compagnon': {'e': 'renard', 'n': 'Cannelle', 'a': 34, 'tenue': None, 'friandises': 3}, 'sondage': None, 'menus': [],
    'photo': {'id': 'p1', 'de': 'mamie', 'q': q(12), 'd': 'Un truc qui t’a fait rire', 'l': 'Notre fou rire', 'aime': False},
    'photos': [{'id': 'p1', 'de': 'mamie', 'q': q(12), 'd': 'Un truc qui t’a fait rire', 'l': 'Notre fou rire', 'aime': False},
               {'id': 'p2', 'de': 'papa', 'q': q(190), 'd': None, 'l': None, 'aime': None, 'pour': 'moi'},
               {'id': 'p3', 'de': 'lea', 'q': q(1500), 'd': None, 'l': 'Papi et Oslo', 'aime': True}],
    'defi_fait': False,
}

class S(BaseHTTPRequestHandler):
    def do_POST(self):
        n = int(self.headers.get('content-length') or 0)
        c = json.loads(self.rfile.read(n) or b'{}')
        f = self.path.rsplit('/', 1)[-1]
        print(time.time(), f, {k: v for k, v in c.items() if k != 'p_key'}, flush=True)
        if f == 'widget-photo':
            i = c.get('p_photo') or E['photo']['id']
            b = open(f'ci/essai/photos/{i}.jpg', 'rb').read()
            self.send_response(200); self.send_header('content-type', 'image/jpeg'); self.send_header('x-photo', i); self.send_header('content-length', str(len(b))); self.end_headers(); self.wfile.write(b)
            return
        if f == 'widget_agir' and c['p_action'] == 'attention':
            time.sleep(0.25)
            E['envoyees'].insert(0, {'a': c['p_args']['a'], 'k': c['p_args']['k'], 'q': datetime.now(timezone.utc).isoformat()})
        if f == 'widget_photo_coeur':
            for p in E['photos']:
                if p['id'] == c['p_photo']: p['aime'] = c['p_aimer']
        b = json.dumps(E).encode()
        self.send_response(200); self.send_header('content-type', 'application/json'); self.send_header('content-length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def log_message(self, *a): pass

ThreadingHTTPServer(('127.0.0.1', 8787), S).serve_forever()
