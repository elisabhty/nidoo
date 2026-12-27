// Rien ne surgit, rien ne disparaît d'un coup, dans toute l'appli (Elisa, 21 déc. : « améliore les interactions, les
// micro-interactions, les animations de toutes les pages »). Un seul mécanisme, qui regarde la page changer :
//  • un bloc s'ajoute ou s'enlève dans la page : ce qui est autour lui fait de la place, ou se resserre, en glissant ;
//    lui se découvre, ou s'efface, au même rythme. Avant, tout ce qui était dessous sautait d'un coup.
//  • une fenêtre à nous (data-sortie) s'en va, au lieu de disparaître : « fondu » (une photo en grand), « carte » (une
//    invitation au milieu de l'écran), « feuille » (une carte posée en bas), « bas » (tout un écran monté du bas),
//    « bulle » (un petit menu).
// Quand : juste après un toucher (ce qu'on vient de demander se voit arriver), et toujours pour .anim-entre et data-vit.
// Les feuilles et les pages (ui.tsx) ont déjà leur sortie, les listes qu'on réordonne et les onglets leur mouvement
// (mouvement.ts), les jeux le leur (data-sans-place ; « ici » : seulement ses enfants directs) : on n'y touche pas.
// Animations réduites : tout change tout de suite.
import { animationsCalmes } from './fete'
import { glisserZone } from './defilementVolet'
import { neResteraPas } from './hauteurFeuille'
import { copier, estEnMain, finirEntrees, poserCopie, type Copie } from './mouvement'

const COURBE = 'cubic-bezier(0.32, 0.72, 0, 1)'
const NOM = 'nidoo-place'
const DUREE = 340
const CHOISIS = '[data-vit], .anim-entre'
/** Au-delà, c'est une longue liste qui arrive : elle a son propre fondu. */
const TROP = 40
/** Ce qui change dans ce délai après un toucher en est la suite. */
const SUITE_DU_TOUCHER = 900

/** Nos propres copies : elles entrent et sortent sans rien déclencher. */
const aNous = new WeakSet<Node>()
const nes = new WeakMap<Node, number>()
/** Où en était chaque zone qui défile : retirée puis remise le temps de s'effacer, une fenêtre repartirait du haut. */
const defile = new WeakMap<Element, [number, number]>()
let touche = -1e6

type Retire = { n: HTMLElement; avant: Node | null; apres: Node | null }
/** `masques` : ce qui vient d'être caché (hidden) sans être retiré, une page gardée prête sous des onglets. */
type Lot = { ajoutes: HTMLElement[]; retires: Retire[]; masques: HTMLElement[] }
type Rect = { left: number; top: number; width: number; height: number }

const arreter = (els: Iterable<Element>) => { for (const el of els) el.getAnimations?.().forEach((a) => a.id === NOM && a.cancel()) }
const alEcran = (r: DOMRect) => r.height > 0 && r.width > 0 && r.bottom > -120 && r.top < window.innerHeight + 120
const flotte = (n: Element) => /absolute|fixed/.test(getComputedStyle(n).position)
const enLigne = (n: Element) => getComputedStyle(n).display.startsWith('inline')
/** Le même contenu, refait : les mêmes mots, ou (sans mots, des images) exactement la même chose. */
const refait = (a: Element, b: Element) => {
  const [x, y] = [a, b].map((n) => (n.textContent ?? '').trim())
  return x === y && (!!x || a.innerHTML === b.innerHTML)
}

