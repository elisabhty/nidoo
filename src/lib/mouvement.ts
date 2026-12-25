// Les changements d'écran sans à-coup (Elisa, 15 déc. : « pas fluide entre resto à tester et déjà testé, trop brutal…
// regarder ailleurs dans l'appli… entre changement d'onglet ça saute »). Deux mouvements, les mêmes partout :
//  • enGlissant : ce qui change de place dans une liste (« Testé », « Je l'ai reçu », un ajout, un retrait) y va en
//    glissant, et ce qui est autour se resserre ; chaque élément à suivre porte data-glisse="son identifiant".
//  • passerContenu : sous des onglets, le contenu d'avant se fond dans le nouveau, sur place, comme entre les onglets
//    du bas (Elisa, 17 déc. : « c'est très brutal encore le passage entre onglets, ça flashe, ça saute »).
// Seuls transform et opacity bougent (et la hauteur de la liste, pour que la page ne saute pas). Animations réduites :
// le changement se fait tout de suite.
import { flushSync } from 'react-dom'

const calme = () => typeof window === 'undefined' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || typeof Element.prototype.animate !== 'function'
const COURBE = 'cubic-bezier(0.32, 0.72, 0, 1)'
/** Une ligne finie s'en va (`depart`) : la place se referme sans à-coup, le départ aussi doux que l'arrivée. */
const COURBE_DEPART = 'cubic-bezier(0.45, 0, 0.1, 1)'
// (Partout, `fill: 'backwards'` : une animation démarre parfois un rien après l'image où on la lance. Sans lui, cette
// image-là montrait tout à sa place d'arrivée, puis tout repartait du départ : un flash, au hasard.)
/** Nos propres mouvements, reconnaissables : un deuxième geste pendant le premier repart de là où tout en est. */
const NOM = 'nidoo-glisse'
const arreter = (els: Element[]) => els.forEach((el) => el.getAnimations?.().forEach((a) => a.id === NOM && a.cancel()))
const visible = (r: DOMRect) => r.width > 0 && r.height > 0 && r.bottom > -80 && r.top < window.innerHeight + 80

/** Les petites entrées des cartes (fondu, cascade) se terminent d'un coup : le mouvement d'ensemble les remplace, elles
 *  ne se jouent pas une deuxième fois par-dessus. Celles qui tournent en boucle continuent. */
export function finirEntrees(el: Element) {
  for (const a of el.getAnimations?.({ subtree: true }) ?? []) {
    if (!('animationName' in a)) continue
    try {
      a.finish()
    } catch {
      /* une animation sans fin */
    }
  }
}

/** Ce qui est déjà en train de bouger par une fonction d'ici : lib/apparitions.ts, qui regarde toute la page, le laisse
 *  tranquille (deux mouvements sur la même liste se contrediraient). */
const enMain = new WeakMap<Element, number>()
export const prendreEnMain = (el: Element | null | undefined, duree = 560) => { if (el) enMain.set(el, performance.now() + duree) }
export const estEnMain = (el: Element) => {
  const t = performance.now()
  for (let n: Element | null = el; n; n = n.parentElement) if ((enMain.get(n) ?? 0) > t) return true
  return false
}

/** `enLigne` : l'original était rangé par un bloc « flex » ou « grid » (ses marges ne se mêlent pas à celles d'à côté). */
export type Copie = { c: HTMLElement; enLigne: boolean }
/** Ce que chaque copie doit retrouver une fois posée : ses rangées qui défilent, là où on les avait laissées. */
const defiles = new WeakMap<HTMLElement, [Element, number, number][]>()
/** Une image déjà à l'écran, redessinée à l'instant. Copiée telle quelle, Safari la redécode plus tard : pendant ce temps,
 *  un trou (les têtes de la famille et les photos disparaissaient au toucher : Elisa, 17 déc.). null : pas encore chargée. */
export function redessiner(img: HTMLImageElement | HTMLVideoElement): HTMLCanvasElement | null {
  const video = img instanceof HTMLVideoElement
  const l = video ? img.videoWidth : img.naturalWidth, h = video ? img.videoHeight : img.naturalHeight, r = img.getBoundingClientRect()
  if ((video ? img.readyState < 2 : !img.complete) || !l || !h || !visible(r)) return null
  const k = Math.min(1, (Math.max(r.width / l, r.height / h) || 1) * Math.min(3, window.devicePixelRatio || 1))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(l * k))
  c.height = Math.max(1, Math.round(h * k))
  try {
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  } catch {
    return null
  }
  c.className = img.className
  c.style.cssText = img.style.cssText
  const s = getComputedStyle(img)
  for (const p of ['display', 'position', 'top', 'right', 'bottom', 'left', 'width', 'height', 'maxWidth', 'maxHeight', 'margin', 'objectFit', 'objectPosition', 'borderRadius', 'opacity', 'filter', 'transform', 'zIndex'] as const) c.style[p] = s[p]
  return c
}
/** Une image de ce qui s'en va : rien ne s'y touche, rien ne s'y lit. null : trop lourd, ou pas copiable. Elle doit
 *  être pareille au pixel près, sinon on voit un flash au moment où elle prend la place du vrai : les images sont
 *  redessinées tout de suite, une rangée garde son défilement, un champ ce qu'on y a tapé, et ce qui flotte reste à la
 *  hauteur où il en était. */
