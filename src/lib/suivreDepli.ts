// Ce qu'on déplie pousse la page (Elisa, 25 déc. : « quand je déplie quelque chose, il faut être poussé vers le bas. Pareil pour
// ailleurs ») : une section, une option, un interrupteur qui révèle la suite. La page descend pendant que ça s'ouvre, au même
// rythme, jusqu'à montrer tout ce qui vient d'arriver, sans jamais cacher le titre qu'on a touché. Un seul mécanisme pour toute
// l'appli : il écoute les boutons qui disent ce qu'ils font (aria-expanded, les interrupteurs) et mesure ce qui a grandi autour.
// Avant, chaque écran le faisait à sa façon, souvent après coup, ou pas du tout. Un doigt qui fait défiler l'arrête.
import { defilePilote, piloter, rythmeDepli } from './defilementVolet'

/** Ce qu'on voit vraiment d'une zone qui défile : sous la barre du haut, au-dessus des onglets du bas. */
export function bornesVisibles(zone: HTMLElement): { haut: number; bas: number } {
  const b = zone.getBoundingClientRect()
  let haut = b.top, bas = b.bottom
  const dessus = zone.parentElement?.querySelector<HTMLElement>(':scope > .ios-topbar')
  if (dessus && getComputedStyle(dessus).visibility !== 'hidden') haut = Math.max(haut, dessus.getBoundingClientRect().bottom)
  if (zone.classList.contains('nidoo-screen-scroll')) {
    for (const barre of document.querySelectorAll<HTMLElement>('.ios-tabbar')) {
      const style = getComputedStyle(barre)
      const r = barre.getBoundingClientRect()
      if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0) continue
      if (r.width && r.height && r.top > b.top && r.top < b.bottom && r.left < b.right && r.right > b.left) bas = Math.min(bas, r.top)
    }
  }
  return { haut, bas }
}

export function zoneQuiDefile(el: Element): HTMLElement | null {
  let z = el.parentElement
  while (z && !/(auto|scroll)/.test(getComputedStyle(z).overflowY)) z = z.parentElement
  return z
}

/** De combien descendre : assez pour voir la fin de ce qui s'est ouvert, pas au point de perdre le titre. */
export function pousseeDepli(titre: number, fin: number, haut: number, bas: number): number {
  return Math.max(0, Math.min(fin - bas, titre - haut))
}

const DEPLIENT = '[aria-expanded="false"]:not([aria-haspopup]):not(input), [role="switch"][aria-checked="false"]'
/** Raideur du ressort (sans rebond) : la page part en douceur et arrive en même temps que le bloc. */
const RAIDEUR = 15
const LIMITE = 1300
let enCours: (() => void) | null = null

/** Un guide qu'on ouvre (« Comment ça fonctionne ») : l'autre se referme au-dessus, et la page monte jusqu'au titre touché,
 *  qui se pose tout en haut, avec la vidéo et la première étape dessous (Elisa, 27 déc. : « aller exactement où on ouvre, tout
 *  au début, pas à la fin »). Le titre fait un seul trajet, de là où il est jusqu'en haut : ce qui se referme au-dessus ne le
 *  fait pas sauter. Son bouton porte `data-au-debut` (la page ne le suit plus comme les autres). Un doigt l'arrête. */
export const MONTEE = 440
export const placeDuTitre = (depart: number, haut: number, ms: number) => depart + (haut - depart) * rythmeDepli(ms / MONTEE)
export function allerAuDebut(titre: HTMLElement | null | undefined) {
  const zone = titre && zoneQuiDefile(titre)
  if (!titre || !zone || !zone.clientHeight) return
  enCours?.()
  const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches, depart = titre.getBoundingClientRect().top
  let image = 0, debut = 0
  const gestes = ['touchmove', 'wheel', 'pointerdown'] as const
  const arreter = () => {
    cancelAnimationFrame(image)
    gestes.forEach((g) => window.removeEventListener(g, arreter))
    if (enCours === arreter) (enCours = null, piloter(0))
  }
  const pas = (t: number) => {
    debut ||= t
    if (!titre.isConnected) return arreter()
    piloter(200)
    const haut = bornesVisibles(zone).haut + 14
    zone.scrollTop += titre.getBoundingClientRect().top - (calme ? haut : placeDuTitre(depart, haut, t - debut))
    // (encore un instant après l'arrivée : l'autre guide finit de se refermer)
    if (t - debut > MONTEE + 160) return arreter()
    image = requestAnimationFrame(pas)
  }
  enCours = arreter
  image = requestAnimationFrame(pas)
  gestes.forEach((g) => window.addEventListener(g, arreter, { passive: true }))
}