function rendreInerte(n: HTMLElement) {
  n.classList.add('fantome')
  n.setAttribute('aria-hidden', 'true')
  n.setAttribute('inert', '')
  // (les dégradés d'un dessin se retrouvent par leur id : ceux-là restent)
  for (const el of [n, ...n.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"], [aria-live], [role="status"], [role="alert"], [id]')]) {
    if (el instanceof HTMLElement) for (const a of ['role', 'aria-modal', 'aria-label', 'aria-live', 'id']) el.removeAttribute(a)
  }
  n.querySelectorAll('video').forEach((v) => v.pause())
}
const remettreAuPoint = (n: HTMLElement) => {
  for (const el of [n, ...n.querySelectorAll('.overflow-y-auto, .overflow-x-auto, .overflow-auto, .no-bar')]) {
    const p = defile.get(el)
    if (p && (p[0] || p[1])) el.scrollTo(p[0], p[1])
  }
}
/** Remet à sa place ce que React vient de retirer. */
function remettre(parent: Element, { n, avant, apres }: Retire) {
  aNous.add(n)
  if (apres?.parentNode === parent) parent.insertBefore(n, apres)
  else if (avant?.parentNode === parent) parent.insertBefore(n, avant.nextSibling)
  else parent.appendChild(n)
  // (son entrée ne se rejoue pas : on le mesurerait là où il a commencé, pas là où il était ; une bulle qui se balance
  // sans fin garde, elle, la place que son balancement lui donne)
  const balance = n.getAnimations?.().some((a) => a.effect?.getTiming().iterations === Infinity) ? getComputedStyle(n).transform : ''
  n.style.setProperty('animation', 'none', 'important')
  if (balance && balance !== 'none') n.style.transform = balance
}

/** Une fenêtre sur tout l'écran s'en va. C'est elle-même qu'on remet le temps de la sortie (sa photo est déjà dessinée,
 *  sa vidéo arrêtée sur la même image), et non une copie. */
function partir(x: Retire, parent: Element) {
  const { n } = x
  const comment = n.dataset.sortie
  // à peine ouverte, ou déjà effacée par son propre geste (une photo tirée vers le bas) : rien à jouer
  if (performance.now() - (nes.get(n) ?? 0) < 260 || Number(n.style.opacity || 1) < 0.05) return
  n.querySelectorAll('iframe').forEach((f) => f.remove())
  remettre(parent, x)
  rendreInerte(n)
  remettreAuPoint(n)
  const duree = comment === 'bas' ? 320 : comment === 'feuille' ? 260 : comment === 'bulle' ? 140 : 220
  const o = { duration: duree, easing: COURBE, fill: 'forwards' as const }
  if (comment === 'bas') n.animate([{ translate: '0 0' }, { translate: '0 100%' }], o)
  else {
    n.animate([{ opacity: getComputedStyle(n).opacity }, { opacity: 0 }], { ...o, easing: comment === 'feuille' ? 'ease-in' : 'ease-out' })
    const dedans = comment === 'carte' || comment === 'feuille' ? n.lastElementChild : comment === 'bulle' ? n.querySelector('[role="menu"]') ?? n : n
    dedans?.animate(comment === 'feuille' ? [{ translate: '0 0' }, { translate: '0 70%' }] : [{ scale: '1' }, { scale: comment === 'fondu' ? '0.985' : '0.94' }], o)
  }
  window.setTimeout(() => n.remove(), duree + 40)
}

/** Le décalage qu'un bloc a déjà (« -translate-x-1/2 »). */
const place = (el: Element) => { const [x = '0px', y = '0px'] = getComputedStyle(el).translate.replace('none', '').split(' ').filter(Boolean); return [x, y] as const }
/** Ceux qu'on a déjà fait bouger pour ce changement-ci (un même bloc peut être à côté de deux endroits qui changent). */
const bouges = new Set<Element>()
/** Décale `el` de (dx, dy), par-dessus le décalage qu'il a déjà. */
function decaler(el: Element, dx: number, dy: number, duree: number) {
  if (bouges.has(el)) return
  bouges.add(el)
  const [x, y] = place(el)
  el.animate([{ translate: `calc(${x} + ${dx}px) calc(${y} + ${dy}px)` }, { translate: `${x} ${y}` }], { duration: duree, easing: COURBE, fill: 'backwards', id: NOM })
}
/** Découvre (ou recouvre) un bloc par le bas, au rythme de ce qui glisse dessous. */
const MARGE = 24
const rideau = (de: number, a: number) => [de, a].map((b) => ({ clipPath: `inset(${-MARGE}px ${-MARGE}px ${b}px ${-MARGE}px)` }))

type Etape = Lot & {
  boite: HTMLElement
  o0: DOMRect; h0: number; h1: number; avant: Map<HTMLElement, DOMRect>; voisins: Map<HTMLElement, DOMRect>; dedans: Map<Element, DOMRect>
  partis: { n: HTMLElement; copie?: Copie | null; r: DOMRect; enLigne: boolean; flotte: boolean; suivants: HTMLElement[] }[]
  zone: HTMLElement | null; haut: number; /** la page s'est retrouvée plus courte que l'endroit où on lisait */ butee: boolean
}

/** Des blocs ont changé : on compare où tout était et où tout est, et on fait le chemin en glissant. Tous les endroits
 *  qui ont changé ensemble sont mesurés ensemble (l'un peut être dans l'autre). */
function glisser(lots: [HTMLElement, Lot][]) {
  const etapes: Etape[] = []
  for (const [parent, lot] of lots) {
    let boite = parent
    while (getComputedStyle(boite).display === 'contents' && boite.parentElement) boite = boite.parentElement
    if (!boite.getClientRects().length || boite === document.body || getComputedStyle(boite).display === 'inline') continue
    const zone = boite.closest<HTMLElement>('.overflow-y-auto')
    etapes.push({ ...lot, boite, zone, haut: (zone && defile.get(zone)?.[1]) || 0, o0: new DOMRect(), h0: 0, h1: 0, avant: new Map(), voisins: new Map(), dedans: new Map(), partis: [], butee: false })
  }
  if (!etapes.length) return
  // ───── avant : ce qui vient d'arriver est caché, ce qui vient de partir est remis ─────
  const champ = document.activeElement
  const montrer: (() => void)[] = []
  const remis = etapes.flatMap((e) => e.retires.map((x) => ({ e, x })))
  try {
    for (const n of etapes.flatMap((e) => e.ajoutes)) {
      // (un champ déjà actif dedans : le cacher fermerait le clavier ; on le sort seulement du rang)
      const cle = champ && n.contains(champ) ? 'position' : 'display'
      const v = n.style.getPropertyValue(cle)
      const p = n.style.getPropertyPriority(cle)
      n.style.setProperty(cle, cle === 'position' ? 'absolute' : 'none', 'important')
      montrer.push(() => (v ? n.style.setProperty(cle, v, p) : n.style.removeProperty(cle)))
    }
    // (là où React les avait : le parent d'origine, pas forcément la boîte)
    for (const { e, x } of [...remis].reverse()) remettre(parentDe.get(x) ?? e.boite, x)
    remis.forEach(({ x }) => remettreAuPoint(x.n))
    for (const n of etapes.flatMap((e) => e.masques)) {
      n.removeAttribute('hidden')
      montrer.push(() => n.setAttribute('hidden', ''))
      // (remontré, il rejouerait son entrée : on en prendrait une image à moitié transparente)
      finirEntrees(n)
    }
    for (const e of etapes) {
      e.o0 = e.boite.getBoundingClientRect()
      e.h0 = e.boite.offsetHeight
      const ici = blocs(e.boite, new Set(e.retires.map((x) => x.n)))
      const partis = new Set([...e.retires.map((x) => x.n), ...e.masques])
      const neufs = new Set(e.ajoutes)
      ici.forEach((el, i) => {
        // (caché, il reste dans la page : c'est une image de lui qui s'efface)
        if (partis.has(el)) e.partis.push({ n: el, copie: e.masques.includes(el) ? copier(el) : undefined, r: el.getBoundingClientRect(), enLigne: enLigne(el), flotte: flotte(el), suivants: ici.slice(i + 1).filter((s) => !partis.has(s) && !neufs.has(s)) })
        else if (!neufs.has(el)) e.avant.set(el, el.getBoundingClientRect())
      })
      // ce qui est à côté, sur la même ligne : un bouton en moins, et le compteur d'étoiles se décale
      for (let n: HTMLElement = e.boite, i = 0; i < 3 && n.parentElement; n = n.parentElement, i++) {
        const s = getComputedStyle(n.parentElement)
        if (s.display.includes('flex') && !s.flexDirection.startsWith('column')) for (const v of n.parentElement.children) if (v !== n && v instanceof HTMLElement && !v.classList.contains('fantome')) e.voisins.set(v, v.getBoundingClientRect())
      }
      for (const el of [...(enRangee(e.boite) ? e.avant.keys() : []), ...e.voisins.keys()]) releverDedans(el, e.dedans, 0)
    }
  } finally {
    // (quoi qu'il arrive pendant la mesure, la page revient exactement à ce que React en a fait)
    remis.forEach(({ x }) => x.n.remove())
    montrer.forEach((f) => f())
  }
  // ───── après ─────
  bouges.clear()
  for (const e of etapes) arreter([e.boite, ...e.avant.keys(), ...e.voisins.keys(), ...e.dedans.keys()])
  for (const e of etapes) {
    e.h1 = e.boite.offsetHeight
    e.butee = !!e.zone && e.zone.scrollTop >= e.zone.scrollHeight - e.zone.clientHeight - 1
  }
  const profondeur = (el: Element) => { let n = 0; for (let p: Element | null = el; p; p = p.parentElement) n++; return n }
  for (const e of etapes.sort((a, b) => profondeur(b.boite) - profondeur(a.boite))) animer(e)
}
const enRangee = (el: Element) => { const s = getComputedStyle(el); return s.display.includes('grid') || (s.display.includes('flex') && !s.flexDirection.startsWith('column')) }
/** Dans un bloc d'une rangée, qui peut s'élargir ou se serrer : où est ce qu'il contient (une tête posée à son bout). */
function releverDedans(el: Element, dans: Map<Element, DOMRect>, fond: number) {
  if (fond < 3) for (const c of el.children) if (!c.classList.contains('fantome')) { dans.set(c, c.getBoundingClientRect()); if (c instanceof HTMLElement) releverDedans(c, dans, fond + 1) }
}
function suivreDedans(el: Element, dans: Map<Element, DOMRect>, deja: number, fond = 0) {
  if (fond < 3) for (const c of el.children) {
    const a = dans.get(c)
    if (!a) continue
    const b = c.getBoundingClientRect()
    const dx = a.left - b.left - deja
    if (Math.abs(dx) > 1 && Math.abs(a.top - b.top) < 4) decaler(c, dx, 0, DUREE)
    else if (Math.abs(a.width - b.width) > 1) suivreDedans(c, dans, deja, fond + 1)
  }
}
/** Où React avait posé ce qu'il vient de retirer. */
const parentDe = new WeakMap<Retire, HTMLElement>()
/** Les blocs posés dans `boite` (un bloc « contents » n'a pas de boîte à lui : ses enfants comptent), avec ceux qu'on vient
 *  d'y remettre. */
function blocs(boite: Element, avec: Set<HTMLElement>): HTMLElement[] {
  return [...boite.children].flatMap((e) => {
    if (!(e instanceof HTMLElement) || e.classList.contains('fantome') || (aNous.has(e) && !avec.has(e))) return []
    return getComputedStyle(e).display === 'contents' ? blocs(e, avec) : [e]
  })
}

function animer({ boite, o0, h0, h1, avant, voisins, dedans, partis, ajoutes, zone, haut, butee }: Etape) {
  const cadre = getComputedStyle(boite)
  const range = /flex|grid/.test(cadre.display)
  /** l'un sous l'autre : on peut découvrir par le bas */
  const pile = !range || (cadre.display.includes('flex') && cadre.flexDirection.startsWith('column'))
  const o1 = boite.getBoundingClientRect()
  if (!alEcran(o1) && !alEcran(o0)) return
  const nouveaux = ajoutes.filter((n) => n.isConnected && n.getClientRects().length).map((n) => ({ n, r: n.getBoundingClientRect(), enLigne: enLigne(n), flotte: flotte(n) }))
  // rien que des mots dans une phrase : pas de place à faire
  if (!range && [...partis, ...nouveaux].every((x) => x.enLigne)) return
  const haut0 = (r: Rect) => r.top - o0.top
  const haut1 = (r: Rect) => r.top - o1.top
  const apres = new Map([...avant.keys()].map((el) => [el, el.getBoundingClientRect()]))
  // ce qui reste, et qui a changé de place
  for (const [el, a] of avant) {
    const b = apres.get(el)!
    // (de haut en bas, la hauteur de la boîte suit en douceur : on compte à partir de son bord ; de côté, rien ne suit)
    const dx = a.left - b.left
    const dy = haut0(a) - haut1(b)
    if (range && !pile && Math.abs(a.width - b.width) > 1) suivreDedans(el, dedans, dx)
    if ((Math.abs(dx) > 1 || Math.abs(dy) > 1) && (alEcran(a) || alEcran(b))) decaler(el, dx, dy, DUREE)
  }
  for (const [el, a] of voisins) {
    const b = el.getBoundingClientRect()
    const dx = a.left - b.left
    if (!alEcran(a)) continue
    if (Math.abs(a.width - b.width) > 1) suivreDedans(el, dedans, dx)
    if (Math.abs(dx) > 1) decaler(el, dx, 0, DUREE)
  }
  const pareil = (x: { n: HTMLElement; r: DOMRect }, y: { n: HTMLElement; r: DOMRect }) =>
    x.n.tagName === y.n.tagName && x.n.className.replace(' fantome', '') === y.n.className && Math.abs(haut1(x.r) - haut0(y.r)) < 6 && Math.abs(x.r.left - y.r.left) < 6 && Math.abs(x.r.height - y.r.height) < 6
  // ce qui arrive : il se découvre pendant que la suite descend
  const reste = [...apres.keys()].filter((s) => s.isConnected && !flotte(s))
  for (const x of nouveaux) {
    const { n, r } = x
    if (!alEcran(r)) continue
    const jumeau = partis.find((y) => pareil(x, y))
    // le même, refait (une ligne qui reçoit son vrai numéro) : on ne voit rien
    if (jumeau && refait(jumeau.n, n) && !n.matches(CHOISIS)) continue
    const siennes = n.getAnimations().filter((a): a is CSSAnimation => 'animationName' in a)
    const sesEntrees = siennes.length > 0
    // (dans une feuille, un bloc attend son tour pour apparaître à l'ouverture ; ajouté ensuite, il n'attend plus. Et ce
    // qui en remplace un autre laisse à l'ancien le temps de pâlir : on ne lit pas les deux ensemble)
    for (const a of siennes) {
      if (a.animationName === 'feuilleBloc') a.effect?.updateTiming({ delay: 30, duration: 280 })
      else if (partis.length && !x.flotte && a.effect?.getTiming().iterations === 1 && !a.effect.getTiming().delay) a.effect.updateTiming({ delay: 50, fill: 'both' })
    }
    const [tx, ty] = place(n)
    if (!sesEntrees) n.animate([{ opacity: 0, translate: jumeau || x.flotte || !pile ? `${tx} ${ty}` : `${tx} calc(${ty} + 6px)` }, { opacity: getComputedStyle(n).opacity, translate: `${tx} ${ty}` }], { duration: jumeau ? 200 : 280, delay: partis.length ? 60 : 40, easing: jumeau ? 'ease-out' : COURBE, fill: 'backwards', id: NOM })
    if (!pile || x.flotte) continue
    const suivants = reste.filter((s) => n.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING)
    const bord = Math.min(h0, ...suivants.map((s) => haut0(avant.get(s)!)))
    const cache = Math.min(r.height, haut1(r) + r.height - bord)
    if (cache > 2) {
      const a = n.animate(rideau(cache, -MARGE), { duration: DUREE, easing: COURBE, fill: 'backwards', id: NOM })
      // (l'iPhone garde parfois une découpe après la fin d'une animation : on lui fait redessiner le bloc entier)
      a.onfinish = () => {
        n.style.clipPath = 'none'
        requestAnimationFrame(() => n.style.removeProperty('clip-path'))
      }
    }
  }
  // ce qui part : il s'efface sur place, recouvert par ce qui remonte
  for (const x of partis) {
    const { n, r } = x
    if (!alEcran(r) || x.copie === null || n.querySelector('iframe')) continue
    const suivant = nouveaux.find((y) => pareil(y, x))
    if (suivant && (refait(suivant.n, n) || suivant.n.matches('.anim-entre'))) continue
    if (!x.copie) rendreInerte(n)
    const support = poserCopie(x.copie ?? { c: n, enLigne: x.enLigne || range }, new DOMRect(r.left, r.top - o0.top + o1.top, r.width, r.height), boite)
    aNous.add(support)
    if (!x.copie) remettreAuPoint(n)
    // (remplacé par autre chose au même endroit : il a presque fini quand l'autre arrive, on ne lit pas les deux ensemble)
    support.animate([{ opacity: 1 }, { opacity: 0 }], { duration: nouveaux.length ? 110 : 200, easing: 'ease-out', fill: 'forwards' })
    if (pile && !x.flotte) {
      const bord = Math.min(h1, ...x.suivants.filter((s) => reste.includes(s)).map((s) => haut1(apres.get(s)!)))
      const cache = Math.min(r.height, haut0(r) + r.height - bord)
      if (cache > 2) support.animate(rideau(-MARGE, cache), { duration: DUREE, easing: COURBE, fill: 'forwards' })
    }
    window.setTimeout(() => support.remove(), 220)
  }
  // la page ne remonte pas d'un coup quand elle raccourcit : la hauteur suit
  if (Math.abs(h1 - h0) > 1) {
    neResteraPas(boite.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: DUREE, easing: COURBE, fill: 'backwards', id: NOM }), DUREE + 180)
    // (seulement si c'est la page trop courte qui l'a remontée : un retour en haut voulu reste un retour en haut)
    // elle remonte au même rythme que le bloc se replie. (Avant, on la laissait buter contre le bas de la page : elle
    // restait sur place, puis sautait d'un coup à la fin : le carnet des biscuits, Elisa, 23 déc.)
    if (zone && butee && h1 < h0 && haut > zone.scrollTop + 1) glisserZone(zone, haut, zone.scrollTop)
  }
}