export function copier(el: HTMLElement): Copie | null {
  const vrais = [el, ...el.querySelectorAll<HTMLElement>('*')]
  if (vrais.length > 1500 || vrais.some((n) => n.matches('video, iframe'))) return null
  let c = el.cloneNode(true) as HTMLElement
  const copies = [c, ...c.querySelectorAll<HTMLElement>('*')]
  const places: [Element, number, number][] = []
  vrais.forEach((n, i) => {
    const k = copies[i]
    if (n.scrollLeft || n.scrollTop) places.push([k, n.scrollLeft, n.scrollTop])
    if (n instanceof HTMLImageElement) {
      const dessin = redessiner(n)
      if (!dessin) return
      copies[i] = dessin
      if (i) k.replaceWith(dessin)
      else c = dessin
      return
    }
    if (n instanceof HTMLCanvasElement) (k as HTMLCanvasElement).getContext('2d')?.drawImage(n, 0, 0)
    else if (n instanceof HTMLInputElement && n.type !== 'file') Object.assign(k, { value: n.value, checked: n.checked })
    else if (n instanceof HTMLTextAreaElement || n instanceof HTMLSelectElement) (k as HTMLTextAreaElement).value = n.value
    // (les dégradés d'un dessin se retrouvent par leur id : ceux-là restent)
    for (const a of n instanceof HTMLElement ? ['id', 'data-glisse', 'role'] : ['data-glisse', 'role']) k.removeAttribute(a)
  })
  for (const a of el.getAnimations?.({ subtree: true }) ?? []) {
    const e = a.effect as KeyframeEffect | null
    const i = e?.target && !e.pseudoElement ? vrais.indexOf(e.target as HTMLElement) : -1
    if (i < 0) continue
    const s = getComputedStyle(vrais[i])
    // (le bloc lui-même est posé d'après sa place à l'écran, qui compte déjà son mouvement)
    Object.assign(copies[i].style, i ? { transform: s.transform, translate: s.translate, rotate: s.rotate, scale: s.scale, opacity: s.opacity } : { opacity: s.opacity })
  }
  if (places.length) defiles.set(c, places)
  c.classList.add('fantome')
  c.setAttribute('aria-hidden', 'true')
  c.setAttribute('inert', '')
  return { c, enLigne: /flex|grid/.test(el.parentElement ? getComputedStyle(el.parentElement).display : '') }
}
/** Pose une copie exactement là où était l'original, dans `cadre`, et rend le support posé (c'est lui qui bouge et qu'on
 *  retire). On la pose, on regarde où elle tombe, on la décale : `cadre` n'a pas besoin d'être en « relative » (les
 *  feuilles ouvertes depuis la liste se caleraient alors sur elle, au lieu de l'écran : Elisa, 15 déc.). `r` : sa place,
 *  mesurée depuis `origine` (l'écran, sinon).
 *  Le support garde à la copie les marges qu'elle avait dans la page : posée seule, la marge du premier élément la
 *  poussait d'une dizaine de pixels vers le bas, et tout sautait au départ (Elisa, 17 déc.). */
export function poserCopie({ c, enLigne }: Copie, r: DOMRect, cadre: HTMLElement, origine = { left: 0, top: 0 }): HTMLElement {
  const support = document.createElement('div')
  support.className = 'fantome'
  support.setAttribute('aria-hidden', 'true')
  Object.assign(support.style, { position: 'absolute', display: enLigne ? 'grid' : 'block', left: '0px', top: '0px', width: `${r.width}px`, height: `${r.height}px`, pointerEvents: 'none' })
  Object.assign(c.style, { position: 'static', margin: '0', width: `${r.width}px`, height: `${r.height}px` })
  support.append(c)
  cadre.append(support)
  const o = c.getBoundingClientRect()
  Object.assign(support.style, { left: `${r.left - (o.left - origine.left)}px`, top: `${r.top - (o.top - origine.top)}px` })
  defiles.get(c)?.forEach(([n, x, y]) => n.scrollTo(x, y))
  return support
}

