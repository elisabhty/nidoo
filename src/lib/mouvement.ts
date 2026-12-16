// Les changements d'écran sans à-coup (Elisa, 15 déc. : « pas fluide entre resto à tester et déjà testé, trop brutal…
// regarder ailleurs dans l'appli… entre changement d'onglet ça saute »). Deux mouvements, les mêmes partout :
//  • enGlissant : ce qui change de place dans une liste (« Testé », « Je l'ai reçu », un ajout, un retrait) y va en
//    glissant, et ce qui est autour se resserre ; chaque élément à suivre porte data-glisse="son identifiant".
//  • passerContenu : sous des onglets, le contenu d'avant s'efface d'un côté pendant que l'autre arrive, comme entre
//    les onglets du bas.
// Seuls transform et opacity bougent (et la hauteur de la liste, pour que la page ne saute pas). Animations réduites :
// le changement se fait tout de suite.
import { flushSync } from 'react-dom'

const calme = () => typeof window === 'undefined' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || typeof Element.prototype.animate !== 'function'
const COURBE = 'cubic-bezier(0.32, 0.72, 0, 1)'
/** Nos propres mouvements, reconnaissables : un deuxième geste pendant le premier repart de là où tout en est. */
const NOM = 'nidoo-glisse'
const arreter = (els: Element[]) => els.forEach((el) => el.getAnimations?.().forEach((a) => a.id === NOM && a.cancel()))
const visible = (r: DOMRect) => r.width > 0 && r.height > 0 && r.bottom > -80 && r.top < window.innerHeight + 80

/** Les petites entrées des cartes (fondu, cascade) se terminent d'un coup : le mouvement d'ensemble les remplace, elles
 *  ne se jouent pas une deuxième fois par-dessus. Celles qui tournent en boucle continuent. */
function finirEntrees(el: Element) {
  for (const a of el.getAnimations?.({ subtree: true }) ?? []) {
    if (!('animationName' in a)) continue
    try {
      a.finish()
    } catch {
      /* une animation sans fin */
    }
  }
}

/** Une image de ce qui s'en va : rien ne s'y touche, rien ne s'y lit. null : trop lourd, ou pas copiable. */
function copier(el: HTMLElement): HTMLElement | null {
  if (el.matches('canvas, video, iframe') || el.querySelector('canvas, video, iframe') || el.querySelectorAll('*').length > 1500) return null
  const c = el.cloneNode(true) as HTMLElement
  for (const n of [c, ...c.querySelectorAll<HTMLElement>('[id], [data-glisse], [role]')]) for (const a of ['id', 'data-glisse', 'role']) n.removeAttribute(a)
  c.classList.add('fantome')
  c.setAttribute('aria-hidden', 'true')
  c.setAttribute('inert', '')
  return c
}
/** Pose une copie exactement là où était l'original, dans `cadre`. On la pose, on regarde où elle tombe, on la décale :
 *  `cadre` n'a pas besoin d'être en « relative » (les feuilles ouvertes depuis la liste se caleraient alors sur elle, au
 *  lieu de l'écran : Elisa, 15 déc.). */
function poserCopie(c: HTMLElement, r: DOMRect, cadre: HTMLElement) {
  Object.assign(c.style, { position: 'absolute', margin: '0', left: '0px', top: '0px', width: `${r.width}px`, height: `${r.height}px`, pointerEvents: 'none' })
  cadre.appendChild(c)
  const o = c.getBoundingClientRect()
  Object.assign(c.style, { left: `${r.left - o.left}px`, top: `${r.top - o.top}px` })
}

/** Change une liste en faisant glisser ce qui bouge. `racine` : le bloc qui contient les éléments (surtout
 *  pas en `relative` : voir poserCopie). */
export function enGlissant(racine: HTMLElement | null, changer: () => void) {
  if (!racine || calme() || !racine.offsetParent || document.hidden) return changer()
  const suivis = () => [...racine.querySelectorAll<HTMLElement>('[data-glisse]')]
  const avant = new Map(suivis().map((el) => [el.dataset.glisse!, { el, r: el.getBoundingClientRect() }]))
  const h0 = racine.offsetHeight
  arreter([racine, ...suivis()])
  flushSync(changer)
  const h1 = racine.offsetHeight
  // la hauteur suit en douceur : la page ne remonte pas d'un coup quand la liste raccourcit
  if (Math.abs(h1 - h0) > 2) racine.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: 420, easing: COURBE, id: NOM })
  finirEntrees(racine)
  const apres = suivis()
  const ids = new Set(apres.map((el) => el.dataset.glisse!))
  const copies: { c: HTMLElement; r: DOMRect; vers?: DOMRect }[] = []
  for (const el of apres) {
    const a = avant.get(el.dataset.glisse!)
    const r = el.getBoundingClientRect()
    if (!a) {
      if (visible(r)) el.animate([{ opacity: 0, transform: 'translateY(10px) scale(0.985)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 110, easing: COURBE, fill: 'backwards', id: NOM })
      continue
    }
    if (!visible(r) && !visible(a.r)) continue
    const depuis = `translate(${a.r.left - r.left}px, ${a.r.top - r.top}px)`
    if (a.el !== el) {
      // passé d'une liste à l'autre : l'ancienne carte voyage avec la nouvelle et lui laisse la place en route
      const c = copier(a.el)
      if (c) copies.push({ c, r: a.r, vers: r })
      const avantStyle = { position: el.style.position, zIndex: el.style.zIndex }
      Object.assign(el.style, { position: 'relative', zIndex: '2' })
      const anim = el.animate([{ opacity: c ? 0 : 1, transform: depuis }, { opacity: 1, offset: 0.45 }, { opacity: 1, transform: 'none' }], { duration: 460, easing: COURBE, id: NOM })
      const ranger = () => void Object.assign(el.style, avantStyle)
      anim.onfinish = ranger
      anim.oncancel = ranger
    } else if (Math.abs(a.r.top - r.top) > 1 || Math.abs(a.r.left - r.left) > 1) {
      el.animate([{ transform: depuis }, { transform: 'none' }], { duration: 420, easing: COURBE, id: NOM })
    }
  }
  // ce qui n'est plus là s'efface sur place
  for (const [id, a] of avant) {
    if (ids.has(id) || !visible(a.r)) continue
    const c = copier(a.el)
    if (c) copies.push({ c, r: a.r })
  }
  for (const { c, r, vers } of copies) {
    poserCopie(c, r, racine)
    const anim = vers
      ? c.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, offset: 0.5 }, { opacity: 0, transform: `translate(${vers.left - r.left}px, ${vers.top - r.top}px)` }], { duration: 460, easing: COURBE, fill: 'forwards' })
      : c.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.975)' }], { duration: 190, easing: 'ease-out', fill: 'forwards' })
    anim.onfinish = () => c.remove()
    window.setTimeout(() => c.remove(), 700)
  }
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

