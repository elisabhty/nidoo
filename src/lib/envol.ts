// Les étoiles et les cœurs gagnés s'envolent jusqu'à leur compteur (Elisa, 19 déc. : « quand on gagne des étoiles,
// elles sortent et vont vers le haut à droite, les étoiles globales ; pareil pour les cœurs »).
//
// Elles partent de là où l'on vient de toucher l'écran (le soin, le bouton, la case du jeu), jaillissent en gerbe, puis
// filent en courbe jusqu'au compteur visible — les étoiles de la maison en haut à droite, l'amour du compagnon dans sa
// fiche. Le compteur attend leur arrivée pour monter, et sautille à chaque étoile qui le touche.
// Un seul calque par-dessus tout, qui ne prend jamais le toucher. Rien quand l'iPhone demande moins d'animations, ni
// quand les étoiles arrivent sans qu'on ait rien fait (un proche en a gagné : le compteur monte, simplement).
import { tap } from './haptic'

export type Sorte = 'etoiles' | 'amour'
const ART: Record<Sorte, string> = { etoiles: './art/picto-etoile.webp', amour: './art/picto-coeur.webp' }
const TAILLE: Record<Sorte, number> = { etoiles: 26, amour: 23 }
const MAX: Record<Sorte, number> = { etoiles: 8, amour: 6 }
/** au-delà, ce n'est pas un gain (un changement de maison, un premier chargement) */
const TROP = 200
/** le toucher qui a fait gagner : pas plus vieux que ça */
const RECENT = 15000

const calme = () => typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches

// ── le dernier toucher ──
let toucher: { x: number; y: number; t: number } | null = null
if (typeof window !== 'undefined')
  window.addEventListener('pointerdown', (e) => {
    toucher = { x: e.clientX, y: e.clientY, t: performance.now() }
  }, { capture: true, passive: true })

// ── le compteur où elles vont ──
const dedans = (r: DOMRect) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth
/** Le compteur visible : d'abord celui qu'on voit vraiment (rien par-dessus), sinon celui qu'on devine sous un voile
 *  (une feuille ouverte par-dessus l'accueil) ; le plus haut dans la page (le dernier ouvert) gagne. */
function cible(sorte: Sorte): Element | null {
  const tous = [...document.querySelectorAll(`[data-cible="${sorte}"]`)].filter((el) => dedans(el.getBoundingClientRect()))
  const vu = tous.filter((el) => {
    const r = el.getBoundingClientRect()
    const dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    return !!dessus && (el.contains(dessus) || dessus.contains(el) || (!!dessus.closest('button') && dessus.closest('button') === el.closest('button')))
  })
  return vu[vu.length - 1] ?? tous[tous.length - 1] ?? null
}

// ── les demandes : la maison (Envols) dit ce qui a été gagné ; les compteurs demandent combien de temps attendre ──
type Lot = { gain: number; attentes: ((a: Attente) => void)[]; minuteur: number }
const lots: Partial<Record<Sorte, Lot>> = {}
function lot(sorte: Sorte): Lot {
  let l = lots[sorte]
  if (!l) {
    // le temps que tout le monde ait parlé (la maison et chaque compteur réagissent au même changement)
    l = { gain: 0, attentes: [], minuteur: window.setTimeout(() => partir(sorte), 16) }
    lots[sorte] = l
  }
  return l
}
/** La maison a gagné `n` étoiles ou cœurs (appelé à chaque hausse). */
export function gagne(sorte: Sorte, n: number) {
  if (typeof window === 'undefined' || n <= 0) return
  const l = lot(sorte)
  l.gain = Math.max(l.gain, n)
}
/** Un compteur a vu son nombre monter : dans combien de temps commencer à compter (0 : tout de suite), et pendant
 *  combien de temps (les arrivées s'étalent). */
export type Attente = { dans: number; pendant: number }
export function attendre(sorte: Sorte): Promise<Attente> {
  if (typeof window === 'undefined') return Promise.resolve({ dans: 0, pendant: 0 })
  return new Promise((ok) => lot(sorte).attentes.push(ok))
}

const vol = { duree: 820, ecart: 75 }

// ── une révélation en cours (les lettres du mot mystère se retournent) : les étoiles attendraient de la gâcher ──
let retenues = 0
const enAttente = new Set<Sorte>()
/** Garde les étoiles gagnées, et leur compteur, jusqu'à ce qu'on appelle ce qui est renvoyé. */
export function retenirEnvols(): () => void {
  retenues++
  let libre = false
  return () => {
    if (libre) return
    libre = true
    if (--retenues) return
    for (const s of [...enAttente]) (enAttente.delete(s), partir(s))
  }
}