/** Change une liste en faisant glisser ce qui bouge. `racine` : le bloc qui contient les éléments (surtout
 *  pas en `relative` : voir poserCopie).
 *  `poses` : ceux qui sont déjà là à l'écran, sous une autre forme (le texte qu'on vient de taper devient la ligne : il ne
 *  s'efface pas pour revenir). `naissant` : celui qui sort de dessous eux (la ligne vide, prête pour la suite).
 *  `depart` : personne ne vient de toucher, une ligne finie s'en va toute seule (une tâche cochée) : elle s'efface
 *  d'abord, entière, puis les autres prennent sa place. Les comptes à rebours des autres lignes continuent.
 *  `ample` : une grande carte traverse la page (« C'est reçu », « Testé ») : elle prend son élan, on la suit des yeux. */
export function enGlissant(racine: HTMLElement | null, changer: () => void, { poses, naissant, depart = false, ample = false }: { poses?: ReadonlySet<string>; naissant?: string; depart?: boolean; ample?: boolean } = {}) {
  if (!racine || calme() || !racine.offsetParent || document.hidden) return changer()
  prendreEnMain(racine, depart ? 700 : undefined)
  const chemin: KeyframeAnimationOptions = depart ? { duration: 440, delay: 120, easing: COURBE_DEPART, fill: 'backwards', id: NOM } : ample ? { duration: 520, easing: COURBE_DEPART, fill: 'backwards', id: NOM } : { duration: 420, easing: COURBE, fill: 'backwards', id: NOM }
  const suivis = () => [...racine.querySelectorAll<HTMLElement>('[data-glisse]')]
  const avant = new Map(suivis().map((el) => [el.dataset.glisse!, { el, r: el.getBoundingClientRect() }]))
  const h0 = racine.offsetHeight
  arreter([racine, ...suivis()])
  flushSync(changer)
  const h1 = racine.offsetHeight
  // la hauteur suit en douceur : la page ne remonte pas d'un coup quand la liste raccourcit
  if (Math.abs(h1 - h0) > 2) racine.animate([{ height: `${h0}px` }, { height: `${h1}px` }], chemin)
  if (!depart) finirEntrees(racine)
  const apres = suivis()
  const ids = new Set(apres.map((el) => el.dataset.glisse!))
  const copies: { c: Copie; r: DOMRect; vers?: DOMRect }[] = []
  /** de combien vient de monter la ligne d'au-dessus : au `depart`, la nouvelle monte avec elle, sans passer dessus */
  let monte = 0
  for (const el of apres) {
    const a = avant.get(el.dataset.glisse!)
    const r = el.getBoundingClientRect()
    if (!a) {
      if (poses?.has(el.dataset.glisse!)) continue
      if (!visible(r)) continue
      if (depart && monte > 1) el.animate([{ opacity: 0, transform: `translateY(${monte}px)` }, { opacity: 0, offset: 0.3 }, { opacity: 1, offset: 0.8 }, { opacity: 1, transform: 'none' }], chemin)
      else el.animate([{ opacity: 0, transform: 'translateY(10px) scale(0.985)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: depart ? 200 : 110, easing: COURBE, fill: 'backwards', id: NOM })
      continue
    }
    monte = a.r.top - r.top
    if (!visible(r) && !visible(a.r)) continue
    const depuis = `translate(${a.r.left - r.left}px, ${a.r.top - r.top}px)`
    if (a.el !== el) {
      // passé d'une liste à l'autre : l'ancienne carte voyage avec la nouvelle et lui laisse la place en route
      const c = copier(a.el)
      if (c) copies.push({ c, r: a.r, vers: r })
      const avantStyle = { position: el.style.position, zIndex: el.style.zIndex }
      Object.assign(el.style, { position: 'relative', zIndex: '2' })
      const anim = el.animate([{ opacity: c ? 0 : 1, transform: depuis }, { opacity: 1, offset: 0.45 }, { opacity: 1, transform: 'none' }], ample ? chemin : { duration: 460, easing: COURBE, fill: 'backwards', id: NOM })
      const ranger = () => void Object.assign(el.style, avantStyle)
      anim.onfinish = ranger
      anim.oncancel = ranger
    } else if (Math.abs(a.r.top - r.top) > 1 || Math.abs(a.r.left - r.left) > 1) {
      const nait = el.dataset.glisse === naissant
      el.animate([{ transform: depuis, ...(nait ? { opacity: 0 } : {}) }, ...(nait ? [{ opacity: 0, offset: 0.16 }] : []), { transform: 'none', ...(nait ? { opacity: 1 } : {}) }], chemin)
    }
  }
  // ce qui n'est plus là s'efface sur place
  for (const [id, a] of avant) {
    if (ids.has(id) || !visible(a.r)) continue
    const c = copier(a.el)
    if (c) copies.push({ c, r: a.r })
  }
  for (const { c, r, vers } of copies) {
    const image = poserCopie(c, r, racine)
    const anim = vers
      ? image.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, offset: 0.5 }, { opacity: 0, transform: `translate(${vers.left - r.left}px, ${vers.top - r.top}px)` }], { duration: ample ? 520 : 460, easing: ample ? COURBE_DEPART : COURBE, fill: 'forwards' })
      : image.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: depart ? 'none' : 'scale(0.975)' }], { duration: depart ? 240 : 190, easing: depart ? 'ease-in-out' : 'ease-out', fill: 'forwards' })
    anim.onfinish = () => image.remove()
    window.setTimeout(() => image.remove(), 700)
  }
}