/**
 * Change ce qui est affiché sous des onglets (ou sous n'importe quel repère). `sens` : 1 vers la droite, -1 vers la
 * gauche, 0 un simple fondu. `jusqua` : le bloc au-delà duquel rien ne change (sinon, toute la zone qui défile).
 */
export function passerContenu(ancre: Element | null | undefined, sens: number, changer: () => void, { jusqua, incluse = false }: { jusqua?: string; incluse?: boolean } = {}) {
  const zone = ancre?.closest<HTMLElement>('.overflow-y-auto') ?? null
  const cadre = zone?.parentElement
  const limite = (jusqua ? ancre?.closest(jusqua) : null) ?? zone
  if (!ancre || !zone || !cadre || !limite || calme() || document.hidden) return changer()
  const dx = Math.sign(sens) * 22
  // l'image d'avant, découpée à la zone qui défile (elle ne passe ni sur la barre du haut, ni sur ce qui l'entoure)
  const z = zone.getBoundingClientRect()
  const voile = document.createElement('div')
  voile.className = 'fantome'
  voile.setAttribute('aria-hidden', 'true')
  const copies = suite(ancre, limite, incluse).map((el) => ({ el, r: el.getBoundingClientRect() })).filter(({ r }) => visible(r)).map(({ el, r }) => ({ c: copier(el), r }))
  flushSync(changer)
  if (copies.length && copies.every((x) => x.c)) {
    Object.assign(voile.style, { position: 'absolute', overflow: 'hidden', pointerEvents: 'none', width: `${z.width}px`, height: `${z.height}px` })
    zone.after(voile)
    const o = (voile.offsetParent ?? cadre).getBoundingClientRect()
    Object.assign(voile.style, { left: `${z.left - o.left}px`, top: `${z.top - o.top}px` })
    for (const { c, r } of copies) poserCopie(c!, r, voile)
    const anim = voile.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-dx}px)` }], { duration: 130, easing: 'ease-out', fill: 'forwards' })
    anim.onfinish = () => voile.remove()
    window.setTimeout(() => voile.remove(), 400)
  }
  for (const el of suite(ancre, limite, incluse)) {
    finirEntrees(el)
    // (l'ancien est presque parti quand le nouveau se montre : les deux textes ne se lisent pas l'un sur l'autre)
    if (visible(el.getBoundingClientRect())) el.animate([{ opacity: 0, transform: `translateX(${dx}px)` }, { opacity: 1, transform: 'none' }], { duration: 280, delay: 60, easing: COURBE, fill: 'backwards', id: NOM })
  }
}

/** Une image de `de` s'envole et se pose sur `vers` (un plat vers son jour) ; `arrivee` : quand elle y est. `dans` : elle
 *  ne sort pas de ce cadre (un jour de la semaine suivante, caché sur le côté : elle part vers le bord). */
export function voler(de: HTMLElement | null | undefined, vers: Element | null | undefined, arrivee: () => void, dans?: Element | null) {
  const cadre = document.querySelector<HTMLElement>('.app-frame')
  const a = de?.getBoundingClientRect()
  const b = vers?.getBoundingClientRect()
  const c = de && a && b && cadre && visible(a) && b.width > 0 && !calme() && !document.hidden ? copier(de) : null
  if (!c || !a || !b || !cadre) return arrivee()
  const borne = (dans ?? cadre).getBoundingClientRect()
  poserCopie(c, a, cadre)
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
  const c = el && r && cadre && visible(r) && !calme() && !document.hidden ? copier(el) : null
  if (!c || !r || !cadre) return
  poserCopie(c, r, cadre)
  c.style.zIndex = '60'
  c.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-8px) rotate(-4deg)', opacity: 1, offset: 0.25 }, { transform: 'translateY(58px) rotate(14deg) scale(0.8)', opacity: 0 }], { duration: 430, easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)', fill: 'forwards' }).onfinish = () => c.remove()
  window.setTimeout(() => c.remove(), 700)
}
