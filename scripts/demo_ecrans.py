"""Les démonstrations prises dans la vraie appli (src/lib/demos.ts) : la garde alternée des deux côtés, le guide, et les jeux,
dans chaque langue (Elisa, 27 déc. : « Pareil pour vidéos guide »).

À refaire quand un de ces écrans change :
    1. npx vite --mode demo --port 5199 --strictPort
    2. python3 scripts/demo_ecrans.py en,es,pt,it,de [lire changer repondre code document agenda geste fil courses dessin moitie]
       (playwright, Pillow, pymupdf ; « fr » : les images en français)
En français, les images vont dans public/art/demo/ (dans l'appli), l'endroit que touche le doigt et ce que regarde la caméra
dans src/lib/demosPlans.json. Dans les autres langues, tout est dans demos/<langue>/, sur le site seulement
(src/lib/demosLangue.ts).
"""
import datetime
import io
import json
import math
import os
import re
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ADRESSE = os.environ.get('ADRESSE', 'http://localhost:5199/')
ESSAI = os.environ.get('SORTIE')  # un autre dossier, pour regarder avant de garder
REGIONS = {'fr': 'fr-FR', 'en': 'en-US', 'es': 'es-ES', 'pt': 'pt-BR', 'it': 'it-IT', 'de': 'de-DE'}
JETON = 'a1b2c3d4' * 8
CLE = 'c4d3b2a1' * 6
MIDI = {'heure': '18:00', 'lieu': 'ecole', 'ou': 'b'}

# ce que la famille d'exemple a écrit elle-même : l'appli ne le traduit pas, alors on l'écrit ici dans la langue
ECRITS = {
    'Mamie Jo': ['Grandma Jo', 'Abuela Jo', 'Vovó Jo', 'Nonna Jo', 'Oma Jo'],
    'Papa': ['Dad', 'Papá', 'Papai', 'Papà', 'Papa'],
    'Papi': ['Grandpa', 'Abuelo', 'Vovô', 'Nonno', 'Opa'],
    'Bébé Lou': ['Baby Lou', 'Bebé Lou', 'Bebê Lou', 'Bebè Lou', 'Baby Lou'],
    'Devinez qui rentre ce week-end avec un gâteau ?': ['Guess who’s coming home this weekend with a cake?', '¿Adivináis quién vuelve este finde con una tarta?', 'Adivinhem quem volta neste fim de semana com um bolo?', 'Indovinate chi torna questo weekend con una torta?', 'Ratet mal, wer am Wochenende mit Kuchen kommt?'],
    'Vacances en Bretagne': ['Vacation by the sea', 'Vacaciones en la playa', 'Férias na praia', 'Vacanze al mare', 'Urlaub am Meer'],
    'À emporter': ['To pack', 'Para llevar', 'Para levar', 'Da portare', 'Einpacken'],
    'Maillots\nCrème solaire\nCirés\nJeux de cartes': ['Swimsuits\nSunscreen\nRaincoats\nCards', 'Bañadores\nCrema solar\nChubasqueros\nCartas', 'Roupas de banho\nProtetor solar\nCapas de chuva\nBaralho', 'Costumi\nCrema solare\nImpermeabili\nCarte', 'Badesachen\nSonnencreme\nRegenjacken\nKartenspiele'],
    'On fait des crêpes ce soir, qui vient ?': ['We’re making pancakes tonight, who’s in?', 'Esta noche hacemos crepes, ¿quién viene?', 'Hoje à noite tem crepe, quem vem?', 'Stasera facciamo le crêpe, chi viene?', 'Heute Abend gibt’s Pfannkuchen, wer kommt?'],
    'Farine et œufs': ['Flour and eggs', 'Harina y huevos', 'Farinha e ovos', 'Farina e uova', 'Mehl und Eier'],
    'Bougies d’anniversaire': ['Birthday candles', 'Velas de cumpleaños', 'Velas de aniversário', 'Candeline', 'Geburtstagskerzen'],
    "Bougies d'anniversaire": ['Birthday candles', 'Velas de cumpleaños', 'Velas de aniversário', 'Candeline', 'Geburtstagskerzen'],
    'Le nid douillet': ['The cozy nest', 'El nido acogedor', 'O ninho aconchegante', 'Il nido accogliente', 'Das Kuschelnest'],
    'Le jardin est tout blanc ce matin. Pensées pour vous tous.': ['The garden is all white this morning. Thinking of you all.', 'Esta mañana el jardín está todo blanco. Pienso en todos vosotros.', 'O jardim amanheceu todo branco. Pensando em todos vocês.', 'Stamattina il giardino è tutto bianco. Vi penso tutti.', 'Der Garten ist heute Morgen ganz weiß. Ich denke an euch alle.'],
    'Juste toi et moi pour organiser, je te laisse choisir les dates': ['Just you and me to plan it, I’ll let you pick the dates', 'Solo tú y yo para organizarlo, te dejo elegir las fechas', 'Só você e eu para organizar, deixo você escolher as datas', 'Solo io e te per organizzare, scegli tu le date', 'Nur du und ich planen, such du die Termine aus'],
    'Anniversaire de Mamie Jo': ['Grandma Jo’s birthday', 'Cumpleaños de la abuela Jo', 'Aniversário da vovó Jo', 'Compleanno di nonna Jo', 'Omas Geburtstag'],
    'Dîner tous ensemble': ['Family dinner', 'Cena en familia', 'Jantar em família', 'Cena tutti insieme', 'Abendessen mit allen'],
    'Chez Papa, 3 rue des Lilas, Annecy': ['Dad’s place', 'Casa de papá', 'Casa do papai', 'Casa di papà', 'Bei Papa'],
    'À partir de 19h30. Chacun apporte un plat : Léa s’occupe du dessert, Mamie Jo du gratin.': ['From 7:30 pm. Everyone brings a dish: Léa makes dessert.', 'A partir de las 19:30. Cada uno trae un plato: Léa hace el postre.', 'A partir das 19h30. Cada um leva um prato: Léa faz a sobremesa.', 'Dalle 19:30. Ognuno porta un piatto: Léa fa il dolce.', 'Ab 19:30 Uhr. Jeder bringt etwas mit: Léa macht den Nachtisch.'],
    'Dentiste de Léa': ['Léa’s dentist', 'Dentista de Léa', 'Dentista da Léa', 'Dentista di Léa', 'Léas Zahnarzt'],
    'Cabinet du Dr Martin, Annecy': ['Dr. Martin’s office', 'Consulta del Dr. Martin', 'Consultório do Dr. Martin', 'Studio del dott. Martin', 'Praxis Dr. Martin'],
    'Réunion parents-profs': ['Parent-teacher meeting', 'Reunión con profesores', 'Reunião de pais', 'Incontro con i professori', 'Elternabend'],
    'Appeler Mamie Jo': ['Call Grandma Jo', 'Llamar a la abuela Jo', 'Ligar para a vovó Jo', 'Chiamare nonna Jo', 'Oma Jo anrufen'],
    'Réserver le restaurant': ['Book the restaurant', 'Reservar el restaurante', 'Reservar o restaurante', 'Prenotare il ristorante', 'Restaurant reservieren'],
    'Trouver le cadeau de Papa': ['Find Dad’s present', 'Buscar el regalo de papá', 'Achar o presente do papai', 'Trovare il regalo di papà', 'Geschenk für Papa finden'],
    'Commander le gâteau de Mamie Jo': ['Order Grandma Jo’s cake', 'Encargar la tarta de la abuela Jo', 'Encomendar o bolo da vovó Jo', 'Ordinare la torta di nonna Jo', 'Omas Torte bestellen'],
    'lait': ['milk', 'leche', 'leite', 'latte', 'Milch'],
}
AUTRES = ['en', 'es', 'pt', 'it', 'de']
ecrit = lambda t, l: t if l == 'fr' or t not in ECRITS else ECRITS[t][AUTRES.index(l)]