// ───────── Retirer sans brusquer (Elisa, 17 déc. : « quand on supprime un événement ou un truc dans la wishlist, c'est
// brutal après le retour à l'écran normal ») ─────────
// Ce qu'on retire porte data-retire="sa clé", et son nom data-nom, avant comme après :
//  • surPlace : la carte se tasse autour de son nom, qui ne disparaît jamais : il glisse jusqu'à sa place dans la ligne
//    barrée (et data-reste="…", sa date par exemple, avec lui). « Annuler » fait le chemin inverse.
//  • replier : ce qu'on a confirmé (une publication, un billet…) se replie là où il était, avant de partir pour de bon.

/** La feuille est redescendue, l'écran est revenu : on peut voir bouger ce qu'il y a dessous. */
/** Un élément qui vient d'arriver dans une liste (une note qu'on vient d'écrire) se déplie à sa place : ce qui est
 *  dessous descend en douceur au lieu de sauter. Une seule fois par élément. */
const deplies = new WeakSet<Element>()
export function deplier(el: HTMLElement | null) {
  if (!el || deplies.has(el)) return
  deplies.add(el)
  prendreEnMain(el.parentElement)
  if (calme() || document.hidden) return
  const h = el.offsetHeight
  if (!h) return
  const bas = getComputedStyle(el).marginBottom
  const avant = el.style.overflow
  el.style.overflow = 'hidden'
  const a = el.animate([{ height: '0px', marginBottom: '0px', opacity: 0 }, { height: `${h}px`, marginBottom: bas, opacity: 1 }], { duration: 420, easing: COURBE, fill: 'backwards', id: NOM })
  const fin = () => void (el.style.overflow = avant)
  a.onfinish = fin
  a.oncancel = fin
}

export const APRES_FEUILLE = 360
export const apresFeuille = () => new Promise<void>((ok) => window.setTimeout(ok, calme() ? 0 : APRES_FEUILLE))

const DUREE_TASSE = 480
const rangements = new WeakMap<Element, () => void>()
const marques = (cle: string) => [...document.querySelectorAll<HTMLElement>(`[data-retire="${CSS.escape(cle)}"]`)].filter((el) => !el.closest('.fantome'))
const aLEcran = (el: HTMLElement) => {
  if (!el.offsetParent) return false
  const r = el.getBoundingClientRect()
  return r.height > 0 && r.bottom > 40 && r.top < window.innerHeight - 40
}
/** Voit-on, là, au moins un endroit où c'est affiché ? (sinon, « Annuler » se propose dans un bandeau) */
export const seVoit = (cle: string) => typeof document !== 'undefined' && marques(cle).some(aLEcran)

/** Ce qui reste à l'écran d'un état à l'autre : le nom, et ce qui porte data-reste. */
const quiReste = (el: HTMLElement) => {
  const m = new Map<string, HTMLElement>()
  for (const n of el.querySelectorAll<HTMLElement>('[data-nom], [data-reste]')) {
    const k = n.dataset.reste ?? 'nom'
    const bloc = getComputedStyle(n).display === 'inline' ? n.parentElement : n
    if (bloc && !m.has(k)) m.set(k, bloc)
  }
  return m
}
const laCarte = (el: HTMLElement) => (el.matches('.groupe') ? el : el.querySelector<HTMLElement>('.groupe'))
/** Tout ce qu'il y a dans `el`, sauf ce qui reste (et ce qui le porte). */
const autour = (el: HTMLElement, restent: HTMLElement[]): HTMLElement[] =>
  ([...el.children] as HTMLElement[]).flatMap((f) => (restent.includes(f) ? [] : restent.some((n) => f.contains(n)) ? autour(f, restent) : [f]))