function traiter(changements: MutationRecord[]) {
  const t = performance.now()
  const calme = animationsCalmes() || document.hidden
  const suite = t - touche < SUITE_DU_TOUCHER
  const deplaces = new Set<Node>()
  for (const m of changements) for (const n of m.removedNodes) if (n.isConnected) deplaces.add(n)
  // arrivé et reparti dans le même souffle : personne ne l'a vu, sa sortie n'a pas à se jouer (l'ancien guide passait en
  // fantôme entre « Invite ta famille » et les questions : Elisa, 23 déc.)
  const passagers = new Set<Node>()
  for (const m of changements) for (const n of m.addedNodes) if (!n.isConnected) passagers.add(n)
  const lots = new Map<HTMLElement, Lot>()
  const lotDe = (p: HTMLElement) => {
    let l = lots.get(p)
    if (!l) lots.set(p, (l = { ajoutes: [], retires: [], masques: [] }))
    return l
  }
  const vus = new Set<Node>()
  for (const m of changements) {
    const p = m.target
    if (!(p instanceof HTMLElement) || !p.isConnected) continue
    if (m.type === 'attributes') {
      // montré ou caché : comparé à ce qu'il était avant tous ces changements (la première fois qu'on le croise)
      if (vus.has(p) || calme || !p.parentElement) continue
      vus.add(p)
      const cache = p.hidden
      if ((m.oldValue !== null) !== cache) lotDe(p.parentElement)[cache ? 'masques' : 'ajoutes'].push(p)
      continue
    }
    for (const n of m.removedNodes) {
      if (!(n instanceof HTMLElement) || aNous.has(n) || deplaces.has(n) || passagers.has(n) || calme || n.classList.contains('fantome')) continue
      const x = { n, avant: m.previousSibling, apres: m.nextSibling }
      if (n.dataset.sortie) partir(x, p)
      else {
        parentDe.set(x, p)
        lotDe(p).retires.push(x)
      }
    }
    for (const n of m.addedNodes) {
      if (!(n instanceof HTMLElement) || aNous.has(n) || deplaces.has(n) || n.parentElement !== p || n.classList.contains('fantome')) continue
      nes.set(n, t)
      if (!calme && !lotDe(p).ajoutes.includes(n)) lotDe(p).ajoutes.push(n)
    }
  }
  const nouveaux = [...lots.values()].flatMap((l) => l.ajoutes)
  const garde: [HTMLElement, Lot][] = []
  for (const [p, l] of lots) {
    const tous = [...l.ajoutes, ...l.masques, ...l.retires.map((x) => x.n)]
    const choisis = tous.some((n) => n.matches(CHOISIS))
    if (!tous.length || tous.length > TROP || !(choisis || suite)) continue
    // ce qui bouge déjà autrement, une copie, un jeu, ou un endroit qui vient lui-même d'arriver
    if (p.matches('select, optgroup, datalist, textarea') || estEnMain(p) || p.dataset.sansPlace === 'ici' || p.closest('.fantome, .maplibregl-map, [data-sans-place]:not([data-sans-place="ici"]), [aria-hidden="true"]') || nouveaux.some((n) => n.contains(p))) continue
    // une feuille, une page ou une fenêtre posée par-dessus a sa propre entrée : seulement ce qui est rangé dans la page
    // (ce qui est parti n'a plus de style : sa classe le dit)
    // (l'arrivée, un cadre plein écran, a son propre passage : components/parcours.tsx)
    const range = (n: HTMLElement) => !n.matches('[data-parcours]') && (n.matches(CHOISIS) || (n.isConnected ? !flotte(n) : !/(^|\s)(absolute|fixed)(\s|$)/.test(n.className)))
    const lot = { ajoutes: l.ajoutes.filter(range), masques: l.masques.filter(range), retires: l.retires.filter((x) => range(x.n)) }
    if (lot.ajoutes.length || lot.masques.length || lot.retires.length) garde.push([p, lot])
  }
  if (!garde.length) return
  try {
    glisser(garde)
  } catch (e) {
    // la page est déjà dans son état final : elle change simplement sans mouvement
    if (import.meta.env?.DEV) console.error('apparitions', e)
  }
}
let observateur: MutationObserver | null = null

export function animerLesApparitions() {
  if (typeof MutationObserver === 'undefined' || typeof Element.prototype.animate !== 'function') return
  const note = () => { touche = performance.now() }
  document.addEventListener('click', note, true)
  document.addEventListener('change', note, true)
  // (et un glissement que la page suit elle-même : le mois d'à côté, dans un calendrier)
  document.addEventListener('pointerup', note, true)
  document.addEventListener('scroll', (e) => { if (e.target instanceof Element) defile.set(e.target, [e.target.scrollLeft, e.target.scrollTop]) }, { capture: true, passive: true })
  observateur = new MutationObserver((l) => {
    traiter(l)
    // ce qu'on vient de remettre puis de retirer pour mesurer : ce n'est pas la page qui a changé
    observateur?.takeRecords()
  })
  observateur.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'], attributeOldValue: true })
}