def traduire(x, l):
    """Tous les textes d'une donnée, dans la langue quand on les connaît."""
    if isinstance(x, str):
        return ecrit(x, l)
    if isinstance(x, list):
        return [traduire(y, l) for y in x]
    return {k: traduire(v, l) for k, v in x.items()} if isinstance(x, dict) else x


# ───── une page de l'appli, dans une langue ─────
TROUVER = """([n,ou])=>{const T=(x)=>(x||'').replace(/[\\u2060\\u00ad]/g,'').replace(/[\\s\\u00a0\\u202f]+/g,' ').trim().toLowerCase();const v=T(window.__langues?__langues.tr(n):n);
const vis=(e)=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&!e.closest('[hidden]')&&getComputedStyle(e).visibility!=='hidden'};
const l=[...document.querySelectorAll(ou)].filter(vis).map(e=>[e,T(e.getAttribute('aria-label')),T(e.innerText)]).reverse();
const x=l.find(a=>a[1]===v||a[2]===v)||l.find(a=>a[2].startsWith(v))||l.find(a=>a[1].startsWith(v))||l.find(a=>a[1].includes(v)||a[2].includes(v));return x?x[0]:null}"""
BOUTONS = 'button,a,[role=tab],[role=button],[role=radio],label'


class Ecran:
    def __init__(self, p, l, w, h, quand='2027-02-03T18:33:00+01:00'):
        self.l, self.w, self.h = l, w, h
        self.b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'])
        self.c = self.b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=720 / w, locale=REGIONS[l], timezone_id='Europe/Paris', has_touch=True, is_mobile=True, accept_downloads=True)
        self.p = self.c.new_page()
        self.p.clock.install(time=datetime.datetime.fromisoformat(quand))
        self.p.goto(ADRESSE)
        self.p.wait_for_function('document.body.innerText.trim().length>20', timeout=90000)

    def ouvrir(self, page='', graine=None, pret="document.querySelector('nav button')"):
        self.p.evaluate('(g)=>{sessionStorage.clear();localStorage.clear();for(const k in g)localStorage.setItem(k,typeof g[k]==="string"?g[k]:JSON.stringify(g[k]))}', {'nidoo.langue': self.l, 'nidoo.nid-vu': '1', 'nidoo.guide.vu': '1', 'nidoo.bandeau.ferme': '1', **(graine or {})})
        self.p.goto('about:blank')
        self.p.goto(ADRESSE + page)
        self.p.wait_for_function(pret, timeout=60000)
        # (« Voir comment faire » n'a rien à faire dans sa propre démonstration)
        self.p.add_style_tag(content=':has(> .demo-ouvre){display:none!important}')
        self.p.wait_for_timeout(1600)

    def tr(self, t):
        return t if self.l == 'fr' else self.p.evaluate('(t)=>window.__langues.tr(t)', t)

    def el(self, nom, ou=BOUTONS, attente=6000):
        """L'élément qui porte ce nom (écrit en français), quelle que soit la langue ; un sélecteur s'il commence par « css: »."""
        for _ in range(attente // 250):
            x = self.p.query_selector(nom[4:]) if nom.startswith('css:') else self.p.evaluate_handle(TROUVER, [nom, ou]).as_element()
            if x:
                return x
            self.p.wait_for_timeout(250)
        raise AssertionError(f'{self.l} : « {nom} » ({self.tr(nom)}) introuvable')

    def toucher(self, nom, pause=900, **o):
        x = self.el(nom, **o)
        x.scroll_into_view_if_needed()
        x.click()
        self.p.wait_for_timeout(pause)

    def jour(self, n):
        """La case d'un jour du mois affiché."""
        return next(x for x in reversed(self.p.query_selector_all('.dm-j')) if x.is_visible() and re.sub(r'\D', '', x.inner_text()) == str(n))

    def fermer(self):
        self.b.close()


class Film:
    """Les images d'une démonstration, et où regardent la caméra et le doigt."""

    def __init__(self, nom, e):
        self.nom, self.e, self.plans, self.images = nom, e, {}, {}
        self.d = ESSAI or os.path.join(RACINE, 'public/art/demo' if e.l == 'fr' else f'demos/{e.l}')
        os.makedirs(f'{self.d}/{nom}', exist_ok=True)

    def place(self, x):
        r = x.bounding_box() if hasattr(x, 'bounding_box') else {'x': x[0], 'y': x[1], 'width': 0, 'height': 0}
        # un bouton large se touche vers la droite : son texte reste lisible
        large = r['width'] > self.e.w * 0.6
        return [round((r['x'] + r['width'] * (0.78 if large else 0.5)) / self.e.w, 4), round((r['y'] + r['height'] / 2) / self.e.h, 4)]

    def milieu(self, x):
        r = x.bounding_box()
        return r['x'] + r['width'] / 2, r['y'] + r['height'] / 2

    def image(self, i, im=None):
        im = im or Image.open(io.BytesIO(self.e.p.screenshot())).convert('RGB')
        im = im if im.width == 720 else im.resize((720, round(im.height * 720 / im.width)), Image.LANCZOS)
        im.save(f'{self.d}/{self.nom}/{i}.webp', quality=74, method=6)
        return i

    def prise(self, i, doigt=None, vue=None, img=None, **plus):
        """`vue` : l'élément que regarde la caméra, ou une hauteur ; `img` : une image déjà prise."""
        d = self.place(doigt) if doigt is not None else None
        y = vue if isinstance(vue, (int, float)) else self.place(vue)[1] if vue is not None else d[1] if d else 0.5
        self.plans[i] = {'img': img or self.image(i), **({'doigt': d} if d else {}), 'vue': [0.5, y, 1], **plus}

    def garder(self, ratio=None):
        f = os.path.join(RACINE, 'src/lib/demosPlans.json' if self.e.l == 'fr' else f'demos/{self.e.l}/plans.json')
        if ESSAI:
            f = f'{ESSAI}/plans.{self.e.l}.json'
        plans = json.load(open(f)) if os.path.exists(f) else {}
        plans[self.nom] = {'format': 'page', 'ratio': ratio or round(self.e.h / self.e.w, 4), 'plans': self.plans}
        with open(f, 'w') as s:
            s.write(json.dumps(plans, ensure_ascii=False, separators=(',', ':')) + '\n')


# ───── la famille d'exemple ─────
MAISON = """async(o)=>{ const m=await import('/src/lib/localBackend.ts'); localStorage.removeItem('nidoo.demo.v2'); const b=m.createLocalBackend();
  await b.createFamily({name:'Le nid douillet',houseType:'appartement',displayName:o.moi,avatar:o.avatar,color:'lavande',compagnon:o.pet}); return localStorage.getItem('nidoo.demo.v2') }"""


def famille(e, moi='Julie', avatar='perso:f0.l0.a0.v0.k3', pet=None):
    t = e.p.evaluate(MAISON, {'moi': moi, 'avatar': avatar, 'pet': pet})
    s = traduire(json.loads(t), e.l)
    f = next(iter(s['families'].values()))
    f['thoughts'], f['drawings'] = [], []  # rien qui s'ouvre tout seul à l'arrivée
    return s, f


VACANCES = [{'nom': 'Vacances de Noël', 'debut': '2026-12-19', 'fin': '2027-01-04'}, {'nom': 'Vacances d’hiver', 'debut': '2027-02-06', 'fin': '2027-02-22'}, {'nom': 'Vacances de printemps', 'debut': '2027-04-03', 'fin': '2027-04-19'}, {'nom': 'Vacances d’été', 'debut': '2027-07-03', 'fin': '2027-09-02'}]
RYTHME = {'modele': 'semaine', 'cycle': 'aaaabbbbbbbaaa', 'ref': '2027-02-01', 'heure': '18:00', 'lieu': 'ecole', 'ou': 'b', 'vacances': 'moitie', 'premiere': 'a', 'annee': 2026, 'zone': 'C'}
dem = lambda i, par, etat, quand, rep, contenu, genre='echange', vu=True: {'id': f'd{i}', 'par': par, 'genre': genre, 'contenu': contenu, 'etat': etat, 'created_at': quand, 'repondu_at': rep, 'vu_at': (rep or quand) if vu else None, 'motif': None, 'motif_reponse': None}
nuit = lambda pour, prend, rend: {'pour': pour, 'prend': prend, 'rend': rend}
h = lambda t: f'2027-02-{t}:00.000Z'


def deux(e, demandes=(), rythme=RYTHME, appareils=None, relie=True):
    """Noé et ses deux maisons, comme la démo les range (src/lib/deuxDemo.ts), et la famille de Julie autour."""
    s, f = famille(e)
    noe = next(m for m in f['members'] if m['display_name'] == 'Noé')
    moi = next(m for m in f['members'] if m['display_name'] == 'Julie')
    lien = {'id': 'l1', 'a_family': f['family']['id'], 'b_family': None, 'a_nom': 'Maman', 'b_nom': 'Papa', 'a_parent': moi['id'], 'jeton': JETON, 'jeton_fin': None if relie else '2027-02-10T15:00:00.000Z',
            'appareils': appareils if appareils is not None else [{'id': 'ap', 'cle': CLE, 'etat': 'oui', 'cree': h('02T15:30'), 'vu': h('03T17:30'), 'nidoo': False}],
            'acces': [{'quoi': 'autorise', 'quand': h('02T15:32')}] if relie else [],
            'enfants': [{'id': 'n1', 'cree': h('02T15:20'), 'a': noe['id'], 'b': None, 'fiche': {'prenom': 'Noé', 'avatar': noe['avatar'], 'color': noe['color']}, 'rythme': rythme, 'vacances': VACANCES, 'agenda_a': 'a' * 64, 'agenda_b': 'b' * 64, 'demandes': list(demandes)}]}
    return {'nidoo.demo.v2': s, 'nidoo.demo.deux': [lien], 'nidoo.ecole.FR.C.fr': {'at': 1801000000000, 'liste': [{**v, 'genre': 'vacances', 'de': 'officiel'} for v in VACANCES]}, 'nidoo.enfant.cle': CLE, f'nidoo.enfant.{JETON[:12]}.vu': '1'}


def chez(e, cote, graine):
    """La page de Noé : dans l'appli (a), ou celle du lien (b)."""
    if cote == 'b':
        e.ouvrir(f'enfant.html#{JETON}', graine, "document.querySelector('.dm-j')")
        return
    e.ouvrir('', graine)
    e.toucher('Compte')
    e.toucher('Noé')
    e.toucher('Ses deux maisons')
    e.p.wait_for_selector('.dm-j')
    e.p.wait_for_timeout(700)


CHANGE = lambda: dem(3, 'b', 'oui', h('03T17:30'), h('03T17:32'), nuit('b', '2027-02-12', '2027-02-17'))


def lire(e, cote):
    f = Film(f'lire-{cote}', e)
    chez(e, cote, deux(e, [CHANGE()] if cote == 'b' else []))
    f.prise('1', vue=e.jour(17))
    f.prise('2', e.jour(17), img='1')
    e.jour(17).click()
    e.p.wait_for_timeout(700)
    f.prise('3', vue=e.el('css:.dm-detail'))
    f.prise('4', vue=venir(e), img='3')
    f.garder()


def venir(e):
    """Le milieu de la liste « À venir »."""
    t = e.p.evaluate("""(v)=>{const h=[...document.querySelectorAll('h1,h2,h3,p')].filter(x=>x.offsetWidth&&x.innerText.trim().toLowerCase()===v.toLowerCase()).pop();const r=h.getBoundingClientRect();return r.bottom}""", e.tr('À venir'))
    return round(min(0.94, (t + 100) / e.h), 4)


def changer(e, cote):
    f = Film(f'changer-{cote}', e)
    autre, jour, rendu = ('Papa', 17, 12) if cote == 'a' else ('Maman', 9, 16)
    chez(e, cote, deux(e, [CHANGE()] if cote == 'b' else []))
    b = e.el('Demander un changement de garde')
    f.prise('1', b)
    b.click()
    e.p.wait_for_timeout(1100)
    f.prise('2', e.jour(jour))
    e.jour(jour).click()
    e.p.wait_for_timeout(1000)
    continuer = e.el('Continuer')
    y = f.place(continuer)[1]
    f.prise('3', vue=round(y - 0.16, 4))
    f.prise('4', continuer, img='3')
    continuer.click()
    e.p.wait_for_timeout(1000)
    envoyer = e.el(f'Envoyer à {autre}')
    f.prise('5', vue=0.24)
    f.prise('6', envoyer, img='5')
    envoyer.click()
    e.p.wait_for_selector('.dm-j')
    e.p.wait_for_timeout(5200)  # (la petite annonce s'efface)
    e.jour(17).click()
    e.p.wait_for_timeout(600)
    f.prise('7', vue=e.jour(17))
    f.garder()


def repondre(e, cote):
    f = Film(f'repondre-{cote}', e)
    d = [CHANGE(), dem(4, 'b', 'attend', h('03T17:31'), None, nuit('b', '2027-02-09', '2027-02-16'))] if cote == 'a' else [dem(4, 'a', 'attend', h('03T17:31'), None, nuit('b', '2027-02-12', '2027-02-17'))]
    chez(e, cote, deux(e, d))
    voir = e.el('Voir', ou='span,b')
    f.prise('1', voir)
    voir.click()
    e.p.wait_for_timeout(1100)
    oui = e.el('Accepter les deux changements')
    y = f.place(oui)[1]
    f.prise('2', vue=round(y - 0.18, 4))
    f.prise('3', oui, img='2')
    f.prise('4', e.el('Proposer d’autres dates'), vue=y, img='2')
    f.prise('5', e.el('Refuser'), vue=y, img='2')
    oui.click()
    e.p.wait_for_selector('.dm-j')
    e.p.wait_for_timeout(5200)
    f.prise('6', vue=e.jour(17))
    f.garder()


def histoire():
    """Le premier rythme, négocié, puis trois changements : accepté, décliné, retiré."""
    r = lambda jour, heure='18:00': {**RYTHME, 'cycle': 'aaaabbbbbbbaaa' if jour == 'ven' else 'aaaaaabbbbbbba', 'heure': heure}
    return [
        dem(1, 'a', 'non', h('02T15:40'), h('02T15:41'), r('ven'), 'rythme'), dem(2, 'b', 'non', h('02T15:41'), h('02T15:42'), r('dim'), 'rythme'), dem(3, 'a', 'oui', h('02T15:42'), h('02T15:42'), r('ven'), 'rythme'),
        dem(4, 'b', 'non', h('03T17:30'), h('03T17:31'), nuit('b', '2027-02-06', '2027-02-13')), dem(5, 'a', 'oui', h('03T17:31'), h('03T17:33'), nuit('b', '2027-02-06', '2027-02-17')),
        dem(6, 'b', 'non', h('03T17:33'), h('03T17:35'), nuit('b', '2027-02-09', None)), dem(7, 'a', 'non', h('03T17:35'), h('03T17:36'), nuit('b', '2027-02-10', None)),
        dem(8, 'a', 'annule', h('03T17:38'), h('03T17:40'), nuit('a', '2027-02-22', None)),
    ]


def document(e, cote):
    f = Film(f'document-{cote}', e)
    chez(e, cote, deux(e, histoire()))
    b = e.el('Voir l’historique')
    b.scroll_into_view_if_needed()
    f.prise('1', b)
    b.click()
    e.p.wait_for_timeout(1200)
    b = e.el('Préparer le récapitulatif')
    b.scroll_into_view_if_needed()
    f.prise('2', b)
    b.click()
    e.p.wait_for_timeout(1200)
    champs = [x for x in e.p.query_selector_all('input') if x.is_visible() and x.get_attribute('type') in (None, 'text')]
    toi, autre = (('Julie', 'Martin'), ('Karim', 'Benali')) if cote == 'a' else (('Karim', 'Benali'), ('Julie', 'Martin'))
    for x, t in zip(champs, (*toi, *autre, 'Noé', 'Martin')):
        x.click()
        e.p.keyboard.press('Control+A')
        e.p.keyboard.type(t)
    e.p.evaluate('document.activeElement.blur()')
    e.p.wait_for_timeout(500)
    b = e.el('Télécharger le PDF')
    b.scroll_into_view_if_needed()
    y = f.place(b)[1]
    f.prise('3', vue=round(max(0.2, y - 0.26), 4))
    f.prise('4', b, img='3')
    with e.p.expect_download(timeout=40000) as d:
        b.click()
    import pymupdf
    page = pymupdf.open(d.value.path())[0].get_pixmap(dpi=144)
    pdf = Image.frombytes('RGB', (page.width, page.height), page.samples)
    fond = Image.new('RGB', (720, round(720 * e.h / e.w)), '#EEE9FB')
    pdf = pdf.resize((680, round(pdf.height * 680 / pdf.width)), Image.LANCZOS)
    fond.paste(pdf, (20, 20))
    f.image('5', fond)
    f.prise('5', vue=0.12, img='5')
    f.garder()


def agenda(e, cote):
    f = Film(f'agenda-{cote}', e)
    chez(e, cote, deux(e, histoire()))
    b = e.el('Ajouter à mon agenda')
    b.scroll_into_view_if_needed()
    f.prise('1', b)
    b.click()
    e.p.wait_for_timeout(1200)
    apple = e.el('Calendrier Apple', ou='[role=radio],button,label')
    ajouter = e.el('Ajouter à Calendrier Apple')
    f.prise('2', ajouter)
    f.prise('3', apple, img='2')
    f.garder()


def code(e, _):
    f = Film('code-a', e)
    g = deux(e, relie=False, rythme=None, appareils=[])
    sans = {**g, 'nidoo.demo.deux': []}
    e.ouvrir('', sans)
    e.toucher('Compte')
    e.toucher('Noé')
    e.toucher('Ses deux maisons')
    e.toucher('Passer')
    b = e.el('Envoyer l’invitation à Papa')
    b.scroll_into_view_if_needed()
    f.prise('1', b)
    g['nidoo.demo.deux'][0]['appareils'] = [{'id': 'ap', 'cle': CLE, 'etat': 'attend', 'cree': h('03T17:32'), 'vu': h('03T17:33'), 'nidoo': False}]
    e.ouvrir(f'enfant.html#{JETON}', g, "document.body.innerText.trim().length>40")
    f.prise('2', e.el('Envoyer mon code à Maman'), vue=0.42)
    trois = re.sub(r'\D', '', e.p.evaluate("()=>[...document.querySelectorAll('span,b')].filter(x=>x.offsetWidth&&/^\\d$/.test(x.innerText.trim())&&!x.children.length).map(x=>x.innerText.trim()).join('')"))[:3]
    assert len(trois) == 3, trois
    e.ouvrir('', g)
    e.toucher('Compte')
    e.toucher('Noé')
    e.toucher('Ses deux maisons')
    champ = e.el('css:input[inputmode=numeric]')
    e.p.wait_for_timeout(600)
    f.prise('3', f.milieu(champ), vue=f.place(champ)[1])
    champ.click()
    e.p.keyboard.type(trois, delay=120)
    e.p.evaluate('document.activeElement.blur()')
    e.p.wait_for_timeout(900)
    b = e.el('Valider l’accès')
    f.prise('4', b, vue=f.plans['3']['vue'][1])
    b.click()
    e.p.wait_for_timeout(3000)
    f.prise('5', vue=0.4)
    f.garder()


# ───── le guide (« Comment ça marche ») ─────
def accueil(e):
    s, _ = famille(e)
    e.ouvrir('', {'nidoo.demo.v2': s})
    e.p.add_style_tag(content=':root,html,body,#root{--sat:12px !important}')
    e.p.wait_for_timeout(1500)


def geste(e):
    f = Film('guide-geste', e)
    accueil(e)
    mamie = ecrit('Mamie Jo', e.l)
    q = e.p.evaluate_handle("(n)=>[...document.querySelectorAll('button,[role=button]')].filter(x=>x.offsetWidth&&((x.getAttribute('aria-label')||'').includes(n)))[0]", mamie).as_element()
    f.prise('1', q)
    q.click()
    e.p.wait_for_timeout(1500)
    b = e.el('Gros câlin')
    f.prise('2', b, vue=0.62)
    b.click()
    e.p.wait_for_timeout(750)
    f.prise('3', vue=0.5)
    e.p.wait_for_timeout(4600)
    f.prise('6', vue=0.5)
    f.garder()


def fil(e):
    f = Film('guide-fil', e)
    accueil(e)
    e.toucher('Fil', pause=1500)
    b = e.el('Qu’as-tu envie de partager ?')
    f.prise('1', b)
    b.click()
    e.p.wait_for_timeout(1200)
    e.p.keyboard.type(ecrit('On fait des crêpes ce soir, qui vient ?', e.l))
    e.p.wait_for_timeout(600)
    b = e.el('Publier')
    f.prise('2', vue=0.7)
    f.prise('3', b, vue=0.7, img='2')
    b.click()
    e.p.wait_for_timeout(6500)
    f.prise('4', vue=0.42)
    f.garder()


def courses(e):
    f = Film('guide-courses', e)
    accueil(e)
    b = e.el('Organiser')
    f.prise('1', b)
    b.click()
    e.p.wait_for_timeout(1600)
    b = e.el('Courses', ou='[role=tab],[role=tablist] button,button')
    f.prise('2', b)
    b.click()
    e.p.wait_for_timeout(1400)
    champ = next(x for x in e.p.query_selector_all('input') if x.is_visible())
    f.prise('3', champ, vue=0.38)
    champ.click()
    e.p.keyboard.type(ecrit('lait', e.l), delay=60)
    e.p.wait_for_timeout(900)
    b = e.el('Ajouter')
    f.prise('4', b, vue=0.38)
    b.click()
    e.p.wait_for_timeout(1800)
    e.p.evaluate('document.activeElement.blur()')
    e.p.wait_for_timeout(700)
    f.prise('5', vue=0.45)
    f.garder()


# ───── les jeux dont le geste ne se devine pas ─────
def salon(e, jeu, avec='Mochi', cadre=True):
    """Une partie contre un proche (ou l'animal), lancée depuis les Jeux."""
    s, f = famille(e, pet={'species': 'panda', 'name': 'Mochi'})
    e.ouvrir('', {'nidoo.demo.v2': s})
    e.p.add_style_tag(content=':root,html,body,#root{--sat:50px !important;--sab:20px !important}')
    b = e.p.get_by_role('button', name=e.tr('Jeux')).first
    b.click()
    e.p.wait_for_timeout(1300)
    tuile(e, jeu)
    e.toucher(f'Jouer avec {ecrit(avec, e.l)}', pause=1900)


def tuile(e, jeu):
    t = e.p.locator('.game-tile', has_text=e.tr(jeu)).first
    t.scroll_into_view_if_needed(timeout=8000)
    e.p.wait_for_timeout(500)
    t.click()
    e.p.wait_for_timeout(1300)


def etat(e, mots, attente=20000):
    """Attendre que le bandeau du jeu dise ça (écrit en français, avec le nom de l'autre)."""
    vu = "(m)=>{const t=(document.querySelector('.game-status')?.innerText||'').replace(/[\\s\\u00a0\\u202f]+/g,' ').toLowerCase();return m.some(x=>t.includes(x.toLowerCase()))}"
    e.p.wait_for_function(vu, arg=[e.tr(m).replace('\u00a0', ' ') for m in mots], timeout=attente)


def bataille(e):
    f = Film('jeu-bataille', e)
    salon(e, 'Bataille navale')
    melanger, pret = e.el('Mélanger'), e.el('Prêt !')
    f.prise('0', melanger, vue=0.6)
    melanger.click()
    e.p.wait_for_timeout(700)
    f.prise('1', pret, vue=0.6)
    pret.click()
    e.p.wait_for_timeout(1500)
    case = lambda c: e.p.locator('.mer').first.locator('.mer-case').nth(c)
    a_moi, a_lui = ['Tire sur la flotte de Mochi'], ['Mochi vise ta flotte…']
    # où sont ses bateaux : on tire jusqu'à en toucher un, pour montrer les deux issues
    for n, c in enumerate((27, 36, 21, 42, 11)):
        etat(e, a_moi)
        e.p.wait_for_timeout(1300)
        f.prise('4' if n == 0 else '8', case(c), vue=0.6)
        case(c).click()
        e.p.wait_for_timeout(420)
        eau = e.tr('Dans l’eau…').rstrip('….').lower() in e.p.locator('.annonce-jeu').first.inner_text().replace('\u00a0', ' ').lower()
        if n == 0:
            assert eau, 'à refaire : premier tir au but'
            f.prise('4x', vue=0.6)
            etat(e, a_lui, 9000)
            e.p.wait_for_function("document.querySelector('.annonce-jeu')", timeout=9000)
            e.p.wait_for_timeout(500)
            f.prise('5', vue=0.6)
        elif not eau:
            f.prise('8x', vue=0.6)
            f.garder()
            return
        else:
            etat(e, a_lui, 9000)
    raise AssertionError('à refaire : rien de touché')


def tour(e):
    f = Film('jeu-tour', e)
    salon(e, 'La tour')
    lacher, droite = e.el('Lâcher'), e.el('Tourner vers la droite')
    boite = e.p.locator('.tour-boite').bounding_box()
    centre = (boite['x'] + boite['width'] / 2, boite['y'] + boite['height'] * 0.6)
    V = 0.66

    def glisser(dx):
        e.p.mouse.move(*centre)
        e.p.mouse.down()
        e.p.mouse.move(centre[0] + dx, centre[1], steps=8)
        e.p.mouse.up()
        e.p.wait_for_timeout(250)

    vers = lambda dx: f.place((centre[0] + dx, centre[1]))
    tombee = lambda: e.p.get_by_text(e.tr('Patatras !')).count()

    def a_moi():
        etat(e, ['À toi de jouer', 'À toi'], 30000)
        e.p.wait_for_timeout(1300)

    f.prise('1', centre, vue=V, geste='glisse', vers=vers(28))
    glisser(28)
    f.prise('rot', droite, vue=V)
    droite.click()
    e.p.wait_for_timeout(300)
    f.prise('2', f.milieu(lacher), vue=V)
    lacher.click()
    e.p.wait_for_timeout(2600)
    f.prise('3', vue=V)
    a_moi()
    f.prise('4', centre, vue=V, geste='glisse', vers=vers(-16))
    glisser(-16)
    f.prise('5', f.milieu(e.el('Lâcher')), vue=V)
    e.el('Lâcher').click()
    e.p.wait_for_timeout(2600)
    assert not tombee(), 'à refaire : tombée trop tôt'
    f.prise('6', vue=V)
    a_moi()
    # posée trop au bord : elle tombe (parfois elle tient : on recommence au tour d'après)
    for _ in range(4):
        glisser(70)
        f.prise('8', f.milieu(e.el('Lâcher')), vue=V)
        e.el('Lâcher').click()
        e.p.wait_for_timeout(750)
        f.prise('9', vue=V)
        e.p.wait_for_timeout(3000)
        if tombee():
            break
        a_moi()
        assert not tombee(), 'à refaire : tombée au tour de l’autre'
    assert tombee(), 'à refaire : rien ne tombe'
    e.p.wait_for_timeout(300)
    f.prise('20', vue=V)
    f.garder()


# le hasard de la démo, tenu en main : le premier mot, ce que l'autre propose, et sa moitié de robot
SORT = """async(o)=>{ const r=Math.random; window.__h=null; Math.random=()=>window.__h??r();
  const tri=Array.prototype.sort; Array.prototype.sort=function(f){const l=tri.call(this,f),i=l.indexOf('un robot'); if(i>0&&l.includes('une sirène')){l.splice(i,1);l.unshift('un robot')} return l};
  if(o){const m=await import('/src/lib/parties.ts'); for(const k in m.DESSINS_DEMO) m.DESSINS_DEMO[k]=o} }"""
sort = lambda e, h: e.p.evaluate('(h)=>{window.__h=h}', h)
NOIR, ROUGE, BLEU, VERT, ORANGE = 'Noir', 'Rouge', 'Bleu', 'Vert', 'Orange'


def a_deux(e, jeu, hasard, robot=None):
    s, f = famille(e, pet={'species': 'panda', 'name': 'Mochi'})
    e.ouvrir('', {'nidoo.demo.v2': s})
    e.p.add_style_tag(content=':root,html,body,#root{--sat:50px !important;--sab:20px !important}')
    e.p.evaluate(SORT, robot)
    sort(e, hasard)
    e.p.get_by_role('button', name=e.tr('Jeux')).first.click()
    e.p.wait_for_timeout(1300)
    tuile(e, jeu)
    papa = ecrit('Papa', e.l)
    e.toucher(papa)
    e.toucher(f'Inviter {papa}', pause=4600)  # il arrive


def trait(e, couleur, *p):
    """Un trait à l'ardoise (en millièmes de sa hauteur × 750), dans une couleur ; rend l'endroit où le doigt le finit."""
    if couleur:
        e.p.evaluate("(i)=>{const l=[...document.querySelectorAll('.ardoise-couleurs button')].filter(x=>x.offsetWidth);l[i].click()}", [NOIR, ROUGE, BLEU, VERT, ORANGE].index(couleur))
    z = [x for x in e.p.query_selector_all('svg.touch-none') if x.is_visible()][-1].bounding_box()
    k = z['height'] / 750
    pts = [(z['x'] + p[i] * k, z['y'] + p[i + 1] * k) for i in range(0, len(p), 2)]
    e.p.mouse.move(*pts[0])
    e.p.mouse.down()
    for q in pts[1:]:
        e.p.mouse.move(*q, steps=6)
    e.p.mouse.up()
    e.p.wait_for_timeout(180)
    return pts[-1]


rond = lambda x, y, r, n=24: [round(v) for i in range(n + 1) for v in (x + r * math.cos(i / n * 2 * math.pi), y + r * math.sin(i / n * 2 * math.pi))]


# ce que Papa propose (« une pomme ») reste dans ses mots à l'écran ; ici, Papa parle la langue du film
dire_essais = lambda e: e.p.evaluate("()=>document.querySelectorAll('.line-through').forEach(x=>{const m=[...x.childNodes].find(n=>n.nodeType===3); if(m) m.nodeValue=window.__langues.tr(m.nodeValue)})")


def dessin(e):
    f = Film('jeu-dessin', e)
    a_deux(e, 'Dessine et devine', 0.12)  # « maison »
    sort(e, 0.99)
    V = 0.52
    f.prise('1', vue=V)
    d = trait(e, None, 330, 330, 330, 640, 670, 640, 670, 330)
    f.prise('2', d, vue=V, ms=900)
    d = trait(e, ROUGE, 270, 350, 500, 160, 730, 350)
    f.prise('3', d, vue=V, ms=900)
    trait(e, BLEU, 380, 400, 460, 400, 460, 480, 380, 480, 380, 400)
    d = trait(e, ORANGE, 470, 640, 470, 520, 540, 520, 540, 640)
    f.prise('4', d, vue=V, ms=900)
    d = trait(e, BLEU, 560, 400, 630, 400, 630, 480, 560, 480, 560, 400)
    dire_essais(e)
    f.prise('5', d, vue=V, ms=900)
    e.p.wait_for_timeout(900)
    envoyer = e.el('Envoyer le dessin')
    dire_essais(e)
    e.p.wait_for_timeout(300)
    envoyer.scroll_into_view_if_needed()
    e.p.wait_for_timeout(300)
    f.prise('6', envoyer, vue=0.6)
    # il trouve ; puis c'est lui qui dessine, un bateau
    sort(e, 0.29)
    envoyer.click()
    e.p.wait_for_function("()=>{const f=Object.values(JSON.parse(localStorage.getItem('nidoo.demo.v2')).families)[0],p=f.parties[0];return p.state.i===1&&p.state.phase==='devine'}", timeout=60000)
    sort(e, None)
    e.p.evaluate("()=>document.querySelectorAll('[role=dialog],[role=dialog] *').forEach(x=>{if(x.scrollTop)x.scrollTop=0})")
    e.p.wait_for_timeout(2600)
    f.prise('7', vue=V)
    champ = next(x for x in e.p.query_selector_all('input') if x.is_visible() and not x.is_disabled())
    champ.click()
    e.p.keyboard.type(e.p.evaluate("()=>window.__langues.tr('bateau')"), delay=40)
    e.p.wait_for_timeout(500)
    b = e.el('Proposer')
    f.prise('8', b, vue=V)
    b.click()
    e.p.wait_for_timeout(1100)
    f.prise('9', vue=V)
    f.garder()


def moitie(e):
    f = Film('jeu-moitie', e)
    # la moitié droite d'un robot, comme la rangera la démo (elle serre chaque dessin dans une moitié)
    g = {'tete': [560, 250, 380, 250, 380, 420, 560, 420], 'antenne': [500, 250, 500, 170], 'oeil': rond(450, 320, 28), 'corps': [560, 440, 320, 440, 320, 620, 560, 620], 'bras': [320, 470, 220, 560], 'jambe': [420, 620, 420, 710, 370, 710]}
    droite = lambda p: [v if i % 2 else max(0, round((1000 - v - 500) * 2)) for i, v in enumerate(p)]
    robot = [{'c': c, 'w': 17, 'p': droite(p)} for c, p in ((0, g['tete']), (2, g['oeil']), (4, g['corps']), (4, g['bras']), (0, g['jambe']))]
    a_deux(e, 'Moitié-moitié', 0.3, robot)
    V = 0.58
    b = e.el('C’est parti !')
    f.prise('1', b, vue=V)
    b.click()
    e.p.wait_for_timeout(500)
    d = trait(e, NOIR, *g['tete'])
    f.prise('2', d, vue=V, ms=900)
    trait(e, ROUGE, *g['antenne'])
    d = trait(e, BLEU, *g['oeil'])
    f.prise('3', d, vue=V, ms=900)
    d = trait(e, ORANGE, *g['corps'])
    f.prise('4', d, vue=V, ms=900)
    trait(e, ORANGE, *g['bras'])
    d = trait(e, VERT, *[v if i % 2 else min(556, v) for i, v in enumerate(rond(500, 530, 34))])
    f.prise('5', d, vue=V, ms=900)
    trait(e, NOIR, *g['jambe'])
    b = e.el('J’ai fini')
    f.prise('6', b, vue=0.6)
    b.click()
    e.p.wait_for_timeout(3200)
    f.image('7')
    f.prise('8', vue=0.55, img='7')
    f.garder()


paire = lambda d: lambda e: (d(e, 'a'), d(e, 'b'))
DEMOS = {'lire': paire(lire), 'changer': paire(changer), 'repondre': paire(repondre), 'document': paire(document), 'agenda': paire(agenda), 'code': lambda e: code(e, 'a'), 'geste': geste, 'fil': fil, 'courses': courses, 'bataille': bataille, 'tour': tour, 'dessin': dessin, 'moitie': moitie}
# (largeur, hauteur) de l'écran : les pages de la garde se voient en entier
TAILLES = {'code': (402, 1120), **{k: (402, 852) for k in ('geste', 'fil', 'courses')}, **{k: (360, 763) for k in ('bataille', 'tour', 'dessin', 'moitie')}}
HEURES = {k: '2027-02-03T10:20:00+01:00' for k in ('geste', 'fil', 'courses')}

if __name__ == '__main__':
    langues, noms = (sys.argv[1] if len(sys.argv) > 1 else 'en,es,pt,it,de').split(','), sys.argv[2:] or list(DEMOS)
    with sync_playwright() as p:
        for l in langues:
            for nom in noms:
                # (les jeux ont leur part de hasard : une prise ratée se refait)
                for essai in range(12 if nom in ('bataille', 'tour') else 2):
                    e = Ecran(p, l, *TAILLES.get(nom, (402, 1560)), *([HEURES[nom]] if nom in HEURES else []))
                    try:
                        DEMOS[nom](e)
                        print(l, nom, 'filmé', f'(prise {essai + 1})' if essai else '', flush=True)
                        break
                    except Exception as x:
                        if ESSAI:
                            e.p.screenshot(path=f'{ESSAI}/rate-{l}-{nom}.png')
                        print(l, nom, 'à refaire :', str(x).split('\n')[0][:200], flush=True)
                    finally:
                        e.fermer()