/** Change ce qui porte cette clé en gardant son nom à l'écran : ce qui est dessous remonte avec lui, rien ne saute. */
export function surPlace(cle: string, changer: () => void) {
  if (typeof document === 'undefined' || calme() || document.hidden) return changer()
  const avant = marques(cle).map((el) => {
    if (!aLEcran(el)) return null
    const r = el.getBoundingClientRect()
    const restes = new Map([...quiReste(el)].map(([k, n]) => {
      const s = getComputedStyle(n)
      return [k, { r: n.getBoundingClientRect(), taille: parseFloat(s.fontSize) || 16, couleur: s.color }] as const
    }))
    rangements.get(el)?.()
    return { r, copie: copier(el), restes }
  })
  if (!avant.some(Boolean)) return changer()
  marques(cle).forEach((el) => prendreEnMain(el.parentElement))
  flushSync(changer)
  marques(cle).forEach((el, i) => {
    const a = avant[i]
    if (!a || !el.offsetParent) return
    // (sa petite entrée en cascade ne se joue pas : elle est déjà là)
    for (const x of el.getAnimations?.() ?? []) if ('animationName' in x) x.finish()
    const carte = laCarte(el)
    const restent = new Map([...quiReste(el)].filter(([k]) => a.restes.has(k)))
    const h0 = a.r.height
    const h1 = el.getBoundingClientRect().height
    const tasse = h1 < h0
    // (retirée : ce qui l'entoure pâlit d'abord, puis elle se tasse ; « Annuler » : elle revient tout de suite)
    const courbe = tasse ? COURBE_DEPART : COURBE
    const places = new Map([...restent].map(([k, n]) => [k, n.getBoundingClientRect()]))
    const fini: (() => void)[] = []
    const poser = (n: HTMLElement, style: Partial<CSSStyleDeclaration>) => {
      const d = Object.fromEntries(Object.keys(style).map((k) => [k, n.style[k as 'color']]))
      Object.assign(n.style, style)
      fini.push(() => void Object.assign(n.style, d))
    }
    const jouer = (n: HTMLElement, k: Keyframe[], o: KeyframeAnimationOptions) => {
      const x = n.animate(k, { easing: courbe, fill: 'backwards', id: NOM, ...o })
      fini.push(() => x.cancel())
      return x
    }
    // l'ancienne : son nom est déjà sur la nouvelle, le reste s'efface
    if (a.copie && el.parentElement) {
      const { c } = a.copie
      const image = poserCopie(a.copie, a.r, el.parentElement)
      fini.push(() => image.remove())
      quiReste(c).forEach((n, k) => restent.has(k) && (n.style.visibility = 'hidden'))
      const fond = laCarte(c)
      if (tasse && fond && carte) {
        // sa carte reste, et se tasse jusqu'à la taille de la ligne barrée, posée dessus sans fond le temps d'y être
        ;[...fond.children].forEach((f) => f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 190, easing: 'ease-out', fill: 'forwards' }))
        Object.assign(fond.style, { overflow: 'hidden', minHeight: '0' })
        fond.animate([{ height: `${fond.offsetHeight}px` }, { height: `${carte.offsetHeight}px` }], { duration: DUREE_TASSE, easing: courbe, fill: 'forwards' })
        poser(carte, { background: 'transparent', boxShadow: 'none' })
      } else {
        if (fond && !tasse) Object.assign(fond.style, { background: 'transparent', boxShadow: 'none' })
        image.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: 'ease-out', fill: 'forwards' })
      }
      if (tasse) poser(el, { position: 'relative', zIndex: '1' })
    }
    let dernier: Animation | null = null
    if (tasse) {
      dernier = jouer(el, [{ paddingBottom: `${h0 - h1 + (parseFloat(getComputedStyle(el).paddingBottom) || 0)}px` }, { paddingBottom: getComputedStyle(el).paddingBottom }], { duration: DUREE_TASSE })
    } else {
      const boite = carte ?? el
      const b1 = boite.getBoundingClientRect().height
      poser(boite, { overflow: 'hidden', minHeight: '0' })
      dernier = jouer(boite, [{ height: `${Math.max(0, b1 - (h1 - h0))}px` }, { height: `${b1}px` }], { duration: DUREE_TASSE })
      for (const f of autour(boite, [...restent.values()])) jouer(f, [{ opacity: 0 }, { opacity: 1 }], { duration: 280, delay: 110, easing: 'ease-out', fill: 'backwards' })
    }
    restent.forEach((n, cleReste) => {
      const d = a.restes.get(cleReste)!
      const r = places.get(cleReste)!
      const s = getComputedStyle(n)
      const k = n.dataset.reste ? d.r.width / (r.width || 1) : d.taille / (parseFloat(s.fontSize) || 16)
      poser(n, { transformOrigin: '0 0' })
      jouer(n, [{ transform: `translate(${d.r.left - r.left}px, ${d.r.top - r.top}px) scale(${k})`, color: d.couleur }, { transform: 'none', color: s.color }], { duration: DUREE_TASSE })
    })
    const ranger = () => {
      if (rangements.get(el) !== ranger) return
      rangements.delete(el)
      fini.forEach((f) => f())
    }
    rangements.set(el, ranger)
    dernier.onfinish = ranger
    window.setTimeout(ranger, DUREE_TASSE + 200)
  })
}

