// Revenir en glissant depuis le bord gauche de l'écran, comme partout sur iPhone (Elisa, 21 déc. : « améliore les
// interactions de toutes les pages »). Les pages d'ui.tsx le faisaient déjà ; pas les écrans poussés dans un onglet (Albums,
// un album) ni un onglet ouvert depuis un autre (« ‹ Accueil », « ‹ Agenda »), où le doigt ne trouvait rien.
// L'écran suit le doigt et celui d'où l'on vient avance dessous ; lâché au-delà d'un tiers (ou d'un geste vif), il s'en
// va, sinon il revient. Un cran sous le doigt au seuil.
import { useRef } from 'react'
import { flushSync } from 'react-dom'
import { animationsCalmes } from '../lib/fete'
import { cran, tap } from '../lib/haptic'
import { finirEntrees } from '../lib/mouvement'

const COURBE = 'cubic-bezier(0.32, 0.72, 0, 1)'

/** À poser dans le cadre (en `relative`) qui contient les deux écrans. `page` : celui qu'on tire. `dessous` : celui d'où
 *  l'on vient, gardé caché dans la page. `onRetour` : change d'écran, sans animation (le doigt l'a déjà faite). */
export function BordRetour({ page, dessous, onRetour }: { page: () => HTMLElement | null | undefined; dessous: () => HTMLElement | null | undefined; onRetour: () => void }) {
  const geste = useRef<{ x: number; t: number; id: number; p: HTMLElement; d: HTMLElement; l: number; dx: number; passe: boolean; ranger: () => void } | null>(null)
  const depart = useRef<{ x: number; t: number; id: number } | null>(null)

  /** Les deux écrans prennent la place qu'ils ont pendant qu'on tire ; `ranger` leur rend la leur. */
  const poser = (): (() => void) | null => {
    const p = page(), d = dessous()
    if (!p || !d || p === d) return null
    const avant = [p.getAttribute('style'), d.getAttribute('style')]
    d.style.setProperty('display', 'block', 'important')
    Object.assign(d.style, { position: 'absolute', inset: '0', zIndex: '0', animation: 'none', background: 'var(--color-fond)', pointerEvents: 'none' })
    Object.assign(p.style, { position: 'relative', zIndex: '1', animation: 'none', background: 'var(--color-fond)', boxShadow: '-8px 0 30px rgba(29, 26, 43, 0.12)' })
    ;[...d.children].forEach(finirEntrees)
    return () => [p, d].forEach((el, i) => (avant[i] === null ? el.removeAttribute('style') : el.setAttribute('style', avant[i]!)))
  }
  const suivre = (dx: number) => {
    const g = geste.current
    if (!g) return
    g.dx = dx
    g.p.style.transform = `translateX(${dx}px)`
    g.d.style.transform = `translateX(${(dx / g.l - 1) * 30}%)`
  }
  const lacher = (dx: number, part: boolean) => {
    const g = geste.current
    geste.current = null
    if (!g) return
    const fin = () => {
      if (part) flushSync(onRetour)
      g.ranger()
      if (part) [...g.d.children].forEach(finirEntrees)
    }
    if (animationsCalmes()) return fin()
    const o = { duration: part ? 240 : 280, easing: COURBE, fill: 'forwards' as const }
    const vers = part ? g.l : 0
    const a = [
      g.p.animate([{ transform: `translateX(${dx}px)` }, { transform: `translateX(${vers}px)` }], o),
      g.d.animate([{ transform: `translateX(${(dx / g.l - 1) * 30}%)` }, { transform: `translateX(${(vers / g.l - 1) * 30}%)` }], o),
    ]
    let fait = false
    const finir = () => {
      if (fait) return
      fait = true
      fin()
      a.forEach((x) => x.cancel())
    }
    a[0].onfinish = finir
    window.setTimeout(finir, o.duration + 120)
  }

  return (
    <div
      className="absolute bottom-0 left-0 z-30 w-[18px] touch-none"
      style={{ top: 'calc(var(--sat) + 52px)' }}
      aria-hidden="true"
      onPointerDown={(e) => {
        depart.current = { x: e.clientX, t: performance.now(), id: e.pointerId }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const s = depart.current
        if (!s || s.id !== e.pointerId) return
        const dx = Math.max(0, e.clientX - s.x)
        if (!geste.current) {
          if (dx < 6) return
          const p = page(), d = dessous(), ranger = poser()
          if (!ranger) return
          geste.current = { ...s, p: p!, d: d!, l: p!.clientWidth || window.innerWidth, dx: 0, passe: false, ranger }
        }
        const g = geste.current
        if (dx > g.l * 0.34 !== g.passe) {
          g.passe = !g.passe
          cran()
        }
        suivre(dx)
      }}
      onPointerUp={(e) => {
        const s = depart.current
        depart.current = null
        if (!s) return
        const dx = Math.max(0, e.clientX - s.x)
        if (geste.current) {
          const vif = dx / Math.max(1, performance.now() - s.t) > 0.5
          const part = dx > geste.current.l * 0.34 || (dx > 30 && vif)
          if (part) tap()
          return lacher(dx, part)
        }
        // un simple toucher au bord : il va à ce qu'il y a dessous
        const moi = e.currentTarget
        moi.style.pointerEvents = 'none'
        const el = document.elementFromPoint(e.clientX, e.clientY)
        moi.style.pointerEvents = ''
        const cible = el instanceof HTMLElement ? el.closest<HTMLElement>('button, a[href], [role="button"], label') : null
        if (cible) {
          tap()
          cible.click()
        }
      }}
      onPointerCancel={() => {
        depart.current = null
        lacher(geste.current?.dx ?? 0, false)
      }}
    />
  )
}