function partir(sorte: Sorte) {
  if (retenues) return void enAttente.add(sorte)
  const l = lots[sorte]
  delete lots[sorte]
  if (!l) return
  const a = l.gain > 0 && l.gain <= TROP ? lancer(sorte, l.gain) : { dans: 0, pendant: 0 }
  for (const ok of l.attentes) ok(a)
}

/** Lance l'envol ; renvoie le temps avant la première arrivée (0 : pas d'envol) et la durée des arrivées. */
function lancer(sorte: Sorte, n: number): Attente {
  if (calme() || !toucher || performance.now() - toucher.t > RECENT) return { dans: 0, pendant: 0 }
  const but = cible(sorte)
  const depart = { x: toucher.x, y: toucher.y }
  const r = but?.getBoundingClientRect()
  // sans compteur à l'écran : les étoiles filent en haut à droite (là où sont celles de la maison) ; les cœurs montent
  // et s'effacent au-dessus du geste
  const arrivee = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : sorte === 'etoiles' ? { x: window.innerWidth - 36, y: 40 } : { x: depart.x, y: Math.max(24, depart.y - 150) }
  const combien = Math.max(1, Math.min(MAX[sorte], n))
  const taille = TAILLE[sorte]
  const calque = document.createElement('div')
  calque.setAttribute('aria-hidden', 'true')
  calque.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147482000;overflow:hidden'
  document.body.appendChild(calque)
  let restants = combien
  for (let i = 0; i < combien; i++) {
    const img = document.createElement('img')
    img.src = ART[sorte]
    img.alt = ''
    img.style.cssText = `position:absolute;left:0;top:0;width:${taille}px;height:${taille}px;will-change:transform,opacity;filter:drop-shadow(0 2px 4px rgba(120,80,0,0.25))`
    calque.appendChild(img)
    // la gerbe : chacune jaillit d'un côté, plutôt vers le haut
    const angle = -Math.PI / 2 + (combien === 1 ? 0 : ((i / (combien - 1)) - 0.5) * 2.3) + (Math.random() - 0.5) * 0.5
    const elan = 34 + Math.random() * 26
    const gerbe = { x: depart.x + Math.cos(angle) * elan, y: depart.y + Math.sin(angle) * elan }
    // puis la courbe jusqu'au compteur, qui s'écarte un peu de la ligne droite
    const milieu = { x: (gerbe.x + arrivee.x) / 2 + (Math.random() - 0.5) * 120, y: Math.min(gerbe.y, arrivee.y) - 30 - Math.random() * 50 }
    const images: Keyframe[] = []
    const pas = 18
    for (let k = 0; k <= pas; k++) {
      const t = k / pas
      let x: number, y: number, s: number, o = 1
      if (t <= 0.26) {
        // le jaillissement : vite, puis ça ralentit
        const u = 1 - (1 - t / 0.26) ** 3
        x = depart.x + (gerbe.x - depart.x) * u
        y = depart.y + (gerbe.y - depart.y) * u
        s = 0.35 + 0.85 * u
      } else {
        // le vol : ça repart doucement, puis ça file
        const u = ((t - 0.26) / 0.74) ** 2 * (3 - 2 * ((t - 0.26) / 0.74))
        const w = u * u * 0.45 + u * 0.55
        x = (1 - w) ** 2 * gerbe.x + 2 * (1 - w) * w * milieu.x + w * w * arrivee.x
        y = (1 - w) ** 2 * gerbe.y + 2 * (1 - w) * w * milieu.y + w * w * arrivee.y
        s = 1.2 - 0.6 * w
        if (!r && sorte === 'amour') o = 1 - Math.max(0, (w - 0.55) / 0.45)
      }
      images.push({ transform: `translate(${x - taille / 2}px, ${y - taille / 2}px) scale(${s})`, opacity: o, offset: t })
    }
    const a = img.animate(images, { duration: vol.duree + Math.random() * 120, delay: i * vol.ecart, easing: 'linear', fill: 'both' })
    a.onfinish = () => {
      img.remove()
      if (r) arrive(sorte, i === 0)
      if (--restants === 0) calque.remove()
    }
  }
  // sans compteur à l'écran, rien à faire attendre
  return r ? { dans: vol.duree, pendant: (combien - 1) * vol.ecart + 160 } : { dans: 0, pendant: 0 }
}

/** Une étoile touche le compteur : il sautille (et le téléphone le sent, à la première). La première arrivée fait
 *  aussi monter le nombre, avec son propre saut (le compteur le joue) : les suivantes, ici. */
function arrive(sorte: Sorte, premiere: boolean) {
  if (premiere) return tap()
  const h = cible(sorte) as HTMLElement | null
  if (!h || typeof h.animate !== 'function') return
  h.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(0.3, 1.4, 0.5, 1)' })
}