/** Replie ce qui porte cette clé, et le laisse replié. Rend de quoi le rouvrir (la suppression n'a pas abouti). */
export async function replier(cle: string): Promise<() => void> {
  if (typeof document === 'undefined' || calme() || document.hidden) return () => undefined
  const anims = marques(cle).filter(aLEcran).map((el) => {
    prendreEnMain(el.parentElement, 1200)
    const s = getComputedStyle(el)
    const cadre = el.parentElement && getComputedStyle(el.parentElement)
    // ce qui séparait deux cartes s'en va avec celle-ci : l'espace de la colonne, ou, pour la dernière d'une liste
    // (space-y-…), la marge que celle d'avant perdra
    const colonne = cadre && (cadre.display.includes('grid') || (cadre.display.includes('flex') && cadre.flexDirection === 'column'))
    const ecart = colonne && el.parentElement!.children.length > 1 ? parseFloat(cadre.rowGap) || 0 : 0
    const derniere = !el.nextElementSibling && el.previousElementSibling && /(^|\s)space-y-/.test(el.parentElement?.className ?? '')
    const marge = derniere ? parseFloat(getComputedStyle(el.previousElementSibling!).marginBottom) || 0 : 0
    const overflow = el.style.overflow
    el.style.overflow = 'hidden'
    // dans une rangée (les billets), c'est la largeur qui se referme
    const rangee = !colonne && cadre?.display.includes('flex')
    // elle s'efface d'abord, entière, puis sa place se referme (comme .depart-doux)
    const fondu = el.animate([{ opacity: s.opacity, transform: 'none' }, { opacity: 0, transform: rangee ? 'scale(0.9)' : 'none' }], { duration: 200, easing: 'ease-in-out', fill: 'forwards', id: NOM })
    const a = el.animate(rangee ? [
      { width: `${el.offsetWidth}px`, marginRight: s.marginRight },
      { width: '0px', marginRight: `${-(parseFloat(cadre!.columnGap) || 0)}px` },
    ] : [
      { height: `${el.offsetHeight}px`, minHeight: '0px', marginTop: s.marginTop, marginBottom: s.marginBottom, paddingTop: s.paddingTop, paddingBottom: s.paddingBottom },
      { height: '0px', minHeight: '0px', marginTop: `${-marge}px`, marginBottom: `${-ecart}px`, paddingTop: '0px', paddingBottom: '0px' },
    ], { duration: 440, delay: 100, easing: COURBE_DEPART, fill: 'both', id: NOM })
    return { a, defaire: () => { fondu.cancel(); a.cancel(); el.style.overflow = overflow } }
  })
  if (anims.length) await Promise.race([Promise.allSettled(anims.map((x) => x.a.finished)), new Promise((ok) => window.setTimeout(ok, 700))])
  return () => anims.forEach((x) => x.defaire())
}

/** Les blocs affichés après `ancre`, jusqu'au bout de la zone qui défile (ou de `limite`). */
function suite(ancre: Element, limite: Element, incluse: boolean): HTMLElement[] {
  const blocs: HTMLElement[] = []
  const ajouter = (el: Element | null) => {
    if (!(el instanceof HTMLElement) || el.classList.contains('fantome')) return
    // un bloc « contents » n'a pas de boîte à lui : ses enfants
    if (getComputedStyle(el).display === 'contents') return [...el.children].forEach(ajouter)
    if (el.getClientRects().length) blocs.push(el)
  }
  if (incluse) ajouter(ancre)
  for (let n: Element | null = ancre; n && n !== limite && limite.contains(n); n = n.parentElement) {
    for (let s = n.nextElementSibling; s; s = s.nextElementSibling) ajouter(s)
  }
  return blocs
}

/** Efface `el` en douceur, image par image : l'animation n'avance que d'un petit pas par image vraiment affichée. Réglée
 *  sur l'horloge, elle était déjà finie quand l'iPhone avait mis un instant à dessiner la page : rien, puis tout d'un bloc
 *  (Elisa, 17 déc.). Rend de quoi l'arrêter. */
export function effacer(el: HTMLElement, duree: number, fin: () => void): () => void {
  let p = 0
  let avant = 0
  let f = 0
  const pas = (t: number) => {
    if (avant) p = Math.min(1, p + Math.min(t - avant, 26) / duree)
    avant = t
    el.style.opacity = String(1 - p * p * (3 - 2 * p))
    if (p < 1) f = requestAnimationFrame(pas)
    else fin()
  }
  // (une première image avec la nouvelle page dessous, et celle-ci entière par-dessus)
  f = requestAnimationFrame(() => { f = requestAnimationFrame(pas) })
  return () => cancelAnimationFrame(f)
}

/** La couleur sur laquelle un bloc est posé. */
function fondDe(el: Element): string {
  for (let n: Element | null = el; n; n = n.parentElement) {
    const f = getComputedStyle(n).backgroundColor
    if (f && f !== 'transparent' && !/(,\s*0|\/\s*0)\)$/.test(f)) return f
  }
  return '#f8f7fc'
}
/** Les images du nouveau contenu, prêtes à être dessinées (une image lente n'attend pas plus que `max` ms). */
function imagesPretes(blocs: HTMLElement[], max: number): Promise<unknown> {
  const images = blocs.flatMap((b) => [...b.querySelectorAll('img')]).filter((i) => visible(i.getBoundingClientRect()))
  if (!images.length) return Promise.resolve()
  return Promise.race([
    Promise.all(images.map((i) => i.decode?.().catch(() => undefined))),
    new Promise((fin) => window.setTimeout(fin, max)),
  ])
}