function suivre(b: HTMLElement) {
  const zone = zoneQuiDefile(b)
  if (!zone || !zone.clientHeight) return
  const deplie = b.matches(DEPLIENT)
  const hauteur = (el: HTMLElement) => (el === zone ? zone.scrollHeight : el.offsetHeight)
  const avant: { el: HTMLElement; enfant: HTMLElement; h: number }[] = []
  for (let enfant = b, el = b.parentElement; el; enfant = el, el = el.parentElement) {
    avant.push({ el, enfant, h: hauteur(el) })
    if (el === zone) break
  }
  enCours?.()
  const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let image = 0, debut = 0, dernier = 0, vitesse = 0, position = zone.scrollTop, but = position, ouvertA = 0
  const gestes = ['touchmove', 'wheel', 'pointerdown'] as const
  const arreter = () => {
    cancelAnimationFrame(image)
    gestes.forEach((g) => window.removeEventListener(g, arreter))
    if (enCours === arreter) (enCours = null, piloter(0))
  }
  /** Où commence et où finit ce qui vient de s'ouvrir (null : rien n'a grandi). */
  const ouvert = (): { titre: number; fin: number } | null => {
    if (!b.isConnected) {
      // le bouton a laissé sa place à ce qu'il ouvre (« Ajouter une adresse » devient le champ)
      const p = avant[0]
      if (!p.el.isConnected || p.el === zone || p.el.offsetHeight < p.h + 24) return null
      const r = p.el.getBoundingClientRect(), v = bornesVisibles(zone)
      return r.height < v.bas - v.haut ? { titre: r.top, fin: r.bottom } : null
    }
    if (!deplie) return null
    const p = avant.find((x) => x.el.isConnected && hauteur(x.el) - x.h > 2)
    if (!p) return null
    const suite = p.enfant.getBoundingClientRect().bottom + hauteur(p.el) - p.h
    return { titre: b.getBoundingClientRect().top, fin: p.el === zone ? suite : Math.min(suite, p.el.getBoundingClientRect().bottom) }
  }
  const pas = (t: number) => {
    debut ||= t
    const dt = Math.min(0.034, (t - (dernier || t)) / 1000)
    dernier = t
    const o = ouvert()
    if (!ouvertA) {
      // (un autre mouvement de la page est déjà parti pour ce toucher : c'est lui qui la mène)
      if (o && defilePilote()) return arreter()
      if (o) ouvertA = t
      else if (t - debut > 500) return arreter()
    }
    if (ouvertA && document.querySelector('[data-keyboard]')) return arreter()
    if (o) {
      piloter(200)
      const v = bornesVisibles(zone)
      const p = pousseeDepli(o.titre, o.fin, v.haut + 10, v.bas - 20)
      if (p > 0.5) but = Math.max(but, zone.scrollTop + p)
      if (calme) position = but
      else {
        // un ressort amorti, calculé exactement : la même allure à 60 et à 120 images par seconde
        const e = Math.exp(-RAIDEUR * dt), d = position - but, x = (vitesse + RAIDEUR * d) * dt
        vitesse = (vitesse - RAIDEUR * x) * e
        position = but + (d + x) * e
      }
      // (le bas de la page n'est pas encore là au début : on va aussi loin que le bloc le permet)
      const max = zone.scrollHeight - zone.clientHeight
      if (position > max) (position = Math.max(max, 0), vitesse = Math.min(vitesse, 0))
      if (but > zone.scrollTop + 0.5) zone.scrollTop = position
      if (t - ouvertA > 460 && Math.abs(but - position) < 0.6) return arreter()
    }
    if (t - debut > LIMITE) return arreter()
    image = requestAnimationFrame(pas)
  }
  enCours = arreter
  image = requestAnimationFrame(pas)
  gestes.forEach((g) => window.addEventListener(g, arreter, { passive: true }))
}

/** À appeler une fois, au démarrage. */
export function suivreLesDeplis() {
  document.addEventListener('click', (e) => {
    // (avant React : on mesure la page telle qu'elle est encore)
    const b = e.target instanceof Element ? e.target.closest<HTMLElement>('button, summary, [role="button"], [role="switch"], [aria-expanded]') : null
    if (b && !b.matches('[data-au-debut]') && !document.querySelector('[data-keyboard]')) suivre(b)
  }, { capture: true, passive: true })
}