const FONDU = 200
/**
 * Change ce qui est affiché sous des onglets (ou sous n'importe quel repère), en fondu, sur place. Le nouveau contenu
 * est là tout de suite, entier ; une image de l'ancien, opaque, posée exactement par-dessus, s'efface. Avant, l'un
 * s'en allait pendant que l'autre arrivait, tous deux à moitié transparents : on voyait le fond entre les deux (le
 * flash), et les deux glissaient (le saut). Si la page devient plus courte et remonte, elle remonte en douceur.
 * `jusqua` : le bloc au-delà duquel rien ne change (sinon, toute la zone qui défile).
 */
export function passerContenu(ancre: Element | null | undefined, changer: () => void, { jusqua, incluse = false }: { jusqua?: string; incluse?: boolean } = {}) {
  const zone = ancre?.closest<HTMLElement>('.overflow-y-auto') ?? null
  const cadre = zone?.parentElement
  const limite = (jusqua ? ancre?.closest<HTMLElement>(jusqua) : null) ?? zone
  if (!ancre || !zone || !cadre || !limite || calme() || document.hidden) return changer()
  prendreEnMain(zone)
  // où tout est avant (mesuré avant de changer : une feuille qui rapetisse ne décale pas l'image de l'ancien)
  const z = zone.getBoundingClientRect()
  const l = limite.getBoundingClientRect()
  const repere = zone.offsetParent ?? cadre
  const o = repere.getBoundingClientRect()
  const defile = zone.scrollTop
  const ancreVue = ancre.getBoundingClientRect().bottom > z.top
  const copies = suite(ancre, limite, incluse).map((el) => ({ el, r: el.getBoundingClientRect() })).filter(({ r }) => visible(r)).map(({ el, r }) => ({ c: copier(el), r }))
  const fond = fondDe(limite)
  flushSync(changer)
  const nouveaux = suite(ancre, limite, incluse)
  nouveaux.forEach(finirEntrees)
  // la page, plus courte, ne peut plus rester où elle était : elle remonte, et l'image de l'ancien avec elle
  const remonte = ancreVue ? defile - zone.scrollTop : 0
  if (Math.abs(remonte) > 1) for (const el of zone.children) el.animate([{ transform: `translateY(${-remonte}px)` }, { transform: 'none' }], { duration: 320, easing: COURBE, fill: 'backwards', id: NOM })
  // un bloc au milieu de la page (`jusqua`) prend sa nouvelle hauteur en douceur : ce qui est dessous ne saute pas
  if (limite !== zone && Math.abs(limite.offsetHeight - l.height) > 2) limite.animate([{ height: `${l.height}px`, overflow: 'clip' }, { height: `${limite.offsetHeight}px`, overflow: 'clip' }], { duration: 320, easing: COURBE, fill: 'backwards', id: NOM })
  if (!copies.length) return
  if (!copies.every((x) => x.c)) {
    // une vidéo, un dessin : rien à montrer de l'ancien, le nouveau se pose en fondu
    for (const el of nouveaux) if (visible(el.getBoundingClientRect())) el.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: FONDU, easing: 'ease-out', fill: 'backwards', id: NOM })
    return
  }
  // l'image de l'ancien, découpée à la zone qui défile (elle ne passe ni sur la barre du haut, ni sur ce qui l'entoure)
  const haut = Math.min(...copies.map((x) => x.r.top), ...nouveaux.map((el) => el.getBoundingClientRect().top))
  const bas = limite === zone ? z.bottom : l.bottom
  const voile = document.createElement('div')
  voile.className = 'fantome'
  voile.setAttribute('aria-hidden', 'true')
  Object.assign(voile.style, { position: 'absolute', zIndex: '15', overflow: 'hidden', pointerEvents: 'none', left: `${z.left - o.left - repere.clientLeft}px`, top: `${z.top - o.top - repere.clientTop}px`, width: `${z.width}px`, height: `${z.height}px` })
  const feuille = document.createElement('div')
  Object.assign(feuille.style, { position: 'absolute', inset: '0' })
  const dessous = document.createElement('div')
  Object.assign(dessous.style, { position: 'absolute', left: `${limite === zone ? 0 : l.left - z.left}px`, width: `${limite === zone ? z.width : l.width}px`, top: `${haut - z.top}px`, height: `${Math.max(0, bas - haut)}px`, background: fond, borderRadius: limite === zone ? '' : `0 0 ${getComputedStyle(limite).borderBottomRightRadius} ${getComputedStyle(limite).borderBottomLeftRadius}` })
  feuille.append(dessous)
  voile.append(feuille)
  zone.after(voile)
  const v = voile.getBoundingClientRect()
  for (const { c, r } of copies) poserCopie(c!, new DOMRect(r.left - z.left, r.top - z.top, r.width, r.height), feuille, v)
  if (Math.abs(remonte) > 1) feuille.animate([{ transform: 'none' }, { transform: `translateY(${remonte}px)` }], { duration: 320, easing: COURBE, fill: 'forwards' })
  // elle ne s'efface que quand les images d'en dessous sont prêtes : une image qui arrive après coup, ça flashe aussi
  void imagesPretes(nouveaux, 100).then(() => effacer(voile, FONDU, () => voile.remove()))
  window.setTimeout(() => voile.remove(), 2500)
}

/** Une image de `de` s'envole et se pose sur `vers` (un plat vers son jour) ; `arrivee` : quand elle y est. `dans` : elle
 *  ne sort pas de ce cadre (un jour de la semaine suivante, caché sur le côté : elle part vers le bord). */
export function voler(de: HTMLElement | null | undefined, vers: Element | null | undefined, arrivee: () => void, dans?: Element | null) {
  const cadre = document.querySelector<HTMLElement>('.app-frame')
  const a = de?.getBoundingClientRect()
  const b = vers?.getBoundingClientRect()
  const copie = de && a && b && cadre && visible(a) && b.width > 0 && !calme() && !document.hidden ? copier(de) : null
  if (!copie || !a || !b || !cadre) return arrivee()
  const borne = (dans ?? cadre).getBoundingClientRect()
  const c = poserCopie(copie, a, cadre)
  Object.assign(c.style, { zIndex: '60', transformOrigin: '50% 50%' })
  const dx = Math.min(borne.right - 8, Math.max(borne.left + 8, b.left + b.width / 2)) - (a.left + a.width / 2)
  const dy = b.top + b.height / 2 - (a.top + a.height / 2)
  let fini = false
  const fin = () => {
    if (fini) return
    fini = true
    c.remove()
    arrivee()
  }
  const vol = c.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: 'translateY(-6px) scale(1.08)', opacity: 1, offset: 0.18, easing: 'cubic-bezier(0.4, 0, 0.5, 1)' },
      { transform: `translate(${dx * 0.62}px, ${dy * 0.62 - 26}px) scale(0.5) rotate(${dx < 0 ? -10 : 10}deg)`, opacity: 1, offset: 0.66, easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)' },
      { transform: `translate(${dx}px, ${dy}px) scale(0.14)`, opacity: 0.85 },
    ],
    { duration: 620, easing: 'ease-out', fill: 'forwards', id: NOM },
  )
  vol.onfinish = fin
  window.setTimeout(fin, 900)
}

/** Ce qu'on retire tombe et s'efface (une image : la vraie ligne a déjà laissé sa place). */
export function tomber(el: HTMLElement | null | undefined) {
  const cadre = document.querySelector<HTMLElement>('.app-frame')
  const r = el?.getBoundingClientRect()
  const copie = el && r && cadre && visible(r) && !calme() && !document.hidden ? copier(el) : null
  if (!copie || !r || !cadre) return
  const c = poserCopie(copie, r, cadre)
  c.style.zIndex = '60'
  c.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-8px) rotate(-4deg)', opacity: 1, offset: 0.25 }, { transform: 'translateY(58px) rotate(14deg) scale(0.8)', opacity: 0 }], { duration: 430, easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)', fill: 'forwards' }).onfinish = () => c.remove()
  window.setTimeout(() => c.remove(), 700)
}

/** Pendant qu'une liste s'allonge, la zone qui défile suit pour que `el` reste en vue (la ligne où l'on écrit, juste
 *  au-dessus du clavier) : on ajuste image par image, au rythme du mouvement, sans à-coup. Un doigt sur l'écran, et elle
 *  ne bouge plus. */
export function suivre(el: HTMLElement | null, duree = 460, marge = 12) {
  if (!el) return
  let boite = el.parentElement
  while (boite && !/(auto|scroll)/.test(getComputedStyle(boite).overflowY)) boite = boite.parentElement
  if (!boite) return
  const zone = boite
  const fin = performance.now() + duree
  let libre = false
  const lacher = () => { libre = true }
  window.addEventListener('touchmove', lacher, { passive: true, once: true })
  const pas = () => {
    if (libre || !el.isConnected) return
    const manque = el.getBoundingClientRect().bottom - (zone.getBoundingClientRect().bottom - marge)
    if (manque > 0.5) zone.scrollTop += manque
    if (performance.now() < fin) requestAnimationFrame(pas)
    else window.removeEventListener('touchmove', lacher)
  }
  requestAnimationFrame(pas)
}
